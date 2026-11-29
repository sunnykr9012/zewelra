const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const ContactInquiry = require('../models/ContactInquiry');
const CustomRequest = require('../models/CustomRequest');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { publicAssetUrl } = require('../utils/publicUrl');


/* =========================================================
   CONFIGURATION
========================================================= */

const MAX_ITEM_QUANTITY = 20;
const MAX_CART_ITEMS = 100;

const ORDER_STATUSES = [
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const ORDER_TRANSITIONS = {
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};


/* =========================================================
   HELPER FUNCTIONS
========================================================= */

const normalizeOrderForResponse = (req, order) => {
  if (!order) return order;

  const obj =
    typeof order.toObject === 'function'
      ? order.toObject()
      : { ...order };

  delete obj.checkoutFingerprint;
  obj.items = (obj.items || []).map((item) => ({
    ...item,
    image: publicAssetUrl(req, item.image || ''),
  }));

  return obj;
};


const normalizeQty = (qty) => {
  if (
    typeof qty !== 'number' &&
    typeof qty !== 'string'
  ) {
    return null;
  }

  const value = Number(qty);

  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > MAX_ITEM_QUANTITY
  ) {
    return null;
  }

  return value;
};


const inventoryError = (
  message,
  statusCode = 409,
  code = 'INVENTORY_ERROR'
) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;
  error.isInventoryError = true;

  return error;
};


const sendInventoryError = (res, error) => {
  return res.status(error.statusCode).json({
    success: false,
    code: error.code,
    message: error.message,
  });
};


/* =========================================================
   PRODUCT RESOLUTION
========================================================= */

const resolveProduct = async (item, session) => {
  let product = null;

  const productId = String(
    item.productId || ''
  ).trim();

  // Actual MongoDB product ID
  if (mongoose.isObjectIdOrHexString(productId)) {
    return Product.findById(productId)
      .session(session);
  }

  // Existing frontend slug compatibility
  if (item.slug) {
    product = await Product.findOne({
      slug: String(item.slug).trim(),
    }).session(session);
  }

  // Existing SKU compatibility
  if (!product && item.sku) {
    product = await Product.findOne({
      sku: String(item.sku).trim(),
    }).session(session);
  }

  // Existing frontend demo product compatibility
  if (
    !product &&
    /^demo-\d+$/.test(productId)
  ) {
    const number = Number(
      productId.split('-')[1]
    );

    const sku =
      `ZW-${String(number).padStart(3, '0')}`;

    product = await Product.findOne({
      sku,
    }).session(session);
  }

  return product;
};


/* =========================================================
   AGGREGATE PRODUCT QUANTITIES

   Same product with different variants must use
   the same available inventory.
========================================================= */

const aggregateStock = (items) => {
  const quantities = new Map();

  for (const item of items) {
    const productId = String(item.product || '');
    const qty = Number(item.qty);

    if (
      !mongoose.isObjectIdOrHexString(productId) ||
      !Number.isSafeInteger(qty) ||
      qty < 1
    ) {
      throw inventoryError(
        'Invalid inventory quantity or product',
        400,
        'INVALID_INVENTORY'
      );
    }

    const total =
      (quantities.get(productId) || 0) + qty;

    if (!Number.isSafeInteger(total)) {
      throw inventoryError(
        'Invalid total product quantity',
        400,
        'INVALID_QUANTITY'
      );
    }

    quantities.set(productId, total);
  }

  return quantities;
};


/* =========================================================
   ATOMIC INVENTORY DEDUCTION
========================================================= */

