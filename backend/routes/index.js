
const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const authController = require('../controllers/authController');
const orderController = require('../controllers/orderController');
const inquiryController = require('../controllers/inquiryController');
const siteController = require('../controllers/siteController');
const adminController = require('../controllers/adminController');

const {
  protect,
  adminOnly,
} = require('../middleware/auth');

const {
  upload,
  streamStoredImage,
} = require('../middleware/upload');

const {
  loginLimiter,
  registerLimiter,
  googleLimiter,
  contactLimiter,
  customRequestLimiter,
  newsletterLimiter,
  trackingLimiter,
} = require('../middleware/rateLimiter');

// ========================================
// AUTHENTICATION
// ========================================

router.post(
  '/auth/register',
  registerLimiter,
  authController.register
);

router.post(
  '/auth/login',
  loginLimiter,
  authController.login
);

router.post(
  '/auth/google',
  googleLimiter,
  authController.googleLogin
);

router.post(
  '/auth/logout',
  authController.logout
);

router.get(
  '/auth/me',
  protect,
  authController.getMe
);

router.put(
  '/auth/profile',
  protect,
  authController.updateProfile
);

router.post(
  '/auth/wishlist/:productId',
  protect,
  authController.toggleWishlist
);

// ========================================
// PERSISTENT PRODUCT MEDIA
// ========================================

router.get(
  '/media/:id',
  streamStoredImage
);

// ========================================
// PRODUCTS
// ========================================

router.get(
  '/products',
  productController.getProducts
);

router.get(
  '/products/featured',
  productController.getFeatured
);

router.get(
  '/products/categories',
  productController.getCategories
);

router.get(
  '/products/:slug',
  productController.getProduct
);

router.post(
  '/products/:id/review',
  protect,
  productController.addReview
);

// ========================================
// NEWSLETTER & HOMEPAGE STATS
// ========================================

router.post(
  '/newsletter/subscribe',
  newsletterLimiter,
  siteController.subscribe
);

router.get(
  '/site/stats',
  siteController.getStats
);

// ========================================
// CONTACT & CUSTOM JEWELLERY
// ========================================

router.post(
  '/contact',
  contactLimiter,
  inquiryController.createContact
);

router.post(
  '/custom-requests',
  customRequestLimiter,
  inquiryController.createCustomRequest
);

// ========================================
// PUBLIC ORDER TRACKING
// ========================================

router.post(
  '/orders/track',
  trackingLimiter,
  orderController.trackOrder
);

// ========================================
// CUSTOMER ORDERS
// ========================================

router.post(
  '/orders',
  protect,
  orderController.createOrder
);

router.get(
  '/orders/my',
  protect,
  orderController.getMyOrders
);

router.get(
  '/orders/:id',
  protect,
  orderController.getOrder
);

// ========================================
// ADMIN DASHBOARD & ORDERS
// ========================================

router.get(
  '/admin/dashboard',
  protect,
  adminOnly,
  orderController.getDashboard
);

router.get(
  '/admin/orders',
  protect,
  adminOnly,
  orderController.getAllOrders
);

router.put(
  '/admin/orders/:id/status',
  protect,
  adminOnly,
  orderController.updateOrderStatus
);

// ========================================
// ADMIN PRODUCT MANAGEMENT
// ========================================

router.post(
  '/admin/products',
  protect,
  adminOnly,
  upload.array('images', 5),
  productController.createProduct
);

router.put(
  '/admin/products/:id',
  protect,
  adminOnly,
  upload.array('images', 5),
  productController.updateProduct
);

router.delete(
  '/admin/products/:id',
  protect,
  adminOnly,
  productController.deleteProduct
);

// ========================================
// ADMIN CONTACT MANAGEMENT
// ========================================

router.get(
  '/admin/contacts',
  protect,
  adminOnly,
  inquiryController.getContacts
);

router.patch(
  '/admin/contacts/:id',
  protect,
  adminOnly,
  inquiryController.updateContact
);

// ========================================
// ADMIN CUSTOM REQUEST MANAGEMENT
// ========================================

router.get(
  '/admin/custom-requests',
  protect,
  adminOnly,
  inquiryController.getCustomRequests
);

router.patch(
  '/admin/custom-requests/:id',
  protect,
  adminOnly,
  inquiryController.updateCustomRequest
);

// ========================================
// ADMIN USER MANAGEMENT
// ========================================

router.get(
  '/admin/users',
  protect,
  adminOnly,
  adminController.getUsers
);

router.patch(
  '/admin/users/:id/role',
  protect,
  adminOnly,
  adminController.updateUserRole
);

// ========================================
// ADMIN NEWSLETTER MANAGEMENT
// ========================================

router.get(
  '/admin/newsletter',
  protect,
  adminOnly,
  adminController.getNewsletterSubscribers
);

router.patch(
  '/admin/newsletter/:id',
  protect,
  adminOnly,
  adminController.updateNewsletterSubscriber
);

module.exports = router;
