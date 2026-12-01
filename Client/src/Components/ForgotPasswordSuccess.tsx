import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PlaneIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const ForgotPasswordSuccess: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-slate-50 font-sans text-slate-900 lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">

      {/* ---------- Left Section — Brand panel ---------- */}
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
              Check your
              <br />
              <span className="text-amber-200">email</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/80">
              We&apos;ve sent password reset instructions to your registered email address.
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

      {/* ---------- Right Section — Success card ---------- */}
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
            <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-sky-500" />

            <div className="p-6 sm:p-8 text-center">
              {/* Success icon badge */}
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 mb-5">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                Check Your Email
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed mb-5">
                We&apos;ve sent password reset instructions to your registered email address.
              </p>

              {/* Auto-redirect notice */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-50 border border-sky-100 text-[11px] font-semibold text-sky-700">
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Redirecting to login…
              </div>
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

export default ForgotPasswordSuccess;