const deductInventory = async (items, session) => {
  const quantities = aggregateStock(items);

  // Consistent update order reduces write conflicts
  const entries = [...quantities.entries()]
    .sort(([a], [b]) => a.localeCompare(b));

  for (const [productId, qty] of entries) {

    const result = await Product.updateOne(
      {
        _id: productId,
        inStock: true,
        stockQuantity: {
          $gte: qty,
          $lte: Number.MAX_SAFE_INTEGER,
        },
      },
      {
        $inc: {
          stockQuantity: -qty,
        },
      },
      {
        session,
      }
    );

    if (result.modifiedCount !== 1) {
      const item = items.find(
        (i) => String(i.product) === productId
      );

      throw inventoryError(
        `Insufficient stock for ${
          item?.name || 'product'
        }. Please update your cart.`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }
  }
};


/* =========================================================
   ATOMIC INVENTORY RESTORATION
========================================================= */

const restoreInventory = async (items, session) => {
  const quantities = aggregateStock(items);

  const entries = [...quantities.entries()]
    .sort(([a], [b]) => a.localeCompare(b));

  for (const [productId, qty] of entries) {

    const result = await Product.updateOne(
      {
        _id: productId,
        stockQuantity: {
          $gte: 0,
          $lte: Number.MAX_SAFE_INTEGER - qty,
        },
      },
      {
        $inc: {
          stockQuantity: qty,
        },
      },
      {
        session,
      }
    );

    if (result.modifiedCount !== 1) {
      throw inventoryError(
        'Unable to restore inventory. Product may have been deleted or its stock is invalid.',
        409,
        'INVENTORY_RESTORE_FAILED'
      );
    }
  }
};


/* =========================================================
   CREATE ORDER
   POST /api/orders
========================================================= */

exports.createOrder = async (req, res) => {

  const {
    items,
    shippingAddress,
    paymentMethod,
    checkoutKey,
    expectedTotal,
  } = req.body || {};


  /* =========================
     CART VALIDATION
  ========================= */

  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({
      success: false,
      message: 'Your cart is empty',
    });
  }

  if (items.length > MAX_CART_ITEMS) {
    return res.status(400).json({
      success: false,
      message: 'Too many items in cart',
    });
  }


  /* =========================
     SHIPPING VALIDATION
  ========================= */

  const requiredAddressFields = [
    'name',
    'phone',
    'line1',
    'city',
    'state',
    'pincode',
  ];

  const cleanAddress = {};

  for (const field of requiredAddressFields) {
    const value = shippingAddress?.[field];

    if (
      typeof value !== 'string' ||
      !value.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping address is required',
      });
    }

    cleanAddress[field] = value.trim();
  }


  /* =========================
     PAYMENT VALIDATION

     Current website supports COD.
  ========================= */

  const selectedPaymentMethod =
    String(paymentMethod || 'COD')
      .trim()
      .toUpperCase();

  if (selectedPaymentMethod !== 'COD') {
    return res.status(400).json({
      success: false,
      message: 'Invalid payment method',
    });
  }


  /* =========================
     START DATABASE SESSION
  ========================= */

  // Optional for older clients; new checkout always supplies a UUID.
  if (checkoutKey !== undefined && (typeof checkoutKey !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkoutKey))) {
    return res.status(400).json({ success: false, message: 'Invalid checkout key' });
  }
  if (expectedTotal !== undefined && (typeof expectedTotal !== 'number' ||
      !Number.isFinite(expectedTotal) || expectedTotal < 0)) {
    return res.status(400).json({ success: false, message: 'Invalid expected total' });
  }
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify({
    items, shippingAddress: cleanAddress, paymentMethod: selectedPaymentMethod, expectedTotal
  })).digest('hex');
  const checkoutId = checkoutKey ? new mongoose.Types.ObjectId(
    crypto.createHash('sha256').update(`${req.user._id}:${checkoutKey}`).digest('hex').slice(0, 24)
  ) : null;
  const replay = async () => {
    if (!checkoutId) return null;
    const existing = await Order.findById(checkoutId).read('primary');
    if (!existing) return null;
    if (String(existing.user) !== String(req.user._id) || existing.checkoutFingerprint !== fingerprint) {
      throw inventoryError('Checkout key already used with different details.', 409, 'CHECKOUT_KEY_CONFLICT');
    }
    return existing;
  };
  try {
    const existing = await replay();
    if (existing) return res.json({ success: true, order: normalizeOrderForResponse(req, existing) });
  } catch (error) {
    if (error.isInventoryError) return sendInventoryError(res, error);
    throw error;
  }

  const session = await mongoose.startSession();

  let createdOrder = null;

  try {

    await session.withTransaction(async () => {

      if (checkoutId) {
        const existing = await Order.findById(checkoutId).session(session);
        if (existing) {
          if (String(existing.user) !== String(req.user._id) || existing.checkoutFingerprint !== fingerprint)
            throw inventoryError('Checkout key already used with different details.', 409, 'CHECKOUT_KEY_CONFLICT');
          createdOrder = existing;
          return;
        }
      }
      let itemsPrice = 0;

      const orderItems = [];


      /* =========================
         VALIDATE EVERY PRODUCT
      ========================= */

      for (const item of items) {

        const qty = normalizeQty(item?.qty);

        if (!qty) {
          throw inventoryError(
            `Product quantity must be between 1 and ${MAX_ITEM_QUANTITY}`,
            400,
            'INVALID_QUANTITY'
          );
        }

        const product = await resolveProduct(
          item,
          session
        );

        if (!product) {
          throw inventoryError(
            'Product not found. Please update your cart.',
            404,
            'PRODUCT_NOT_FOUND'
          );
        }

        const availableStock =
          Number(product.stockQuantity);

        if (
          !product.inStock ||
          !Number.isSafeInteger(availableStock) ||
          availableStock <= 0
        ) {
          throw inventoryError(
            `${product.name} is out of stock`,
            409,
            'OUT_OF_STOCK'
          );
        }

        if (qty > availableStock) {
          throw inventoryError(
            `Only ${availableStock} units of ${product.name} are available`,
            409,
            'INSUFFICIENT_STOCK'
          );
        }

        const price = Number(product.price);

        if (!Number.isFinite(price) || price < 0) {
          throw inventoryError(
            'Product price is invalid. Please contact support.',
            409,
            'INVALID_PRODUCT_PRICE'
          );
        }


        /* =========================
           PREPARE ORDER ITEM
        ========================= */

        if (item.expectedPrice !== undefined && item.expectedPrice !== price) {
          throw inventoryError('Product price changed. Please review your cart.', 409, 'PRICE_CHANGED');
        }
        orderItems.push({
          product: product._id,

          name: product.name,

          image: publicAssetUrl(
            req,
            product.images?.[0]?.thumb ||
            product.images?.[0]?.full ||
            ''
          ),

          price,

          qty,

          selectedPurity:
            String(item.selectedPurity || ''),

          selectedSize:
            String(item.selectedSize || ''),
        });

        itemsPrice += price * qty;
      }


      /* =========================
         SHIPPING CALCULATION
      ========================= */

      const freeShippingThreshold = Number(
        process.env.FREE_SHIPPING_THRESHOLD || 999
      );

      const standardShippingFee = Number(
        process.env.STANDARD_SHIPPING_FEE || 79
      );

      if (
        !Number.isFinite(freeShippingThreshold) ||
        freeShippingThreshold < 0 ||
        !Number.isFinite(standardShippingFee) ||
        standardShippingFee < 0
      ) {
        throw new Error(
          'Invalid shipping configuration'
        );
      }

      itemsPrice =
        Math.round(itemsPrice * 100) / 100;

      const shippingPrice =
        itemsPrice >= freeShippingThreshold
          ? 0
          : standardShippingFee;

      const totalPrice =
        Math.round(
          (itemsPrice + shippingPrice) * 100
        ) / 100;


      /* =========================
         DEDUCT PRODUCT INVENTORY
      ========================= */

      if (expectedTotal !== undefined && Math.round(expectedTotal * 100) !== Math.round(totalPrice * 100)) {
        throw inventoryError('Order total changed. Please review your cart.', 409, 'TOTAL_CHANGED');
      }
      await deductInventory(
        orderItems,
        session
      );


      /* =========================
         CREATE ORDER

         Stock deduction and order creation
         happen inside the same transaction.
      ========================= */

      const [order] = await Order.create(
        [
          {
            ...(checkoutId ? { _id: checkoutId, checkoutFingerprint: fingerprint } : {}),
            user: req.user._id,

            guestEmail: req.user.email,

            items: orderItems,

            shippingAddress: cleanAddress,

            paymentMethod: selectedPaymentMethod,

            paymentStatus: 'pending',

            orderStatus: 'confirmed',

            itemsPrice,

            shippingPrice,

            totalPrice,

            inventoryDeducted: true,

            inventoryDeductedAt: new Date(),

            inventoryRestored: false,

            inventoryRestoredAt: null,
          },
        ],
        {
          session,
        }
      );

      createdOrder = order;

    }, {
      readPreference: 'primary',
      readConcern: {
        level: 'snapshot',
      },
      writeConcern: {
        w: 'majority',
      },
    });


    /* =========================
       SUCCESS RESPONSE
    ========================= */

    return res.status(201).json({
      success: true,

      order: normalizeOrderForResponse(
        req,
        createdOrder
      ),
    });

  } catch (error) {
    if (checkoutId) {
      try {
        const existing = await replay();
        if (existing) return res.json({ success: true, order: normalizeOrderForResponse(req, existing) });
      } catch (replayError) {
        if (replayError.isInventoryError) return sendInventoryError(res, replayError);
        throw replayError;
      }
    }

    if (error.isInventoryError) {
      return sendInventoryError(res, error);
    }

    throw error;

  } finally {

    await session.endSession();
  }
};


