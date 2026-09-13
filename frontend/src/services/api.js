import axios from 'axios';

const configuredApiUrl = String(import.meta.env.VITE_API_URL || '').trim();
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL is required for a production build.');
}

export const API_BASE_URL = (configuredApiUrl || 'http://localhost:5000/api').replace(/\/$/, '');
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export const resolveAssetUrl = (value = '') => {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith('/uploads/')) return `${API_ORIGIN}${value}`;
  return value;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('zewelra-auth');
    }
    return Promise.reject(err);
  }
);

export default api;

export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getFeatured: () => api.get('/products/featured'),
  getBySlug: (slug) => api.get(`/products/${slug}`),
  getCategories: () => api.get('/products/categories'),
  addReview: (id, data) => api.post(`/products/${id}/review`, data),
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: (credential) => api.post('/auth/google', { credential }),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  toggleWishlist: (pid) => api.post(`/auth/wishlist/${pid}`),
};


export const siteAPI = {
  subscribe: (email) => api.post('/newsletter/subscribe', { email }),
  getStats: () => api.get('/site/stats'),
};

export const inquiryAPI = {
  createContact: (data) => api.post('/contact', data),
  createCustomRequest: (data) => api.post('/custom-requests', data),
};

export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getMy: () => api.get('/orders/my'),
  getById: (id) => api.get(`/orders/${id}`),
  track: (data) => api.post('/orders/track', data),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getOrders: (params) => api.get('/admin/orders', { params }),
  updateOrderStatus: (id, data) => api.put(`/admin/orders/${id}/status`, data),
  createProduct: (formData) => api.post('/admin/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateProduct: (id, formData) => api.put(`/admin/products/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  getContacts: (params) => api.get('/admin/contacts', { params }),
  updateContact: (id, data) => api.patch(`/admin/contacts/${id}`, data),
  getCustomRequests: (params) => api.get('/admin/custom-requests', { params }),
  updateCustomRequest: (id, data) => api.patch(`/admin/custom-requests/${id}`, data),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserRole: (id, data) => api.patch(`/admin/users/${id}/role`, data),
  getNewsletter: (params) => api.get('/admin/newsletter', { params }),
  updateNewsletter: (id, data) => api.patch(`/admin/newsletter/${id}`, data),
};

