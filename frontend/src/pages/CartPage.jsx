import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { productAPI } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  RefreshCw,
  Lock,
  Gift,
  Check,
} from 'lucide-react';

import { useCartStore } from '../store/useStore';
import SmartImage from '../components/common/SmartImage';
import { FREE_SHIPPING_THRESHOLD, getShippingPrice, useShippingConfig, liveShippingPrice } from '../config/commerce';

export default function CartPage() {
  const {
    items,
    updateQty,
    removeItem,
  } = useCartStore();

  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const shipping = useShippingConfig();

  const stockOf = (item) => {
    if (item.inStock === false || item.manualInStock === false) return 0;
    const stock = item.availableQuantity ?? item.stockQuantity;
    return Number.isSafeInteger(stock) && stock >= 0 ? stock : null;
  };
  const productTotal = (item) => items.filter(row =>
    String(row.productId) === String(item.productId)
  ).reduce((sum, row) => sum + Number(row.qty), 0);
  const canIncrease = (item) => {
    const stock = stockOf(item);
    return Number(item.qty) < 20 && (stock === null || productTotal(item) < stock);
  };
  const handleCheckout = async () => {
    if (lock.current) return;
    lock.current = true;
    setChecking(true);
    const snapshot = useCartStore.getState().items;
    try {
      if (!snapshot.length || snapshot.length > 100) throw new Error('Please review your cart.');
      const groups = new Map();
      for (const item of snapshot) {
        if (!item.slug || !Number.isSafeInteger(Number(item.qty)) || Number(item.qty) < 1 || Number(item.qty) > 20) {
          throw new Error('Please review your cart quantities and products.');
        }
        if (!groups.has(item.slug)) groups.set(item.slug, []);
        groups.get(item.slug).push(item);
      }
      // Sequential requests avoid a large burst against the API rate limiter.
      const totals = new Map();
      for (const [slug, rows] of groups) {
        const response = await productAPI.getBySlug(slug);
        const product = response?.data?.product;
        if (!product || product.slug !== slug || !product._id) throw new Error('A product is no longer available.');
        const id = String(product._id);
        const stock = stockOf(product);
        const total = (totals.get(id) || 0) + rows.reduce((sum, row) => sum + Number(row.qty), 0);
        totals.set(id, total);
        if (stock === null || stock < total) throw new Error(`${product.name}: insufficient or unverified stock. Please adjust your cart.`);
        if (rows.some(row => Number(row.price) !== Number(product.price))) throw new Error(`${product.name}: price changed. Please remove and add the product again.`);
      }
      if (useCartStore.getState().items !== snapshot) throw new Error('Cart changed. Please try again.');
      navigate('/checkout');
    } catch (error) {
      toast.error(error.response?.status === 404 ? 'A product is no longer available. Please review your cart.' : error.response || error.code ? 'Unable to verify stock. Please try again.' : error.message || 'Unable to verify stock.');
    } finally {
      lock.current = false;
      setChecking(false);
    }
  };

  /* =========================================================
     CART CALCULATION
     Store subtotal ko use nahi kar rahe.
     Direct items se calculate hoga.
  ========================================================= */

  const subtotal = items.reduce((sum, item) => {
    const price = Number(item?.price || 0);
    const qty = Number(item?.qty || 1);

    return sum + price * qty;
  }, 0);

  const FREE_SHIPPING_LIMIT = shipping.data?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;

  const shippingPrice = shipping.data ? liveShippingPrice(subtotal, shipping.data) : getShippingPrice(subtotal);

  const total =
    subtotal + shippingPrice;

  const remainingForFreeShipping =
    Math.max(
      FREE_SHIPPING_LIMIT - subtotal,
      0
    );

  const freeShippingProgress =
    Math.min(
      FREE_SHIPPING_LIMIT === 0 ? 100 : (subtotal / FREE_SHIPPING_LIMIT) * 100,
      100
    );

  /* =========================================================
     HELPERS
  ========================================================= */

  const getProductId = (item) =>
    item?.productId ||
    item?._id ||
    item?.id ||
    item?.slug;

  const getProductImage = (item) =>
    item?.image ||
    item?.images?.[0]?.full ||
    item?.images?.[0]?.thumb ||
    '';

  const handleDecrease = (item) => {
    const id = item.variantKey || getProductId(item);

    if (!id) return;

    if (Number(item.qty) <= 1) {
      removeItem(id);
      return;
    }

    updateQty(
      id,
      Number(item.qty) - 1
    );
  };

  const handleIncrease = (item) => {
    const id = item.variantKey || getProductId(item);

    if (!id || !canIncrease(item)) return;

    updateQty(
      id,
      Number(item.qty) + 1
    );
  };

  const handleRemove = (item) => {
    const id = item.variantKey || getProductId(item);

    if (!id) return;

    removeItem(id);
  };

  /* =========================================================
     EMPTY CART
  ========================================================= */

  if (!items.length) {
    return (
      <>
        <div className="zc-empty-page">

          <div className="zc-empty-icon">
            <ShoppingBag size={42} />
          </div>

          <span className="zc-empty-label">
            YOUR ZEWELRA CART
          </span>

          <h1>
            Your Cart Is Empty
          </h1>

          <p>
            Your next favourite piece of jewellery
            is waiting for you.
          </p>

          <Link
            to="/collections"
            className="zc-primary-btn"
          >
            EXPLORE COLLECTION
          </Link>

        </div>

        <CartStyles />
      </>
    );
  }

  return (
    <>
      <div className="zc-page">

        {/* =====================================================
            HEADER
        ===================================================== */}

        <section className="zc-header">

          <div className="zc-shell">

            <span className="zc-eyebrow">
              YOUR SHOPPING BAG
            </span>

            <h1>
              Your Cart

              <span>
                {items.length}{' '}
                {items.length === 1
                  ? 'item'
                  : 'items'}
              </span>
            </h1>

          </div>

        </section>

        {/* =====================================================
            FREE SHIPPING PROGRESS
        ===================================================== */}

        <section className="zc-shipping-progress">

          <div className="zc-shell">

            <div className="zc-progress-head">

              <div>

                <Truck size={17} />

                {shippingPrice === 0 ? (
                  <span>
                    <strong>
                      You've unlocked FREE shipping!
                    </strong>

                    Your order qualifies for free delivery.
                  </span>
                ) : (
                  <span>
                    <strong>
                      Add ₹
                      {remainingForFreeShipping.toLocaleString(
                        'en-IN'
                      )}{' '}
                      more for FREE shipping
                    </strong>

                    Free delivery on orders of ₹{FREE_SHIPPING_LIMIT.toLocaleString('en-IN')} or more.
                  </span>
                )}

              </div>

              {shippingPrice === 0 && (
                <Check
                  className="zc-progress-check"
                  size={20}
                />
              )}

            </div>

            <div className="zc-progress-track">

              <div
                className="zc-progress-fill"
                style={{
                  width: `${freeShippingProgress}%`,
                }}
              />

            </div>

          </div>

        </section>

        {/* =====================================================
            CART
        ===================================================== */}

        <main className="zc-main">

          <div className="zc-shell zc-layout">

            {/* =================================================
                LEFT - ITEMS
            ================================================= */}

            <div className="zc-products">

              <div className="zc-products-title">

                <span>
                  YOUR SELECTION
                </span>

                <strong>
                  {items.length}{' '}
                  {items.length === 1
                    ? 'Piece'
                    : 'Pieces'}
                </strong>

              </div>

              {items.map((item, index) => {
                const productId =
                  getProductId(item);

                const image =
                  getProductImage(item);

                const itemPrice =
                  Number(item?.price || 0);

                const itemQty =
                  Number(item?.qty || 1);

                const itemTotal =
                  itemPrice * itemQty;

                return (
                  <article
                    key={
                      item.variantKey || productId ||
                      `${item.name}-${index}`
                    }
                    className="zc-cart-item"
                  >

                    {/* IMAGE */}

                    <Link
                      to={
                        item?.slug
                          ? `/product/${item.slug}`
                          : '/collections'
                      }
                      className="zc-image"
                    >

                      {image ? (
                        <SmartImage
                          src={image}
                          thumb={image}
                          placeholder={
                            item?.placeholder
                          }
                          alt={
                            item?.name ||
                            'Zewelra Jewellery'
                          }
                          style={{
                            width: '100%',
                            height: '100%',
                          }}
                        />
                      ) : (
                        <div className="zc-image-placeholder">
                          💎
                        </div>
                      )}

                    </Link>

                    {/* PRODUCT INFO */}

                    <div className="zc-product-info">

                      <span className="zc-category">
                        {item?.category ||
                          'ZEWELRA JEWELLERY'}
                      </span>

                      <Link
                        to={
                          item?.slug
                            ? `/product/${item.slug}`
                            : '/collections'
                        }
                        className="zc-product-name"
                      >
                        {item?.name ||
                          'Zewelra Jewellery'}
                      </Link>

                      {(item?.selectedPurity ||
                        item?.selectedSize) && (

                        <div className="zc-options">

                          {item?.selectedPurity && (
                            <span>
                              Finish:{' '}
                              <strong>
                                {item.selectedPurity}
                              </strong>
                            </span>
                          )}

                          {item?.selectedSize && (
                            <span>
                              Size:{' '}
                              <strong>
                                {item.selectedSize}
                              </strong>
                            </span>
                          )}

                        </div>

                      )}

                      <div className="zc-single-price">

                        ₹
                        {itemPrice.toLocaleString(
                          'en-IN'
                        )}

                      </div>

                      <p className="zc-stock-note" role="status">
                        {stockOf(item) === 0 ? 'Out of stock (last known)' : stockOf(item) === null ? 'Stock checked before checkout' : productTotal(item) > stockOf(item) ? `Reduce quantity: last known stock ${stockOf(item)}` : `${stockOf(item)} units available (last checked)`}
                      </p>
                      {/* QTY */}

                      <div className="zc-qty">

                        <button
                          type="button"
                          onClick={() =>
                            handleDecrease(item)
                          }
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>

                        <span>
                          {itemQty}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleIncrease(item)
                          }
                          disabled={!canIncrease(item) || checking}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>

                      </div>

                    </div>

                    {/* RIGHT */}

                    <div className="zc-item-right">

                      <strong className="zc-item-total">

                        ₹
                        {itemTotal.toLocaleString(
                          'en-IN'
                        )}

                      </strong>

                      <button
                        type="button"
                        className="zc-remove-btn"
                        onClick={() =>
                          handleRemove(item)
                        }
                      >

                        <Trash2 size={16} />

                        Remove

                      </button>

                    </div>

                  </article>
                );
              })}

              <Link
                to="/collections"
                className="zc-continue"
              >
                <ArrowLeft size={14} />
                Continue Shopping
              </Link>

              {/* TRUST ROW */}

              <div className="zc-cart-trust">

                <div>
                  <ShieldCheck size={20} />

                  <span>
                    <strong>
                      Quality Checked
                    </strong>
                    Curated Jewellery
                  </span>
                </div>

                <div>
                  <Truck size={20} />

                  <span>
                    <strong>
                      Secure Shipping
                    </strong>
                    Safe Delivery
                  </span>
                </div>

                <div>
                  <RefreshCw size={20} />

                  <span>
                    <strong>
                      Easy Returns
                    </strong>
                    Hassle-Free Support
                  </span>
                </div>

              </div>

            </div>

            {/* =================================================
                RIGHT - ORDER SUMMARY
            ================================================= */}

            <aside className="zc-summary">

              <div className="zc-summary-title">

                <span>
                  ORDER DETAILS
                </span>

                <h2>
                  Order Summary
                </h2>

              </div>

              <div className="zc-summary-lines">

                <div>
                  <span>
                    Subtotal
                  </span>

                  <strong>
                    ₹
                    {subtotal.toLocaleString(
                      'en-IN'
                    )}
                  </strong>
                </div>

                <div>
                  <span>
                    Shipping
                  </span>

                  <strong
                    className={
                      shippingPrice === 0
                        ? 'zc-free'
                        : ''
                    }
                  >

                    {shippingPrice === 0
                      ? 'FREE'
                      : `₹${shippingPrice.toLocaleString(
                          'en-IN'
                        )}`}

                  </strong>
                </div>

                <div>
                  <span>
                    Taxes
                  </span>

                  <strong>
                    Included
                  </strong>
                </div>

              </div>

              {shippingPrice > 0 && (

                <div className="zc-free-shipping-note">

                  <Truck size={15} />

                  Add ₹
                  {remainingForFreeShipping.toLocaleString(
                    'en-IN'
                  )}{' '}
                  more for free shipping.

                </div>

              )}

              {shippingPrice === 0 && (

                <div className="zc-free-shipping-note success">

                  <Check size={15} />

                  Free shipping applied.

                </div>

              )}

              {/* COUPON PLACEHOLDER */}

              <div className="zc-coupon">

                <Gift size={17} />

                <input
                  type="text"
                  placeholder="Coupons not available" disabled
                />

                <button type="button" disabled>
                  APPLY
                </button>

              </div>

              {/* TOTAL */}

              <div className="zc-total">

                <span>
                  Total
                </span>

                <strong>
                  ₹
                  {total.toLocaleString(
                    'en-IN'
                  )}
                </strong>

              </div>

              <small className="zc-tax">
                Inclusive of all applicable taxes
              </small>

              <button
                type="button"
                className="zc-checkout-btn"
                onClick={handleCheckout}
                disabled={checking || !shipping.data || shipping.isError}
              >

                <ShoppingBag size={16} />

                {checking ? 'CHECKING STOCK...' : 'PROCEED TO CHECKOUT'}

              </button>

              {(!shipping.data || shipping.isError) && <p role="status">Shipping charges are being verified. <button type="button" onClick={() => shipping.refetch()}>Retry</button></p>}
              {/* SECURITY */}

              <div className="zc-security">

                <div>
                  <Lock size={14} />
                  Secure Checkout
                </div>

                <div>
                  <ShieldCheck size={14} />
                  Quality Checked Products
                </div>

                <div>
                  <RefreshCw size={14} />
                  Easy Returns & Exchange
                </div>

              </div>

              <div className="zc-secure-footer">

                <Lock size={12} />

                100% Safe & Encrypted Checkout

              </div>

            </aside>

          </div>

        </main>

      </div>

      <CartStyles />
    </>
  );
}

