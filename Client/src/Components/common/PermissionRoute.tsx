import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  getFirstAllowedPath,
  hasRoutePermission,
  isAdminUser,
  loadRolePermission,
  loadUserPermission,
} from '../../utils/permissions';

const PermissionRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [redirectPath, setRedirectPath] = useState('/dashboard');

  useEffect(() => {
    let active = true;
    const checkPermission = async () => {
      if (location.pathname === '/card-access/raise' && isAdminUser(user)) {
        if (active) setAllowed(true);
        return;
      }
      if (location.pathname === '/bookings/working-log' || location.pathname === '/card-access/raise') {
        try {
          const rolePermission = await loadRolePermission(user);
          if (active) setAllowed(location.pathname === '/bookings/working-log' ? Boolean(rolePermission?.viewBookingWorkLog) : Boolean(rolePermission?.requestCardOtp));
        } catch {
          if (active) setAllowed(false);
        }
        return;
      }
      if (isAdminUser(user)) {
        if (active) setAllowed(true);
        return;
      }

      try {
        const result = await loadUserPermission(user);
        const canAccess = location.pathname === '/dashboard'
          ? Boolean(result?.dashboardAllowed)
          : Boolean(result && hasRoutePermission(result.allowedPaths, location.pathname));

        if (active) {
          setRedirectPath(result ? getFirstAllowedPath(result.allowedPaths) : '/dashboard');
          setAllowed(canAccess);
        }
      } catch (error) {
        console.error('Error checking route permission:', error);
        if (active) setAllowed(false);
      }
    };

    const timer = window.setTimeout(() => {
      if (active) setAllowed(null);
      checkPermission();
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [location.pathname, user]);

  /* ---------- Loading state ---------- */
  if (allowed === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-sm font-medium text-slate-500">Checking access…</p>
        </div>
      </div>
    );
  }

  /* ---------- No permission on dashboard ---------- */
  if (!allowed && location.pathname === '/dashboard' && redirectPath === '/dashboard') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm max-w-md w-full">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
          <div className="p-6 sm:p-8 flex flex-col items-center text-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-50 text-amber-600 border border-amber-100 mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              Access restricted
            </h2>
            <p className="mt-1.5 text-[13px] sm:text-sm text-slate-500 leading-relaxed">
              You do not have permission to access this page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return allowed ? <>{children}</> : <Navigate to={redirectPath} replace />;
};

export default PermissionRoute;
