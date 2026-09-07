import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LogOut,
  Package,
  Heart,
  UserRound,
  MapPin,
  Plus,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authAPI, orderAPI, resolveAssetUrl } from '../services/api';
import { useAuthStore } from '../store/useStore';

const orderColors = {
  confirmed: '#b8860b',
  processing: '#3498db',
  shipped: '#8e44ad',
  out_for_delivery: '#e67e22',
  delivered: '#27ae60',
  cancelled: '#c0392b',
};

const emptyAddress = {
  label: 'Home',
  line1: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: true,
};

export default function AccountPage() {
  const { user: storedUser, logout, updateUser } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const requestedTab = searchParams.get('tab');
  const validTabs = ['profile', 'orders', 'wishlist', 'addresses'];
  const [activeTab, setActiveTab] = useState(
    validTabs.includes(requestedTab) ? requestedTab : 'profile'
  );
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [wishlistBusyId, setWishlistBusyId] = useState('');

  const {
    data: accountUser,
    isLoading: userLoading,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['account-user'],
    queryFn: () => authAPI.getMe().then((r) => r.data.user),
    initialData: storedUser || undefined,
  });

  const {
    data: orders = [],
    isLoading: ordersLoading,
  } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => orderAPI.getMy().then((r) => r.data.orders),
  });

  const user = accountUser || storedUser;

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      phone: user.phone || '',
    });
    updateUser(user);
  }, [user?._id, user?.name, user?.phone]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (validTabs.includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'profile') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const wishlist = useMemo(
    () => (Array.isArray(user?.wishlist) ? user.wishlist.filter((item) => item && typeof item === 'object') : []),
    [user?.wishlist]
  );

  const signOut = () => {
    logout();
    toast.success('Signed out successfully');
    navigate('/');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profileForm.name.trim()) {
      toast.error('Please enter your name');
      return;
    }

    try {
      setSavingProfile(true);
      const { data } = await authAPI.updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
      });
      updateUser(data.user);
      queryClient.setQueryData(['account-user'], data.user);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const addAddress = async (event) => {
    event.preventDefault();
    const required = ['line1', 'city', 'state', 'pincode'];
    if (required.some((key) => !String(addressForm[key] || '').trim())) {
      toast.error('Please complete the address');
      return;
    }

    try {
      setSavingAddress(true);
      const { data } = await authAPI.updateProfile({
        address: {
          label: addressForm.label.trim() || 'Home',
          line1: addressForm.line1.trim(),
          city: addressForm.city.trim(),
          state: addressForm.state.trim(),
          pincode: addressForm.pincode.trim(),
          isDefault: Boolean(addressForm.isDefault),
        },
      });
      updateUser(data.user);
      queryClient.setQueryData(['account-user'], data.user);
      setAddressForm({ ...emptyAddress, isDefault: !(data.user.addresses || []).length });
      toast.success('Address saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const removeFromWishlist = async (product) => {
    const productId = product?._id || product?.id || product?.slug;
    if (!productId) return;

    try {
      setWishlistBusyId(String(productId));
      const { data } = await authAPI.toggleWishlist(productId);
      const nextUser = { ...user, wishlist: data.wishlist || [] };
      updateUser(nextUser);
      queryClient.setQueryData(['account-user'], nextUser);
      await refetchUser();
      toast.success('Removed from wishlist');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update wishlist');
    } finally {
      setWishlistBusyId('');
    }
  };

  const renderProfile = () => (
    <>
      <h2 className="z-account-section-title">Profile</h2>
      <form className="z-account-form" onSubmit={saveProfile}>
        <div className="z-account-form-grid">
          <label>
            <span>Full Name</span>
            <input
              value={profileForm.name}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Your name"
            />
          </label>
          <label>
            <span>Phone</span>
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="Phone number"
              inputMode="tel"
            />
          </label>
          <label className="z-account-field-full">
            <span>Email</span>
            <input value={user?.email || ''} disabled />
          </label>
        </div>
        <button className="btn btn-gold z-account-save-btn" type="submit" disabled={savingProfile}>
          {savingProfile ? <Loader2 size={15} className="z-spin" /> : <CheckCircle2 size={15} />}
          {savingProfile ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </>
  );

  const renderOrders = () => (
    <>
      <h2 className="z-account-section-title">My Orders</h2>
      {ordersLoading ? (
        <div className="z-account-empty">Loading your orders...</div>
      ) : !orders.length ? (
        <div className="z-account-empty">
          <Package size={42} />
          <h3>No orders yet</h3>
          <p>Your first Zewelra story is waiting.</p>
          <Link className="btn btn-gold" to="/collections">Explore Collection</Link>
        </div>
      ) : (
        <div className="z-account-list">
          {orders.map((order) => (
            <article className="z-order-card z-order-card-full" key={order._id}>
              <div>
                <strong>#{order.orderNumber}</strong>
                <small>{new Date(order.createdAt).toLocaleDateString('en-IN')}</small>
              </div>
              <span style={{ color: orderColors[order.orderStatus] || '#555' }}>
                {String(order.orderStatus || 'confirmed').replaceAll('_', ' ').toUpperCase()}
              </span>
              <div>{order.items?.length || 0} item(s)</div>
              <b>₹{Number(order.totalPrice || 0).toLocaleString('en-IN')}</b>
            </article>
          ))}
        </div>
      )}
    </>
  );

  const renderWishlist = () => (
    <>
      <h2 className="z-account-section-title">My Wishlist</h2>
      {userLoading ? (
        <div className="z-account-empty">Loading wishlist...</div>
      ) : !wishlist.length ? (
        <div className="z-account-empty">
          <Heart size={42} />
          <h3>Your wishlist is empty</h3>
          <p>Save the pieces you love and find them here.</p>
          <Link className="btn btn-gold" to="/collections">Explore Collection</Link>
        </div>
      ) : (
        <div className="z-wishlist-grid">
          {wishlist.map((product) => {
            const image = resolveAssetUrl(product.images?.[0]?.thumb || product.images?.[0]?.full || '');
            const productId = String(product._id || product.id || product.slug || '');
            return (
              <article className="z-wishlist-card" key={productId}>
                <Link to={`/product/${product.slug}`} className="z-wishlist-image">
                  {image ? <img src={image} alt={product.name} loading="lazy" /> : <Heart size={30} />}
                </Link>
                <div className="z-wishlist-info">
                  <Link to={`/product/${product.slug}`}><strong>{product.name}</strong></Link>
                  <span>₹{Number(product.price || 0).toLocaleString('en-IN')}</span>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product)}
                    disabled={wishlistBusyId === productId}
                  >
                    {wishlistBusyId === productId ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );

  const renderAddresses = () => {
    const addresses = user?.addresses || [];
    return (
      <>
        <h2 className="z-account-section-title">My Addresses</h2>
        {addresses.length > 0 && (
          <div className="z-address-grid">
            {addresses.map((address, index) => (
              <article className="z-address-card" key={address._id || `${address.line1}-${index}`}>
                <div className="z-address-card-top">
                  <strong>{address.label || `Address ${index + 1}`}</strong>
                  {address.isDefault && <span>DEFAULT</span>}
                </div>
                <p>{address.line1}</p>
                <p>{address.city}, {address.state} - {address.pincode}</p>
              </article>
            ))}
          </div>
        )}

        {!addresses.length && (
          <div className="z-address-empty-note">No saved addresses yet. Add your first delivery address below.</div>
        )}

        <form className="z-account-form z-address-form" onSubmit={addAddress}>
          <div className="z-account-form-heading"><Plus size={17} /> Add New Address</div>
          <div className="z-account-form-grid">
            <label>
              <span>Label</span>
              <input
                value={addressForm.label}
                onChange={(e) => setAddressForm((prev) => ({ ...prev, label: e.target.value }))}
                placeholder="Home / Work"
              />
            </label>
            <label>
              <span>Pincode</span>
              <input
                value={addressForm.pincode}
                onChange={(e) => setAddressForm((prev) => ({ ...prev, pincode: e.target.value }))}
                placeholder="121003"
                inputMode="numeric"
              />
            </label>
            <label className="z-account-field-full">
              <span>Address</span>
              <input
                value={addressForm.line1}
                onChange={(e) => setAddressForm((prev) => ({ ...prev, line1: e.target.value }))}
                placeholder="House no., street, area"
              />
            </label>
            <label>
              <span>City</span>
              <input
                value={addressForm.city}
                onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="Faridabad"
              />
            </label>
            <label>
              <span>State</span>
              <input
                value={addressForm.state}
                onChange={(e) => setAddressForm((prev) => ({ ...prev, state: e.target.value }))}
                placeholder="Haryana"
              />
            </label>
          </div>
          <label className="z-default-check">
            <input
              type="checkbox"
              checked={Boolean(addressForm.isDefault)}
              onChange={(e) => setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
            />
            Make this my default address
          </label>
          <button className="btn btn-gold z-account-save-btn" type="submit" disabled={savingAddress}>
            {savingAddress ? <Loader2 size={15} className="z-spin" /> : <MapPin size={15} />}
            {savingAddress ? 'Saving...' : 'Save Address'}
          </button>
        </form>
      </>
    );
  };

  const content = {
    profile: renderProfile,
    orders: renderOrders,
    wishlist: renderWishlist,
    addresses: renderAddresses,
  };

  return (
    <div className="z-account-page">
      <div className="container z-account-shell">
        <aside className="z-account-sidebar">
          <div className="z-account-avatar">
            {user?.avatar ? <img src={user.avatar} alt={user.name || 'Profile'} /> : user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>

          <div className="z-account-menu">
            <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => changeTab('profile')} type="button"><UserRound size={16} /> Profile</button>
            <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => changeTab('orders')} type="button"><Package size={16} /> Orders</button>
            <button className={activeTab === 'wishlist' ? 'active' : ''} onClick={() => changeTab('wishlist')} type="button"><Heart size={16} /> Wishlist</button>
            <button className={activeTab === 'addresses' ? 'active' : ''} onClick={() => changeTab('addresses')} type="button"><MapPin size={16} /> Addresses</button>
          </div>

          <button className="btn btn-outline-dark z-logout-btn" onClick={signOut} type="button"><LogOut size={15} /> Logout</button>
        </aside>

        <section className="z-account-main">
          <div className="z-account-welcome">
            <span>MY ZEWELRA</span>
            <h1>Welcome, {user?.name?.split(' ')[0]}</h1>
            <p>Manage your jewellery journey from one place.</p>
          </div>
          {content[activeTab]?.()}
        </section>
      </div>
    </div>
  );
}
