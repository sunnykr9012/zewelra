const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: String,
  image: String,
  price: Number,
  qty: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Order quantity must be a whole number',
    },
  },
  selectedPurity: {
    type: String,
    default: '',
  },
  selectedSize: {
    type: String,
    default: '',
  },
});

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  guestEmail: String,
  checkoutFingerprint: String,

  orderNumber: {
    type: String,
    unique: true,
  },

  items: [orderItemSchema],

  shippingAddress: {
    name: String,
    phone: String,
    line1: String,
    city: String,
    state: String,
    pincode: String,
  },

  itemsPrice: {
    type: Number,
    required: true,
  },

  shippingPrice: {
    type: Number,
    default: 0,
  },

  totalPrice: {
    type: Number,
    required: true,
  },

  paymentMethod: {
    type: String,
    default: 'COD',
  },

  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending',
  },

  orderStatus: {
    type: String,
    enum: [
      'confirmed',
      'processing',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
    ],
    default: 'confirmed',
  },

  // Inventory management
  inventoryDeducted: {
    type: Boolean,
    default: false,
  },

  inventoryDeductedAt: {
    type: Date,
    default: null,
  },

  inventoryRestored: {
    type: Boolean,
    default: false,
  },

  inventoryRestoredAt: {
    type: Date,
    default: null,
  },

  trackingNumber: String,

  deliveredAt: Date,

}, {
  timestamps: true,
});

// Auto-generate order number
orderSchema.pre('save', function (next) {
  if (!this.orderNumber) {
    this.orderNumber =
      'ZW' +
      Date.now() +
      Math.floor(Math.random() * 1000);
  }

  next();
});

module.exports = mongoose.model('Order', orderSchema);
