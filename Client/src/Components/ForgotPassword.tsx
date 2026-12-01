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
    <span className="grid size-10 place-items-center rounded-xl bg-white/15 border border-white/25 text-white shadow-sm backdrop-blur-sm">
      <PlaneIcon />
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
    <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-slate-50 font-sans text-slate-900 lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">
      {/* ---------- Left Section — Brand + themed panel ---------- */}
      <aside className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white lg:block">
        {/* decorative flight-grid */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(255,255,255,0.12)_0%,transparent_45%),radial-gradient(circle_at_75%_85%,rgba(255,255,255,0.08)_0%,transparent_50%)]" />
          {/* lat/long lines */}
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/10" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/10" />
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/10" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/10" />
          {/* arcs (routes) */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 900" fill="none" preserveAspectRatio="none">
            <path d="M 50 200 Q 400 50 750 250" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M 80 700 Q 400 450 720 800" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" strokeDasharray="4 6" />
          </svg>
          {/* nodes */}
          <span className="absolute top-[22%] left-[8%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_0_4px_rgba(251,191,36,0.25)]" />
          <span className="absolute top-[48%] left-[42%] w-2 h-2 rounded-full bg-white/70" />
          <span className="absolute top-[78%] right-[12%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_0_4px_rgba(251,191,36,0.25)]" />
          {/* coordinates */}
          <div className="absolute top-10 right-8 text-[9px] font-mono tracking-wider text-white/40 leading-relaxed text-right">
            40° 41&apos; 21.1&quot; N
            <br />
            74° 02&apos; 40.2&quot; W
          </div>
        </div>

        <div className="relative z-10 flex min-h-screen flex-col justify-between p-10 xl:p-16">
          <BrandLockup />

          <div className="max-w-xl py-[10vh]">
            <p className="mb-4 text-[10px] font-bold tracking-[0.25em] text-amber-200">
              ACCOUNT RECOVERY
            </p>
            <h1 className="m-0 text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight text-white">
              Forgot your
              <br />
              <span className="text-amber-200">password?</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/80">
              Enter your registered email or username to begin the password recovery process.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-white/70">
            <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)]" />
            <span>Systems operational</span>
            <span className="h-px w-7 bg-white/20" />
            <span>v2.4.0</span>
          </div>
        </div>
      </aside>

      {/* ---------- Right Section — Form ---------- */}
      <section className="relative flex min-h-screen min-w-0 flex-col justify-center overflow-x-hidden bg-white px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
        <div className="mb-12 flex lg:hidden">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white shadow-md">
              <PlaneIcon />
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
          <div className="mb-8">
            <p className="mb-3 text-[10px] font-bold tracking-[0.25em] text-sky-600">
              RESET PASSWORD
            </p>
            <h2 className="m-0 text-2xl sm:text-3xl font-bold leading-tight text-slate-900">
              Forgot your password?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Enter your registered email or username to begin the password recovery process.
            </p>
          </div>

          {success ? (
            <div className="flex items-start gap-2.5 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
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
                <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-3 text-red-800">
                  <svg className="w-5 h-5 shrink-0 text-red-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium leading-relaxed">{error}</p>
                </div>
              )}

              <form noValidate className="flex flex-col gap-5" onSubmit={handleSubmit}>
                <label className="flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700">
                  Email or username
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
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
                      className="w-full h-12 pl-9 pr-3.5 text-sm font-normal rounded-lg border border-slate-300 bg-white text-slate-800
                                 placeholder:text-slate-400 outline-none transition
                                 hover:border-sky-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500
                                 disabled:bg-slate-50 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg
                             bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                             shadow-sm transition-all
                             hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                             active:scale-[0.98]
                             disabled:cursor-wait disabled:opacity-70 disabled:hover:shadow-sm"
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 hover:underline transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to login
            </Link>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-slate-400 lg:mt-auto">
          <span>SECURE ENTERPRISE WORKSPACE</span>
          <span className="h-px w-7 bg-slate-200" />
          <span>AUTHENTICATION</span>
        </div>
      </section>
    </main>
  );
};

export default ForgotPassword;