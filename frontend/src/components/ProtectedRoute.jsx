import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, requiredRole, unauthorizedTo = '/my-parcels' }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }
  if (requiredRole && role !== requiredRole) {
    return <Navigate to={unauthorizedTo} replace />;
  }
  return children;
}
