import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productAPI, resolveAssetUrl } from '../../services/api';
import { useLocation } from 'react-router-dom';

const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '');

const PAGE_META = {
  '/': {
    title: 'Zewelra | Fashion & Artificial Jewellery Online',
    description: 'Discover curated fashion and artificial jewellery from Zewelra, including earrings, jhumkas, necklace sets, pendants and statement pieces for everyday and occasion wear.',
    index: true,
  },
  '/collections': {
    title: 'Shop Jewellery Collections | Zewelra',
    description: 'Explore Zewelra jewellery collections featuring earrings, jhumkas, necklace sets, pendants and statement fashion jewellery.',
    index: true,
  },
  '/about': {
    title: 'About Zewelra | Our Jewellery Story',
    description: 'Learn about Zewelra and our approach to curated fashion jewellery, quality checks and customer experience.',
    index: true,
  },
  '/contact': {
    title: 'Contact Zewelra | Customer Support',
    description: 'Contact Zewelra for product, order, delivery and customer support enquiries.',
    index: true,
  },
  '/custom': {
    title: 'Custom Jewellery Enquiry | Zewelra',
    description: 'Share your custom jewellery requirements with Zewelra and submit an enquiry for a personalised design discussion.',
    index: true,
  },
  '/faq': { title: 'Frequently Asked Questions | Zewelra', description: 'Find answers to common questions about Zewelra orders, products, shipping and support.', index: true },
  '/shipping-policy': { title: 'Shipping Policy | Zewelra', description: 'Read Zewelra shipping and delivery information.', index: true },
  '/returns-exchange': { title: 'Returns & Exchange | Zewelra', description: 'Read Zewelra returns and exchange information.', index: true },
  '/return-refund-policy': { title: 'Return & Refund Policy | Zewelra', description: 'Read Zewelra return and refund policy information.', index: true },
  '/track-order': { title: 'Track Your Order | Zewelra', description: 'Track your Zewelra order using the available order tracking options.', index: true },
  '/jewellery-care': { title: 'Jewellery Care Guide | Zewelra', description: 'Read practical care guidance for your Zewelra fashion jewellery.', index: true },
  '/size-guide': { title: 'Jewellery Size Guide | Zewelra', description: 'Use the Zewelra size guide before placing your jewellery order.', index: true },
  '/our-story': { title: 'Our Story | Zewelra', description: 'Discover the story behind Zewelra and our jewellery journey.', index: true },
  '/terms': { title: 'Terms | Zewelra', description: 'Read the terms applicable to use of the Zewelra website and services.', index: true },
  '/terms-and-conditions': { title: 'Terms & Conditions | Zewelra', description: 'Read Zewelra terms and conditions.', index: true },
  '/privacy-policy': { title: 'Privacy Policy | Zewelra', description: 'Read how Zewelra handles website and customer information.', index: true },
};

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const match = selector.match(/^meta\[(name|property)="([^"]+)"\]$/);
    if (match) el.setAttribute(match[1], match[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

export default function SEOManager() {
  const { pathname } = useLocation();

  const slug = pathname.startsWith('/product/') ? pathname.slice(9).replace(/\/$/, '') : '';
  const { data: product, isError } = useQuery({ queryKey: ['product', slug], enabled: Boolean(slug), retry: false, queryFn: async () => { const response = await productAPI.getBySlug(slug); const p = response.data.product; if (!p || p.slug !== slug) throw new Error('Product unavailable'); return p; } });
  useEffect(() => {
    const isProduct = pathname.startsWith('/product/');
    const privateRoute = ['/login', '/register', '/cart', '/checkout', '/account', '/admin', '/order-success'].some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    let meta = PAGE_META[pathname] || (isProduct ? {
      title: 'Jewellery Product | Zewelra',
      description: 'View product details, images and purchase information for this Zewelra jewellery item.',
      index: true,
    } : {
      title: 'Zewelra | Fashion Jewellery',
      description: 'Explore Zewelra fashion jewellery and curated designs.',
      index: !privateRoute,
    });

    if (isProduct) meta = product && !isError ? { title: `${product.name} | Zewelra`, description: String(product.description || product.name).slice(0, 160), index: true } : { ...meta, index: false };
    const rawImage = product?.images?.[0]?.url || product?.images?.[0]?.full;
    const image = new URL(resolveAssetUrl(rawImage || '/banner/banner1.webp'), SITE_URL).href;
    setMeta('meta[property="og:image"]', 'content', image);
    setMeta('meta[name="twitter:image"]', 'content', image);
    document.title = meta.title;
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[name="robots"]', 'content', privateRoute || meta.index === false ? 'noindex,nofollow' : 'index,follow');
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
    setMeta('meta[property="og:type"]', 'content', isProduct ? 'product' : 'website');
    setMeta('meta[property="og:url"]', 'content', `${SITE_URL}${pathname}`);
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.description);
    setCanonical(`${SITE_URL}${pathname}`);
  }, [pathname, product, isError]);

  return null;
}
