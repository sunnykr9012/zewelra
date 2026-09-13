import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { localProducts } from '../../data/products';
import { SITE_CONFIG } from '../../config/site';

const DEFAULT_TITLE = 'Zewelra | Artificial & Fashion Jewellery Online in India';
const DEFAULT_DESCRIPTION = 'Shop artificial and fashion jewellery online at Zewelra. Explore stylish earrings, jhumkas, necklace sets, pendants and jewellery sets for everyday wear, festive looks and special occasions.';

const PAGE_SEO = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  '/collections': {
    title: 'Shop Artificial Jewellery Online | Zewelra Collections',
    description: 'Explore Zewelra artificial jewellery collections including earrings, jhumkas, necklace sets, pendants and statement jewellery for festive, party and everyday styling.',
  },
  '/about': {
    title: 'About Zewelra | Fashion Jewellery Brand',
    description: 'Meet Zewelra, a growing fashion jewellery brand focused on curated designs, thoughtful presentation and jewellery for everyday and special moments.',
  },
  '/contact': {
    title: 'Contact Zewelra | Jewellery Support & Enquiries',
    description: 'Contact Zewelra for product questions, order support, custom jewellery enquiries and general assistance.',
  },
  '/custom': {
    title: 'Custom Jewellery Request | Zewelra',
    description: 'Share your jewellery idea with Zewelra. Submit a custom jewellery request for personalised style preferences, colours and occasion needs.',
  },
  '/faq': {
    title: 'Frequently Asked Questions | Zewelra',
    description: 'Find answers about Zewelra orders, shipping, returns, products, payments and customer support.',
  },
  '/shipping-policy': {
    title: 'Shipping Policy | Zewelra',
    description: 'Read Zewelra shipping information, delivery expectations, shipping charges and order dispatch details.',
  },
  '/returns-exchange': {
    title: 'Returns & Exchange Policy | Zewelra',
    description: 'Read Zewelra returns and exchange guidelines, eligibility and the steps to request support for an order.',
  },
  '/return-refund-policy': {
    title: 'Return & Refund Policy | Zewelra',
    description: 'Review Zewelra return and refund terms, eligibility conditions and customer support process.',
  },
  '/track-order': {
    title: 'Track Your Order | Zewelra',
    description: 'Track your Zewelra jewellery order and check its latest order status.',
  },
  '/jewellery-care': {
    title: 'Artificial Jewellery Care Guide | Zewelra',
    description: 'Learn simple care tips to help protect the finish, stones and appearance of your Zewelra fashion jewellery.',
  },
  '/size-guide': {
    title: 'Jewellery Size Guide | Zewelra',
    description: 'Use the Zewelra jewellery size guide to understand measurements and choose a more suitable fit.',
  },
  '/our-story': {
    title: 'Our Story | Zewelra',
    description: 'Discover the story behind Zewelra and our journey to build a trusted fashion jewellery shopping experience.',
  },
  '/terms': {
    title: 'Terms & Conditions | Zewelra',
    description: 'Read the terms and conditions that apply when using the Zewelra website and placing an order.',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions | Zewelra',
    description: 'Read the terms and conditions that apply when using the Zewelra website and placing an order.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | Zewelra',
    description: 'Learn how Zewelra handles personal information, account data and order-related information.',
  },
  '/login': { title: 'Login | Zewelra', description: 'Sign in to your Zewelra account.', noIndex: true },
  '/register': { title: 'Create Account | Zewelra', description: 'Create your Zewelra customer account.', noIndex: true },
  '/cart': { title: 'Shopping Cart | Zewelra', description: 'Review items in your Zewelra shopping cart.', noIndex: true },
  '/checkout': { title: 'Checkout | Zewelra', description: 'Complete your Zewelra order securely.', noIndex: true },
  '/account': { title: 'My Account | Zewelra', description: 'Manage your Zewelra account.', noIndex: true },
  '/admin': { title: 'Admin | Zewelra', description: 'Zewelra administration.', noIndex: true },
};

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export default function SEO() {
  const location = useLocation();

  useEffect(() => {
    const pathname = location.pathname;
    let seo = PAGE_SEO[pathname] || {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
    };

    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.split('/product/')[1] || '').replace(/\/$/, '');
      const product = localProducts.find((item) => item.slug === slug);
      if (product) {
        const categoryLabel = String(product.category || 'fashion jewellery').replace(/-/g, ' ');
        seo = {
          title: `${product.name} | ${categoryLabel} | Zewelra`,
          description: `${product.name} by Zewelra. Shop this ${product.style?.toLowerCase() || 'stylish'} ${categoryLabel} design in ${product.color || 'a curated colour'} for festive, party and special-occasion styling. SKU ${product.sku}.`,
        };
      }
    }

    const siteUrl = SITE_CONFIG.siteUrl || window.location.origin;
    const canonical = `${siteUrl}${pathname === '/' ? '/' : pathname.replace(/\/$/, '')}`;
    const image = `${siteUrl}/banner/banner1.webp`;

    document.title = seo.title;
    upsertMeta('meta[name="description"]', { name: 'description', content: seo.description });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: seo.noIndex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large' });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: seo.title });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: seo.description });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: seo.title });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: seo.description });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });
    upsertLink('canonical', canonical);
  }, [location.pathname]);

  return null;
}
