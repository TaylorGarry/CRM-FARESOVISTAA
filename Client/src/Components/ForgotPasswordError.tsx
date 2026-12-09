import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';

const PlaneIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const ForgotPasswordError: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/forgot-password');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate]);

return (
  <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-gray-50 font-sans text-black lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">

    {/* ---------- Left Section — Brand panel (matches ForgotPassword) ---------- */}
    <aside className="relative hidden min-h-screen overflow-hidden bg-[rgb(97,118,101)] text-white lg:flex lg:flex-col lg:justify-between p-10 xl:p-16">
      {/* subtle dot grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-white/15 border border-white/25 text-white">
          <PlaneIcon className="w-5 h-5" />
        </span>
        <span className="leading-none">
          <strong className="block text-sm font-semibold tracking-[0.18em] text-white">
            FARESOVISTA
          </strong>
          <small className="mt-1 block text-[9px] font-medium tracking-[0.24em] text-white/60">
            AIRLINE OPERATIONS CRM
          </small>
        </span>
      </div>

      {/* Message */}
      <div className="relative z-10 max-w-xl py-[10vh]">
        <p className="mb-4 text-[10px] font-semibold tracking-[0.25em] text-white/70">
          ACCOUNT RECOVERY
        </p>
        <h1 className="m-0 text-4xl lg:text-5xl xl:text-6xl font-semibold leading-tight text-white">
          Account
          <br />
          <span className="text-white/80">not found</span>
        </h1>
        <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/75">
          We couldn&apos;t find an account associated with that email or username.
        </p>
      </div>

      {/* Status */}
      <div className="relative z-10 flex items-center gap-3 text-[10px] uppercase tracking-widest text-white/60">
        <span className="size-1.5 rounded-full bg-emerald-300" />
        <span>Systems operational</span>
        <span className="h-px w-7 bg-white/20" />
        <span>v2.4.0</span>
      </div>
    </aside>

    {/* ---------- Right Section — Error card ---------- */}
    <section className="relative flex min-h-screen min-w-0 flex-col justify-center overflow-x-hidden bg-white px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
      {/* Mobile brand */}
      <div className="mb-12 flex lg:hidden">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-[rgb(97,118,101)] text-white">
            <PlaneIcon className="w-5 h-5" />
          </span>
          <span className="leading-none">
            <strong className="block text-sm font-semibold tracking-[0.18em] text-black">
              FARESOVISTA
            </strong>
            <small className="mt-1 block text-[9px] font-medium tracking-[0.24em] text-black/60">
              AIRLINE OPERATIONS CRM
            </small>
          </span>
        </div>
      </div>

      <div className="m-auto w-full max-w-md">
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="h-0.5 w-full bg-red-500" />

          <div className="p-6 sm:p-8 text-center">
            {/* Error icon badge */}
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 text-red-500 border border-red-100 mb-5">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold text-black mb-2">
              Account Not Found
            </h2>
            <p className="text-sm text-black/60 leading-relaxed mb-6">
              We couldn&apos;t find an account associated with that email or username.
            </p>

            <Link
              to="/forgot-password"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg
                         bg-[rgb(97,118,101)] text-white text-sm font-medium
                         hover:bg-[rgb(80,100,85)]
                         active:scale-[0.98] transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try again
            </Link>

            <p className="mt-5 text-[11px] text-black/50">
              Redirecting to reset password in a few seconds…
            </p>
          </div>
        </div>
      </div>

      {/* Footer hint */}
      <div className="mt-16 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-black/40 lg:mt-auto">
        <span>SECURE ENTERPRISE WORKSPACE</span>
        <span className="h-px w-7 bg-gray-200" />
        <span>AUTHENTICATION</span>
      </div>
    </section>
  </main>
);
};

export default ForgotPasswordError;