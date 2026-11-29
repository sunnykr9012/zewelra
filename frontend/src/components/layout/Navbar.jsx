import { useState } from 'react';
import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import {
  ShoppingBag,
  User,
  Heart,
  Search,
  Menu,
  X,
  ChevronDown,
  Truck,
  ShieldCheck,
  RefreshCw,
  Lock,
  Phone,
} from 'lucide-react';

import {
  useCartStore,
  useAuthStore,
  useUIStore,
} from '../../store/useStore';

import logo from '../../assets/logo.webp';

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState('');

  const cartCount = useCartStore((s) =>
    s.items.reduce(
      (sum, item) => sum + (item.qty || 0),
      0
    )
  );

  const {
    isAuthenticated,
    user,
    logout,
  } = useAuthStore();

  const {
    isMobileMenuOpen,
    isSearchOpen,
    toggleMobileMenu,
    toggleSearch,
    closeAll,
  } = useUIStore();

  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleSearch = (e) => {
    e.preventDefault();

    const value = searchQuery.trim().slice(0, 100);

    if (!value) return;

    navigate(
      `/collections?search=${encodeURIComponent(value)}`
    );

    setSearchQuery('');

    if (isSearchOpen) {
      toggleSearch();
    }

    closeAll();
  };

  const handleLogout = () => {
    logout();
    closeAll();
    navigate('/');
  };

  const categories = [
    'earrings',
    'jhumkas',
    'necklace-sets',
    'jewellery-sets',
    'pendants',
  ];

  const topItems = [
    {
      icon: Truck,
      text: 'FAST DISPATCH ON READY STYLES',
    },
    {
      icon: ShieldCheck,
      text: 'CURATED FASHION JEWELLERY',
    },
    {
      icon: RefreshCw,
      text: 'EASY RETURNS & EXCHANGE',
    },
    {
      icon: Lock,
      text: 'SECURE PAYMENTS',
    },
    {
      icon: Phone,
      text: '+91 98765 43210',
    },
  ];

  return (
    <>
      {/* =========================
          TOP MARQUEE BAR
      ========================= */}

      <div className="z-topbar">
        <div className="z-topbar-track">
          {[...topItems, ...topItems].map(
            ({ icon: Icon, text }, index) => (
              <div
                className="z-topbar-item"
                key={`${text}-${index}`}
              >
                <Icon size={13} />
                <span>{text}</span>
              </div>
            )
          )}
        </div>
      </div>

      {/* =========================
          MAIN NAVBAR
      ========================= */}

      <nav className="navbar z-navbar">
        <div className="nav-container z-nav-container">

          <Link
            to="/"
            className="z-logo-link"
            onClick={closeAll}
          >
            <img
              src={logo}
              alt="Zewelra"
              className="z-navbar-logo"
            />
          </Link>

          <ul className="nav-links z-nav-links">

            <li>
              <Link
                to="/"
                className={
                  pathname === '/' ? 'active' : ''
                }
              >
                HOME
              </Link>
            </li>

            <li className="has-dropdown">
              <Link
                to="/collections"
                className={
                  pathname.startsWith('/collections')
                    ? 'active'
                    : ''
                }
              >
                COLLECTIONS
                <ChevronDown size={12} />
              </Link>

              <div className="dropdown">
                {categories.map((category) => (
                  <Link
                    key={category}
                    to={`/collections?category=${category}`}
                  >
                    {category.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </Link>
                ))}
              </div>
            </li>

            <li>
              <Link to="/collections?occasion=Festive">
                FESTIVE
              </Link>
            </li>

            <li>
              <Link to="/collections?forWhom=gift">
                GIFTS
              </Link>
            </li>

            <li>
              <Link
                to="/custom"
                className={
                  pathname === '/custom'
                    ? 'active'
                    : ''
                }
              >
                CUSTOM JEWELLERY
              </Link>
            </li>

            <li>
              <Link
                to="/about"
                className={
                  pathname === '/about'
                    ? 'active'
                    : ''
                }
              >
                ABOUT US
              </Link>
            </li>

            <li>
              <Link
                to="/contact"
                className={
                  pathname === '/contact'
                    ? 'active'
                    : ''
                }
              >
                CONTACT
              </Link>
            </li>

          </ul>

          <div className="z-nav-right">

            <form
              className="z-search-inline"
              onSubmit={handleSearch}
            >
              <input
                value={searchQuery}
                maxLength={100}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
                placeholder="Search jewellery or SKU..."
              />

              <button
                type="submit"
                aria-label="Search"
              >
                <Search size={16} />
              </button>
            </form>

            <button
              className="nav-btn z-icon-btn"
              title="Wishlist"
              onClick={() => navigate(isAuthenticated ? '/account?tab=wishlist' : '/login')}
            >
              <Heart size={20} />
            </button>

            <div className="z-account-nav">
              <Link
                to={
                  isAuthenticated
                    ? '/account'
                    : '/login'
                }
                className="nav-btn z-icon-btn"
                title="Account"
              >
                <User size={20} />
              </Link>

              {isAuthenticated && (
                <div className="z-account-popover">
                  <strong>
                    {user?.name || 'My Account'}
                  </strong>

                  <small>{user?.email}</small>

                  <Link to="/account">
                    My Account
                  </Link>

                  {user?.role === 'admin' && (
                    <Link to="/admin">
                      Admin Dashboard
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>

            <Link
              to="/cart"
              className="nav-btn z-icon-btn"
              title="Cart"
            >
              <ShoppingBag size={20} />

              {cartCount > 0 && (
                <span className="cart-badge">
                  {cartCount}
                </span>
              )}
            </Link>

            <button
              className="nav-btn hamburger z-hamburger"
              onClick={toggleMobileMenu}
            >
              {isMobileMenuOpen ? (
                <X size={22} />
              ) : (
                <Menu size={22} />
              )}
            </button>
          </div>
        </div>

        {isSearchOpen && (
          <div className="search-bar">
            <form onSubmit={handleSearch}>
              <input
                type="text"
                value={searchQuery}
                maxLength={100}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
                placeholder="Search jewellery or SKU..."
                autoFocus
              />

              <button type="submit">
                <Search size={17} />
              </button>

              <button
                type="button"
                onClick={toggleSearch}
              >
                <X size={17} />
              </button>
            </form>
          </div>
        )}
      </nav>

      {/* =========================
          MOBILE MENU
      ========================= */}

      <div
        className={`mobile-menu ${
          isMobileMenuOpen ? 'open' : ''
        }`}
      >
        <div className="mobile-menu-header">

          <img
            src={logo}
            alt="Zewelra"
            className="z-mobile-logo"
          />

          <button onClick={toggleMobileMenu}>
            <X size={22} />
          </button>
        </div>

        <ul>
          <li>
            <Link to="/" onClick={closeAll}>
              Home
            </Link>
          </li>

          <li>
            <Link
              to="/collections"
              onClick={closeAll}
            >
              All Collections
            </Link>
          </li>

          {categories.map((category) => (
            <li key={category}>
              <Link
                to={`/collections?category=${category}`}
                onClick={closeAll}
                className="indent"
              >
                — {category.charAt(0).toUpperCase() +
                  category.slice(1)}
              </Link>
            </li>
          ))}

          <li>
            <Link
              to="/collections?occasion=Festive"
              onClick={closeAll}
            >
              Wedding
            </Link>
          </li>

          <li>
            <Link
              to="/collections?forWhom=gift"
              onClick={closeAll}
            >
              Gifts
            </Link>
          </li>

          <li>
            <Link
              to="/custom"
              onClick={closeAll}
            >
              Custom Jewellery
            </Link>
          </li>

          <li>
            <Link
              to="/about"
              onClick={closeAll}
            >
              About Us
            </Link>
          </li>

          <li>
            <Link
              to="/contact"
              onClick={closeAll}
            >
              Contact
            </Link>
          </li>

          <li>
            <Link
              to={
                isAuthenticated
                  ? '/account'
                  : '/login'
              }
              onClick={closeAll}
            >
              {isAuthenticated
                ? `Hi, ${
                    user?.name?.split(' ')[0] ||
                    'User'
                  }`
                : 'Login / Register'}
            </Link>
          </li>

          {isAuthenticated && (
            <li>
              <button
                className="z-mobile-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </li>
          )}

          <li>
            <Link
              to="/cart"
              onClick={closeAll}
            >
              Cart
              {cartCount > 0 &&
                ` (${cartCount})`}
            </Link>
          </li>
        </ul>
      </div>

      {isMobileMenuOpen && (
        <div
          className="overlay"
          onClick={closeAll}
        />
      )}

      {/* =========================
          TOP BAR CSS
      ========================= */}

      <style>{`
        .z-topbar {
          width: 100%;
          height: 28px;
          overflow: hidden;
          background: #0b0805;
          display: flex;
          align-items: center;
          position: relative;
          z-index: 1000;
        }

        .z-topbar-track {
          display: flex;
          align-items: center;
          width: max-content;
          animation: zewelraTopMarquee 24s linear infinite;
          will-change: transform;
        }

        .z-topbar-item {
          min-width: 300px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          white-space: nowrap;
          color: #ffffff;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 1px;
        }

        .z-topbar-item svg {
          color: #dda124;
          flex-shrink: 0;
        }

        .z-topbar:hover .z-topbar-track {
          animation-play-state: paused;
        }

        @keyframes zewelraTopMarquee {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(-50%);
          }
        }

        @media (max-width: 768px) {
          .z-topbar {
            height: 30px;
          }

          .z-topbar-item {
            min-width: 230px;
            font-size: 9px;
          }

          .z-topbar-track {
            animation-duration: 20s;
          }
        }
      `}</style>
    </>
  );
}