/* =========================================================
   GET CUSTOMER ORDERS
   GET /api/orders/my
========================================================= */

exports.getMyOrders = async (req, res) => {

  const orders = await Order.find({
    user: req.user._id,
  })
    .sort({
      createdAt: -1,
    })
    .populate(
      'items.product',
      'name images slug category'
    );

  return res.json({
    success: true,

    orders: orders.map((order) =>
      normalizeOrderForResponse(req, order)
    ),
  });
};


/* =========================================================
   GET SINGLE ORDER
   GET /api/orders/:id
========================================================= */

exports.getOrder = async (req, res) => {

  if (
    !mongoose.isObjectIdOrHexString(req.params.id)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order ID',
    });
  }

  const order = await Order.findById(
    req.params.id
  ).populate(
    'items.product',
    'name images slug category'
  );

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found',
    });
  }

  if (
    order.user?.toString() !==
      req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized',
    });
  }

  return res.json({
    success: true,

    order: normalizeOrderForResponse(
      req,
      order
    ),
  });
};


/* =========================================================
   PUBLIC ORDER TRACKING
   POST /api/orders/track
========================================================= */

exports.trackOrder = async (req, res) => {

  const orderNumber = String(
    req.body?.orderNumber || ''
  ).trim();

  const email = String(
    req.body?.email || ''
  ).trim().toLowerCase();

  if (!orderNumber || !email) {
    return res.status(400).json({
      success: false,
      message: 'Order number and email are required',
    });
  }

  const order = await Order.findOne({
    orderNumber,
  }).populate('user', 'email');

  if (!order) {
    return res.status(404).json({
      success: false,
      message: 'Order not found',
    });
  }

  const orderEmail = String(
    order.user?.email ||
    order.guestEmail ||
    ''
  ).trim().toLowerCase();

  if (!orderEmail || orderEmail !== email) {
    return res.status(404).json({
      success: false,
      message: 'Order not found for this email',
    });
  }

  return res.json({
    success: true,

    order: {
      orderNumber: order.orderNumber,

      orderStatus: order.orderStatus,

      paymentStatus: order.paymentStatus,

      trackingNumber:
        order.trackingNumber || '',

      totalPrice: order.totalPrice,

      createdAt: order.createdAt,

      deliveredAt:
        order.deliveredAt || null,
    },
  });
};


