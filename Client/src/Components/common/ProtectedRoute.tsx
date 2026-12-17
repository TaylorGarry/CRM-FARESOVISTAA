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
          <p className="text-sm sm:text-base font-semibold text-slate-700">
            Preparing your workspace
          </p>
          <p className="mt-1 text-[12px] sm:text-sm text-slate-500">
            Verifying your session…
          </p>

          {/* Progress bar */}
          <div className="mt-5 h-1 w-40 rounded-full bg-[rgb(97,118,101)]/15 overflow-hidden">
  <div className="h-full w-1/2 bg-gradient-to-r from-[rgb(97,118,101)] to-[#4b6358] rounded-full animate-[loading_1.2s_ease-in-out_infinite]" />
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