
const mongoose = require('mongoose');
const crypto = require('crypto');

const Product = require('../models/Product');
const Order = require('../models/Order');

const {
  processImage,
  deleteStoredImage,
} = require('../middleware/upload');

const {
  normalizeProduct,
} = require('../utils/publicUrl');


/* =========================================================
   CONFIGURATION
========================================================= */

const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;

const ALLOWED_CATEGORIES = [
  'earrings',
  'jhumkas',
  'necklace-sets',
  'jewellery-sets',
  'pendants',
];

const EDITABLE_FIELDS = [
  'sku',
  'name',
  'description',
  'price',
  'originalPrice',
  'category',
  'subcategory',
  'color',
  'finish',
  'style',
  'badge',
  'occasion',
  'forWhom',
  'inStock',
  'stockQuantity',
  'featured',
];


/* =========================================================
   HELPER FUNCTIONS
========================================================= */

const createError = (
  message,
  statusCode = 400
) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};


const escapeRegex = (value) => {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  );
};


const safeInteger = (
  value,
  fallback,
  min,
  max
) => {
  const number = Number(value);

  if (!Number.isSafeInteger(number)) {
    return fallback;
  }

  return Math.min(
    Math.max(number, min),
    max
  );
};


const isValidStock = (value) => {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
};


const productResponse = (req, product) => {

  const result = normalizeProduct(
    req,
    product
  );

  const stockQuantity =
    Number(result.stockQuantity);

  // Preserve manual availability separately
  const manualInStock =
    result.inStock === true;

  const available =
    manualInStock &&
    Number.isSafeInteger(stockQuantity) &&
    stockQuantity > 0;

  return {
    ...result,

    manualInStock,

    inStock: available,

    availableQuantity:
      available ? stockQuantity : 0,

    stockStatus:
      !available
        ? 'out_of_stock'
        : stockQuantity <= 3
          ? 'low_stock'
          : 'in_stock',
  };
};


/* =========================================================
   VALIDATE ADMIN PRODUCT DATA
========================================================= */

const parseProductData = (req) => {

  let raw;

  try {
    raw = JSON.parse(
      req.body?.data || '{}'
    );
  } catch {
    throw createError(
      'Invalid product data'
    );
  }

  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw)
  ) {
    throw createError(
      'Invalid product data'
    );
  }

  const data = {};

  for (const field of EDITABLE_FIELDS) {
    if (
      Object.prototype.hasOwnProperty.call(
        raw,
        field
      )
    ) {
      data[field] = raw[field];
    }
  }

  // Validate stock quantity
  if (
    data.stockQuantity !== undefined &&
    !isValidStock(data.stockQuantity)
  ) {
    throw createError(
      'Stock quantity must be a non-negative whole number'
    );
  }

  // Validate prices
  for (const field of [
    'price',
    'originalPrice',
  ]) {
    if (
      data[field] !== undefined &&
      (
        typeof data[field] !== 'number' ||
        !Number.isFinite(data[field]) ||
        data[field] < 0
      )
    ) {
      throw createError(
        `Invalid ${field}`
      );
    }
  }

  // Validate category
  if (
    data.category !== undefined &&
    !ALLOWED_CATEGORIES.includes(
      data.category
    )
  ) {
    throw createError(
      'Invalid product category'
    );
  }

  // Validate boolean fields
  for (const field of [
    'inStock',
    'featured',
  ]) {
    if (
      data[field] !== undefined &&
      typeof data[field] !== 'boolean'
    ) {
      throw createError(
        `Invalid ${field} value`
      );
    }
  }

  // Validate required text fields
  for (const field of [
    'name',
    'description',
  ]) {
    if (data[field] !== undefined) {
      if (
        typeof data[field] !== 'string' ||
        !data[field].trim()
      ) {
        throw createError(
          `${field} cannot be empty`
        );
      }

      data[field] = data[field].trim();
    }
  }

  return {
    data,
    expectedStockQuantity:
      raw.expectedStockQuantity,
    expectedManualInStock:
      raw.expectedManualInStock,
  };
};


/* =========================================================
   IMAGE PROCESSING
========================================================= */

