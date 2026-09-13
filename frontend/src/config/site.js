const normalizePhoneHref = (value = '') => `tel:${String(value).replace(/[^+\d]/g, '')}`;

export const SITE_CONFIG = {
  name: 'Zewelra',
  siteUrl: String(import.meta.env.VITE_SITE_URL || '').replace(/\/$/, ''),
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'hello@zewelra.com',
  supportPhone: import.meta.env.VITE_SUPPORT_PHONE || '+91 98765 43210',
};

export const SUPPORT_PHONE_HREF = normalizePhoneHref(SITE_CONFIG.supportPhone);
