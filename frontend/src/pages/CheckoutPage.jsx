import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  useCartStore,
  useAuthStore,
} from '../store/useStore';

import {
  orderAPI,
  productAPI,
} from '../services/api';

import toast from 'react-hot-toast';

import {
  getShippingPrice, useShippingConfig, liveShippingPrice,
} from '../config/commerce';

/* =========================================================
   CHECKOUT CONFIGURATION
========================================================= */

const MAX_ITEM_QUANTITY = 20;

const MAX_CART_ITEMS = 100;

const formatPrice = (value) =>
  Number(value || 0).toLocaleString('en-IN');

/* =========================================================
   CHECKOUT PAGE
========================================================= */

export default function CheckoutPage() {

  const {
    items,
    clearCart,
  } = useCartStore();

  const {
    isAuthenticated,
    user,
  } = useAuthStore();

  const navigate = useNavigate();
  const shipping = useShippingConfig();
  const pendingKey = `zewelra-checkout-${user?._id || user?.id || user?.email || "guest"}`;

  const submittingRef = useRef(false);

  const [loading, setLoading] =
    useState(false);

  const [orderError, setOrderError] =
    useState('');

  const [uncertainOrder, setUncertainOrder] =
    useState(false);

  const [loadingMessage, setLoadingMessage] =
    useState('');

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });

  /* ======================================================
     ORDER CALCULATION
  ====================================================== */

  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.price) || 0) *
      (Number(item.qty) || 1),
    0
  );

  const shippingPrice =
    shipping.data ? liveShippingPrice(subtotal, shipping.data) : getShippingPrice(subtotal);

  const total =
    subtotal + shippingPrice;

  /* ======================================================
     FORM UPDATE
  ====================================================== */

  const set = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setOrderError('');
  };

  /* ======================================================
     SHIPPING VALIDATION
  ====================================================== */

  const validateShipping = () => {

    const shipping = {
      name: form.name.trim(),

      phone: form.phone
        .replace(/[\s-]/g, '')
        .replace(/^\+91/, ''),

      line1: form.line1.trim(),

      city: form.city.trim(),

      state: form.state.trim(),

      pincode: form.pincode.trim(),
    };

    if (shipping.name.length < 2) {
      throw new Error(
        'Please enter your full name.'
      );
    }

    if (!/^[6-9]\d{9}$/.test(shipping.phone)) {
      throw new Error(
        'Please enter a valid 10-digit Indian mobile number.'
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        form.email.trim()
      )
    ) {
      throw new Error(
        'Please enter a valid email address.'
      );
    }

    if (shipping.line1.length < 5) {
      throw new Error(
        'Please enter your complete shipping address.'
      );
    }

    if (!shipping.city) {
      throw new Error(
        'Please enter your city.'
      );
    }

    if (!shipping.state) {
      throw new Error(
        'Please enter your state.'
      );
    }

    if (
      !/^[1-9]\d{5}$/.test(
        shipping.pincode
      )
    ) {
      throw new Error(
        'Please enter a valid 6-digit Indian PIN code.'
      );
    }

    return shipping;
  };

  /* ======================================================
     CART VALIDATION
  ====================================================== */

  const validateCart = (cartItems) => {

    if (!cartItems.length) {
      throw new Error(
        'Your shopping cart is empty.'
      );
    }

    if (
      cartItems.length >
      MAX_CART_ITEMS
    ) {
      throw new Error(
        'Maximum 100 cart lines allowed.'
      );
    }

    for (const item of cartItems) {

      const quantity =
        Number(item.qty);

      if (!item.productId) {
        throw new Error(
          'Invalid product in your cart.'
        );
      }

      if (
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > MAX_ITEM_QUANTITY
      ) {
        throw new Error(
          `Invalid quantity for ${item.name}. Please update your cart.`
        );
      }

      if (!item.slug) {
        throw new Error(
          `Unable to verify ${item.name}. Please remove and add it again.`
        );
      }

      const price =
        Number(item.price);

      if (
        !Number.isFinite(price) ||
        price < 0
      ) {
        throw new Error(
          `Invalid price for ${item.name}.`
        );
      }
    }
  };

  /* ======================================================
     VERIFY LATEST INVENTORY
  ====================================================== */

  const verifyInventory = async (cartItems) => {

    const productCache = new Map();

    const requiredStock = new Map();

    const verifiedItems = [];

    for (const item of cartItems) {

      let product =
        productCache.get(item.slug);

      /* =========================
         FETCH LATEST PRODUCT
      ========================= */

      if (!product) {

        let response;

        try {

          response =
            await productAPI.getBySlug(
              item.slug
            );

        } catch (error) {

          if (
            error.response?.status === 404
          ) {
            throw new Error(
              `${item.name} is no longer available. Please update your cart.`
            );
          }

          throw new Error(
            'Unable to verify current inventory. Please try again shortly.'
          );
        }

        product =
          response?.data?.product;

        if (!product?._id) {
          throw new Error(
            `Unable to verify ${item.name}.`
          );
        }

        productCache.set(
          item.slug,
          product
        );
      }

      /* =========================
         PRODUCT ID VERIFICATION
      ========================= */

      const savedId =
        String(item.productId);

      const validIds = [
        product._id,
        product.sku,
        product.slug,
      ]
        .filter(Boolean)
        .map(String);

      const demoMatch =
        savedId.match(/^demo-(\d+)$/i);

      const validDemoId =
        demoMatch &&
        product.sku ===
          `ZW-${demoMatch[1].padStart(3, '0')}`;

      if (
        !validIds.includes(savedId) &&
        !validDemoId
      ) {
        throw new Error(
          `${item.name} has changed. Please remove it and add it again.`
        );
      }

      /* =========================
         STOCK VALIDATION
      ========================= */

      const stock =
        product.availableQuantity ??
        product.stockQuantity;

      if (
        !Number.isSafeInteger(stock) ||
        stock < 0
      ) {
        throw new Error(
          `Stock verification unavailable for ${item.name}.`
        );
      }

      if (
        product.inStock !== true ||
        product.manualInStock === false ||
        stock === 0
      ) {
        throw new Error(
          `${item.name} is currently out of stock.`
        );
      }

      /* =========================
         COMBINED VARIANT STOCK
      ========================= */

      const productId =
        String(product._id);

      const requestedQuantity =
        (requiredStock.get(productId) || 0) +
        Number(item.qty);

      requiredStock.set(
        productId,
        requestedQuantity
      );

      if (requestedQuantity > stock) {
        throw new Error(
          `Only ${stock} units of ${product.name} are available across all variants. Please update your cart.`
        );
      }

      /* =========================
         PRICE CHANGE PROTECTION
      ========================= */

      const currentPrice =
        Number(product.price);

      const cartPrice =
        Number(item.price);

      if (
        !Number.isFinite(currentPrice) ||
        currentPrice < 0
      ) {
        throw new Error(
          `Unable to verify the price of ${item.name}.`
        );
      }

      if (currentPrice !== cartPrice) {
        throw new Error(
          `The price of ${item.name} has changed. Please remove it from your cart and add it again.`
        );
      }

      /* =========================
         VERIFIED ORDER ITEM
      ========================= */

      verifiedItems.push({
        productId: product._id,

        qty: Number(item.qty),
        expectedPrice: currentPrice,

        selectedPurity:
          item.selectedPurity || '',

        selectedSize:
          item.selectedSize || '',
      });
    }

    return verifiedItems;
  };

  /* ======================================================
     PLACE ORDER
  ====================================================== */

  const handleOrder = async (event) => {

    event.preventDefault();

    if (
      submittingRef.current ||
      uncertainOrder
    ) {
      return;
    }

    if (!isAuthenticated) {

      toast.error(
        'Please login to place your order.'
      );

      navigate('/login');

      return;
    }

    submittingRef.current = true;

    setLoading(true);

    setOrderError('');

    let orderRequestStarted = false;

    let orderConfirmed = false;
    let previouslyPending = false;

    try {

      const cartSnapshot =
        useCartStore.getState().items;

      validateCart(cartSnapshot);

      const shippingAddress =
        validateShipping();

      /* =========================
         INVENTORY CHECK
      ========================= */

      setLoadingMessage(
        'Verifying stock...'
      );

      const verifiedItems =
        await verifyInventory(
          cartSnapshot
        );

      /* =========================
         CART CHANGE PROTECTION
      ========================= */

      if (
        useCartStore.getState().items !==
        cartSnapshot
      ) {
        throw new Error(
          'Your cart has changed. Please review it before placing your order.'
        );
      }

      /* =========================
         CREATE ORDER
      ========================= */

      setLoadingMessage(
        'Placing your order...'
      );

      if (!shipping.data || shipping.isError) throw new Error('Shipping charges unavailable. Please retry.');
      const payload = { items: verifiedItems, shippingAddress, paymentMethod: 'COD', expectedTotal: Math.round(total * 100) / 100 };
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
      const signature = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
      const pending = JSON.parse(localStorage.getItem(pendingKey) || 'null');
      previouslyPending = Boolean(pending);
      if (pending && pending.signature !== signature) {
        setUncertainOrder(true);
        throw new Error('A previous checkout is unresolved. Check My Orders before starting another checkout.');
      }
      const checkoutKey = pending?.key || crypto.randomUUID();
      localStorage.setItem(pendingKey, JSON.stringify({ key: checkoutKey, signature }));
      orderRequestStarted = true;

      const { data } =
        await orderAPI.create({ ...payload, checkoutKey });

      /* =========================
         VERIFY ORDER RESPONSE
      ========================= */

      if (!data?.order?._id) {
        throw new Error(
          'Unable to confirm your order. Please check My Orders before trying again.'
        );
      }

      orderConfirmed = true;
      localStorage.removeItem(pendingKey);

      /* =========================
         SUCCESS
      ========================= */

      if (
        useCartStore.getState().items ===
        cartSnapshot
      ) {
        clearCart();
      }

      toast.success(
        'Your order has been placed successfully!'
      );

      navigate(
        `/order-success/${data.order._id}`,
        { replace: true }
      );

    } catch (error) {

      const status =
        error.response?.status;

      const serverMessage =
        error.response?.data?.message;

      const ambiguousFailure =
        orderRequestStarted &&
        !orderConfirmed &&
        (
          !status ||
          status >= 500 ||
          status === 408
        );

      let message;

      if (orderRequestStarted && !ambiguousFailure && [400, 404, 409, 422].includes(status) && error.response?.data?.code !== 'CHECKOUT_KEY_CONFLICT') {
        // Keep a previously unresolved attempt until explicitly reconciled.
        if (!previouslyPending) localStorage.removeItem(pendingKey);
      }
      if (ambiguousFailure) {

        setUncertainOrder(true);

        message =
          'Your order may have been received. Check My Orders. Reload checkout and submit the same details to safely retry the same order.';

      } else if (status === 409) {

        message =
          serverMessage ||
          'Stock availability has changed. Please review your cart.';

      } else {

        message =
          serverMessage ||
          error.message ||
          'Unable to place your order.';
      }

      setOrderError(message);

      toast.error(message);

    } finally {

      submittingRef.current = false;

      setLoading(false);

      setLoadingMessage('');
    }
  };

  /* ======================================================
     EMPTY CART
  ====================================================== */

  if (!items.length) {

    return (
      <div
        className="container"
        style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          textAlign: 'center',
        }}
      >

        <h1
          style={{
            fontFamily: 'var(--serif)',
            fontSize: 32,
          }}
        >
          Your Cart Is Empty
        </h1>

        <p>
          Add your favourite jewellery
          before proceeding to checkout.
        </p>

        <Link
          to="/collections"
          className="btn btn-gold"
        >
          Explore Collection
        </Link>

      </div>
    );
  }

  /* ======================================================
     CHECKOUT DESIGN
  ====================================================== */

  return (

    <div>

      {/* HEADER */}

      <div
        style={{
          background: 'var(--cream)',
          padding: '24px 32px',
          borderBottom: '1px solid var(--border)',
        }}
      >

        <div className="container">

          <h1
            style={{
              fontFamily: 'var(--serif)',
              fontSize: 32,
              fontWeight: 400,
            }}
          >
            Checkout
          </h1>

          <Link
            to="/cart"
            style={{
              display: 'inline-block',
              marginTop: 8,
              fontSize: 12,
              color: 'var(--gold)',
            }}
          >
            ← Back to Cart
          </Link>

        </div>

      </div>

      {/* CHECKOUT FORM */}

      <form
        className="checkout-page"
        onSubmit={handleOrder}
        aria-busy={loading}
      >

        <div>

          <h2 className="section-heading">
            Shipping Details
          </h2>

          <fieldset
            disabled={loading || uncertainOrder}
            style={{
              border: 0,
              padding: 0,
              margin: 0,
              minWidth: 0,
            }}
          >

            <div className="form-row">

              <div className="form-group">

                <label htmlFor="checkout-name">
                  Full Name *
                </label>

                <input
                  id="checkout-name"
                  className="form-input"
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    set('name', event.target.value)
                  }
                  placeholder="Your full name"
                />

              </div>

              <div className="form-group">

                <label htmlFor="checkout-phone">
                  Phone *
                </label>

                <input
                  id="checkout-phone"
                  className="form-input"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  maxLength={18}
                  value={form.phone}
                  onChange={(event) =>
                    set('phone', event.target.value)
                  }
                  placeholder="+91 XXXXX XXXXX"
                />

              </div>

            </div>

            <div className="form-group">

              <label htmlFor="checkout-email">
                Email *
              </label>

              <input
                id="checkout-email"
                className="form-input"
                type="email"
                autoComplete="email"
                required
                maxLength={150}
                value={form.email}
                onChange={(event) =>
                  set('email', event.target.value)
                }
                placeholder="your@email.com"
              />

              <small
                style={{
                  color: 'var(--text-muted)',
                  fontSize: 11,
                }}
              >
                Orders are linked to your registered account.
              </small>

            </div>

            <div className="form-group">

              <label htmlFor="checkout-address">
                Address *
              </label>

              <input
                id="checkout-address"
                className="form-input"
                required
                autoComplete="street-address"
                maxLength={300}
                value={form.line1}
                onChange={(event) =>
                  set('line1', event.target.value)
                }
                placeholder="House no, Street, Area"
              />

            </div>

            <div className="form-row">

              <div className="form-group">

                <label htmlFor="checkout-city">
                  City *
                </label>

                <input
                  id="checkout-city"
                  className="form-input"
                  required
                  autoComplete="address-level2"
                  maxLength={100}
                  value={form.city}
                  onChange={(event) =>
                    set('city', event.target.value)
                  }
                  placeholder="City"
                />

              </div>

              <div className="form-group">

                <label htmlFor="checkout-state">
                  State *
                </label>

                <input
                  id="checkout-state"
                  className="form-input"
                  required
                  autoComplete="address-level1"
                  maxLength={100}
                  value={form.state}
                  onChange={(event) =>
                    set('state', event.target.value)
                  }
                  placeholder="State"
                />

              </div>

              <div className="form-group">

                <label htmlFor="checkout-pincode">
                  Pincode *
                </label>

                <input
                  id="checkout-pincode"
                  className="form-input"
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  pattern="[1-9][0-9]{5}"
                  value={form.pincode}
                  onChange={(event) =>
                    set(
                      'pincode',
                      event.target.value
                        .replace(/\D/g, '')
                        .slice(0, 6)
                    )
                  }
                  placeholder="6-digit PIN"
                />

              </div>

            </div>

          </fieldset>

          {/* PAYMENT METHOD */}

          <h2
            className="section-heading"
            style={{ marginTop: 32 }}
          >
            Payment Method
          </h2>

          <label
            style={{
              border: '2px solid var(--gold)',
              borderRadius: 8,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >

            <input
              type="radio"
              name="paymentMethod"
              value="COD"
              defaultChecked
              style={{
                accentColor: 'var(--gold)',
              }}
            />

            <div>

              <strong
                style={{
                  fontSize: 14,
                }}
              >
                Cash on Delivery (COD)
              </strong>

              <p
                style={{
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  marginTop: 2,
                }}
              >
                Pay when your jewellery arrives
              </p>

            </div>

          </label>

          <p
            style={{
              fontSize: 11,
              color: 'var(--text-muted)',
              marginTop: 12,
            }}
          >
            Secure checkout • Online payment options
            will be enabled after production verification.
          </p>

        </div>

        {/* =================================================
            ORDER SUMMARY
        ================================================= */}

        <div>

          <div className="cart-summary">

            <h3>
              Order Summary
            </h3>

            {items.map((item, index) => (

              <div
                key={
                  item.variantKey ||
                  `${item.productId}-${index}`
                }
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: '1px solid var(--border)',
                  fontSize: 13,
                }}
              >

                <div>

                  <span>
                    {item.name} × {item.qty}
                  </span>

                  {(item.selectedPurity ||
                    item.selectedSize) && (

                    <div
                      style={{
                        fontSize: 10,
                        marginTop: 4,
                        color: 'var(--text-muted)',
                      }}
                    >
                      {[
                        item.selectedPurity,
                        item.selectedSize,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>

                  )}

                </div>

                <strong
                  style={{
                    whiteSpace: 'nowrap',
                  }}
                >
                  ₹{formatPrice(
                    Number(item.price) *
                    Number(item.qty)
                  )}
                </strong>

              </div>

            ))}

            {/* SUBTOTAL */}

            <div
              className="summary-row"
              style={{ marginTop: 14 }}
            >

              <span>Subtotal</span>

              <span>
                ₹{formatPrice(subtotal)}
              </span>

            </div>

            {/* SHIPPING */}

            <div className="summary-row">

              <span>Shipping</span>

              <span
                style={{
                  color:
                    shippingPrice === 0
                      ? '#27ae60'
                      : '',
                }}
              >

                {shippingPrice === 0
                  ? 'FREE'
                  : `₹${formatPrice(shippingPrice)}`}

              </span>

            </div>

            {/* TOTAL */}

            <div className="summary-row total">

              <span>Total</span>

              <span>
                ₹{formatPrice(total)}
              </span>

            </div>

            {/* INVENTORY INFORMATION */}

            <div
              style={{
                marginTop: 16,
                padding: 12,
                border: '1px solid var(--border)',
                borderRadius: 6,
                fontSize: 11,
                lineHeight: 1.6,
                background: 'var(--cream)',
              }}
            >
              Product availability and prices
              will be verified before your order
              is placed.
            </div>

            {/* ORDER ERROR */}

            {orderError && (

              <div
                role="alert"
                style={{
                  marginTop: 15,
                  padding: 12,
                  background: '#fff1f0',
                  border: '1px solid #f1c3c0',
                  borderRadius: 6,
                  color: '#a52d28',
                  fontSize: 12,
                  lineHeight: 1.6,
                }}
              >

                <strong>
                  {uncertainOrder
                    ? 'Order confirmation required'
                    : 'Unable to place order'}
                </strong>

                <p
                  style={{
                    marginTop: 5,
                  }}
                >
                  {orderError}
                </p>

                <Link
                  to={
                    uncertainOrder
                      ? '/account'
                      : '/cart'
                  }
                  style={{
                    display: 'inline-block',
                    marginTop: 8,
                    fontWeight: 600,
                    textDecoration: 'underline',
                    color: '#a52d28',
                  }}
                >
                  {uncertainOrder
                    ? 'Check My Orders'
                    : 'Review Shopping Cart'}
                </Link>

              </div>

            )}

            {(!shipping.data || shipping.isError) && <p role="status">Shipping charges unavailable. <button type="button" onClick={() => shipping.refetch()}>Retry</button></p>}
            {uncertainOrder && <button type="button" onClick={() => {
              if (window.confirm('Only continue if you have checked My Orders and confirmed the previous order is resolved. Start a new checkout?')) {
                localStorage.removeItem(pendingKey);
                setUncertainOrder(false);
                setOrderError('');
              }
            }}>Start a new checkout after checking orders</button>}
            {/* PLACE ORDER BUTTON */}

            <button
              type="submit"
              className="btn btn-gold"
              disabled={
                loading ||
                uncertainOrder ||
                !shipping.data || shipping.isError ||
                !items.length
              }
              style={{
                width: '100%',
                justifyContent: 'center',
                marginTop: 20,
                padding: 14,
                opacity:
                  loading || uncertainOrder
                    ? 0.65
                    : 1,
                cursor:
                  loading || uncertainOrder
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >

              {loading
                ? loadingMessage || 'Please wait...'
                : uncertainOrder
                  ? 'Check Order Status'
                  : '✓ Place Order'}

            </button>

            <p
              style={{
                textAlign: 'center',
                fontSize: 10,
                color: 'var(--text-muted)',
                marginTop: 12,
                lineHeight: 1.6,
              }}
            >
              Cash on Delivery • Secure Checkout
            </p>

          </div>

        </div>

      </form>

    </div>
  );
}