const processProductImages = async (
  files,
  images
) => {

  if (!files?.length) return;

  for (const file of files) {

    const filename =
      `product_${crypto.randomUUID()}`;

    const imageData = await processImage(
      file.buffer,
      'products',
      filename
    );

    images.push(imageData);
  }
};


const cleanupImages = async (images) => {

  const tasks = images.flatMap((image) => [
    deleteStoredImage(image.full),
    deleteStoredImage(image.thumb),
  ]);

  await Promise.allSettled(tasks);
};


/* =========================================================
   GET ALL PRODUCTS
   GET /api/products
========================================================= */

exports.getProducts = async (req, res) => {

  const {
    category,
    sort,
    min,
    max,
    search,
    featured,
    occasion,
    forWhom,
    page = 1,
    limit = 12,
  } = req.query;

  const query = {};


  /* =========================
     CATEGORY FILTER
  ========================= */

  if (category) {
    if (
      !ALLOWED_CATEGORIES.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product category',
      });
    }

    query.category = category;
  }


  /* =========================
     OTHER FILTERS
  ========================= */

  if (featured === 'true') {
    query.featured = true;
  }

  if (typeof occasion === 'string' && occasion) {
    query.occasion = {
      $in: [occasion],
    };
  }

  if (typeof forWhom === 'string' && forWhom) {
    query.forWhom = {
      $in: [forWhom],
    };
  }


  /* =========================
     SAFE PRODUCT SEARCH
  ========================= */

  if (search !== undefined && search !== '') {

    if (
      typeof search !== 'string' ||
      search.length > MAX_SEARCH_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid search query',
      });
    }

    const searchText = search.trim();

    if (searchText) {

      const safeSearch =
        escapeRegex(searchText);

      query.$or = [
        {
          name: {
            $regex: safeSearch,
            $options: 'i',
          },
        },
        {
          sku: {
            $regex: safeSearch,
            $options: 'i',
          },
        },
      ];
    }
  }


  /* =========================
     PRICE FILTER
  ========================= */

  if (min !== undefined || max !== undefined) {

    const minPrice =
      min !== undefined
        ? Number(min)
        : null;

    const maxPrice =
      max !== undefined
        ? Number(max)
        : null;

    if (
      (
        minPrice !== null &&
        (
          typeof min !== 'string' ||
          !min.trim() ||
          !Number.isFinite(minPrice) ||
          minPrice < 0
        )
      ) ||
      (
        maxPrice !== null &&
        (
          typeof max !== 'string' ||
          !max.trim() ||
          !Number.isFinite(maxPrice) ||
          maxPrice < 0
        )
      ) ||
      (
        minPrice !== null &&
        maxPrice !== null &&
        minPrice > maxPrice
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid price range',
      });
    }

    query.price = {};

    if (minPrice !== null) {
      query.price.$gte = minPrice;
    }

    if (maxPrice !== null) {
      query.price.$lte = maxPrice;
    }
  }


  /* =========================
     SORTING
  ========================= */

  let sortObj = {
    createdAt: -1,
    _id: -1,
  };

  if (sort === 'price_low') {
    sortObj = {
      price: 1,
      _id: 1,
    };
  } else if (sort === 'price_high') {
    sortObj = {
      price: -1,
      _id: -1,
    };
  } else if (sort === 'rating') {
    sortObj = {
      rating: -1,
      _id: -1,
    };
  }


  /* =========================
     SAFE PAGINATION
  ========================= */

  const safePage = safeInteger(
    page,
    1,
    1,
    10000
  );

  const safeLimit = safeInteger(
    limit,
    12,
    1,
    MAX_PAGE_SIZE
  );

  const skip =
    (safePage - 1) * safeLimit;


  /* =========================
     DATABASE QUERY
  ========================= */

  const [total, products] =
    await Promise.all([

      Product.countDocuments(query),

      Product.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(safeLimit)
        .select('-reviews'),

    ]);


  /* =========================
     RESPONSE
  ========================= */

  return res.json({
    success: true,

    total,

    page: safePage,

    limit: safeLimit,

    pages:
      Math.ceil(total / safeLimit),

    products: products.map((product) =>
      productResponse(req, product)
    ),
  });
};