/* =========================================================
   CSS
========================================================= */

function CartStyles() {
  return (
    <style>{`

      :root {
        --zc-gold:#c77822;
        --zc-gold-light:#e5a44d;
        --zc-dark:#140e09;
        --zc-cream:#fbf7f1;
        --zc-border:#eadac8;
        --zc-muted:#71675f;
        --zc-serif:'Cormorant Garamond',Georgia,serif;
        --zc-sans:'Jost',Arial,sans-serif;
      }

      .zc-page {
        min-height:80vh;
        background:#fff;
        color:var(--zc-dark);
        font-family:var(--zc-sans);
      }

      .zc-shell {
        width:min(1180px,92%);
        margin:auto;
      }

      /* =================================
         HEADER
      ================================= */

      .zc-header {
        padding:28px 0 24px;
        background:var(--zc-cream);
        border-bottom:1px solid var(--zc-border);
      }

      .zc-eyebrow {
        display:block;
        margin-bottom:5px;
        color:var(--zc-gold);
        font-size:8px;
        font-weight:700;
        letter-spacing:.14em;
      }

      .zc-header h1 {
        display:flex;
        align-items:center;
        gap:10px;
        margin:0;
        font:500 35px var(--zc-serif);
      }

      .zc-header h1 span {
        color:#756a61;
        font:500 11px var(--zc-sans);
      }

      /* =================================
         SHIPPING PROGRESS
      ================================= */

      .zc-shipping-progress {
        padding:14px 0;
        border-bottom:1px solid #eee3d7;
        background:#fffaf6;
      }

      .zc-progress-head {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:15px;
      }

      .zc-progress-head > div {
        display:flex;
        align-items:center;
        gap:9px;
        color:#b86c20;
      }

      .zc-progress-head span {
        display:flex;
        flex-direction:column;
        color:#71665d;
        font-size:8px;
      }

      .zc-progress-head strong {
        margin-bottom:2px;
        color:#382b21;
        font-size:9px;
      }

      .zc-progress-check {
        color:#348c53;
      }

      .zc-progress-track {
        height:4px;
        margin-top:10px;
        overflow:hidden;
        border-radius:10px;
        background:#eadccd;
      }

      .zc-progress-fill {
        height:100%;
        border-radius:10px;
        background:linear-gradient(
          90deg,
          #c77822,
          #e4a349
        );
        transition:width .35s ease;
      }

      /* =================================
         CART LAYOUT
      ================================= */

      .zc-main {
        padding:38px 0 65px;
      }

      .zc-layout {
        display:grid;
        grid-template-columns:minmax(0,1fr) 360px;
        gap:35px;
        align-items:start;
      }

      .zc-products-title {
        display:flex;
        align-items:center;
        justify-content:space-between;
        margin-bottom:13px;
      }

      .zc-products-title span {
        color:#c77822;
        font-size:8px;
        font-weight:700;
        letter-spacing:.12em;
      }

      .zc-products-title strong {
        color:#74685f;
        font-size:9px;
      }

      /* =================================
         CART ITEM
      ================================= */

      .zc-cart-item {
        display:grid;
        grid-template-columns:125px 1fr auto;
        gap:18px;
        min-height:155px;
        padding:16px 0;
        border-bottom:1px solid #eadfd2;
      }

      .zc-image {
        width:125px;
        height:125px;
        overflow:hidden;
        border:1px solid #ecdfd2;
        border-radius:7px;
        background:#fbf7f2;
      }

      .zc-image img {
        width:100%;
        height:100%;
        object-fit:cover;
      }

      .zc-image-placeholder {
        width:100%;
        height:100%;
        display:grid;
        place-items:center;
        font-size:34px;
      }

      .zc-product-info {
        align-self:center;
      }

      .zc-category {
        display:block;
        margin-bottom:5px;
        color:#c77822;
        font-size:7px;
        font-weight:700;
        letter-spacing:.11em;
      }

      .zc-product-name {
        display:inline-block;
        color:#1e160f;
        text-decoration:none;
        font:600 18px var(--zc-serif);
      }

      .zc-product-name:hover {
        color:#b7681c;
      }

      .zc-options {
        display:flex;
        flex-wrap:wrap;
        gap:9px;
        margin-top:6px;
      }

      .zc-options span {
        padding:4px 7px;
        border-radius:3px;
        background:#fff6eb;
        color:#796d63;
        font-size:7px;
      }

      .zc-options strong {
        color:#3f3025;
      }

      .zc-single-price {
        margin-top:8px;
        font-size:12px;
        font-weight:700;
      }

      /* =================================
         QUANTITY
      ================================= */

      .zc-qty {
        width:max-content;
        display:grid;
        grid-template-columns:34px 38px 34px;
        margin-top:10px;
        overflow:hidden;
        border:1px solid #dfd1c2;
        border-radius:4px;
      }

      .zc-qty button,
      .zc-qty span {
        height:33px;
        display:grid;
        place-items:center;
      }

      .zc-qty button {
        border:0;
        background:#fffaf5;
        cursor:pointer;
      }

      .zc-stock-note { font-size: 10px; color: #71675f; margin: 8px 0 0; }
      .zc-qty button:disabled, .zc-checkout-btn:disabled { opacity: .5; cursor: not-allowed; }
      .zc-qty button:hover {
        background:#f3e7d8;
      }

      .zc-qty span {
        border-left:1px solid #dfd1c2;
        border-right:1px solid #dfd1c2;
        font-size:9px;
        font-weight:700;
      }

      /* =================================
         ITEM RIGHT
      ================================= */

      .zc-item-right {
        min-width:105px;
        display:flex;
        flex-direction:column;
        align-items:flex-end;
        justify-content:space-between;
        padding:5px 0;
      }

      .zc-item-total {
        font-size:14px;
      }

      .zc-remove-btn {
        display:flex;
        align-items:center;
        gap:5px;
        padding:0;
        border:0;
        background:none;
        color:#b84c40;
        font-size:8px;
        cursor:pointer;
      }

      .zc-continue {
        display:inline-flex;
        align-items:center;
        gap:6px;
        margin-top:18px;
        color:#ba6d20;
        text-decoration:none;
        font-size:9px;
      }

      /* =================================
         CART TRUST
      ================================= */

      .zc-cart-trust {
        display:grid;
        grid-template-columns:repeat(3,1fr);
        gap:8px;
        margin-top:30px;
      }

      .zc-cart-trust > div {
        display:flex;
        align-items:center;
        gap:8px;
        padding:11px;
        border:1px solid #eadfd3;
        border-radius:5px;
        color:#c77822;
        background:#fffaf6;
      }

      .zc-cart-trust span {
        display:flex;
        flex-direction:column;
        color:#81756b;
        font-size:7px;
      }

      .zc-cart-trust strong {
        margin-bottom:2px;
        color:#403228;
        font-size:8px;
      }

      /* =================================
         SUMMARY
      ================================= */

      .zc-summary {
        position:sticky;
        top:110px;
        padding:24px;
        border:1px solid #e4d3bf;
        border-radius:8px;
        background:#fbf7f1;
      }

      .zc-summary-title {
        padding-bottom:15px;
        border-bottom:1px solid #e4d6c7;
      }

      .zc-summary-title > span {
        color:#c77822;
        font-size:8px;
        font-weight:700;
        letter-spacing:.12em;
      }

      .zc-summary-title h2 {
        margin:5px 0 0;
        font:500 25px var(--zc-serif);
      }

      .zc-summary-lines {
        padding:15px 0;
        border-bottom:1px solid #e5d8ca;
      }

      .zc-summary-lines > div {
        display:flex;
        justify-content:space-between;
        margin:9px 0;
        font-size:9px;
      }

      .zc-summary-lines strong {
        font-weight:600;
      }

      .zc-free {
        color:#32884f;
      }

      .zc-free-shipping-note {
        display:flex;
        align-items:center;
        gap:7px;
        margin-top:12px;
        padding:9px;
        border-radius:4px;
        background:#fff1df;
        color:#a86220;
        font-size:8px;
      }

      .zc-free-shipping-note.success {
        background:#edf7ef;
        color:#348a51;
      }

      /* =================================
         COUPON
      ================================= */

      .zc-coupon {
        display:flex;
        align-items:center;
        margin-top:15px;
        overflow:hidden;
        border:1px solid #dfd0c0;
        border-radius:4px;
        background:#fff;
      }

      .zc-coupon > svg {
        margin-left:10px;
        color:#b96a1e;
      }

      .zc-coupon input {
        flex:1;
        min-width:0;
        padding:10px 7px;
        border:0;
        outline:none;
        font-size:8px;
      }

      .zc-coupon button {
        align-self:stretch;
        padding:0 12px;
        border:0;
        border-left:1px solid #e2d5c7;
        background:#fff8ef;
        color:#b3681e;
        font-size:8px;
        font-weight:700;
        cursor:pointer;
      }

      /* =================================
         TOTAL
      ================================= */

      .zc-total {
        display:flex;
        align-items:center;
        justify-content:space-between;
        margin-top:18px;
        padding-top:15px;
        border-top:1px solid #dfd2c4;
      }

      .zc-total span {
        font-size:12px;
        font-weight:700;
      }

      .zc-total strong {
        font-size:21px;
      }

      .zc-tax {
        display:block;
        margin-top:4px;
        color:#90847a;
        font-size:7px;
        text-align:right;
      }

      .zc-checkout-btn {
        width:100%;
        min-height:47px;
        margin-top:18px;
        display:flex;
        align-items:center;
        justify-content:center;
        gap:7px;
        border:1px solid #cb7d29;
        border-radius:4px;
        background:linear-gradient(
          90deg,
          #dc9d3e,
          #e7ae55
        );
        color:#231509;
        font-size:9px;
        font-weight:700;
        letter-spacing:.05em;
        cursor:pointer;
      }

      .zc-checkout-btn:hover {
        box-shadow:0 7px 20px rgba(187,113,30,.18);
      }

      .zc-security {
        display:flex;
        flex-direction:column;
        gap:7px;
        margin-top:17px;
        color:#6d6259;
        font-size:8px;
      }

      .zc-security > div {
        display:flex;
        align-items:center;
        gap:6px;
      }

      .zc-security svg {
        color:#b66a20;
      }

      .zc-secure-footer {
        display:flex;
        align-items:center;
        justify-content:center;
        gap:5px;
        margin-top:17px;
        padding-top:13px;
        border-top:1px solid #e6d9cc;
        color:#9a8d82;
        font-size:7px;
      }

      /* =================================
         EMPTY
      ================================= */

      .zc-empty-page {
        min-height:68vh;
        display:flex;
        flex-direction:column;
        align-items:center;
        justify-content:center;
        padding:60px 20px;
        text-align:center;
        font-family:var(--zc-sans);
      }

      .zc-empty-icon {
        width:85px;
        height:85px;
        display:grid;
        place-items:center;
        margin-bottom:17px;
        border:1px solid #dfbf9a;
        border-radius:50%;
        background:#fffaf4;
        color:#bd7022;
      }

      .zc-empty-label {
        color:#c77822;
        font-size:8px;
        font-weight:700;
        letter-spacing:.15em;
      }

      .zc-empty-page h1 {
        margin:8px 0;
        font:500 36px var(--zc-serif);
      }

      .zc-empty-page p {
        margin:0 0 20px;
        color:#786d64;
        font-size:11px;
      }

      .zc-primary-btn {
        padding:12px 19px;
        border:1px solid #c77925;
        border-radius:4px;
        background:#dfa045;
        color:#231509;
        text-decoration:none;
        font-size:9px;
        font-weight:700;
      }

      /* =================================
         TABLET
      ================================= */

      @media(max-width:900px) {

        .zc-layout {
          grid-template-columns:1fr 320px;
          gap:20px;
        }

        .zc-cart-item {
          grid-template-columns:105px 1fr auto;
        }

        .zc-image {
          width:105px;
          height:105px;
        }

      }

      /* =================================
         MOBILE
      ================================= */

      @media(max-width:720px) {

        .zc-layout {
          grid-template-columns:1fr;
        }

        .zc-summary {
          position:static;
        }

        .zc-cart-trust {
          grid-template-columns:1fr;
        }

        .zc-cart-item {
          grid-template-columns:100px 1fr;
        }

        .zc-image {
          width:100px;
          height:100px;
        }

        .zc-item-right {
          grid-column:2;
          min-width:0;
          flex-direction:row;
          align-items:center;
        }

      }

      /* =================================
         SMALL MOBILE
      ================================= */

      @media(max-width:480px) {

        .zc-shell {
          width:94%;
        }

        .zc-header h1 {
          font-size:30px;
        }

        .zc-cart-item {
          grid-template-columns:82px 1fr;
          gap:12px;
        }

        .zc-image {
          width:82px;
          height:82px;
        }

        .zc-product-name {
          font-size:16px;
        }

        .zc-summary {
          padding:18px;
        }

      }

    `}</style>
  );
}
