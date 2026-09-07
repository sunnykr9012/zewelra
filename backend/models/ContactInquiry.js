const mongoose = require('mongoose');

const contactInquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  status: {
    type: String,
    enum: ['new', 'in_progress', 'resolved', 'closed'],
    default: 'new',
    index: true,
  },
  adminNote: { type: String, trim: true, maxlength: 1500, default: '' },
}, { timestamps: true });

contactInquirySchema.index({ createdAt: -1 });
contactInquirySchema.index({ email: 1, createdAt: -1 });

module.exports = mongoose.model('ContactInquiry', contactInquirySchema);
