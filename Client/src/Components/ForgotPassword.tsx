import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiService } from "../services/api.ts";

const PlaneIcon = ({ className = 'size-5' }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
  </svg>
);

const BrandLockup = () => (
  <div className="flex items-center gap-3">
    <span className="grid size-10 place-items-center rounded-lg bg-white/15 border border-white/25 text-white">
      <PlaneIcon />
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
);

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (!email) {
        setError('Please enter your email or username');
        setIsLoading(false);
        return;
      }

      await apiService.forgotPassword({ email_id: email });
      setSuccess(true);

      setTimeout(() => {
        navigate('/forgot-password-success');
      }, 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset instructions');
    } finally {
      setIsLoading(false);
    }
  };

return (
  <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-gray-50 font-sans text-black lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">
    {/* ---------- Left Section — Brand panel ---------- */}
    <aside className="relative hidden min-h-screen overflow-hidden bg-[rgb(97,118,101)] text-white lg:flex lg:flex-col lg:justify-between p-10 xl:p-16">
      {/* subtle dot grid — no glowing nodes, no arcs */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10">
        <BrandLockup />
      </div>

      <div className="relative z-10 max-w-xl py-[10vh]">
        <p className="mb-4 text-[10px] font-semibold tracking-[0.25em] text-white/70">
          ACCOUNT RECOVERY
        </p>
        <h1 className="m-0 text-4xl lg:text-5xl xl:text-6xl font-semibold leading-tight text-white">
          Forgot your
          <br />
          <span className="text-white/80">password?</span>
        </h1>
        <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/75">
          Enter your registered email or username to begin the password recovery process.
        </p>
      </div>

      <div className="relative z-10 flex items-center gap-3 text-[10px] uppercase tracking-widest text-white/60">
        <span className="size-1.5 rounded-full bg-emerald-300" />
        <span>Systems operational</span>
        <span className="h-px w-7 bg-white/20" />
        <span>v2.4.0</span>
      </div>
    </aside>

    {/* ---------- Right Section — Form ---------- */}
    <section className="relative flex min-h-screen min-w-0 flex-col justify-center overflow-x-hidden bg-white px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
      <div className="mb-12 flex lg:hidden">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-[rgb(97,118,101)] text-white">
            <PlaneIcon />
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
        <div className="mb-8">
          <p className="mb-3 text-[10px] font-semibold tracking-[0.25em] text-[rgb(97,118,101)]">
            RESET PASSWORD
          </p>
          <h2 className="m-0 text-2xl sm:text-3xl font-semibold leading-tight text-black">
            Forgot your password?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-black/60">
            Enter your registered email or username to begin the password recovery process.
          </p>
        </div>

        {success ? (
          <div className="flex items-start gap-2.5 p-4 bg-emerald-50 border border-emerald-200 text-black rounded-lg">
            <svg className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-medium leading-relaxed">
              Reset instructions sent! Redirecting to login...
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-3 text-black">
                <svg className="w-5 h-5 shrink-0 text-red-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium leading-relaxed">{error}</p>
              </div>
            )}

            <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit}>
              <label className="flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-medium text-black">
                Email or username
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    placeholder="you@faresovista.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    className="w-full h-12 pl-9 pr-3.5 text-sm font-normal rounded-lg border border-gray-200 bg-white text-black
                               placeholder:text-gray-400 outline-none transition
                               hover:border-gray-300 focus:border-[rgb(97,118,101)] focus:ring-2 focus:ring-[rgb(97,118,101)]/30
                               disabled:bg-gray-50 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg
                           bg-[rgb(97,118,101)] text-white text-sm font-medium
                           transition
                           hover:bg-[rgb(80,100,85)]
                           active:scale-[0.98]
                           disabled:cursor-wait disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Sending...
                  </>
                ) : (
                  <>
                    Send reset instructions
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[rgb(97,118,101)] hover:text-[rgb(80,100,85)] hover:underline transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to login
          </Link>
        </div>
      </div>

      <div className="mt-16 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-black/40 lg:mt-auto">
        <span>SECURE ENTERPRISE WORKSPACE</span>
        <span className="h-px w-7 bg-gray-200" />
        <span>AUTHENTICATION</span>
      </div>
    </section>
  </main>
);
};

export default ForgotPassword;