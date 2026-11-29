import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import {
  ShoppingBag,
  Heart,
  Star,
  ShieldCheck,
  RefreshCw,
  Truck,
  ChevronRight,
  Minus,
  Plus,
  Check,
  MapPin,
  Gem,
  Award,
  Lock,
  PackageCheck,
  Sparkles,
  Share2,
  Ruler,
  Camera,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import toast from 'react-hot-toast';

import { productAPI } from '../services/api';
import { useCartStore } from '../store/useStore';

import SmartImage from '../components/common/SmartImage';
import ProductCard from '../components/product/ProductCard';


/* =========================================================
   PRODUCT PAGE
========================================================= */

export default function ProductPage() {
  const { slug } = useParams();

  const navigate = useNavigate();

  const addItem = useCartStore((state) => state.addItem);

  const [activeImg, setActiveImg] = useState(0);

  const [qty, setQty] = useState(1);

  const [selectedPurity, setSelectedPurity] =
    useState('As Shown');

  const [selectedSize, setSelectedSize] =
    useState('');

  const [wishlist, setWishlist] =
    useState(false);

  const [pinCode, setPinCode] =
    useState('');

  const [pinStatus, setPinStatus] =
    useState(null);

  const [activeTab, setActiveTab] =
    useState('description');

  const [openSection, setOpenSection] =
    useState(null);

  /* ======================================================
     API
  ====================================================== */

  const { data: product, isPending, isError, error, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const response = await productAPI.getBySlug(slug);
      const result = response?.data?.product;
      if (!result || result.slug !== slug) throw new Error('Product unavailable');
      return result;
    },
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const { data: relatedProducts = [], isError: relatedError } = useQuery({
    queryKey: ['related-products', product?.category, slug],
    enabled: Boolean(product?.category && !isError),
    queryFn: async () => {
      const { data } = await productAPI.getAll({ category: product.category, limit: 5 });
      if (data?.success !== true || !Array.isArray(data.products)) throw new Error('Unable to load related products');
      return data.products.filter(item => item.slug !== slug).slice(0, 4);
    },
    retry: false,
    staleTime: 0,
  });

  const cartItems = useCartStore((state) => state.items);
  const stock = product?.availableQuantity ?? product?.stockQuantity;
  const stockKnown = Number.isSafeInteger(stock) && stock >= 0;
  const available = !isError && product?.inStock === true && product?.manualInStock !== false && stockKnown && stock > 0;
  const productId = product?.productId || product?._id || product?.id || product?.slug;
  const matchingItems = cartItems.filter(item => productId && String(item.productId) === String(productId));
  const inCart = matchingItems.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const variantQty = matchingItems.filter(item => (item.selectedPurity || '') === selectedPurity && (item.selectedSize || '') === selectedSize).reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const maxQty = available ? Math.max(0, Math.min(20 - variantQty, stock - inCart)) : 0;
  const canPurchase = available && maxQty > 0 && qty >= 1 && qty <= maxQty;
  const stockLabel = !stockKnown || isError ? 'Stock unavailable' : !available ? 'Out of Stock' : stock <= 3 ? `Only ${stock} left` : `In Stock (${stock})`;
  const images = useMemo(() => Array.isArray(product?.images) ? product.images : [], [product]);
  useEffect(() => {
    setQty(current => Math.max(1, Math.min(current, maxQty)));
  }, [maxQty]);

  const price =
    Number(
      product?.price ||
        0
    );

  const originalPrice =
    Number(
      product?.originalPrice ||
        0
    );

  const calculatedDiscount =
    originalPrice > price
      ? Math.round(
          ((originalPrice -
            price) /
            originalPrice) *
            100
        )
      : 0;

  const discount =
    product?.discount ||
    calculatedDiscount;

  const rating =
    Number(
      product?.rating ||
        0
    );

  const numReviews =
    Number(
      product?.numReviews ||
        0
    );

  const purityOptions = [product?.color || 'As Shown'];

  const sizeOptions = ['One Size'];

  useEffect(() => {
    setActiveImg(0);

    setQty(1);

    setSelectedPurity(
      product?.color ||
        'As Shown'
    );

    setSelectedSize('');

    setPinStatus(null);
  }, [
    slug,
    product?.color,
  ]);

  /* ======================================================
     ADD TO CART
  ====================================================== */

  const handleAddToCart = () => {
    if (!canPurchase) {
      toast.error('Requested quantity is unavailable. Please check stock.');
      return false;
    }
    const added = addItem({ ...product, selectedPurity, selectedSize }, qty);
    if (added !== true) return false;
    toast.success(`${product.name} added to cart!`);
    return true;
  };

  const handleBuyNow = () => {
    if (handleAddToCart()) navigate('/cart');
  };

  /* ======================================================
     WISHLIST
  ====================================================== */

  const handleWishlist =
    () => {
      setWishlist(
        (current) => {
          const next =
            !current;

          if (next) {
            toast.success(
              'Added to wishlist ❤️'
            );
          } else {
            toast.success(
              'Removed from wishlist'
            );
          }

          return next;
        }
      );
    };

  /* ======================================================
     DELIVERY
  ====================================================== */

  const handlePinCheck =
    () => {
      const cleanPin =
        pinCode.trim();

      if (
        !/^[1-9][0-9]{5}$/.test(
          cleanPin
        )
      ) {
        setPinStatus(
          'invalid'
        );

        return;
      }

      setPinStatus(
        'available'
      );
    };

  /* ======================================================
     SHARE
  ====================================================== */

  const handleShare =
    async () => {
      try {
        if (
          navigator.share
        ) {
          await navigator.share({
            title:
              product.name,

            text:
              `Check out ${product.name} on Zewelra`,

            url:
              window.location.href,
          });
        } else {
          await navigator.clipboard.writeText(
            window.location.href
          );

          toast.success(
            'Product link copied!'
          );
        }
      } catch (error) {
        if (
          error?.name !==
          'AbortError'
        ) {
          toast.error(
            'Unable to share product.'
          );
        }
      }
    };

  const toggleSection =
    (section) => {
      setOpenSection(
        (current) =>
          current === section
            ? null
            : section
      );
    };

  if (isPending || isError || !product) {
    const notFound = error?.response?.status === 404;
    return (
      <div className="zpd-product-not-found" style={{ minHeight: '65vh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 15, textAlign: 'center' }}>
        <Gem size={46} />
        <h2>{isPending ? 'Loading product…' : notFound ? 'Product not found' : 'Unable to load product'}</h2>
        {!isPending && !notFound && <button type="button" onClick={() => refetch()}>Try again</button>}
        <Link to="/collections" className="zpd-primary-btn">Explore Collection</Link>
      </div>
    );
  }

  return (
    <>
      <div className="zpd-page">

        {/* =========================================
            BREADCRUMB
        ========================================= */}

        <div className="zpd-breadcrumb">

          <div className="zpd-shell zpd-breadcrumb-inner">

            <Link to="/">
              Home
            </Link>

            <ChevronRight
              size={12}
            />

            <Link to="/collections">
              Collections
            </Link>

            <ChevronRight
              size={12}
            />

            <Link
              to={`/collections?category=${encodeURIComponent(
                product.category ||
                  ''
              )}`}
            >
              {product.category}
            </Link>

            <ChevronRight
              size={12}
            />

            <span>
              {product.name}
            </span>

          </div>

        </div>

        {/* =========================================
            PRODUCT
        ========================================= */}

        <section className="zpd-main">

          <div className="zpd-shell zpd-product-grid">

            {/* =====================================
                GALLERY
            ===================================== */}

            <div className="zpd-gallery">

              <div className="zpd-thumbnails">

                {images.map(
                  (
                    img,
                    index
                  ) => (

                    <button
                      type="button"
                      key={`${index}`}
                      className={
                        activeImg ===
                        index
                          ? 'zpd-thumb active'
                          : 'zpd-thumb'
                      }
                      onClick={() =>
                        setActiveImg(
                          index
                        )
                      }
                    >

                      <SmartImage
                        src={
                          img.full
                        }
                        thumb={
                          img.thumb
                        }
                        placeholder={
                          img.placeholder
                        }
                        alt={`${product.name} ${index + 1}`}
                        style={{
                          width:
                            '100%',

                          height:
                            '100%',
                        }}
                      />

                    </button>

                  )
                )}

              </div>

              <div className="zpd-main-image">

                {product.badge && (

                  <span className="zpd-image-badge">
                    {
                      product.badge
                    }
                  </span>

                )}

                {discount >
                  0 && (

                  <span className="zpd-discount-badge">
                    {
                      discount
                    }
                    % OFF
                  </span>

                )}

                <button
                  type="button"
                  className={
                    wishlist
                      ? 'zpd-image-heart active'
                      : 'zpd-image-heart'
                  }
                  onClick={
                    handleWishlist
                  }
                >

                  <Heart
                    size={19}
                    fill={
                      wishlist
                        ? 'currentColor'
                        : 'none'
                    }
                  />

                </button>

                <SmartImage
                  src={
                    images[
                      activeImg
                    ]?.full
                  }
                  thumb={
                    images[
                      activeImg
                    ]?.thumb
                  }
                  placeholder={
                    images[
                      activeImg
                    ]
                      ?.placeholder
                  }
                  alt={
                    product.name
                  }
                  useThumb={
                    false
                  }
                  style={{
                    width:
                      '100%',

                    height:
                      '100%',
                  }}
                />

                <div className="zpd-image-hint">

                  <Sparkles
                    size={13}
                  />

                  Premium Jewellery

                </div>

              </div>

              <div className="zpd-gallery-bottom">

                <button
                  type="button"
                  onClick={() =>
                    toast.success(
                      'Virtual Try-On will open from the live try-on module.'
                    )
                  }
                >

                  <Camera
                    size={15}
                  />

                  Virtual Try-On

                </button>

                <button
                  type="button"
                  onClick={
                    handleShare
                  }
                >

                  <Share2
                    size={15}
                  />

                  Share

                </button>

              </div>

            </div>

            {/* =====================================
                PRODUCT INFORMATION
            ===================================== */}

            <div className="zpd-info">

              <span className="zpd-category">

                {product.category ||
                  'JEWELLERY'}

              </span>

              <h1>
                {product.name}
              </h1>

              <p className="zpd-code">

                Product Code:
                {' '}
                {product.sku || 'Not available'}

              </p>

              {/* Rating */}

              <div className="zpd-rating">

                <div className="zpd-stars">

                  {[
                    ...Array(
                      5
                    ),
                  ].map(
                    (
                      _,
                      index
                    ) => (

                      <Star
                        key={
                          index
                        }
                        size={14}
                        fill={
                          index <
                          Math.round(
                            rating
                          )
                            ? 'currentColor'
                            : 'none'
                        }
                      />

                    )
                  )}

                </div>

                <strong>
                  {rating
                    ? rating.toFixed(
                        1
                      )
                    : 'New'}
                </strong>

                <span>

                  {
                    numReviews
                  }{' '}
                  Reviews

                </span>

              </div>

              {/* PRICE */}

              <div className="zpd-price-block">

                <div className="zpd-price-row">

                  <strong className="zpd-price">

                    ₹
                    {price.toLocaleString(
                      'en-IN'
                    )}

                  </strong>

                  {originalPrice >
                    price && (

                    <span className="zpd-original-price">

                      ₹
                      {originalPrice.toLocaleString(
                        'en-IN'
                      )}

                    </span>

                  )}

                  {discount >
                    0 && (

                    <span className="zpd-off">

                      {
                        discount
                      }
                      % OFF

                    </span>

                  )}

                </div>

                <small>
                  Inclusive of all taxes
                </small>

              </div>

              <p className="zpd-description">

                {product.description}

              </p>

              {/* META */}

              <div className="zpd-meta-grid">

                <div>

                  <Gem
                    size={18}
                  />

                  <span>

                    <small>
                      FINISH
                    </small>

                    <strong>

                      {product.finish ||
                        'Premium fashion finish'}

                    </strong>

                  </span>

                </div>

                <div>

                  <Award
                    size={18}
                  />

                  <span>

                    <small>
                      STYLE
                    </small>

                    <strong>

                      {product.style ||
                        'Contemporary'}

                    </strong>

                  </span>

                </div>

                <div>

                  <PackageCheck
                    size={18}
                  />

                  <span>

                    <small>
                      AVAILABILITY
                    </small>

                    <strong
                      className={
                        available ? 'zpd-stock' : 'zpd-out-stock'
                      }
                    >

                      {stockLabel}

                    </strong>

                  </span>

                </div>

              </div>

              {/* =================================
                  PURITY
              ================================= */}

              <div className="zpd-option-section">

                <div className="zpd-option-heading">

                  <strong>
                    Colour
                  </strong>

                  <span>
                    Selected:
                    {' '}
                    {
                      selectedPurity
                    }
                  </span>

                </div>

                <div className="zpd-purity-options">

                  {purityOptions.map(
                    (purity) => (

                      <button
                        type="button"
                        key={
                          purity
                        }
                        className={
                          selectedPurity ===
                          purity
                            ? 'active'
                            : ''
                        }
                        onClick={() =>
                          setSelectedPurity(
                            purity
                          )
                        }
                      >

                        {purity}

                        {selectedPurity ===
                          purity && (

                          <Check
                            size={11}
                          />

                        )}

                      </button>

                    )
                  )}

                </div>

              </div>

              {/* =================================
                  SIZE
              ================================= */}

              <div className="zpd-option-section">

                <div className="zpd-option-heading">

                  <strong>
                    Select Size
                  </strong>

                  <button
                    type="button"
                    className="zpd-size-guide"
                  >

                    <Ruler
                      size={13}
                    />

                    Size Guide

                  </button>

                </div>

                <div className="zpd-size-options">

                  {sizeOptions.map(
                    (size) => (

                      <button
                        type="button"
                        key={
                          size
                        }
                        className={
                          selectedSize ===
                          size
                            ? 'active'
                            : ''
                        }
                        onClick={() =>
                          setSelectedSize(
                            size
                          )
                        }
                      >

                        {size}

                      </button>

                    )
                  )}

                </div>

              </div>

              {/* =================================
                  QUANTITY
              ================================= */}

              <div className="zpd-qty-row">

                <strong>
                  Quantity
                </strong>

                <div className="zpd-qty">

                  <button
                    type="button"
                    disabled={qty <= 1 || !available}
                    aria-label="Decrease quantity"
                    onClick={() => setQty(current => Math.max(1, current - 1))}
                  >

                    <Minus
                      size={14}
                    />

                  </button>

                  <span>
                    {qty}
                  </span>

                  <button
                    type="button"
                    disabled={!available || qty >= maxQty}
                    aria-label="Increase quantity"
                    onClick={() => setQty(current => Math.min(maxQty, current + 1))}
                  >

                    <Plus
                      size={14}
                    />

                  </button>

                </div>

              </div>

              {/* =================================
                  ACTIONS
              ================================= */}

              {available && inCart > 0 && <p role="status" style={{ fontSize: 12, marginBottom: 10 }}>{inCart} already in your cart. {maxQty} more available for this selection.</p>}
              <div className="zpd-actions">

                <button
                  type="button"
                  className="zpd-primary-btn"
                  onClick={
                    handleAddToCart
                  }
                  disabled={!canPurchase}
                >

                  <ShoppingBag
                    size={17}
                  />

                  {available ? (maxQty > 0 ? 'ADD TO CART' : 'CART LIMIT REACHED') : 'UNAVAILABLE'}

                </button>

                <button
                  type="button"
                  className="zpd-buy-btn"
                  onClick={
                    handleBuyNow
                  }
                  disabled={!canPurchase}
                >
                  {available ? 'BUY NOW' : 'UNAVAILABLE'}
                </button>

              </div>

              <button
                type="button"
                className={
                  wishlist
                    ? 'zpd-wishlist-btn active'
                    : 'zpd-wishlist-btn'
                }
                onClick={
                  handleWishlist
                }
              >

                <Heart
                  size={16}
                  fill={
                    wishlist
                      ? 'currentColor'
                      : 'none'
                  }
                />

                {wishlist
                  ? 'ADDED TO WISHLIST'
                  : 'ADD TO WISHLIST'}

              </button>

              {/* =================================
                  DELIVERY
              ================================= */}

              <div className="zpd-delivery-card">

                <div className="zpd-delivery-title">

                  <MapPin
                    size={18}
                  />

                  <div>

                    <strong>
                      Check Delivery
                    </strong>

                    <small>
                      Enter your PIN code to check availability
                    </small>

                  </div>

                </div>

                <div className="zpd-pin-form">

                  <input
                    type="text"
                    maxLength={6}
                    inputMode="numeric"
                    value={
                      pinCode
                    }
                    placeholder="Enter 6-digit PIN code"
                    onChange={(
                      event
                    ) => {

                      const value =
                        event.target.value.replace(
                          /\D/g,
                          ''
                        );

                      setPinCode(
                        value
                      );

                      setPinStatus(
                        null
                      );
                    }}
                  />

                  <button
                    type="button"
                    onClick={
                      handlePinCheck
                    }
                  >
                    CHECK
                  </button>

                </div>

                {pinStatus ===
                  'invalid' && (

                  <p className="zpd-pin-error">
                    Please enter a valid 6-digit Indian PIN code.
                  </p>

                )}

                {pinStatus ===
                  'available' && (

                  <div className="zpd-pin-success">

                    <Check
                      size={15}
                    />

                    <span>

                      <strong>
                        Delivery available
                      </strong>

                      Estimated delivery in 3–7 business days

                    </span>

                  </div>

                )}

              </div>

              {/* =================================
                  TRUST
              ================================= */}

              <div className="zpd-trust">

                <div>

                  <ShieldCheck
                    size={19}
                  />

                  <span>

                    <strong>
                      Quality Checked
                    </strong>

                    <small>
                      Selected With Care
                    </small>

                  </span>

                </div>

                <div>

                  <RefreshCw
                    size={19}
                  />

                  <span>

                    <strong>
                      Easy Exchange
                    </strong>

                    <small>
                      Hassle-free policy
                    </small>

                  </span>

                </div>

                <div>

                  <Truck
                    size={19}
                  />

                  <span>

                    <strong>
                      Secure Shipping
                    </strong>

                    <small>
                      Packed with care
                    </small>

                  </span>

                </div>

                <div>

                  <Lock
                    size={19}
                  />

                  <span>

                    <strong>
                      Secure Payment
                    </strong>

                    <small>
                      Protected checkout
                    </small>

                  </span>

                </div>

              </div>

            </div>

          </div>

        </section>

        {/* =========================================
            DETAILS TABS
        ========================================= */}

        <section className="zpd-details">

          <div className="zpd-shell">

            <div className="zpd-tabs">

              {[
                [
                  'description',
                  'Description',
                ],

                [
                  'details',
                  'Product Details',
                ],

                [
                  'care',
                  'Jewellery Care',
                ],

                [
                  'shipping',
                  'Shipping & Returns',
                ],
              ].map(
                ([
                  key,
                  label,
                ]) => (

                  <button
                    type="button"
                    key={
                      key
                    }
                    className={
                      activeTab ===
                      key
                        ? 'active'
                        : ''
                    }
                    onClick={() =>
                      setActiveTab(
                        key
                      )
                    }
                  >

                    {label}

                  </button>

                )
              )}

            </div>

            <div className="zpd-tab-content">

              {activeTab ===
                'description' && (

                <div>

                  <span className="zpd-tab-label">
                    THE ZEWELRA STORY
                  </span>

                  <h2>
                    Crafted For Your Special Moments.
                  </h2>

                  <p>
                    {
                      product.description
                    }
                  </p>

                  <p>
                    Each piece goes through careful quality inspection before it is packed and prepared for delivery.
                  </p>

                </div>

              )}

              {activeTab ===
                'details' && (

                <div className="zpd-specifications">

                  <div>

                    <span>
                      Product
                    </span>

                    <strong>
                      {
                        product.name
                      }
                    </strong>

                  </div>

                  <div>

                    <span>
                      Category
                    </span>

                    <strong>
                      {
                        product.category
                      }
                    </strong>

                  </div>

                  <div>

                    <span>
                      Finish
                    </span>

                    <strong>
                      {product.finish ||
                        'Premium fashion finish'}
                    </strong>

                  </div>

                  <div>

                    <span>
                      Colour
                    </span>

                    <strong>
                      {
                        selectedPurity
                      }
                    </strong>

                  </div>

                  <div>

                    <span>
                      Style
                    </span>

                    <strong>
                      {product.style ||
                        'Contemporary'}
                    </strong>

                  </div>

                  <div>

                    <span>
                      Quality
                    </span>

                    <strong>
                      Quality Checked
                    </strong>

                  </div>

                </div>

              )}

              {activeTab ===
                'care' && (

                <div className="zpd-care-content">

                  <h2>
                    Keep Your Jewellery Beautiful.
                  </h2>

                  <p>
                    Store jewellery separately in a soft pouch or jewellery box.
                  </p>

                  <p>
                    Avoid direct contact with perfumes, harsh chemicals and excessive moisture.
                  </p>

                </div>

              )}

              {activeTab ===
                'shipping' && (

                <div className="zpd-care-content">

                  <h2>
                    Safe From Our Hands To Yours.
                  </h2>

                  <p>
                    Zewelra orders are packed carefully and shipped through trusted delivery partners.
                  </p>

                  <p>
                    Delivery and return eligibility may vary depending on product and destination.
                  </p>

                </div>

              )}

            </div>

          </div>

        </section>

        {/* =========================================
            MOBILE INFORMATION
        ========================================= */}

        <section className="zpd-mobile-info">

          <div className="zpd-shell">

            {[
              {
                key:
                  'authenticity',

                title:
                  'Authenticity & Certification',

                content:
                  'Our jewellery is designed with quality and authenticity in mind.',
              },

              {
                key:
                  'exchange',

                title:
                  'Returns & Exchange',

                content:
                  'Return and exchange eligibility depends on the applicable product and order policy.',
              },

              {
                key:
                  'support',

                title:
                  'Need Help?',

                content:
                  'Our Zewelra support team is here to help with products, sizing and orders.',
              },
            ].map(
              (
                item
              ) => (

                <div
                  className="zpd-accordion"
                  key={
                    item.key
                  }
                >

                  <button
                    type="button"
                    onClick={() =>
                      toggleSection(
                        item.key
                      )
                    }
                  >

                    <span>
                      {
                        item.title
                      }
                    </span>

                    {openSection ===
                    item.key ? (

                      <ChevronUp
                        size={17}
                      />

                    ) : (

                      <ChevronDown
                        size={17}
                      />

                    )}

                  </button>

                  {openSection ===
                    item.key && (

                    <p>
                      {
                        item.content
                      }
                    </p>

                  )}

                </div>

              )
            )}

          </div>

        </section>

        {/* =========================================
            RELATED PRODUCTS
        ========================================= */}

        {!relatedError && relatedProducts.length > 0 && (
        <section className="zpd-related">

          <div className="zpd-shell">

            <div className="zpd-related-heading">

              <div>

                <span>
                  YOU MAY ALSO LOVE
                </span>

                <h2>
                  Complete Your Story.
                </h2>

              </div>

              <Link to="/collections">

                VIEW ALL

                <ChevronRight
                  size={14}
                />

              </Link>

            </div>

            <div className="zpd-related-grid">

              {relatedProducts.map(
                  (
                    item
                  ) => (

                    <ProductCard
                      key={
                        item._id
                      }
                      product={
                        item
                      }
                    />

                  )
                )}

            </div>

          </div>

        </section>
        )}

      </div>

      {/* =====================================================
          CSS - MERGED INSIDE PRODUCTPAGE.JSX
      ===================================================== */}

      <style>{`

        :root {
          --zpd-gold:#c77822;
          --zpd-gold-light:#e6a64d;
          --zpd-dark:#130d08;
          --zpd-cream:#fbf7f1;
          --zpd-border:#eadbca;
          --zpd-muted:#746a61;
          --zpd-serif:'Cormorant Garamond',Georgia,serif;
          --zpd-sans:'Jost',Arial,sans-serif;
        }

        * {
          box-sizing:border-box;
        }

        .zpd-page {
          background:#fff;
          color:var(--zpd-dark);
          font-family:var(--zpd-sans);
        }

        .zpd-shell {
          width:min(1240px,92%);
          margin:auto;
        }

        /* =============================
           BREADCRUMB
        ============================= */

        .zpd-breadcrumb {
          background:var(--zpd-cream);
          border-bottom:1px solid var(--zpd-border);
        }

        .zpd-breadcrumb-inner {
          min-height:42px;
          display:flex;
          align-items:center;
          gap:6px;
          overflow:hidden;
          white-space:nowrap;
          font-size:11px;
          color:var(--zpd-muted);
        }

        .zpd-breadcrumb a {
          color:inherit;
          text-decoration:none;
        }

        .zpd-breadcrumb a:hover {
          color:var(--zpd-gold);
        }

        .zpd-breadcrumb span {
          color:var(--zpd-dark);
          overflow:hidden;
          text-overflow:ellipsis;
        }

        /* =============================
           PRODUCT GRID
        ============================= */

        .zpd-main {
          padding:42px 0 55px;
        }

        .zpd-product-grid {
          display:grid;
          grid-template-columns:minmax(0,1.05fr) minmax(390px,.95fr);
          gap:55px;
          align-items:start;
        }

        /* =============================
           GALLERY
        ============================= */

        .zpd-gallery {
          display:grid;
          grid-template-columns:72px minmax(0,1fr);
          gap:12px;
        }

        .zpd-thumbnails {
          display:flex;
          flex-direction:column;
          gap:9px;
        }

        .zpd-thumb {
          width:72px;
          height:82px;
          padding:0;
          border:1px solid #eadfd3;
          border-radius:6px;
          overflow:hidden;
          background:#fff;
          cursor:pointer;
          transition:.25s;
        }

        .zpd-thumb:hover {
          border-color:#d89b59;
        }

        .zpd-thumb.active {
          border:2px solid var(--zpd-gold);
        }

        .zpd-thumb img {
          width:100%;
          height:100%;
          object-fit:cover;
        }

        .zpd-main-image {
          position:relative;
          height:610px;
          border:1px solid #eee2d5;
          border-radius:10px;
          overflow:hidden;
          background:#f7f1ea;
        }

        .zpd-main-image img {
          width:100%;
          height:100%;
          object-fit:cover;
          transition:transform .6s ease;
        }

        .zpd-main-image:hover img {
          transform:scale(1.045);
        }

        .zpd-image-badge {
          position:absolute;
          left:16px;
          top:16px;
          z-index:5;
          padding:7px 11px;
          background:#15100c;
          color:#fff;
          border-radius:3px;
          font-size:9px;
          font-weight:700;
          letter-spacing:.08em;
        }

        .zpd-discount-badge {
          position:absolute;
          left:16px;
          top:48px;
          z-index:5;
          padding:6px 10px;
          background:#d88a31;
          color:#fff;
          border-radius:3px;
          font-size:9px;
          font-weight:700;
        }

        .zpd-image-heart {
          position:absolute;
          top:16px;
          right:16px;
          z-index:5;

          width:40px;
          height:40px;

          display:grid;
          place-items:center;

          border:1px solid #e7d9ca;
          border-radius:50%;

          background:rgba(255,255,255,.9);

          color:#51392a;
          cursor:pointer;
        }

        .zpd-image-heart.active {
          color:#c37826;
          border-color:#c37826;
        }

        .zpd-image-hint {
          position:absolute;
          left:50%;
          bottom:14px;

          transform:translateX(-50%);

          display:flex;
          align-items:center;
          gap:6px;

          padding:7px 12px;

          border-radius:20px;

          background:rgba(16,10,6,.7);

          color:#fff;

          font-size:9px;

          -webkit-backdrop-filter:blur(6px);
          backdrop-filter:blur(6px);
        }

        .zpd-gallery-bottom {
          grid-column:2;

          display:flex;

          gap:8px;
        }

        .zpd-gallery-bottom button {
          flex:1;

          display:flex;
          align-items:center;
          justify-content:center;

          gap:7px;

          padding:11px;

          border:1px solid #e2d3c3;
          border-radius:5px;

          background:#fff;

          color:#5c4939;

          font-size:10px;
          font-weight:600;

          cursor:pointer;
        }

        .zpd-gallery-bottom button:hover {
          color:var(--zpd-gold);
          border-color:var(--zpd-gold);
        }

        /* =============================
           INFO
        ============================= */

        .zpd-info {
          position:sticky;
          top:110px;
        }

        .zpd-category {
          display:block;

          margin-bottom:8px;

          color:var(--zpd-gold);

          font-size:10px;
          font-weight:700;

          letter-spacing:.16em;
          text-transform:uppercase;
        }

        .zpd-info h1 {
          margin:0;

          font:500 clamp(31px,3vw,43px)/1.05 var(--zpd-serif);

          color:#1a120c;
        }

        .zpd-code {
          margin:8px 0 0;

          color:#988b7f;

          font-size:9px;
        }

        .zpd-rating {
          display:flex;
          align-items:center;

          gap:7px;

          margin:15px 0;
        }

        .zpd-stars {
          display:flex;
          gap:2px;

          color:#da963b;
        }

        .zpd-rating strong {
          font-size:11px;
        }

        .zpd-rating span {
          color:#7b7168;

          font-size:10px;
        }

        /* PRICE */

        .zpd-price-block {
          padding-bottom:18px;

          border-bottom:1px solid #eee2d5;
        }

        .zpd-price-row {
          display:flex;

          align-items:center;

          flex-wrap:wrap;

          gap:10px;
        }

        .zpd-price {
          font-size:28px;
          font-weight:700;

          color:#18110c;
        }

        .zpd-original-price {
          color:#93897f;

          font-size:14px;

          text-decoration:line-through;
        }

        .zpd-off {
          padding:4px 8px;

          border-radius:3px;

          background:#eef8f0;

          color:#278649;

          font-size:9px;
          font-weight:700;
        }

        .zpd-price-block > small {
          display:block;

          margin-top:5px;

          color:#81766d;

          font-size:9px;
        }

        .zpd-description {
          margin:18px 0;

          color:#655b53;

          font-size:12px;

          line-height:1.75;
        }

        /* META */

        .zpd-meta-grid {
          display:grid;

          grid-template-columns:repeat(3,1fr);

          border:1px solid #eee1d3;

          border-radius:7px;

          overflow:hidden;

          background:#fffaf5;
        }

        .zpd-meta-grid > div {
          display:flex;

          align-items:center;

          gap:8px;

          padding:12px;

          border-right:1px solid #eee1d3;

          color:#c67825;
        }

        .zpd-meta-grid > div:last-child {
          border-right:0;
        }

        .zpd-meta-grid span {
          display:flex;

          flex-direction:column;
        }

        .zpd-meta-grid small {
          color:#988b7f;

          font-size:7px;

          letter-spacing:.08em;
        }

        .zpd-meta-grid strong {
          margin-top:3px;

          color:#392b20;

          font-size:9px;
        }

        .zpd-meta-grid .zpd-stock {
          color:#24854b;
        }

        .zpd-out-stock {
          color:#cc4141!important;
        }

        /* =============================
           OPTIONS
        ============================= */

        .zpd-option-section {
          margin-top:22px;
        }

        .zpd-option-heading {
          display:flex;

          justify-content:space-between;

          align-items:center;

          margin-bottom:10px;
        }

        .zpd-option-heading strong {
          font-size:11px;
        }

        .zpd-option-heading span {
          color:#81766d;

          font-size:9px;
        }

        .zpd-size-guide {
          display:flex;

          align-items:center;

          gap:5px;

          border:0;

          background:none;

          color:#b36920;

          font-size:9px;

          cursor:pointer;
        }

        .zpd-purity-options,
        .zpd-size-options {
          display:flex;

          flex-wrap:wrap;

          gap:7px;
        }

        .zpd-purity-options button,
        .zpd-size-options button {
          min-width:55px;

          height:38px;

          display:flex;

          align-items:center;

          justify-content:center;

          gap:5px;

          border:1px solid #dfd1c3;

          border-radius:5px;

          background:#fff;

          color:#4f4035;

          font-size:10px;

          cursor:pointer;

          transition:.2s;
        }

        .zpd-purity-options button:hover,
        .zpd-size-options button:hover {
          border-color:#c67b2c;
        }

        .zpd-purity-options button.active,
        .zpd-size-options button.active {
          border-color:#c77822;

          background:#fff5e8;

          color:#b3661c;

          font-weight:700;
        }

        /* =============================
           QTY
        ============================= */

        .zpd-qty-row {
          display:flex;

          align-items:center;

          justify-content:space-between;

          margin:23px 0 15px;
        }

        .zpd-qty-row > strong {
          font-size:11px;
        }

        .zpd-qty {
          display:grid;

          grid-template-columns:38px 44px 38px;

          border:1px solid #dfd2c5;

          border-radius:5px;

          overflow:hidden;
        }

        .zpd-qty button,
        .zpd-qty span {
          height:37px;

          display:grid;

          place-items:center;
        }

        .zpd-qty button:disabled { opacity: .45; cursor: not-allowed; }

        .zpd-qty button {
          border:0;

          background:#fffaf5;

          cursor:pointer;
        }

        .zpd-qty span {
          border-left:1px solid #e7dbce;
          border-right:1px solid #e7dbce;

          font-size:11px;
          font-weight:700;
        }

        /* =============================
           ACTIONS
        ============================= */

        .zpd-actions {
          display:grid;

          grid-template-columns:1fr 1fr;

          gap:9px;
        }

        .zpd-primary-btn,
        .zpd-buy-btn {
          min-height:48px;

          display:flex;

          align-items:center;

          justify-content:center;

          gap:8px;

          border-radius:5px;

          font-size:10px;
          font-weight:700;

          letter-spacing:.04em;

          cursor:pointer;
        }

        .zpd-primary-btn {
          border:1px solid #cd832d;

          background:linear-gradient(
            90deg,
            #e6a23a,
            #f2be62
          );

          color:#201306;

          text-decoration:none;
        }

        .zpd-buy-btn {
          border:1px solid #24170e;

          background:#17100b;

          color:#fff;
        }

        .zpd-primary-btn:disabled,
        .zpd-buy-btn:disabled {
          opacity:.45;

          cursor:not-allowed;
        }

        .zpd-wishlist-btn {
          width:100%;

          min-height:42px;

          margin-top:8px;

          display:flex;

          align-items:center;

          justify-content:center;

          gap:7px;

          border:1px solid #e3d7ca;

          border-radius:5px;

          background:#fff;

          color:#554438;

          font-size:9px;
          font-weight:700;

          cursor:pointer;
        }

        .zpd-wishlist-btn.active {
          border-color:#c67b2c;

          color:#b76a1d;

          background:#fff9f2;
        }

        /* =============================
           DELIVERY
        ============================= */

        .zpd-delivery-card {
          margin-top:18px;

          padding:16px;

          border:1px solid #eadccb;

          border-radius:7px;

          background:#fffaf5;
        }

        .zpd-delivery-title {
          display:flex;

          align-items:center;

          gap:9px;

          color:#c27725;
        }

        .zpd-delivery-title > div {
          display:flex;

          flex-direction:column;
        }

        .zpd-delivery-title strong {
          color:#2c2119;

          font-size:10px;
        }

        .zpd-delivery-title small {
          margin-top:2px;

          color:#7d7167;

          font-size:8px;
        }

        .zpd-pin-form {
          display:flex;

          margin-top:12px;
        }

        .zpd-pin-form input {
          flex:1;

          min-width:0;

          padding:11px 12px;

          border:1px solid #dfd1c2;

          border-radius:5px 0 0 5px;

          outline:none;

          font-size:10px;
        }

        .zpd-pin-form input:focus {
          border-color:#c77822;
        }

        .zpd-pin-form button {
          padding:0 16px;

          border:0;

          border-radius:0 5px 5px 0;

          background:#21150d;

          color:#fff;

          font-size:9px;
          font-weight:700;

          cursor:pointer;
        }

        .zpd-pin-error {
          margin:8px 0 0;

          color:#c84242;

          font-size:9px;
        }

        .zpd-pin-success {
          display:flex;

          gap:7px;

          margin-top:10px;

          color:#2c924f;
        }

        .zpd-pin-success span {
          display:flex;

          flex-direction:column;

          color:#71675e;

          font-size:8px;
        }

        .zpd-pin-success strong {
          margin-bottom:2px;

          color:#2d8b4b;

          font-size:9px;
        }

        /* =============================
           TRUST
        ============================= */

        .zpd-trust {
          display:grid;

          grid-template-columns:1fr 1fr;

          gap:8px;

          margin-top:15px;
        }

        .zpd-trust > div {
          display:flex;

          align-items:center;

          gap:8px;

          padding:10px;

          border:1px solid #eee1d4;

          border-radius:5px;

          color:#c87926;
        }

        .zpd-trust span {
          display:flex;

          flex-direction:column;
        }

        .zpd-trust strong {
          color:#392c22;

          font-size:8px;
        }

        .zpd-trust small {
          margin-top:2px;

          color:#81756c;

          font-size:7px;
        }

        /* =============================
           DETAILS
        ============================= */

        .zpd-details {
          padding:48px 0;

          border-top:1px solid #eee2d6;

          border-bottom:1px solid #eee2d6;

          background:#fffaf6;
        }

        .zpd-tabs {
          display:flex;

          gap:30px;

          border-bottom:1px solid #e6d9cb;
        }

        .zpd-tabs button {
          position:relative;

          padding:0 0 13px;

          border:0;

          background:none;

          color:#776c63;

          font-size:10px;
          font-weight:600;

          cursor:pointer;
        }

        .zpd-tabs button.active {
          color:#b66a1e;
        }

        .zpd-tabs button.active::after {
          content:"";

          position:absolute;

          left:0;
          right:0;
          bottom:-1px;

          height:2px;

          background:#c77822;
        }

        .zpd-tab-content {
          max-width:850px;

          padding-top:28px;
        }

        .zpd-tab-label {
          display:block;

          margin-bottom:7px;

          color:#c77822;

          font-size:9px;
          font-weight:700;

          letter-spacing:.12em;
        }

        .zpd-tab-content h2 {
          margin:0 0 14px;

          font:500 30px var(--zpd-serif);
        }

        .zpd-tab-content p {
          color:#6d6259;

          font-size:11px;

          line-height:1.8;
        }

        .zpd-specifications {
          display:grid;

          grid-template-columns:repeat(3,1fr);

          gap:10px;
        }

        .zpd-specifications > div {
          display:flex;

          flex-direction:column;

          padding:15px;

          border:1px solid #e9ddcf;

          border-radius:6px;

          background:#fff;
        }

        .zpd-specifications span {
          color:#91857a;

          font-size:8px;
        }

        .zpd-specifications strong {
          margin-top:5px;

          font-size:10px;
        }

        .zpd-care-content {
          max-width:700px;
        }

        /* =============================
           MOBILE ACCORDION
        ============================= */

        .zpd-mobile-info {
          display:none;
        }

        .zpd-accordion {
          border-bottom:1px solid #eaddce;
        }

        .zpd-accordion button {
          width:100%;

          display:flex;

          justify-content:space-between;

          align-items:center;

          padding:15px 0;

          border:0;

          background:none;

          font-size:11px;

          cursor:pointer;
        }

        .zpd-accordion p {
          padding:0 0 15px;

          color:#70665e;

          font-size:10px;

          line-height:1.7;
        }

        /* =============================
           RELATED
        ============================= */

        .zpd-related {
          padding:48px 0 60px;
        }

        .zpd-related-heading {
          display:flex;

          align-items:flex-end;

          justify-content:space-between;

          margin-bottom:20px;
        }

        .zpd-related-heading > div > span {
          color:#c77822;

          font-size:9px;
          font-weight:700;

          letter-spacing:.12em;
        }

        .zpd-related-heading h2 {
          margin:5px 0 0;

          font:500 30px var(--zpd-serif);
        }

        .zpd-related-heading > a {
          display:flex;

          align-items:center;

          gap:4px;

          color:#b66b1f;

          text-decoration:none;

          font-size:9px;
          font-weight:700;
        }

        .zpd-related-grid {
          display:grid;

          grid-template-columns:repeat(4,1fr);

          gap:15px;
        }

        /* =============================
           NOT FOUND
        ============================= */

        .zpd-product-not-found {
          min-height:65vh;

          display:flex;

          flex-direction:column;

          align-items:center;

          justify-content:center;

          gap:15px;

          text-align:center;

          color:#b97529;
        }

        .zpd-product-not-found h2 {
          color:#23170f;
        }

        /* =============================
           TABLET
        ============================= */

        @media(max-width:1000px) {

          .zpd-product-grid {
            grid-template-columns:1fr 1fr;
            gap:25px;
          }

          .zpd-main-image {
            height:520px;
          }

          .zpd-info {
            position:static;
          }

          .zpd-meta-grid {
            grid-template-columns:1fr;
          }

          .zpd-meta-grid > div {
            border-right:0;

            border-bottom:1px solid #eee1d3;
          }

          .zpd-meta-grid > div:last-child {
            border-bottom:0;
          }

          .zpd-related-grid {
            grid-template-columns:repeat(2,1fr);
          }

        }

        /* =============================
           MOBILE
        ============================= */

        @media(max-width:760px) {

          .zpd-main {
            padding-top:20px;
          }

          .zpd-product-grid {
            grid-template-columns:1fr;
            gap:25px;
          }

          .zpd-gallery {
            grid-template-columns:1fr;
          }

          .zpd-thumbnails {
            order:2;

            flex-direction:row;

            overflow-x:auto;
          }

          .zpd-thumb {
            flex:0 0 65px;

            width:65px;

            height:70px;
          }

          .zpd-main-image {
            order:1;

            height:470px;
          }

          .zpd-gallery-bottom {
            order:3;

            grid-column:auto;
          }

          .zpd-info h1 {
            font-size:33px;
          }

          .zpd-actions {
            grid-template-columns:1fr;
          }

          .zpd-trust {
            grid-template-columns:1fr 1fr;
          }

          .zpd-details {
            display:none;
          }

          .zpd-mobile-info {
            display:block;

            padding:15px 0 30px;

            background:#fffaf6;

            border-top:1px solid #eadccd;

            border-bottom:1px solid #eadccd;
          }

          .zpd-related-grid {
            grid-template-columns:repeat(2,1fr);
          }

        }

        /* =============================
           SMALL MOBILE
        ============================= */

        @media(max-width:480px) {

          .zpd-shell {
            width:94%;
          }

          .zpd-main-image {
            height:390px;
          }

          .zpd-info h1 {
            font-size:29px;
          }

          .zpd-price {
            font-size:24px;
          }

          .zpd-meta-grid {
            grid-template-columns:1fr;
          }

          .zpd-trust {
            grid-template-columns:1fr;
          }

          .zpd-gallery-bottom {
            flex-direction:column;
          }

          .zpd-related-grid {
            grid-template-columns:1fr;
          }

          .zpd-related-heading {
            align-items:flex-start;

            gap:10px;
          }

          .zpd-related-heading h2 {
            font-size:25px;
          }

        }

      `}</style>
    </>
  );
}
