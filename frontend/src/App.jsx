import { lazy, Suspense, useEffect } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import { Toaster } from 'react-hot-toast';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SEOManager from './components/common/SEOManager';

import ContactPage from './pages/ContactPage';

import { authAPI } from './services/api';
import { useAuthStore } from './store/useStore';

import './assets/css/global.css';

/* =========================================================
   MAIN PAGES
========================================================= */

const HomePage = lazy(() =>
  import('./pages/HomePage')
);

const CollectionsPage = lazy(() =>
  import('./pages/CollectionsPage')
);

const ProductPage = lazy(() =>
  import('./pages/ProductPage')
);

const CartPage = lazy(() =>
  import('./pages/CartPage')
);

const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage')
);

const LoginPage = lazy(() =>
  import('./pages/LoginPage')
);

const RegisterPage = lazy(() =>
  import('./pages/RegisterPage')
);

const AccountPage = lazy(() =>
  import('./pages/AccountPage')
);

const OrderSuccessPage = lazy(() =>
  import('./pages/OrderSuccessPage')
);

const AboutPage = lazy(() =>
  import('./pages/AboutPage')
);

const CustomPage = lazy(() =>
  import('./pages/CustomPage')
);

const AdminPage = lazy(() =>
  import('./pages/AdminPage')
);

const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage')
);

/* =========================================================
   SUPPORT / COMPANY PAGES
========================================================= */

const SupportPages = lazy(() =>
  import('./pages/SupportPages')
);

/* =========================================================
   REACT QUERY
========================================================= */

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/* =========================================================
   LOADER
========================================================= */

const Loader = () => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
    }}
  >
    <div className="spinner" />
  </div>
);

/* =========================================================
   AUTH BOOTSTRAP
========================================================= */

function AuthBootstrap() {
  const {
    token,
    isAuthenticated,
    setAuth,
    logout,
  } = useAuthStore();

  useEffect(() => {
    let mounted = true;

    if (!token || !isAuthenticated) {
      return;
    }

    authAPI
      .getMe()
      .then(({ data }) => {
        if (mounted) {
          setAuth(
            data.user,
            token
          );
        }
      })
      .catch(() => {
        if (mounted) {
          logout();
        }
      });

    return () => {
      mounted = false;
    };
  }, [
    token,
    isAuthenticated,
    setAuth,
    logout,
  ]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

/* =========================================================
   APP
========================================================= */

function App() {
  return (
    <QueryClientProvider client={queryClient}>

      <BrowserRouter>

        <AuthBootstrap />

        <ScrollToTop />

        <SEOManager />

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
          }}
        />

        <Navbar />

        <main>

          <Suspense fallback={<Loader />}>

            <Routes>

              {/* =====================================
                  HOME
              ===================================== */}

              <Route
                path="/"
                element={<HomePage />}
              />

              {/* =====================================
                  COLLECTIONS
              ===================================== */}

              <Route
                path="/collections"
                element={<CollectionsPage />}
              />

              <Route
                path="/product/:slug"
                element={<ProductPage />}
              />

              {/* =====================================
                  CART
              ===================================== */}

              <Route
                path="/cart"
                element={<CartPage />}
              />

              {/* =====================================
                  CHECKOUT
              ===================================== */}

              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/order-success/:id"
                element={
                  <ProtectedRoute>
                    <OrderSuccessPage />
                  </ProtectedRoute>
                }
              />

              {/* =====================================
                  AUTH
              ===================================== */}

              <Route
                path="/login"
                element={<LoginPage />}
              />

              <Route
                path="/register"
                element={<RegisterPage />}
              />

              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <AccountPage />
                  </ProtectedRoute>
                }
              />

              {/* =====================================
                  ABOUT / CONTACT / CUSTOM
              ===================================== */}

              <Route
                path="/about"
                element={<AboutPage />}
              />

              <Route
                path="/contact"
                element={<ContactPage />}
              />

              <Route
                path="/custom"
                element={<CustomPage />}
              />

              {/* =====================================
                  HELP PAGES
                  All handled by SupportPages.jsx
              ===================================== */}

              <Route
                path="/faq"
                element={<SupportPages />}
              />

              <Route
                path="/shipping-policy"
                element={<SupportPages />}
              />

              <Route
                path="/returns-exchange"
                element={<SupportPages />}
              />

              <Route
                path="/track-order"
                element={<SupportPages />}
              />

              <Route
                path="/jewellery-care"
                element={<SupportPages />}
              />

              <Route
                path="/size-guide"
                element={<SupportPages />}
              />

              {/* =====================================
                  COMPANY PAGES
                  All handled by SupportPages.jsx
              ===================================== */}

              <Route
                path="/our-story"
                element={<SupportPages />}
              />

              <Route
                path="/careers"
                element={<SupportPages />}
              />

              <Route
                path="/blog"
                element={<SupportPages />}
              />

              <Route
                path="/press"
                element={<SupportPages />}
              />

              <Route
                path="/terms"
                element={<SupportPages />}
              />

              <Route
                path="/privacy-policy"
                element={<SupportPages />}
              />

              <Route
                path="/return-refund-policy"
                element={<SupportPages />}
              />

              <Route
                path="/terms-and-conditions"
                element={<SupportPages />}
              />

              {/* =====================================
                  ADMIN
              ===================================== */}

              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />

              {/* =====================================
                  404
              ===================================== */}

              <Route
                path="*"
                element={<NotFoundPage />}
              />

            </Routes>

          </Suspense>

        </main>

        <Footer />

      </BrowserRouter>

    </QueryClientProvider>
  );
}

export default App;