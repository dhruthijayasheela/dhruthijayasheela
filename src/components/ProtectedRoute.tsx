import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="max-w-xl mx-auto my-12 rounded-xl bg-white border border-neutral-200 p-8 text-center">
        <h2 className="text-xl font-semibold text-[#14221B]">Role Access Notice</h2>
        <p className="text-sm text-neutral-600 mt-2">
          This section is designed for <span className="font-medium capitalize">{requiredRole}</span> accounts.
          You are currently signed in as a <span className="font-medium capitalize">{user?.role}</span>.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
