const User = require('../models/User');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');

const pageArgs = (req) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  return { page, limit };
};

const clean = (value) => String(value ?? '').trim();

exports.getUsers = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const search = clean(req.query.search);
  const role = clean(req.query.role);

  const query = {};
  if (role && ['customer', 'admin'].includes(role)) query.role = role;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('name email phone role provider addresses wishlist createdAt updatedAt'),
  ]);

  return res.json({ success: true, total, page, users });
};

exports.updateUserRole = async (req, res) => {
  const role = clean(req.body.role);
  if (!['customer', 'admin'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid user role' });
  }

  if (String(req.params.id) === String(req.user._id) && role !== 'admin') {
    return res.status(400).json({ success: false, message: 'You cannot remove your own admin access' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('name email phone role provider createdAt');

  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  return res.json({ success: true, user });
};

exports.getNewsletterSubscribers = async (req, res) => {
  const { page, limit } = pageArgs(req);
  const search = clean(req.query.search);
  const active = clean(req.query.active);

  const query = {};
  if (search) query.email = { $regex: search, $options: 'i' };
  if (active === 'true') query.isActive = true;
  if (active === 'false') query.isActive = false;

  const [total, subscribers] = await Promise.all([
    NewsletterSubscriber.countDocuments(query),
    NewsletterSubscriber.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  return res.json({ success: true, total, page, subscribers });
};

exports.updateNewsletterSubscriber = async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isActive must be true or false' });
  }

  const subscriber = await NewsletterSubscriber.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true, runValidators: true }
  );

  if (!subscriber) return res.status(404).json({ success: false, message: 'Subscriber not found' });
  return res.json({ success: true, subscriber });
};
