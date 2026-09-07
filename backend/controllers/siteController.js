const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const Product = require('../models/Product');
const Order = require('../models/Order');

exports.subscribe = async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email }, { $set: { isActive: true } }, { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ success: true, message: 'Welcome to the Zewelra family!', subscriber: { email: subscriber.email } });
  } catch (error) { next(error); }
};

exports.getStats = async (req, res, next) => {
  try {
    const [designs, customerIds, ratingRows] = await Promise.all([
      Product.countDocuments({}),
      Order.distinct('user', { orderStatus: { $ne: 'cancelled' }, user: { $ne: null } }),
      Product.aggregate([
        { $match: { numReviews: { $gt: 0 } } },
        { $group: { _id: null, weighted: { $sum: { $multiply: ['$rating', '$numReviews'] } }, reviews: { $sum: '$numReviews' } } }
      ])
    ]);
    const row = ratingRows[0];
    const rating = row?.reviews ? Number((row.weighted / row.reviews).toFixed(1)) : 0;
    res.json({ success: true, stats: { uniqueDesigns: designs, happyCustomers: customerIds.length, customerRating: rating, support: '24×7' } });
  } catch (error) { next(error); }
};
