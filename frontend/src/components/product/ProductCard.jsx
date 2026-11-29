import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Eye,
  ShoppingBag,
  Star,
  Sparkles,
  Check,
} from 'lucide-react';
import { motion } from 'framer-motion';

import SmartImage from '../common/SmartImage';

import {
  useCartStore,
  useAuthStore,
} from '../../store/useStore';

import { authAPI } from '../../services/api';

import toast from 'react-hot-toast';

const ProductCard = ({ product }) => {
  const [wishlisted, setWishlisted] = useState(false);
  const [adding, setAdding] = useState(false);

  const addItem = useCartStore(
    (state) => state.addItem
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const image =
    product?.images?.[0]?.full || '';

  const thumb =
    product?.images?.[0]?.thumb || image;

  const placeholder =
    product?.images?.[0]?.placeholder || '';

  const price =
    Number(product?.price || 0);

  const originalPrice =
    Number(product?.originalPrice || 0);

  const calculatedDiscount =
    originalPrice > price
      ? Math.round(
          ((originalPrice - price) /
            originalPrice) *
            100
        )
      : 0;

  const discount =
    product?.discount ||
    calculatedDiscount;

  const rating =
    Number(product?.rating || 0);

  const reviews =
    Number(product?.numReviews || 0);

  const handleAddToCart = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!product?.inStock) {
      toast.error('This product is out of stock');
      return;
    }

    setAdding(true);

    try {
      if (addItem(product, 1) !== true) return;

      toast.success(
        `${product.name} added to cart! 🛍️`
      );
    } catch (error) {
      toast.error('Unable to add product to cart');
    } finally {
      setTimeout(() => {
        setAdding(false);
      }, 900);
    }
  };

  const handleWishlist = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isAuthenticated) {
      toast.error(
        'Please login to save products to your wishlist'
      );

      return;
    }

    try {
      await authAPI.toggleWishlist(product._id);

      setWishlisted((current) => {
        const next = !current;

        toast.success(
          next
            ? 'Added to wishlist ❤️'
            : 'Removed from wishlist'
        );

        return next;
      });
    } catch (error) {
      toast.error(
        'Unable to update wishlist'
      );
    }
  };

  const badgeClass =
    String(product?.badge || '')
      .toLowerCase()
      .replace(/\s+/g, '-');

  return (
    <>
      <motion.article
        className="zpc-card"
        initial={{
          opacity: 0,
          y: 20,
        }}
        whileInView={{
          opacity: 1,
          y: 0,
        }}
        viewport={{
          once: true,
          amount: 0.15,
        }}
        transition={{
          duration: 0.4,
        }}
      >
        {/* =====================================
            IMAGE
        ===================================== */}

        <div className="zpc-image-area">

          <Link
            to={`/product/${product.slug}`}
            className="zpc-image-link"
          >
            <SmartImage
              src={image}
              thumb={thumb}
              placeholder={placeholder}
              alt={product?.name || 'Zewelra jewellery'}
              useThumb
              style={{
                width: '100%',
                height: '100%',
              }}
            />
          </Link>

          {/* Badge */}

          {product?.badge && (
            <span
              className={`zpc-badge zpc-badge-${badgeClass}`}
            >
              {product.badge}
            </span>
          )}

          {/* Discount */}

          {discount > 0 && (
            <span className="zpc-discount">
              {discount}% OFF
            </span>
          )}

          {/* Floating actions */}

          <div className="zpc-actions">

            <button
              type="button"
              className={
                wishlisted
                  ? 'zpc-action-btn active'
                  : 'zpc-action-btn'
              }
              onClick={handleWishlist}
              title="Wishlist"
              aria-label="Wishlist"
            >
              <Heart
                size={16}
                fill={
                  wishlisted
                    ? 'currentColor'
                    : 'none'
                }
              />
            </button>

            <Link
              to={`/product/${product.slug}`}
              className="zpc-action-btn"
              title="View Product"
              aria-label="View Product"
            >
              <Eye size={16} />
            </Link>

          </div>

          {/* Image bottom overlay */}

          <div className="zpc-image-footer">

            <span>
              <Sparkles size={12} />
              Zewelra Select
            </span>

            {product?.inStock && (
              <span className="zpc-ready">
                <Check size={11} />
                Ready to Ship
              </span>
            )}

          </div>

        </div>

        {/* =====================================
            PRODUCT INFO
        ===================================== */}

        <div className="zpc-info">

          <span className="zpc-category">
            {product?.category || 'JEWELLERY'}
          </span>

          <h3>
            <Link to={`/product/${product.slug}`}>
              {product?.name || 'Zewelra Jewellery'}
            </Link>
          </h3>

          {/* Rating */}

          <div className="zpc-rating">

            <div className="zpc-stars">

              {[...Array(5)].map((_, index) => (
                <Star
                  key={index}
                  size={12}
                  strokeWidth={1.6}
                  fill={
                    index < Math.round(rating)
                      ? 'currentColor'
                      : 'none'
                  }
                />
              ))}

            </div>

            <span className="zpc-rating-number">
              {rating
                ? rating.toFixed(1)
                : 'New'}
            </span>

            <span className="zpc-review-count">
              ({reviews})
            </span>

          </div>

          {/* Price */}

          <div className="zpc-price-row">

            <span className="zpc-price">
              ₹{price.toLocaleString('en-IN')}
            </span>

            {originalPrice > price && (
              <span className="zpc-original-price">
                ₹
                {originalPrice.toLocaleString(
                  'en-IN'
                )}
              </span>
            )}

          </div>

          <small className="zpc-tax">
            Inclusive of all taxes
          </small>

          {/* Cart button */}

          <button
            type="button"
            className={
              adding
                ? 'zpc-cart-btn adding'
                : 'zpc-cart-btn'
            }
            onClick={handleAddToCart}
            disabled={!product?.inStock || adding}
          >
            {!product?.inStock ? (
              'OUT OF STOCK'
            ) : adding ? (
              <>
                <Check size={15} />
                ADDED
              </>
            ) : (
              <>
                <ShoppingBag size={15} />
                ADD TO CART
              </>
            )}
          </button>

        </div>
      </motion.article>

      {/* =====================================
          CSS MERGED HERE
      ===================================== */}

      <style>{`

        .zpc-card {
          width:100%;
          overflow:hidden;

          border:1px solid #eee1d3;
          border-radius:9px;

          background:#fff;

          font-family:
            'Jost',
            Arial,
            sans-serif;

          transition:
            transform .3s ease,
            box-shadow .3s ease,
            border-color .3s ease;
        }

        .zpc-card:hover {
          transform:
            translateY(-5px);

          border-color:#dfb37e;

          box-shadow:
            0 18px 45px
            rgba(69,42,20,.10);
        }


        /* ==========================
           IMAGE
        ========================== */

        .zpc-image-area {
          position:relative;

          height:290px;

          overflow:hidden;

          background:#f8f3ed;
        }

        .zpc-image-link {
          display:block;

          width:100%;
          height:100%;
        }

        .zpc-image-link img {
          width:100%;
          height:100%;

          display:block;

          object-fit:cover;

          transition:
            transform .6s ease;
        }

        .zpc-card:hover
        .zpc-image-link img {
          transform:
            scale(1.055);
        }


        /* ==========================
           BADGES
        ========================== */

        .zpc-badge {
          position:absolute;

          left:12px;
          top:12px;

          z-index:4;

          padding:
            6px 9px;

          border-radius:3px;

          color:#fff;

          background:#17100b;

          font-size:8px;
          font-weight:700;

          letter-spacing:.08em;

          text-transform:uppercase;
        }

        .zpc-badge-bestseller {
          background:#c8892d;
        }

        .zpc-badge-new {
          background:#357f56;
        }

        .zpc-badge-hot {
          background:#bd4b3c;
        }

        .zpc-badge-premium {
          background:#36231a;
        }

        .zpc-badge-sale {
          background:#b64137;
        }

        .zpc-discount {
          position:absolute;

          left:12px;
          top:43px;

          z-index:4;

          padding:
            5px 8px;

          border-radius:3px;

          background:#fff;

          color:#ba6e20;

          font-size:8px;
          font-weight:700;

          box-shadow:
            0 4px 15px
            rgba(0,0,0,.08);
        }


        /* ==========================
           ACTIONS
        ========================== */

        .zpc-actions {
          position:absolute;

          top:12px;
          right:12px;

          z-index:5;

          display:flex;

          flex-direction:column;

          gap:7px;

          transform:
            translateX(55px);

          opacity:0;

          transition:
            .3s ease;
        }

        .zpc-card:hover
        .zpc-actions {
          opacity:1;

          transform:
            translateX(0);
        }

        .zpc-action-btn {
          width:36px;
          height:36px;

          display:grid;

          place-items:center;

          padding:0;

          border:
            1px solid
            rgba(229,213,196,.95);

          border-radius:50%;

          background:
            rgba(255,255,255,.92);

          color:#3b2d22;

          cursor:pointer;

          text-decoration:none;

          -webkit-backdrop-filter:
            blur(7px);

          backdrop-filter:
            blur(7px);

          transition:
            .2s ease;
        }

        .zpc-action-btn:hover {
          border-color:#c47a28;

          background:#c47a28;

          color:#fff;
        }

        .zpc-action-btn.active {
          border-color:#bb5a4b;

          background:#fff1ef;

          color:#bb4d40;
        }


        /* ==========================
           IMAGE FOOTER
        ========================== */

        .zpc-image-footer {
          position:absolute;

          left:0;
          right:0;
          bottom:0;

          z-index:4;

          display:flex;

          align-items:center;

          justify-content:
            space-between;

          gap:8px;

          padding:
            9px 11px;

          background:
            linear-gradient(
              180deg,
              transparent,
              rgba(15,9,5,.72)
            );

          color:#fff;

          font-size:7px;

          pointer-events:none;
        }

        .zpc-image-footer > span {
          display:flex;

          align-items:center;

          gap:5px;
        }

        .zpc-image-footer svg {
          color:#e8a744;
        }

        .zpc-ready {
          color:#e7f8e9;
        }


        /* ==========================
           INFO
        ========================== */

        .zpc-info {
          padding:
            14px 14px 15px;
        }

        .zpc-category {
          display:block;

          margin-bottom:5px;

          color:#b96d1f;

          font-size:8px;

          font-weight:700;

          letter-spacing:.11em;

          text-transform:uppercase;
        }

        .zpc-info h3 {
          min-height:36px;

          margin:0;

          font:
            600
            15px/1.25
            'Cormorant Garamond',
            Georgia,
            serif;
        }

        .zpc-info h3 a {
          color:#251a12;

          text-decoration:none;

          transition:
            color .2s;
        }

        .zpc-info h3 a:hover {
          color:#b7691d;
        }


        /* ==========================
           RATING
        ========================== */

        .zpc-rating {
          display:flex;

          align-items:center;

          gap:5px;

          margin-top:8px;
        }

        .zpc-stars {
          display:flex;

          gap:1px;

          color:#d99838;
        }

        .zpc-rating-number {
          color:#3a2e25;

          font-size:8px;

          font-weight:700;
        }

        .zpc-review-count {
          color:#91867c;

          font-size:8px;
        }


        /* ==========================
           PRICE
        ========================== */

        .zpc-price-row {
          display:flex;

          align-items:center;

          flex-wrap:wrap;

          gap:7px;

          margin-top:9px;
        }

        .zpc-price {
          color:#17100b;

          font-size:14px;

          font-weight:700;
        }

        .zpc-original-price {
          color:#92887f;

          font-size:10px;

          text-decoration:
            line-through;
        }

        .zpc-tax {
          display:block;

          margin-top:3px;

          color:#9a8f84;

          font-size:7px;
        }


        /* ==========================
           CART
        ========================== */

        .zpc-cart-btn {
          width:100%;

          min-height:40px;

          margin-top:12px;

          display:flex;

          align-items:center;

          justify-content:center;

          gap:7px;

          border:
            1px solid
            #ce822c;

          border-radius:5px;

          background:
            linear-gradient(
              90deg,
              #e6a23a,
              #f0bb5c
            );

          color:#211307;

          font-size:9px;

          font-weight:700;

          letter-spacing:.04em;

          cursor:pointer;

          transition:
            transform .2s,
            box-shadow .2s;
        }

        .zpc-cart-btn:hover:not(:disabled) {
          transform:
            translateY(-1px);

          box-shadow:
            0 7px 15px
            rgba(192,121,34,.18);
        }

        .zpc-cart-btn.adding {
          background:#eaf6ed;

          border-color:#7cad87;

          color:#327249;
        }

        .zpc-cart-btn:disabled {
          opacity:.6;

          cursor:not-allowed;

          background:#ece7e1;

          border-color:#ded5cd;

          color:#81776e;
        }


        /* ==========================
           TABLET
        ========================== */

        @media(max-width:900px) {

          .zpc-image-area {
            height:255px;
          }

          .zpc-actions {
            opacity:1;

            transform:none;
          }

        }


        /* ==========================
           MOBILE
        ========================== */

        @media(max-width:600px) {

          .zpc-image-area {
            height:270px;
          }

          .zpc-card:hover {
            transform:none;
          }

          .zpc-info {
            padding:
              12px;
          }

          .zpc-info h3 {
            min-height:auto;

            font-size:16px;
          }

          .zpc-actions {
            opacity:1;

            transform:none;
          }

        }

      `}</style>
    </>
  );
};

export default ProductCard;