/* =========================================================
   ADMIN - GET ALL ORDERS
   GET /api/admin/orders
========================================================= */

exports.getAllOrders = async (req, res) => {

  const {
    status,
    page = 1,
    limit = 20,
  } = req.query;

  if (
    status &&
    !ORDER_STATUSES.includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order status filter',
    });
  }

  const query = status
    ? { orderStatus: status }
    : {};

  const pageNumber = Number(page);
  const limitNumber = Number(limit);

  const safePage =
    Number.isSafeInteger(pageNumber)
      ? Math.min(Math.max(pageNumber, 1), 100000)
      : 1;

  const safeLimit =
    Number.isSafeInteger(limitNumber)
      ? Math.min(Math.max(limitNumber, 1), 100)
      : 20;

  const total = await Order.countDocuments(query);

  const orders = await Order.find(query)
    .sort({
      createdAt: -1,
    })
    .skip(
      (safePage - 1) * safeLimit
    )
    .limit(safeLimit)
    .populate(
      'user',
      'name email'
    );

  return res.json({
    success: true,

    total,

    page: safePage,

    pages: Math.ceil(total / safeLimit),

    orders: orders.map((order) =>
      normalizeOrderForResponse(req, order)
    ),
  });
};


/* =========================================================
   ADMIN - UPDATE ORDER STATUS
   PUT /api/admin/orders/:id/status
========================================================= */

