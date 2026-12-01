import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  /* ---------- Auth loading state ---------- */
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-blue-50 px-4">
        <div className="flex flex-col items-center text-center">
          {/* Brand badge */}
          <span className="relative inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white shadow-lg shadow-sky-200/60 mb-5">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            {/* spinning ring */}
            <span className="absolute inset-0 rounded-2xl border-2 border-white/30 border-t-white animate-spin" />
          </span>

          <p className="text-sm sm:text-base font-semibold text-slate-700">
            Preparing your workspace
          </p>
          <p className="mt-1 text-[12px] sm:text-sm text-slate-500">
            Verifying your session…
          </p>

          {/* Progress bar */}
          <div className="mt-5 h-1 w-40 rounded-full bg-slate-200 overflow-hidden">
            <div className="h-full w-1/2 bg-gradient-to-r from-sky-500 to-blue-600 rounded-full animate-[loading_1.2s_ease-in-out_infinite]" />
          </div>
        </div>

        <style>{`
          @keyframes loading {
            0%   { transform: translateX(-100%); }
            50%  { transform: translateX(100%); }
            100% { transform: translateX(200%); }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;