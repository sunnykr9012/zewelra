const User = require('../models/User');
const Product = require('../models/Product');
const mongoose = require('mongoose');

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  avatar: user.avatar || '',
  provider: user.provider,
  addresses: user.addresses || [],
  wishlist: user.wishlist || [],
  createdAt: user.createdAt,
});

const sendToken = (res, user, statusCode = 200) => {
  const token = user.generateToken();
  return res.status(statusCode).json({
    success: true,
    token,
    user: publicUser(user),
  });
};

// @POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email and password are required',
    });
  }

  if (String(password).length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).select('+password');

  if (existing) {
    if (existing.provider === 'google' && !existing.password) {
      return res.status(409).json({
        success: false,
        message: 'This email is already registered with Google. Please continue with Google.',
      });
    }

    return res.status(409).json({
      success: false,
      message: 'Email already registered',
    });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    phone: phone?.trim() || '',
    provider: 'local',
  });

  return sendToken(res, user, 201);
};

// @POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  if (!user.password) {
    return res.status(400).json({
      success: false,
      message: 'This account uses Google sign-in. Please continue with Google.',
    });
  }

  const valid = await user.matchPassword(password);
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  return sendToken(res, user);
};

// @POST /api/auth/google
// Frontend sends Google Identity Services ID token as { credential }
exports.googleLogin = async (req, res) => {
  const { credential } = req.body;

  if (!credential) {
    return res.status(400).json({ success: false, message: 'Google credential is required' });
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({
      success: false,
      message: 'Google login is not configured on the server',
    });
  }

  let payload;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );

    if (!response.ok) {
      return res.status(401).json({ success: false, message: 'Invalid Google credential' });
    }

    payload = await response.json();
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'Unable to verify Google login right now',
    });
  }

  if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
    return res.status(401).json({ success: false, message: 'Google token audience mismatch' });
  }

  if (!payload.email || (payload.email_verified !== 'true' && payload.email_verified !== true)) {
    return res.status(401).json({
      success: false,
      message: 'Google email is not verified',
    });
  }

  const email = payload.email.trim().toLowerCase();
  let user = await User.findOne({ email }).select('+password');

  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      avatar: payload.picture || '',
      provider: 'google',
      googleId: payload.sub,
    });
  } else {
    let changed = false;

    if (!user.googleId) {
      user.googleId = payload.sub;
      changed = true;
    }

    if (!user.avatar && payload.picture) {
      user.avatar = payload.picture;
      changed = true;
    }

    if (!user.password && user.provider !== 'google') {
      user.provider = 'google';
      changed = true;
    }

    if (changed) await user.save();
  }

  return sendToken(res, user);
};

// @GET /api/auth/me
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('wishlist', 'name price originalPrice images slug category rating numReviews');

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  return res.json({ success: true, user: publicUser(user) });
};

// @PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (req.body.name !== undefined) user.name = String(req.body.name).trim();
  if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
  if (req.body.avatar !== undefined) user.avatar = String(req.body.avatar).trim();

  if (req.body.address) {
    if (req.body.address.isDefault) {
      user.addresses.forEach((address) => { address.isDefault = false; });
    }
    user.addresses.push(req.body.address);
  }

  await user.save();
  return res.json({ success: true, user: publicUser(user) });
};

// @POST /api/auth/wishlist/:productId
// Accepts a real MongoDB ObjectId as well as frontend fallback ids such as
// "demo-2", SKU values (ZW-002) or product slugs. The wishlist itself always
// stores the real MongoDB Product ObjectId, keeping the User schema valid.
exports.toggleWishlist = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  const rawProductId = String(req.params.productId || '').trim();
  let product = null;

  if (mongoose.Types.ObjectId.isValid(rawProductId)) {
    product = await Product.findById(rawProductId).select('_id');
  }

  // Local fallback products use ids like demo-1, demo-2, ...
  if (!product) {
    const demoMatch = rawProductId.match(/^demo-(\d+)$/i);
    if (demoMatch) {
      const sku = `ZW-${String(Number(demoMatch[1])).padStart(3, '0')}`;
      product = await Product.findOne({ sku }).select('_id');
    }
  }

  // Also allow SKU or slug so this route remains resilient if the frontend
  // passes either identifier in future.
  if (!product) {
    product = await Product.findOne({
      $or: [
        { sku: rawProductId.toUpperCase() },
        { slug: rawProductId.toLowerCase() },
      ],
    }).select('_id');
  }

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found. Sync products with npm run seed and try again.',
    });
  }

  const realProductId = product._id.toString();
  const index = user.wishlist.findIndex((id) => id.toString() === realProductId);

  if (index > -1) user.wishlist.splice(index, 1);
  else user.wishlist.push(product._id);

  await user.save();

  const populated = await User.findById(user._id)
    .populate('wishlist', 'name price originalPrice images slug category rating numReviews');

  return res.json({ success: true, wishlist: populated.wishlist });
};

// @POST /api/auth/logout
// JWT is stateless; frontend removes the stored token.
exports.logout = async (req, res) => {
  return res.json({ success: true, message: 'Logged out successfully' });
};
