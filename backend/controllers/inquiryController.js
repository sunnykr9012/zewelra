const ContactInquiry = require('../models/ContactInquiry');
const CustomRequest = require('../models/CustomRequest');

const clean = (value) => String(value ?? '').trim();
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const pageArgs = (req) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  return { page, limit };
};

exports.createContact = async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const phone = clean(req.body.phone);
  const subject = clean(req.body.subject);
  const message = clean(req.body.message);

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, message: 'Name, email, subject and message are required' });
  }
  if (!emailOk(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
  }

  const inquiry = await ContactInquiry.create({ name, email, phone, subject, message });
  return res.status(201).json({
    success: true,
    message: 'Thank you! Your message has been received.',
    inquiry: { _id: inquiry._id, status: inquiry.status, createdAt: inquiry.createdAt },
  });
};

exports.createCustomRequest = async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const phone = clean(req.body.phone);
  const jewelleryType = clean(req.body.jewelleryType || req.body.type);
  const description = clean(req.body.description);

  if (!name || !email || !phone || !jewelleryType || !description) {
    return res.status(400).json({ success: false, message: 'Please complete all required fields' });
  }
  if (!emailOk(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
  }

  const request = await CustomRequest.create({ name, email, phone, jewelleryType, description });
  return res.status(201).json({
    success: true,
    message: 'Your custom jewellery request has been received.',
    request: { _id: request._id, status: request.status, createdAt: request.createdAt },
  });
};

exports.getContacts = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const status = clean(req.query.status);
  const query = status ? { status } : {};
  const [total, inquiries] = await Promise.all([
    ContactInquiry.countDocuments(query),
    ContactInquiry.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
  ]);
  return res.json({ success: true, total, page, inquiries });
};

exports.getCustomRequests = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const status = clean(req.query.status);
  const query = status ? { status } : {};
  const [total, requests] = await Promise.all([
    CustomRequest.countDocuments(query),
    CustomRequest.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
  ]);
  return res.json({ success: true, total, page, requests });
};

exports.updateContact = async (req, res) => {
  const allowed = ['new', 'in_progress', 'resolved', 'closed'];
  const status = clean(req.body.status);
  if (status && !allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid contact status' });
  }

  const update = {};
  if (status) update.status = status;
  if (req.body.adminNote !== undefined) update.adminNote = clean(req.body.adminNote);

  const inquiry = await ContactInquiry.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!inquiry) return res.status(404).json({ success: false, message: 'Contact inquiry not found' });
  return res.json({ success: true, inquiry });
};

exports.updateCustomRequest = async (req, res) => {
  const allowed = ['new', 'contacted', 'quoted', 'confirmed', 'completed', 'closed'];
  const status = clean(req.body.status);
  if (status && !allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid custom request status' });
  }

  const update = {};
  if (status) update.status = status;
  if (req.body.adminNote !== undefined) update.adminNote = clean(req.body.adminNote);

  const request = await CustomRequest.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!request) return res.status(404).json({ success: false, message: 'Custom request not found' });
  return res.json({ success: true, request });
};
