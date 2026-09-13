import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore, useAuthStore } from '../store/useStore';
import { orderAPI } from '../services/api';
import toast from 'react-hot-toast';
import { getShippingPrice } from '../config/commerce';

export default function CheckoutPage() {
  const { items, clearCart } = useCartStore();
  const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0) * Math.max(1, Number(item.qty) || 1), 0);
  const shippingPrice = getShippingPrice(subtotal);
  const total = subtotal + shippingPrice;
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name:'', email:'', phone:'', line1:'', city:'', state:'', pincode:'' });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleOrder = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { toast.error('Please login to place order'); return navigate('/login'); }
    setLoading(true);
    try {
      const { data } = await orderAPI.create({
        items: items.map(i => ({
          productId: i.productId,
          qty: i.qty,
          selectedPurity: i.selectedPurity || '',
          selectedSize: i.selectedSize || '',
        })),
        shippingAddress: { name: form.name, phone: form.phone, line1: form.line1, city: form.city, state: form.state, pincode: form.pincode },
        paymentMethod: 'COD',
      });
      clearCart();
      navigate(`/order-success/${data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order failed. Try again.');
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div style={{ background: 'var(--cream)', padding: '24px 32px', borderBottom: '1px solid var(--border)' }}>
        <div className="container"><h1 style={{ fontFamily: 'var(--serif)', fontSize: 32, fontWeight: 400 }}>Checkout</h1></div>
      </div>

      <form className="checkout-page" onSubmit={handleOrder}>
        <div>
          <h2 className="section-heading">Shipping Details</h2>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input className="form-input" required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Your full name" />
            </div>
            <div className="form-group">
              <label>Phone *</label>
              <input className="form-input" required value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 XXXXX XXXXX" />
            </div>
          </div>
          <div className="form-group">
            <label>Email *</label>
            <input className="form-input" type="email" required value={form.email} onChange={e => set('email', e.target.value)} placeholder="your@email.com" />
          </div>
          <div className="form-group">
            <label>Address *</label>
            <input className="form-input" required value={form.line1} onChange={e => set('line1', e.target.value)} placeholder="House no, Street, Area" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>City *</label>
              <input className="form-input" required value={form.city} onChange={e => set('city', e.target.value)} />
            </div>
            <div className="form-group">
              <label>State *</label>
              <input className="form-input" required value={form.state} onChange={e => set('state', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Pincode *</label>
              <input className="form-input" required value={form.pincode} onChange={e => set('pincode', e.target.value)} />
            </div>
          </div>

          <h2 className="section-heading" style={{ marginTop: 32 }}>Payment Method</h2>
          <div style={{ border: '2px solid var(--gold)', borderRadius: 8, padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <input type="radio" defaultChecked style={{ accentColor: 'var(--gold)' }} />
            <div><strong style={{ fontSize: 14 }}>Cash on Delivery (COD)</strong><p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Pay when your jewellery arrives</p></div>
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 12 }}>Secure checkout • Online payment options will be enabled after production verification</p>
        </div>

        {/* Summary */}
        <div>
          <div className="cart-summary">
            <h3>Order Summary</h3>
            {items.map(item => (
              <div key={item.variantKey || item.productId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span>{item.name} × {item.qty}</span>
                <span>₹{(item.price * item.qty).toLocaleString('en-IN')}</span>
              </div>
            ))}
            <div className="summary-row" style={{ marginTop: 14 }}><span>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
            <div className="summary-row"><span>Shipping</span><span style={{ color: shippingPrice === 0 ? '#27ae60' : '' }}>{shippingPrice === 0 ? 'FREE' : `₹${shippingPrice}`}</span></div>
            <div className="summary-row total"><span>Total</span><span>₹{total.toLocaleString('en-IN')}</span></div>
            <button type="submit" className="btn btn-gold" style={{ width: '100%', justifyContent: 'center', marginTop: 20, padding: 14 }} disabled={loading}>
              {loading ? 'Placing Order...' : '✓ Place Order'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
