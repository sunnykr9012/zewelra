const mongoose = require('mongoose');

const customRequestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  jewelleryType: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  status: {
    type: String,
    enum: ['new', 'contacted', 'quoted', 'confirmed', 'completed', 'closed'],
    default: 'new',
    index: true,
  },
  adminNote: { type: String, trim: true, maxlength: 1500, default: '' },
}, { timestamps: true });

customRequestSchema.index({ createdAt: -1 });
customRequestSchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.model('CustomRequest', customRequestSchema);
