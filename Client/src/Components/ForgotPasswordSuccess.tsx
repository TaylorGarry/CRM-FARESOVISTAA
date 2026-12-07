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
  <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-gray-50 font-sans text-black lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">

    {/* ---------- Left Section — Brand panel ---------- */}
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
          Check your
          <br />
          <span className="text-white/80">email</span>
        </h1>
        <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/75">
          We&apos;ve sent password reset instructions to your registered email address.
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

    {/* ---------- Right Section — Success card ---------- */}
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
          <div className="h-0.5 w-full bg-emerald-500" />

          <div className="p-6 sm:p-8 text-center">
            {/* Success icon badge */}
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 mb-5">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h2 className="text-xl sm:text-2xl font-semibold text-black mb-2">
              Check Your Email
            </h2>
            <p className="text-sm text-black/60 leading-relaxed mb-5">
              We&apos;ve sent password reset instructions to your registered email address.
            </p>

            {/* Auto-redirect notice */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-50 border border-gray-200 text-[11px] font-medium text-black">
              <svg className="w-3.5 h-3.5 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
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
      <div className="mt-16 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-black/40 lg:mt-auto">
        <span>SECURE ENTERPRISE WORKSPACE</span>
        <span className="h-px w-7 bg-gray-200" />
        <span>AUTHENTICATION</span>
      </div>
    </section>
  </main>
);
};

export default ForgotPasswordSuccess;