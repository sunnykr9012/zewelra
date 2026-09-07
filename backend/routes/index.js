const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const authController = require('../controllers/authController');
const orderController = require('../controllers/orderController');
const inquiryController = require('../controllers/inquiryController');
const siteController = require('../controllers/siteController');
const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// AUTH
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/google', authController.googleLogin);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', protect, authController.getMe);
router.put('/auth/profile', protect, authController.updateProfile);
router.post('/auth/wishlist/:productId', protect, authController.toggleWishlist);

// PRODUCTS
router.get('/products', productController.getProducts);
router.get('/products/featured', productController.getFeatured);
router.get('/products/categories', productController.getCategories);
router.get('/products/:slug', productController.getProduct);
router.post('/products/:id/review', protect, productController.addReview);

// NEWSLETTER + LIVE HOMEPAGE STATS
router.post('/newsletter/subscribe', siteController.subscribe);
router.get('/site/stats', siteController.getStats);

// CONTACT + CUSTOM JEWELLERY - public form submissions
router.post('/contact', inquiryController.createContact);
router.post('/custom-requests', inquiryController.createCustomRequest);

// ORDER TRACKING - public lookup by order number + account email
router.post('/orders/track', orderController.trackOrder);

// ORDERS
router.post('/orders', protect, orderController.createOrder);
router.get('/orders/my', protect, orderController.getMyOrders);
router.get('/orders/:id', protect, orderController.getOrder);

// ADMIN
router.get('/admin/dashboard', protect, adminOnly, orderController.getDashboard);
router.get('/admin/orders', protect, adminOnly, orderController.getAllOrders);
router.put('/admin/orders/:id/status', protect, adminOnly, orderController.updateOrderStatus);
router.post('/admin/products', protect, adminOnly, upload.array('images', 5), productController.createProduct);
router.put('/admin/products/:id', protect, adminOnly, upload.array('images', 5), productController.updateProduct);
router.delete('/admin/products/:id', protect, adminOnly, productController.deleteProduct);
router.get('/admin/contacts', protect, adminOnly, inquiryController.getContacts);
router.patch('/admin/contacts/:id', protect, adminOnly, inquiryController.updateContact);
router.get('/admin/custom-requests', protect, adminOnly, inquiryController.getCustomRequests);
router.patch('/admin/custom-requests/:id', protect, adminOnly, inquiryController.updateCustomRequest);
router.get('/admin/users', protect, adminOnly, adminController.getUsers);
router.patch('/admin/users/:id/role', protect, adminOnly, adminController.updateUserRole);
router.get('/admin/newsletter', protect, adminOnly, adminController.getNewsletterSubscribers);
router.patch('/admin/newsletter/:id', protect, adminOnly, adminController.updateNewsletterSubscriber);

// GOLD RATE - replace with live provider later
router.get('/gold-rate', (req, res) => {
  res.json({ success: true, gold24k: 7152, gold22k: 6556, silver: 85, updatedAt: new Date() });
});

module.exports = router;
