import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useStore';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (adminOnly && user?.role !== 'admin') {
    return <Navigate to="/account" replace />;
  }
  return children;
}
