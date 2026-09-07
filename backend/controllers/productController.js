const Product = require('../models/Product');
const { processImage } = require('../middleware/upload');
const path = require('path');
const fs = require('fs');
const { normalizeProduct } = require('../utils/publicUrl');

// @GET /api/products
exports.getProducts = async (req, res) => {
  const { category, sort, min, max, search, featured, occasion, forWhom, page = 1, limit = 12 } = req.query;

  const query = {};
  if (category) query.category = category;
  if (featured === 'true') query.featured = true;
  if (occasion) query.occasion = { $in: [occasion] };
  if (forWhom) query.forWhom = { $in: [forWhom] };
  if (search) query.name = { $regex: search, $options: 'i' };
  if (min || max) query.price = {};
  if (min) query.price.$gte = Number(min);
  if (max) query.price.$lte = Number(max);

  let sortObj = { createdAt: -1 };
  if (sort === 'price_low') sortObj = { price: 1 };
  else if (sort === 'price_high') sortObj = { price: -1 };
  else if (sort === 'rating') sortObj = { rating: -1 };

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Product.countDocuments(query);
  const products = await Product.find(query)
    .sort(sortObj)
    .skip(skip)
    .limit(Number(limit))
    .select('-reviews'); // Don't send reviews in list view

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    products: products.map((product) => normalizeProduct(req, product)),
  });
};

// @GET /api/products/:slug
exports.getProduct = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate('reviews.user', 'name');
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product: normalizeProduct(req, product) });
};

// @GET /api/products/featured
exports.getFeatured = async (req, res) => {
  const products = await Product.find({ featured: true }).limit(8).select('-reviews');
  res.json({ success: true, products: products.map((product) => normalizeProduct(req, product)) });
};

// @POST /api/admin/products (Admin)
exports.createProduct = async (req, res) => {
  const data = JSON.parse(req.body.data || '{}');
  const images = [];

  // Process all uploaded images - convert to WebP + create placeholders
  if (req.files?.length > 0) {
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const filename = `product_${Date.now()}_${i}`;
      const imageData = await processImage(file.buffer, 'products', filename);
      images.push(imageData);
    }
  }

  const product = await Product.create({ ...data, images });
  res.status(201).json({ success: true, product: normalizeProduct(req, product) });
};

// @PUT /api/admin/products/:id (Admin)
exports.updateProduct = async (req, res) => {
  const data = JSON.parse(req.body.data || '{}');

  // Process new images if any
  if (req.files?.length > 0) {
    data.images = [];
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const filename = `product_${Date.now()}_${i}`;
      const imageData = await processImage(file.buffer, 'products', filename);
      data.images.push(imageData);
    }
  }

  const product = await Product.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product: normalizeProduct(req, product) });
};

// @DELETE /api/admin/products/:id (Admin)
exports.deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Not found' });

  // Delete image files
  product.images.forEach(img => {
    const fullPath = path.join(__dirname, '..', img.full);
    const thumbPath = path.join(__dirname, '..', img.thumb);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
  });

  await product.deleteOne();
  res.json({ success: true, message: 'Product deleted' });
};

// @POST /api/products/:id/review
exports.addReview = async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Not found' });

  const alreadyReviewed = product.reviews.find(r => r.user?.toString() === req.user._id.toString());
  if (alreadyReviewed) return res.status(400).json({ success: false, message: 'Already reviewed' });

  product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment });
  product.numReviews = product.reviews.length;
  product.rating = product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length;
  await product.save();

  res.status(201).json({ success: true, message: 'Review added' });
};

// @GET /api/products/categories
exports.getCategories = async (req, res) => {
  const cats = await Product.distinct('category');
  res.json({ success: true, categories: cats });
};
