const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const ContactInquiry = require('../models/ContactInquiry');
const CustomRequest = require('../models/CustomRequest');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { publicAssetUrl } = require('../utils/publicUrl');


const normalizeOrderForResponse = (req, order) => {
  if (!order) return order;
  const obj = typeof order.toObject === 'function' ? order.toObject() : { ...order };
  obj.items = (obj.items || []).map((item) => ({
    ...item,
    image: publicAssetUrl(req, item.image || ''),
  }));
  return obj;
};

const normalizeQty = (qty) => {
  const value = Number(qty);
  if (!Number.isInteger(value) || value < 1 || value > 20) return null;
  return value;
};

// @POST /api/orders
exports.createOrder = async (req, res) => {
  const { items, shippingAddress, paymentMethod } = req.body;

  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ success: false, message: 'Your cart is empty' });
  }

  if (!shippingAddress?.name || !shippingAddress?.phone || !shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.state || !shippingAddress?.pincode) {
    return res.status(400).json({ success: false, message: 'Complete shipping address is required' });
  }

  let itemsPrice = 0;
  const orderItems = [];

  for (const item of items) {
    const qty = normalizeQty(item.qty);
    if (!qty) {
      return res.status(400).json({ success: false, message: 'Invalid product quantity' });
    }

    let product = null;

    if (item.productId && mongoose.isValidObjectId(item.productId)) {
      product = await Product.findById(item.productId);
    }

    // Frontend fallback products use IDs like "demo-2".
    // Resolve those safely by slug/SKU instead of trying to cast them to ObjectId.
    if (!product && item.slug) {
      product = await Product.findOne({ slug: String(item.slug).trim() });
    }

    if (!product && item.sku) {
      product = await Product.findOne({ sku: String(item.sku).trim() });
    }

    if (!product && /^demo-\d+$/.test(String(item.productId || ''))) {
      const number = Number(String(item.productId).split('-')[1]);
      const sku = `ZW-${String(number).padStart(3, '0')}`;
      product = await Product.findOne({ sku });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found: ${item.productId || item.slug || item.sku || 'unknown'}`,
      });
    }

    if (!product.inStock) {
      return res.status(400).json({ success: false, message: `${product.name} is out of stock` });
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      image: publicAssetUrl(req, product.images[0]?.thumb || product.images[0]?.full || ''),
      price: product.price,
      qty,
      selectedPurity: item.selectedPurity || '',
      selectedSize: item.selectedSize || '',
    });

    itemsPrice += Number(product.price) * qty;
  }

  const freeShippingThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD || 999);
  const standardShippingFee = Number(process.env.STANDARD_SHIPPING_FEE || 79);
  const shippingPrice = itemsPrice >= freeShippingThreshold ? 0 : standardShippingFee;
  const totalPrice = itemsPrice + shippingPrice;

  const order = await Order.create({
    user: req.user._id,
    guestEmail: req.user.email,
    items: orderItems,
    shippingAddress,
    paymentMethod: paymentMethod || 'COD',
    itemsPrice,
    shippingPrice,
    totalPrice,
  });

  return res.status(201).json({ success: true, order: normalizeOrderForResponse(req, order) });
};

// @GET /api/orders/my
exports.getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('items.product', 'name images slug category');

  return res.json({ success: true, orders: orders.map((order) => normalizeOrderForResponse(req, order)) });
};

// @GET /api/orders/:id
exports.getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('items.product', 'name images slug category');

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  if (order.user?.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized' });
  }

  return res.json({ success: true, order: normalizeOrderForResponse(req, order) });
};

// @POST /api/orders/track
exports.trackOrder = async (req, res) => {
  const orderNumber = String(req.body.orderNumber || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();

  if (!orderNumber || !email) {
    return res.status(400).json({ success: false, message: 'Order number and email are required' });
  }

  const order = await Order.findOne({ orderNumber }).populate('user', 'email');
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  const orderEmail = String(order.user?.email || order.guestEmail || '').trim().toLowerCase();
  if (!orderEmail || orderEmail !== email) {
    return res.status(404).json({ success: false, message: 'Order not found for this email' });
  }

  return res.json({
    success: true,
    order: {
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      trackingNumber: order.trackingNumber || '',
      totalPrice: order.totalPrice,
      createdAt: order.createdAt,
      deliveredAt: order.deliveredAt || null,
    },
  });
};

// @GET /api/admin/orders
exports.getAllOrders = async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = status ? { orderStatus: status } : {};
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);

  const total = await Order.countDocuments(query);
  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .skip((safePage - 1) * safeLimit)
    .limit(safeLimit)
    .populate('user', 'name email');

  return res.json({ success: true, total, page: safePage, orders: orders.map((order) => normalizeOrderForResponse(req, order)) });
};

// @PUT /api/admin/orders/:id/status
exports.updateOrderStatus = async (req, res) => {
  const { status, trackingNumber } = req.body;
  const allowed = ['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid order status' });
  }

  const update = {
    orderStatus: status,
    ...(trackingNumber !== undefined ? { trackingNumber } : {}),
    ...(status === 'delivered' ? { deliveredAt: new Date() } : {}),
  };

  const order = await Order.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  return res.json({ success: true, order: normalizeOrderForResponse(req, order) });
};

// @GET /api/admin/dashboard
exports.getDashboard = async (req, res) => {
  const [
    totalOrders, totalRevenue, recentOrders, totalUsers, totalProducts,
    totalContacts, totalCustomRequests, totalSubscribers, orderStatusRows
  ] = await Promise.all([
    Order.countDocuments(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'cancelled' } } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
    User.countDocuments(),
    Product.countDocuments(),
    ContactInquiry.countDocuments(),
    CustomRequest.countDocuments(),
    NewsletterSubscriber.countDocuments({ isActive: true }),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
  ]);

  const orderStatusCounts = orderStatusRows.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  return res.json({
    success: true,
    stats: {
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalUsers,
      totalProducts,
      totalContacts,
      totalCustomRequests,
      totalSubscribers,
      orderStatusCounts,
    },
    recentOrders: recentOrders.map((order) => normalizeOrderForResponse(req, order)),
  });
};
