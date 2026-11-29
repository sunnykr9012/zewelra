import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  MessageSquare,
  Sparkles,
  Mail,
  RefreshCw,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminAPI, productAPI, resolveAssetUrl } from '../services/api';
import './AdminPage.css';

const navItems = [
  ['dashboard', LayoutDashboard, 'Dashboard'],
  ['orders', ShoppingCart, 'Orders'],
  ['products', Package, 'Products'],
  ['users', Users, 'Users'],
  ['contacts', MessageSquare, 'Contact Enquiries'],
  ['custom', Sparkles, 'Custom Requests'],
  ['newsletter', Mail, 'Newsletter'],
];

const orderStatuses = ['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const orderTransitions = {
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: [], cancelled: [],
};
const statusOptions = (status) => [status, ...(orderTransitions[status] || [])];
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const categories = ['earrings', 'jhumkas', 'necklace-sets', 'jewellery-sets', 'pendants'];

const emptyProduct = {
  name: '',
  sku: '',
  description: '',
  price: '',
  originalPrice: '',
  category: 'earrings',
  stockQuantity: 10,
  inStock: true,
  featured: false,
  color: 'As shown',
  finish: 'Premium fashion finish',
  style: 'Contemporary',
  badge: '',
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const dateTime = (value) => value ? new Date(value).toLocaleString('en-IN') : '-';

function ErrorBox({ error }) {
  if (!error) return null;
  return <div className="admin-error">{error.response?.data?.message || error.message || 'Something went wrong'}</div>;
}

function StatusPill({ value }) {
  return <span className={`admin-status ${value || ''}`}>{String(value || '-').replaceAll('_', ' ')}</span>;
}

export default function AdminPage() {
  const [tab, setTab] = useState('dashboard');
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [orderFilter, setOrderFilter] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [productImages, setProductImages] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);
  const saveLock = useRef(false);
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const orderLock = useRef(false);
  const queryClient = useQueryClient();
  const refreshInventory = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
    queryClient.invalidateQueries({ queryKey: ['products'] }),
    queryClient.invalidateQueries({ queryKey: ['product'] }),
    queryClient.invalidateQueries({ queryKey: ['featured'] }),
  ]);

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminAPI.getDashboard().then((r) => r.data),
  });

  const ordersQuery = useQuery({
    queryKey: ['admin-orders', orderFilter],
    queryFn: () => adminAPI.getOrders({ limit: 100, ...(orderFilter ? { status: orderFilter } : {}) }).then((r) => r.data),
    enabled: tab === 'orders',
  });

  const productsQuery = useQuery({
    queryKey: ['admin-products', productSearch],
    queryFn: () => productAPI.getAll({ limit: 100, ...(productSearch ? { search: productSearch } : {}) }).then((r) => r.data),
    enabled: tab === 'products',
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users', userSearch],
    queryFn: () => adminAPI.getUsers({ limit: 100, ...(userSearch ? { search: userSearch } : {}) }).then((r) => r.data),
    enabled: tab === 'users',
  });

  const contactsQuery = useQuery({
    queryKey: ['admin-contacts'],
    queryFn: () => adminAPI.getContacts({ limit: 100 }).then((r) => r.data),
    enabled: tab === 'contacts',
  });

  const customQuery = useQuery({
    queryKey: ['admin-custom-requests'],
    queryFn: () => adminAPI.getCustomRequests({ limit: 100 }).then((r) => r.data),
    enabled: tab === 'custom',
  });

  const newsletterQuery = useQuery({
    queryKey: ['admin-newsletter'],
    queryFn: () => adminAPI.getNewsletter({ limit: 100 }).then((r) => r.data),
    enabled: tab === 'newsletter',
  });

  const refreshCurrent = async () => {
    const map = {
      dashboard: ['admin-dashboard'],
      orders: ['admin-orders'],
      products: ['admin-products'],
      users: ['admin-users'],
      contacts: ['admin-contacts'],
      custom: ['admin-custom-requests'],
      newsletter: ['admin-newsletter'],
    };
    await queryClient.invalidateQueries({ queryKey: map[tab] });
    toast.success('Data refreshed');
  };

  const changeOrderStatus = async (order, status, details = {}) => {
    if (orderLock.current || (status === order.orderStatus && !Object.keys(details).length)) return;
    if (!statusOptions(order.orderStatus).includes(status)) return;
    if (status === 'cancelled' && !window.confirm('Cancel this order? Previously deducted inventory will be restored if eligible.')) return;
    orderLock.current = true;
    setUpdatingOrder(order._id);
    try {
      await adminAPI.updateOrderStatus(order._id, { status, ...details });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
        refreshInventory(),
      ]);
      toast.success('Order status updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update order');
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    } finally {
      orderLock.current = false;
      setUpdatingOrder(null);
    }
  };

  const changeContactStatus = async (id, status) => {
    try {
      await adminAPI.updateContact(id, { status });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-contacts'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
      toast.success('Contact status updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update contact');
    }
  };

  const changeCustomStatus = async (id, status) => {
    try {
      await adminAPI.updateCustomRequest(id, { status });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-custom-requests'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
      toast.success('Custom request status updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update request');
    }
  };

  const changeUserRole = async (id, role) => {
    try {
      await adminAPI.updateUserRole(id, { role });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User role updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update user');
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    }
  };

  const toggleSubscriber = async (subscriber) => {
    try {
      await adminAPI.updateNewsletter(subscriber._id, { isActive: !subscriber.isActive });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-newsletter'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ]);
      toast.success(subscriber.isActive ? 'Subscriber deactivated' : 'Subscriber activated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update subscriber');
    }
  };

  const startNewProduct = () => {
    setEditingProduct('new');
    setProductForm(emptyProduct);
    setProductImages([]);
  };

  const startEditProduct = (product) => {
    if (saveLock.current) return;
    setEditingProduct(product._id);
    setProductForm({
      name: product.name || '',
      sku: product.sku || '',
      description: product.description || '',
      price: product.price ?? '',
      originalPrice: product.originalPrice ?? product.price ?? '',
      category: product.category || 'earrings',
      stockQuantity: product.stockQuantity ?? 0,
      inStock: Boolean(product.manualInStock ?? product.inStock),
      expectedStockQuantity: product.stockQuantity,
      expectedManualInStock: Boolean(product.manualInStock ?? product.inStock),
      featured: Boolean(product.featured),
      color: product.color || 'As shown',
      finish: product.finish || 'Premium fashion finish',
      style: product.style || 'Contemporary',
      badge: product.badge || '',
    });
    setProductImages([]);
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    if (saveLock.current) return;
    const payload = {
      ...productForm,
      price: Number(productForm.price),
      originalPrice: Number(productForm.originalPrice || productForm.price),
      stockQuantity: Number(productForm.stockQuantity),
      inStock: Boolean(productForm.inStock),
      featured: Boolean(productForm.featured),
    };

    if (!payload.name || !payload.description || !payload.category || Number.isNaN(payload.price)) {
      toast.error('Name, description, category and price are required');
      return;
    }

    if (String(productForm.stockQuantity).trim() === '' || !Number.isSafeInteger(payload.stockQuantity) || payload.stockQuantity < 0) {
      toast.error('Stock must be a non-negative whole number');
      return;
    }
    if (!Number.isFinite(payload.price) || payload.price < 0 || !Number.isFinite(payload.originalPrice) || payload.originalPrice < 0) {
      toast.error('Enter valid non-negative prices');
      return;
    }
    const formData = new FormData();
    formData.append('data', JSON.stringify(payload));
    Array.from(productImages || []).slice(0, 5).forEach((file) => formData.append('images', file));

    saveLock.current = true;
    setSavingProduct(true);
    try {
      if (editingProduct === 'new') {
        await adminAPI.createProduct(formData);
        toast.success('Product created');
      } else {
        await adminAPI.updateProduct(editingProduct, formData);
        toast.success('Product updated');
      }
      setEditingProduct(null);
      setProductImages([]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save product');
      if (error.response?.status === 409) {
        await refreshInventory();
        toast.error('Reopen the product editor before saving again.');
      }
    } finally {
      saveLock.current = false;
      setSavingProduct(false);
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    try {
      await adminAPI.deleteProduct(product._id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
      toast.success('Product deleted');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete product');
    }
  };

  const stats = dashboardQuery.data?.stats || {};
  const recentOrders = dashboardQuery.data?.recentOrders || [];
  const orderStatusCounts = stats.orderStatusCounts || {};

  const statCards = useMemo(() => [
    ['TOTAL ORDERS', stats.totalOrders || 0, ShoppingCart],
    ['COLLECTED REVENUE', money(stats.totalRevenue), LayoutDashboard],
    ['CUSTOMERS', stats.totalUsers || 0, Users],
    ['PRODUCTS', stats.totalProducts || 0, Package],
    ['CONTACTS', stats.totalContacts || 0, MessageSquare],
    ['CUSTOM REQUESTS', stats.totalCustomRequests || 0, Sparkles],
    ['SUBSCRIBERS', stats.totalSubscribers || 0, Mail],
    ['DELIVERED', orderStatusCounts.delivered || 0, ShoppingCart],
    ['TOTAL STOCK', stats.totalStock ?? '—', Package],
    ['IN STOCK', stats.inStockProducts ?? '—', Package],
    ['LOW STOCK (1–3)', stats.lowStockProducts ?? '—', Package],
    ['OUT OF STOCK', stats.outOfStockProducts ?? '—', Package],
  ], [stats, orderStatusCounts.delivered]);

  const renderDashboard = () => {
    if (dashboardQuery.isLoading) return <div className="admin-card">Loading dashboard...</div>;
    if (dashboardQuery.error) return <ErrorBox error={dashboardQuery.error} />;

    return (
      <>
        <div className="admin-stats">
          {statCards.map(([label, value, Icon]) => (
            <div className="admin-stat-card" key={label}>
              <div className="admin-stat-top">
                <div className="admin-stat-label">{label}</div>
                <div className="admin-stat-icon"><Icon size={17} /></div>
              </div>
              <div className="admin-stat-value">{value}</div>
            </div>
          ))}
        </div>

        <div className="admin-card">
          <div className="admin-card-head"><h2>Recent Orders</h2></div>
          {!recentOrders.length ? <div className="admin-empty">No orders yet.</div> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr>{['Order #', 'Customer', 'Amount', 'Payment', 'Status', 'Date'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td><strong>#{o.orderNumber}</strong></td>
                    <td>{o.user?.name || o.shippingAddress?.name || 'Customer'}<br/><small>{o.user?.email || o.guestEmail || '-'}</small></td>
                    <td>{money(o.totalPrice)}</td>
                    <td><StatusPill value={o.paymentStatus} /></td>
                    <td><StatusPill value={o.orderStatus} /></td>
                    <td>{dateTime(o.createdAt)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  };

  const printInvoice = (order) => {
    const itemsHtml = (order.items || []).map((item) => `
      <tr>
        <td>${escapeHtml(item.name || 'Product')}</td>
        <td>${Number(item.qty || 0)}</td>
        <td>${money(item.price)}</td>
        <td>${money(Number(item.qty || 0) * Number(item.price || 0))}</td>
      </tr>`).join('');
    const address = order.shippingAddress || {};
    const invoice = window.open('', '_blank', 'width=900,height=700');
    if (!invoice) { toast.error('Please allow pop-ups to print invoice'); return; }
    invoice.document.write(`<!doctype html><html><head><title>Invoice ${escapeHtml(order.orderNumber || '')}</title><style>
      body{font-family:Arial,sans-serif;color:#222;padding:32px;max-width:900px;margin:auto}h1{margin:0 0 4px}.muted{color:#666}table{width:100%;border-collapse:collapse;margin-top:22px}th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left}.totals{margin-left:auto;margin-top:22px;width:320px}.totals div{display:flex;justify-content:space-between;padding:6px 0}.grand{font-size:18px;font-weight:700;border-top:1px solid #222;margin-top:8px;padding-top:10px}.head{display:flex;justify-content:space-between;gap:20px}.box{margin-top:20px;padding:14px;border:1px solid #ddd;border-radius:8px}@media print{button{display:none}}
    </style></head><body>
      <div class="head"><div><h1>ZEWELRA</h1><div class="muted">Order Invoice</div></div><div><strong>#${escapeHtml(order.orderNumber || '-')}</strong><br><span class="muted">${dateTime(order.createdAt)}</span></div></div>
      <div class="box"><strong>Customer</strong><br>${escapeHtml(address.name || order.user?.name || 'Customer')}<br>${escapeHtml(order.user?.email || order.guestEmail || '-')}<br>${escapeHtml(address.phone || '-')}<br><br><strong>Shipping Address</strong><br>${escapeHtml(address.line1 || '')}<br>${escapeHtml(address.city || '')}${escapeHtml(address.state ? ', ' + address.state : '')}${escapeHtml(address.pincode ? ' - ' + address.pincode : '')}</div>
      <table><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>${itemsHtml}</tbody></table>
      <div class="totals"><div><span>Items</span><strong>${money(order.itemsPrice)}</strong></div><div><span>Shipping</span><strong>${money(order.shippingPrice)}</strong></div><div class="grand"><span>Total</span><span>${money(order.totalPrice)}</span></div></div>
      <div class="box"><strong>Payment:</strong> ${escapeHtml(order.paymentMethod || 'COD')} (${escapeHtml(order.paymentStatus || 'pending')})<br><strong>Order Status:</strong> ${escapeHtml((order.orderStatus || '-').replaceAll('_', ' '))}${order.trackingNumber ? `<br><strong>Tracking:</strong> ${escapeHtml(order.trackingNumber)}` : ''}</div>
      <p class="muted" style="margin-top:28px">Thank you for shopping with Zewelra.</p>
      <button onclick="window.print()" style="padding:10px 16px;margin-top:10px">Print Invoice</button>
    </body></html>`);
    invoice.document.close();
  };

  const renderOrders = () => {
    const allOrders = ordersQuery.data?.orders || [];
    const search = orderSearch.trim().toLowerCase();
    const orders = !search ? allOrders : allOrders.filter((o) => {
      const text = [o.orderNumber, o.shippingAddress?.name, o.user?.name, o.user?.email, o.guestEmail, o.shippingAddress?.phone]
        .filter(Boolean).join(' ').toLowerCase();
      return text.includes(search);
    });
    const selectedOrder = allOrders.find((o) => o._id === expandedOrder);

    return (
      <>
        <div className="admin-card">
          <div className="admin-card-head"><h2>All Orders</h2><span>{ordersQuery.data?.total || 0} total</span></div>
          <div className="admin-filters admin-order-filters">
            <input
              className="admin-order-search"
              placeholder="Search order ID, customer, email or phone..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
            />
            <select value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)}>
              <option value="">All statuses</option>
              {orderStatuses.map((s) => <option value={s} key={s}>{s.replaceAll('_', ' ')}</option>)}
            </select>
          </div>
          {ordersQuery.isLoading ? <div className="admin-empty">Loading orders...</div> : ordersQuery.error ? <ErrorBox error={ordersQuery.error} /> : !orders.length ? <div className="admin-empty">No orders found.</div> : (
            <div className="admin-table-wrap admin-orders-table-wrap">
              <table className="admin-table admin-orders-table">
                <thead><tr>{['Order', 'Customer', 'Phone', 'Items', 'Total', 'Payment', 'Status', 'Date', 'Action'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{orders.map((o) => (
                  <tr key={o._id}>
                    <td data-label="Order"><strong>#{o.orderNumber}</strong></td>
                    <td data-label="Customer"><strong>{o.shippingAddress?.name || o.user?.name || 'Customer'}</strong><br/><small>{o.user?.email || o.guestEmail || '-'}</small></td>
                    <td data-label="Phone">{o.shippingAddress?.phone || '-'}</td>
                    <td data-label="Items">{o.items?.reduce((n, item) => n + Number(item.qty || 0), 0) || 0}</td>
                    <td data-label="Total"><strong>{money(o.totalPrice)}</strong></td>
                    <td data-label="Payment"><StatusPill value={o.paymentStatus} /></td>
                    <td data-label="Status">
                      <select disabled={updatingOrder !== null} value={o.orderStatus} onChange={(e) => changeOrderStatus(o, e.target.value)}>
                        {statusOptions(o.orderStatus).map((s) => <option value={s} key={s}>{s.replaceAll('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td data-label="Date" className="admin-order-date">{dateTime(o.createdAt)}</td>
                    <td data-label="Action">
                      <button className="admin-btn admin-view-order" type="button" onClick={() => setExpandedOrder(o._id)}>View</button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>

        {selectedOrder && (
          <div className="admin-modal-backdrop" role="presentation" onMouseDown={() => setExpandedOrder(null)}>
            <div className="admin-order-modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
              <div className="admin-modal-head">
                <div><span className="admin-modal-kicker">ORDER DETAILS</span><h2>#{selectedOrder.orderNumber}</h2></div>
                <button className="admin-modal-close" type="button" onClick={() => setExpandedOrder(null)} aria-label="Close">×</button>
              </div>

              <div className="admin-modal-summary">
                <div><span>Order Date</span><strong>{dateTime(selectedOrder.createdAt)}</strong></div>
                <div><span>Payment</span><StatusPill value={selectedOrder.paymentStatus} /></div>
                <div><span>Order Status</span><StatusPill value={selectedOrder.orderStatus} /></div>
                <div><span>Total</span><strong>{money(selectedOrder.totalPrice)}</strong></div>
              </div>

              <div className="admin-modal-grid">
                <div className="admin-modal-section">
                  <h3>Customer & Shipping</h3>
                  <p><strong>{selectedOrder.shippingAddress?.name || selectedOrder.user?.name || 'Customer'}</strong><br/>
                    {selectedOrder.user?.email || selectedOrder.guestEmail || '-'}<br/>
                    {selectedOrder.shippingAddress?.phone || '-'}
                  </p>
                  <p>{selectedOrder.shippingAddress?.line1 || '-'}<br/>
                    {[selectedOrder.shippingAddress?.city, selectedOrder.shippingAddress?.state].filter(Boolean).join(', ')}{selectedOrder.shippingAddress?.pincode ? ` - ${selectedOrder.shippingAddress.pincode}` : ''}
                  </p>
                </div>
                <div className="admin-modal-section">
                  <h3>Payment & Delivery</h3>
                  <p>Inventory: <strong>{selectedOrder.inventoryRestored ? 'Restored' : selectedOrder.inventoryDeducted ? 'Deducted' : 'No recorded deduction'}</strong></p>
                  <p>Method: <strong>{selectedOrder.paymentMethod || 'COD'}</strong><br/>
                    Payment: <strong>{selectedOrder.paymentStatus || 'pending'}</strong><br/>
                    Shipping: <strong>{money(selectedOrder.shippingPrice)}</strong><br/>
                    {selectedOrder.trackingNumber ? <>Tracking: <strong>{selectedOrder.trackingNumber}</strong></> : 'Tracking: Not added yet'}
                  </p>
                </div>
              </div>

              <div className="admin-modal-section admin-modal-products">
                <h3>Products</h3>
                {(selectedOrder.items || []).map((item) => (
                  <div className="admin-modal-product" key={item._id || `${item.name}-${item.qty}`}>
                    {item.image ? <img className="admin-product-thumb" src={resolveAssetUrl(item.image)} alt=""/> : <div className="admin-product-thumb admin-product-placeholder"/>}
                    <div className="admin-modal-product-name"><strong>{item.name}</strong><small>Qty {item.qty} × {money(item.price)}</small></div>
                    <strong>{money(Number(item.qty || 0) * Number(item.price || 0))}</strong>
                  </div>
                ))}
              </div>

              <div className="admin-modal-totals">
                <div><span>Items total</span><strong>{money(selectedOrder.itemsPrice)}</strong></div>
                <div><span>Shipping</span><strong>{money(selectedOrder.shippingPrice)}</strong></div>
                <div className="grand"><span>Grand Total</span><strong>{money(selectedOrder.totalPrice)}</strong></div>
              </div>

              <div className="admin-modal-actions">
                <select disabled={updatingOrder !== null} value={selectedOrder.orderStatus} onChange={(e) => changeOrderStatus(selectedOrder, e.target.value)}>
                  {statusOptions(selectedOrder.orderStatus).map((s) => <option value={s} key={s}>{s.replaceAll('_', ' ')}</option>)}
                </select>
                <button className="admin-btn" type="button" disabled={updatingOrder !== null} onClick={() => { const value = window.prompt('Tracking number', selectedOrder.trackingNumber || ''); if (value !== null && value.length <= 150) changeOrderStatus(selectedOrder, selectedOrder.orderStatus, { trackingNumber: value }); }}>Edit tracking</button>
                {selectedOrder.orderStatus === 'delivered' && selectedOrder.paymentMethod === 'COD' && selectedOrder.paymentStatus !== 'paid' && <button className="admin-btn" type="button" disabled={updatingOrder !== null} onClick={() => { if (window.confirm('Confirm COD payment was actually received?')) changeOrderStatus(selectedOrder, selectedOrder.orderStatus, { paymentStatus: 'paid' }); }}>Mark COD paid</button>}
                <button className="admin-btn" type="button" onClick={() => printInvoice(selectedOrder)}>Print Invoice</button>
                <button className="admin-btn primary" type="button" onClick={() => setExpandedOrder(null)}>Done</button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  const renderProductEditor = () => {
    if (!editingProduct) return null;
    return (
      <div className="admin-card">
        <div className="admin-card-head">
          <h2>{editingProduct === 'new' ? 'Add Product' : 'Edit Product'}</h2>
          <button className="admin-btn" type="button" disabled={savingProduct} onClick={() => setEditingProduct(null)}>Cancel</button>
        </div>
        <form className="admin-product-form" onSubmit={saveProduct}>
          <label className="span-2">Product Name<input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name:e.target.value })} required /></label>
          <label>SKU<input value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku:e.target.value })} /></label>
          <label>Price<input type="number" min="0" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price:e.target.value })} required /></label>
          <label>Original Price<input type="number" min="0" value={productForm.originalPrice} onChange={(e) => setProductForm({ ...productForm, originalPrice:e.target.value })} /></label>
          <label>Category<select value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category:e.target.value })}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label>Stock<input type="number" min="0" step="1" required value={productForm.stockQuantity} onChange={(e) => setProductForm({ ...productForm, stockQuantity:e.target.value })} /></label>
          <label>Colour<input value={productForm.color} onChange={(e) => setProductForm({ ...productForm, color:e.target.value })} /></label>
          <label>Finish<input value={productForm.finish} onChange={(e) => setProductForm({ ...productForm, finish:e.target.value })} /></label>
          <label>Style<input value={productForm.style} onChange={(e) => setProductForm({ ...productForm, style:e.target.value })} /></label>
          <label>Badge<select value={productForm.badge} onChange={(e) => setProductForm({ ...productForm, badge:e.target.value })}><option value="">None</option>{['Bestseller','New','Hot','Premium','Sale'].map((b) => <option key={b}>{b}</option>)}</select></label>
          <label><span>Enable sales (stock required)</span><input type="checkbox" checked={productForm.inStock} onChange={(e) => setProductForm({ ...productForm, inStock:e.target.checked })} /></label>
          <label><span>Featured</span><input type="checkbox" checked={productForm.featured} onChange={(e) => setProductForm({ ...productForm, featured:e.target.checked })} /></label>
          <label className="span-3">Description<textarea rows="4" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description:e.target.value })} required /></label>
          <label className="span-3">New Images (optional, max 5)<input type="file" accept="image/*" multiple onChange={(e) => setProductImages(e.target.files)} /></label>
          <div className="span-3"><button className="admin-btn primary" type="submit" disabled={savingProduct}><Save size={14}/> {savingProduct ? 'Saving...' : 'Save Product'}</button></div>
        </form>
      </div>
    );
  };

  const renderProducts = () => {
    const products = productsQuery.data?.products || [];
    return (
      <>
        {renderProductEditor()}
        <div className="admin-card">
          <div className="admin-card-head">
            <h2>Products</h2>
            <button className="admin-btn primary" type="button" disabled={savingProduct} onClick={startNewProduct}><Plus size={14}/> Add Product</button>
          </div>
          <div className="admin-filters"><input placeholder="Search products..." value={productSearch} onChange={(e) => setProductSearch(e.target.value)} /></div>
          {productsQuery.isLoading ? <div className="admin-empty">Loading products...</div> : productsQuery.error ? <ErrorBox error={productsQuery.error} /> : !products.length ? <div className="admin-empty">No products found.</div> : (
            <div className="admin-table-wrap">
              <table className="admin-table" style={{ minWidth: 980 }}>
                <thead><tr>{['Image', 'Product', 'SKU', 'Category', 'Price', 'Stock', 'Featured', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{products.map((p) => (
                  <tr key={p._id}>
                    <td>{p.images?.[0]?.thumb || p.images?.[0]?.full ? <img className="admin-product-thumb" src={resolveAssetUrl(p.images?.[0]?.thumb || p.images?.[0]?.full)} alt=""/> : '-'}</td>
                    <td><strong>{p.name}</strong><br/><small>{p.badge || ''}</small></td>
                    <td>{p.sku || '-'}</td>
                    <td>{p.category}</td>
                    <td>{money(p.price)}</td>
                    <td>{p.stockQuantity ?? 0} <br/><small>{!p.inStock || p.stockQuantity <= 0 ? 'Out of stock' : p.stockQuantity <= 3 ? 'Low stock' : 'In stock'}{p.manualInStock === false ? ' · Disabled' : ''}</small></td>
                    <td>{p.featured ? 'Yes' : 'No'}</td>
                    <td style={{ display:'flex', gap:7 }}>
                      <button className="admin-btn" type="button" disabled={savingProduct} onClick={() => startEditProduct(p)}>Edit</button>
                      <button className="admin-btn danger" type="button" onClick={() => deleteProduct(p)}><Trash2 size={13}/></button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  };

  const renderUsers = () => {
    const users = usersQuery.data?.users || [];
    return (
      <div className="admin-card">
        <div className="admin-card-head"><h2>Users</h2><span>{usersQuery.data?.total || 0} total</span></div>
        <div className="admin-filters"><input placeholder="Search name, email or phone..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} /></div>
        {usersQuery.isLoading ? <div className="admin-empty">Loading users...</div> : usersQuery.error ? <ErrorBox error={usersQuery.error} /> : !users.length ? <div className="admin-empty">No users found.</div> : (
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr>{['Name', 'Email', 'Phone', 'Provider', 'Addresses', 'Wishlist', 'Role', 'Joined'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{users.map((u) => <tr key={u._id}>
              <td><strong>{u.name}</strong></td><td>{u.email}</td><td>{u.phone || '-'}</td><td>{u.provider}</td><td>{u.addresses?.length || 0}</td><td>{u.wishlist?.length || 0}</td>
              <td><select value={u.role} onChange={(e) => changeUserRole(u._id, e.target.value)}><option value="customer">customer</option><option value="admin">admin</option></select></td>
              <td>{dateTime(u.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    );
  };

  const renderContacts = () => {
    const inquiries = contactsQuery.data?.inquiries || [];
    return (
      <div className="admin-card">
        <div className="admin-card-head"><h2>Contact Enquiries</h2><span>{contactsQuery.data?.total || 0} total</span></div>
        {contactsQuery.isLoading ? <div className="admin-empty">Loading contact enquiries...</div> : contactsQuery.error ? <ErrorBox error={contactsQuery.error} /> : !inquiries.length ? <div className="admin-empty">No contact enquiries yet.</div> : (
          <div className="admin-table-wrap"><table className="admin-table" style={{ minWidth: 1000 }}>
            <thead><tr>{['Name', 'Email / Phone', 'Subject', 'Message', 'Status', 'Date'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{inquiries.map((x) => <tr key={x._id}>
              <td><strong>{x.name}</strong></td><td>{x.email}<br/><small>{x.phone || '-'}</small></td><td>{x.subject}</td><td style={{ maxWidth:330, whiteSpace:'normal' }}>{x.message}</td>
              <td><select value={x.status} onChange={(e) => changeContactStatus(x._id, e.target.value)}>{['new','in_progress','resolved','closed'].map((s) => <option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></td>
              <td>{dateTime(x.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    );
  };

  const renderCustom = () => {
    const requests = customQuery.data?.requests || [];
    return (
      <div className="admin-card">
        <div className="admin-card-head"><h2>Custom Jewellery Requests</h2><span>{customQuery.data?.total || 0} total</span></div>
        {customQuery.isLoading ? <div className="admin-empty">Loading custom requests...</div> : customQuery.error ? <ErrorBox error={customQuery.error} /> : !requests.length ? <div className="admin-empty">No custom requests yet.</div> : (
          <div className="admin-table-wrap"><table className="admin-table" style={{ minWidth: 1000 }}>
            <thead><tr>{['Name', 'Email / Phone', 'Type', 'Description', 'Status', 'Date'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{requests.map((x) => <tr key={x._id}>
              <td><strong>{x.name}</strong></td><td>{x.email}<br/><small>{x.phone}</small></td><td>{x.jewelleryType}</td><td style={{ maxWidth:360, whiteSpace:'normal' }}>{x.description}</td>
              <td><select value={x.status} onChange={(e) => changeCustomStatus(x._id, e.target.value)}>{['new','contacted','quoted','confirmed','completed','closed'].map((s) => <option key={s} value={s}>{s}</option>)}</select></td>
              <td>{dateTime(x.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    );
  };

  const renderNewsletter = () => {
    const subscribers = newsletterQuery.data?.subscribers || [];
    return (
      <div className="admin-card">
        <div className="admin-card-head"><h2>Newsletter Subscribers</h2><span>{newsletterQuery.data?.total || 0} total</span></div>
        {newsletterQuery.isLoading ? <div className="admin-empty">Loading subscribers...</div> : newsletterQuery.error ? <ErrorBox error={newsletterQuery.error} /> : !subscribers.length ? <div className="admin-empty">No subscribers yet.</div> : (
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr>{['Email', 'Status', 'Subscribed On', 'Action'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{subscribers.map((x) => <tr key={x._id}>
              <td><strong>{x.email}</strong></td><td><StatusPill value={x.isActive ? 'active' : 'inactive'} /></td><td>{dateTime(x.createdAt)}</td>
              <td><button className="admin-btn" type="button" onClick={() => toggleSubscriber(x)}>{x.isActive ? 'Deactivate' : 'Activate'}</button></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </div>
    );
  };

  const content = {
    dashboard: renderDashboard,
    orders: renderOrders,
    products: renderProducts,
    users: renderUsers,
    contacts: renderContacts,
    custom: renderCustom,
    newsletter: renderNewsletter,
  };

  const currentLabel = navItems.find(([key]) => key === tab)?.[2] || 'Admin';

  return (
    <section className="admin-page">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-brand"><strong>ZEWELRA</strong><span>ADMIN PANEL</span></div>
          <nav className="admin-nav">
            {navItems.map(([key, Icon, label]) => (
              <button key={key} className={tab === key ? 'active' : ''} type="button" onClick={() => setTab(key)}>
                <Icon size={16}/>{label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="admin-main">
          <div className="admin-topbar">
            <div className="admin-title"><h1>{currentLabel}</h1><p>Manage Zewelra store data from MongoDB.</p></div>
            <button className="admin-refresh" type="button" onClick={refreshCurrent}><RefreshCw size={14}/> Refresh</button>
          </div>
          {content[tab]?.()}
        </main>
      </div>
    </section>
  );
}
