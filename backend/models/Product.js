
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  name: String,
  rating: {
    type: Number,
    min: 1,
    max: 5,
  },
  comment: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const imageSchema = new mongoose.Schema({
  full: String,
  thumb: String,
  placeholder: String,
});

const productSchema = new mongoose.Schema({
  sku: {
    type: String,
    trim: true,
    index: true,
  },

  name: {
    type: String,
    required: true,
    trim: true,
  },

  slug: {
    type: String,
    unique: true,
  },

  description: {
    type: String,
    required: true,
  },

  price: {
    type: Number,
    required: true,
    min: 0,
  },

  originalPrice: {
    type: Number,
    required: true,
    min: 0,
  },

  discount: {
    type: Number,
    default: 0,
  },

  category: {
    type: String,
    required: true,
    enum: [
      'earrings',
      'jhumkas',
      'necklace-sets',
      'jewellery-sets',
      'pendants',
    ],
  },

  subcategory: String,

  images: [imageSchema],

  color: {
    type: String,
    default: 'As shown',
  },

  finish: {
    type: String,
    default: 'Premium fashion finish',
  },

  style: {
    type: String,
    default: 'Contemporary',
  },

  badge: {
    type: String,
    enum: [
      'Bestseller',
      'New',
      'Hot',
      'Premium',
      'Sale',
      '',
    ],
  },

  occasion: [String],

  forWhom: [String],

  // Manual product availability control
  inStock: {
    type: Boolean,
    default: true,
  },

  // Inventory quantity validation
  stockQuantity: {
    type: Number,
    required: true,
    default: 10,
    min: [0, 'Stock quantity cannot be negative'],
    validate: {
      validator: Number.isSafeInteger,
      message: 'Stock quantity must be a valid whole number',
    },
  },

  featured: {
    type: Boolean,
    default: false,
  },

  reviews: [reviewSchema],

  numReviews: {
    type: Number,
    default: 0,
  },

  rating: {
    type: Number,
    default: 0,
  },

}, {
  timestamps: true,
});

// Generate slug and calculate discount
productSchema.pre('save', function (next) {

  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  if (
    this.originalPrice > 0 &&
    this.originalPrice > this.price
  ) {
    this.discount = Math.round(
      ((this.originalPrice - this.price) /
        this.originalPrice) * 100
    );
  } else {
    this.discount = 0;
  }

  next();
});

module.exports = mongoose.model(
  'Product',
  productSchema
);