exports.updateOrderStatus = async (req, res) => {

  const {
    status,
    trackingNumber,
    paymentStatus,
  } = req.body || {};


  /* =========================
     VALIDATE REQUEST
  ========================= */

  if (paymentStatus !== undefined && !['pending', 'paid', 'failed'].includes(paymentStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid payment status' });
  }
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order status',
    });
  }

  if (
    !mongoose.isObjectIdOrHexString(req.params.id)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order ID',
    });
  }

  if (
    trackingNumber !== undefined &&
    (
      typeof trackingNumber !== 'string' ||
      trackingNumber.length > 150
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid tracking number',
    });
  }


  /* =========================
     START DATABASE SESSION
  ========================= */

  const session = await mongoose.startSession();

  let updatedOrder = null;

  try {

    await session.withTransaction(async () => {

      const order = await Order.findById(
        req.params.id
      ).session(session);

      if (!order) {
        throw inventoryError(
          'Order not found',
          404,
          'ORDER_NOT_FOUND'
        );
      }

      const currentStatus = order.orderStatus;
      if (paymentStatus !== undefined && (order.paymentMethod !== 'COD' || status === 'cancelled' || (paymentStatus === 'paid' && status !== 'delivered') || (order.paymentStatus === 'paid' && paymentStatus !== 'paid'))) {
        throw inventoryError('Payment update not allowed for this order', 409, 'INVALID_PAYMENT_TRANSITION');
      }
      if (status === 'cancelled' && order.paymentStatus === 'paid') {
        throw inventoryError('Paid orders require refund review before cancellation', 409, 'PAYMENT_REVIEW_REQUIRED');
      }
      if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;


      /* =========================
         PREVENT INVALID STATUS
         TRANSITIONS
      ========================= */

      if (
        currentStatus === 'cancelled' &&
        status !== 'cancelled'
      ) {
        throw inventoryError(
          'Cancelled orders cannot be reopened',
          409,
          'INVALID_ORDER_TRANSITION'
        );
      }

      if (
        currentStatus === 'delivered' &&
        status !== 'delivered'
      ) {
        throw inventoryError(
          'Delivered orders cannot be reopened or cancelled',
          409,
          'INVALID_ORDER_TRANSITION'
        );
      }

      if (
        currentStatus !== status &&
        !ORDER_TRANSITIONS[currentStatus]?.includes(status)
      ) {
        throw inventoryError(
          `Cannot change order status from ${currentStatus} to ${status}`,
          409,
          'INVALID_ORDER_TRANSITION'
        );
      }


      /* =========================
         RESTORE CANCELLED ORDER
         INVENTORY

         Old orders without inventory deduction
         must not increase product stock.
      ========================= */

      if (
        status === 'cancelled' &&
        order.inventoryDeducted === true &&
        order.inventoryRestored !== true
      ) {

        await restoreInventory(
          order.items,
          session
        );

        order.inventoryRestored = true;

        order.inventoryRestoredAt =
          new Date();
      }


      /* =========================
         UPDATE ORDER STATUS
      ========================= */

      order.orderStatus = status;


      /* =========================
         UPDATE TRACKING NUMBER
      ========================= */

      if (trackingNumber !== undefined) {
        order.trackingNumber =
          trackingNumber.trim();
      }


      /* =========================
         DELIVERY TIMESTAMP
      ========================= */

      if (
        status === 'delivered' &&
        !order.deliveredAt
      ) {
        order.deliveredAt = new Date();
      }


      /* =========================
         SAVE ORDER
      ========================= */

      await order.save({
        session,
      });

      updatedOrder = order;

    }, {
      readPreference: 'primary',
      readConcern: {
        level: 'snapshot',
      },
      writeConcern: {
        w: 'majority',
      },
    });


    /* =========================
       SUCCESS RESPONSE
    ========================= */

    return res.json({
      success: true,

      order: normalizeOrderForResponse(
        req,
        updatedOrder
      ),
    });

  } catch (error) {

    if (error.isInventoryError) {
      return sendInventoryError(res, error);
    }

    throw error;

  } finally {

    await session.endSession();
  }
};


