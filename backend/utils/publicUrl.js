const stripTrailingSlash = (value = '') => String(value).trim().replace(/\/+$/, '');

const getPublicBaseUrl = (req) => {
  const configured = stripTrailingSlash(process.env.PUBLIC_BASE_URL || '');
  if (configured) return configured;

  const protocol = req.protocol || 'http';
  const host = req.get?.('host');
  return host ? `${protocol}://${host}` : '';
};

const publicAssetUrl = (req, value) => {
  if (!value || typeof value !== 'string') return value || '';
  if (/^(?:https?:)?\/\//i.test(value) || value.startsWith('data:')) return value;

  // Product seed images under /products are intentionally served by the frontend.
  // Admin-uploaded images under /uploads are served by this backend, so return
  // an absolute backend URL to keep Netlify + Render deployments working.
  if (value.startsWith('/uploads/') || value.startsWith('/api/media/')) {
    const base = getPublicBaseUrl(req);
    return base ? `${base}${value}` : value;
  }

  return value;
};

const normalizeImages = (req, images = []) =>
  (Array.isArray(images) ? images : []).map((image) => ({
    ...image,
    full: publicAssetUrl(req, image?.full),
    thumb: publicAssetUrl(req, image?.thumb),
  }));

const normalizeProduct = (req, product) => {
  if (!product) return product;
  const obj = typeof product.toObject === 'function' ? product.toObject() : { ...product };
  obj.images = normalizeImages(req, obj.images);
  return obj;
};

module.exports = {
  getPublicBaseUrl,
  publicAssetUrl,
  normalizeImages,
  normalizeProduct,
};
