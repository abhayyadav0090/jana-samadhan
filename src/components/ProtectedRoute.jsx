import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const ProtectedRoute = ({ roles, children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto mt-20 bg-white p-8 rounded-xl border border-gray-200 text-center">
        <h2 className="text-xl font-bold text-slate-900 mb-2">Not available for your account</h2>
        <p className="text-gray-600">This page is only for {roles.join(' / ')} accounts.</p>
      </div>
    );
  }
  return children;
};

export default ProtectedRoute;