/* =========================================================
   GET SINGLE PRODUCT
   GET /api/products/:slug
========================================================= */

exports.getProduct = async (req, res) => {

  const slug = String(
    req.params.slug || ''
  ).trim();

  if (!slug || slug.length > 300) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product slug',
    });
  }

  const product = await Product.findOne({
    slug,
  }).populate(
    'reviews.user',
    'name'
  );

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  return res.json({
    success: true,

    product: productResponse(
      req,
      product
    ),
  });
};


/* =========================================================
   GET FEATURED PRODUCTS
   GET /api/products/featured
========================================================= */

exports.getFeatured = async (req, res) => {

  const products = await Product.find({
    featured: true,
  })
    .limit(8)
    .select('-reviews');

  return res.json({
    success: true,

    products: products.map((product) =>
      productResponse(req, product)
    ),
  });
};


/* =========================================================
   ADMIN - CREATE PRODUCT
   POST /api/admin/products
========================================================= */

exports.createProduct = async (req, res) => {

  const { data } = parseProductData(req);

  const images = [];

  let product;

  try {

    // Validate before uploading images
    const draft = new Product(data);

    await draft.validate();

    await processProductImages(
      req.files,
      images
    );

    product = await Product.create({
      ...data,
      images,
    });

  } catch (error) {

    await cleanupImages(images);

    throw error;
  }

  return res.status(201).json({
    success: true,

    product: productResponse(
      req,
      product
    ),
  });
};


/* =========================================================
   ADMIN - UPDATE PRODUCT
   PUT /api/admin/products/:id

   Prevent stale admin stock updates.
========================================================= */

exports.updateProduct = async (req, res) => {

  if (
    !mongoose.isObjectIdOrHexString(
      req.params.id
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID',
    });
  }

  const {
    data,
    expectedStockQuantity,
    expectedManualInStock,
  } = parseProductData(req);

  const existing = await Product.findById(
    req.params.id
  );

  if (!existing) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }


  /* =========================
     PROTECT STOCK QUANTITY
  ========================= */

  if (data.stockQuantity !== undefined) {

    if (
      !isValidStock(expectedStockQuantity) ||
      expectedStockQuantity !==
        existing.stockQuantity
    ) {
      return res.status(409).json({
        success: false,

        code: 'STOCK_CHANGED',

        message:
          'Stock information has changed or is missing. Refresh the product and try again.',

        currentStockQuantity:
          existing.stockQuantity,
      });
    }
  }


  /* =========================
     PROTECT MANUAL AVAILABILITY
  ========================= */

  if (data.inStock !== undefined) {

    if (
      typeof expectedManualInStock !== 'boolean' ||
      expectedManualInStock !== existing.inStock
    ) {
      return res.status(409).json({
        success: false,

        code: 'AVAILABILITY_CHANGED',

        message:
          'Product availability has changed or is missing. Refresh the product and try again.',
      });
    }
  }


  /* =========================
     CONCURRENT UPDATE PROTECTION
  ========================= */

  const originalUpdatedAt =
    existing.updatedAt;

  const newImages = [];

  let updatedProduct;

  try {

    Object.assign(existing, data);

    await existing.validate();


    /* =========================
       PROCESS NEW IMAGES
    ========================= */

    if (req.files?.length) {

      await processProductImages(
        req.files,
        newImages
      );

      existing.images = newImages;
    }


    /* =========================
       PRESERVE SLUG AND DISCOUNT
    ========================= */

    if (
      existing.isModified('name') ||
      !existing.slug
    ) {
      existing.slug = existing.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }

    existing.discount =
      existing.originalPrice > 0 &&
      existing.originalPrice > existing.price
        ? Math.round(
            (
              (
                existing.originalPrice -
                existing.price
              ) /
              existing.originalPrice
            ) * 100
          )
        : 0;


    /* =========================
       BUILD SAFE UPDATE
    ========================= */

    const updateFields = {
      ...data,

      slug: existing.slug,

      discount: existing.discount,
    };

    if (newImages.length) {
      updateFields.images = newImages;
    }


    /* =========================
       ATOMIC CONDITIONAL UPDATE
    ========================= */

    const filter = {
      _id: existing._id,
      updatedAt: originalUpdatedAt,
    };

    if (data.stockQuantity !== undefined) {
      filter.stockQuantity =
        expectedStockQuantity;
    }

    if (data.inStock !== undefined) {
      filter.inStock =
        expectedManualInStock;
    }

    updatedProduct =
      await Product.findOneAndUpdate(
        filter,
        {
          $set: updateFields,
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!updatedProduct) {

      throw createError(
        'Product was updated by another request. Refresh the product and try again.',
        409
      );
    }

  } catch (error) {

    await cleanupImages(newImages);

    throw error;
  }


  /* =========================
     OLD IMAGE PROTECTION

     Keep previous images because existing
     customer orders may still reference them.
  ========================= */

  return res.json({
    success: true,

    product: productResponse(
      req,
      updatedProduct
    ),
  });
};


