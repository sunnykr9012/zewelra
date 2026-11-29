const express = require('express');
const router = express.Router();
const asyncHandler = (handler) => {
  return (req, res, next) => {
    return Promise.resolve()
      .then(() => handler(req, res, next))
      .catch(next);
  };
};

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
  asyncHandler(authController.register)
);

router.post(
  '/auth/login',
  loginLimiter,
  asyncHandler(authController.login)
);

router.post(
  '/auth/google',
  googleLimiter,
  asyncHandler(authController.googleLogin)
);

router.post(
  '/auth/logout',
  asyncHandler(authController.logout)
);

router.get(
  '/auth/me',
  protect,
  asyncHandler(authController.getMe)
);

router.put(
  '/auth/profile',
  protect,
  asyncHandler(authController.updateProfile)
);

router.post(
  '/auth/wishlist/:productId',
  protect,
  asyncHandler(authController.toggleWishlist)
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
  asyncHandler(productController.getProducts)
);

router.get(
  '/products/featured',
  asyncHandler(productController.getFeatured)
);

router.get(
  '/products/categories',
  asyncHandler(productController.getCategories)
);

router.get(
  '/products/:slug',
  asyncHandler(productController.getProduct)
);

router.post(
  '/products/:id/review',
  protect,
  asyncHandler(productController.addReview)
);

// ========================================
// NEWSLETTER & HOMEPAGE STATS
// ========================================

router.post(
  '/newsletter/subscribe',
  newsletterLimiter,
  asyncHandler(siteController.subscribe)
);

router.get(
  '/site/stats',
  asyncHandler(siteController.getStats)
);

// ========================================
// CONTACT & CUSTOM JEWELLERY
// ========================================

router.post(
  '/contact',
  contactLimiter,
  asyncHandler(inquiryController.createContact)
);

router.post(
  '/custom-requests',
  customRequestLimiter,
  asyncHandler(inquiryController.createCustomRequest)
);

// ========================================
// PUBLIC ORDER TRACKING
// ========================================

router.post(
  '/orders/track',
  trackingLimiter,
  asyncHandler(orderController.trackOrder)
);

// ========================================
// CUSTOMER ORDERS
// ========================================

router.get('/commerce/shipping', asyncHandler(orderController.getShippingConfig));

router.post(
  '/orders',
  protect,
  asyncHandler(orderController.createOrder)
);

router.get(
  '/orders/my',
  protect,
  asyncHandler(orderController.getMyOrders)
);

router.get(
  '/orders/:id',
  protect,
  asyncHandler(orderController.getOrder)
);

// ========================================
// ADMIN DASHBOARD & ORDERS
// ========================================

router.get(
  '/admin/dashboard',
  protect,
  adminOnly,
  asyncHandler(orderController.getDashboard)
);

router.get(
  '/admin/orders',
  protect,
  adminOnly,
  asyncHandler(orderController.getAllOrders)
);

router.put(
  '/admin/orders/:id/status',
  protect,
  adminOnly,
  asyncHandler(orderController.updateOrderStatus)
);

// ========================================
// ADMIN PRODUCT MANAGEMENT
// ========================================

router.post(
  '/admin/products',
  protect,
  adminOnly,
  upload.array('images', 5),
  asyncHandler(productController.createProduct)
);

router.put(
  '/admin/products/:id',
  protect,
  adminOnly,
  upload.array('images', 5),
  asyncHandler(productController.updateProduct)
);

router.delete(
  '/admin/products/:id',
  protect,
  adminOnly,
  asyncHandler(productController.deleteProduct)
);

// ========================================
// ADMIN CONTACT MANAGEMENT
// ========================================

router.get(
  '/admin/contacts',
  protect,
  adminOnly,
  asyncHandler(inquiryController.getContacts)
);

router.patch(
  '/admin/contacts/:id',
  protect,
  adminOnly,
  asyncHandler(inquiryController.updateContact)
);

// ========================================
// ADMIN CUSTOM REQUEST MANAGEMENT
// ========================================

router.get(
  '/admin/custom-requests',
  protect,
  adminOnly,
  asyncHandler(inquiryController.getCustomRequests)
);

router.patch(
  '/admin/custom-requests/:id',
  protect,
  adminOnly,
  asyncHandler(inquiryController.updateCustomRequest)
);

// ========================================
// ADMIN USER MANAGEMENT
// ========================================

router.get(
  '/admin/users',
  protect,
  adminOnly,
  asyncHandler(adminController.getUsers)
);

router.patch(
  '/admin/users/:id/role',
  protect,
  adminOnly,
  asyncHandler(adminController.updateUserRole)
);

// ========================================
// ADMIN NEWSLETTER MANAGEMENT
// ========================================

router.get(
  '/admin/newsletter',
  protect,
  adminOnly,
  asyncHandler(adminController.getNewsletterSubscribers)
);

router.patch(
  '/admin/newsletter/:id',
  protect,
  adminOnly,
  asyncHandler(adminController.updateNewsletterSubscriber)
);

module.exports = router;