/* =========================================================
   ADMIN DASHBOARD
   GET /api/admin/dashboard
========================================================= */

exports.getDashboard = async (req, res) => {

  const [
    totalOrders,
    totalRevenue,
    recentOrders,
    totalUsers,
    totalProducts,
    totalContacts,
    totalCustomRequests,
    totalSubscribers,
    orderStatusRows,
    inventoryRows,
  ] = await Promise.all([

    Order.countDocuments(),

    // Collected revenue: paid, non-cancelled orders only
    Order.aggregate([
      {
        $match: {
          orderStatus: {
            $ne: 'cancelled',
          },
          paymentStatus: 'paid',
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: '$totalPrice',
          },
        },
      },
    ]),

    Order.find()
      .sort({
        createdAt: -1,
      })
      .limit(6)
      .populate(
        'user',
        'name email'
      ),

    User.countDocuments(),

    Product.countDocuments(),

    ContactInquiry.countDocuments(),

    CustomRequest.countDocuments(),

    NewsletterSubscriber.countDocuments({
      isActive: true,
    }),

    Order.aggregate([
      {
        $group: {
          _id: '$orderStatus',
          count: {
            $sum: 1,
          },
        },
      },
    ]),

    // New inventory statistics
    Product.aggregate([
      {
        $group: {
          _id: null,

          totalStock: {
            $sum: '$stockQuantity',
          },

          inStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$inStock', true] },
                    { $gt: ['$stockQuantity', 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },

          outOfStockProducts: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $ne: ['$inStock', true] },
                    { $lte: ['$stockQuantity', 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },

          lowStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$inStock', true] },
                    { $gt: ['$stockQuantity', 0] },
                    { $lte: ['$stockQuantity', 3] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),

  ]);


  /* =========================
     ORDER STATUS STATISTICS
  ========================= */

  const orderStatusCounts =
    orderStatusRows.reduce((acc, row) => {

      acc[row._id] = row.count;

      return acc;

    }, {});


  /* =========================
     INVENTORY STATISTICS
  ========================= */

  const inventory = inventoryRows[0] || {
    totalStock: 0,
    inStockProducts: 0,
    outOfStockProducts: 0,
    lowStockProducts: 0,
  };


  /* =========================
     DASHBOARD RESPONSE
  ========================= */

  return res.json({
    success: true,

    stats: {
      totalOrders,

      totalRevenue:
        totalRevenue[0]?.total || 0,

      totalUsers,

      totalProducts,

      totalContacts,

      totalCustomRequests,

      totalSubscribers,

      orderStatusCounts,

      totalStock:
        inventory.totalStock || 0,

      inStockProducts:
        inventory.inStockProducts || 0,

      outOfStockProducts:
        inventory.outOfStockProducts || 0,

      lowStockProducts:
        inventory.lowStockProducts || 0,
    },

    recentOrders: recentOrders.map((order) =>
      normalizeOrderForResponse(req, order)
    ),
  });
};
exports.getShippingConfig = (req, res) => {
  const freeShippingThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD || 999);
  const standardShippingFee = Number(process.env.STANDARD_SHIPPING_FEE || 79);
  if (![freeShippingThreshold, standardShippingFee].every(v => Number.isFinite(v) && v >= 0)) {
    return res.status(503).json({ success: false, message: 'Shipping configuration unavailable' });
  }
  res.set('Cache-Control', 'no-store');
  return res.json({ success: true, freeShippingThreshold, standardShippingFee });
};