/* =========================================================
   ADMIN - DELETE PRODUCT
   DELETE /api/admin/products/:id
========================================================= */

exports.deleteProduct = async (req, res) => {

  if (
    !mongoose.isObjectIdOrHexString(
      req.params.id
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID',
    });
  }

  const session =
    await mongoose.startSession();

  let deletedProduct;

  try {

    await session.withTransaction(
      async () => {

        const product =
          await Product.findById(
            req.params.id
          ).session(session);

        if (!product) {
          throw createError(
            'Product not found',
            404
          );
        }


        /* =========================
           PROTECT ORDER HISTORY
        ========================= */

        const existingOrder =
          await Order.exists({
            'items.product': product._id,
          }).session(session);

        if (existingOrder) {

          throw createError(
            'This product has order history and cannot be deleted. Disable its availability instead.',
            409
          );
        }


        /* =========================
           DELETE PRODUCT
        ========================= */

        await product.deleteOne({
          session,
        });

        deletedProduct = product;

      },
      {
        readPreference: 'primary',

        readConcern: {
          level: 'snapshot',
        },

        writeConcern: {
          w: 'majority',
        },
      }
    );

  } finally {

    await session.endSession();
  }


  /* =========================
     DELETE PRODUCT IMAGES

     Only after database transaction succeeds.
  ========================= */

  await cleanupImages(
    deletedProduct?.images || []
  );

  return res.json({
    success: true,
    message: 'Product deleted',
  });
};


/* =========================================================
   ADD PRODUCT REVIEW
   POST /api/products/:id/review
========================================================= */

exports.addReview = async (req, res) => {

  if (
    !mongoose.isObjectIdOrHexString(
      req.params.id
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID',
    });
  }

  const {
    rating,
    comment,
  } = req.body || {};

  const numericRating = Number(rating);

  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    return res.status(400).json({
      success: false,
      message: 'Rating must be between 1 and 5',
    });
  }

  if (
    comment !== undefined &&
    (
      typeof comment !== 'string' ||
      comment.length > 2000
    )
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid review comment',
    });
  }

  const product = await Product.findById(
    req.params.id
  );

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found',
    });
  }

  const alreadyReviewed =
    product.reviews.some(
      (review) =>
        review.user?.toString() ===
        req.user._id.toString()
    );

  if (alreadyReviewed) {
    return res.status(400).json({
      success: false,
      message: 'Already reviewed',
    });
  }

  product.reviews.push({
    user: req.user._id,

    name: req.user.name,

    rating: numericRating,

    comment: String(
      comment || ''
    ).trim(),
  });

  product.numReviews =
    product.reviews.length;

  product.rating =
    product.reviews.reduce(
      (total, review) =>
        total + review.rating,
      0
    ) / product.reviews.length;

  await product.save();

  return res.status(201).json({
    success: true,
    message: 'Review added',
  });
};


/* =========================================================
   GET PRODUCT CATEGORIES
   GET /api/products/categories
========================================================= */

exports.getCategories = async (req, res) => {

  const categories =
    await Product.distinct('category');

  return res.json({
    success: true,

    categories,
  });
};
