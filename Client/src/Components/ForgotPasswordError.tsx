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
    <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-slate-50 font-sans text-slate-900 lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">

      {/* ---------- Left Section — Brand panel (matches ForgotPassword) ---------- */}
      <aside className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white lg:block">
        {/* decorative flight-grid */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(255,255,255,0.12)_0%,transparent_45%),radial-gradient(circle_at_75%_85%,rgba(255,255,255,0.08)_0%,transparent_50%)]" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/10" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/10" />
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/10" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/10" />

          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 900" fill="none" preserveAspectRatio="none">
            <path d="M 50 200 Q 400 50 750 250" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M 80 700 Q 400 450 720 800" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" strokeDasharray="4 6" />
          </svg>

          <span className="absolute top-[22%] left-[8%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_0_4px_rgba(251,191,36,0.25)]" />
          <span className="absolute top-[48%] left-[42%] w-2 h-2 rounded-full bg-white/70" />
          <span className="absolute top-[78%] right-[12%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_0_4px_rgba(251,191,36,0.25)]" />

          <div className="absolute top-10 right-8 text-[9px] font-mono tracking-wider text-white/40 leading-relaxed text-right">
            40° 41&apos; 21.1&quot; N
            <br />
            74° 02&apos; 40.2&quot; W
          </div>
        </div>

        <div className="relative z-10 flex min-h-screen flex-col justify-between p-10 xl:p-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-white/15 border border-white/25 text-white shadow-sm backdrop-blur-sm">
              <PlaneIcon className="w-5 h-5" />
            </span>
            <span className="leading-none">
              <strong className="block text-sm font-bold tracking-[0.18em] text-white">
                FARESOVISTA
              </strong>
              <small className="mt-1 block text-[9px] font-semibold tracking-[0.24em] text-white/60">
                AIRLINE OPERATIONS CRM
              </small>
            </span>
          </div>

          {/* Message */}
          <div className="max-w-xl py-[10vh]">
            <p className="mb-4 text-[10px] font-bold tracking-[0.25em] text-amber-200">
              ACCOUNT RECOVERY
            </p>
            <h1 className="m-0 text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight text-white">
              Account
              <br />
              <span className="text-amber-200">not found</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/80">
              We couldn&apos;t find an account associated with that email or username.
            </p>
          </div>

          {/* Status */}
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-white/70">
            <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)] animate-pulse" />
            <span>Systems operational</span>
            <span className="h-px w-7 bg-white/20" />
            <span>v2.4.0</span>
          </div>
        </div>
      </aside>

      {/* ---------- Right Section — Error card ---------- */}
      <section className="relative flex min-h-screen min-w-0 flex-col justify-center overflow-x-hidden bg-white px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
        {/* Mobile brand */}
        <div className="mb-12 flex lg:hidden">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white shadow-md">
              <PlaneIcon className="w-5 h-5" />
            </span>
            <span className="leading-none">
              <strong className="block text-sm font-bold tracking-[0.18em] text-slate-800">
                FARESOVISTA
              </strong>
              <small className="mt-1 block text-[9px] font-semibold tracking-[0.24em] text-slate-500">
                AIRLINE OPERATIONS CRM
              </small>
            </span>
          </div>
        </div>

        <div className="m-auto w-full max-w-md">
          <div className="relative overflow-hidden rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="h-1 w-full bg-gradient-to-r from-red-500 via-rose-500 to-red-600" />

            <div className="p-6 sm:p-8 text-center">
              {/* Error icon badge */}
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-50 text-red-500 border border-red-100 mb-5">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                Account Not Found
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed mb-6">
                We couldn&apos;t find an account associated with that email or username.
              </p>

              <Link
                to="/forgot-password"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg
                           bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                           shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                           active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try again
              </Link>

              <p className="mt-5 text-[11px] text-slate-400">
                Redirecting to reset password in a few seconds…
              </p>
            </div>
          </div>
        </div>

        {/* Footer hint */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-slate-400 lg:mt-auto">
          <span>SECURE ENTERPRISE WORKSPACE</span>
          <span className="h-px w-7 bg-slate-200" />
          <span>AUTHENTICATION</span>
        </div>
      </section>
    </main>
  );
};

export default ForgotPasswordError;