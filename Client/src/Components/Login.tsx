import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  getFirstAllowedPath,
  isAdminUser,
  loadUserPermission,
} from '../utils/permissions';

const EyeIcon = ({ visible }: { visible: boolean }) => (
  <svg
    className="w-4 h-4"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {visible ? (
      <>
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="m2 2 20 20" />
        <path d="M6.71 6.71C4.82 7.99 3.24 9.91 2.06 11.65a1 1 0 0 0 0 .7 10.75 10.75 0 0 0 19.88 0 1 1 0 0 0 0-.7 18.3 18.3 0 0 0-4.13-4.95" />
        <path d="M9.88 9.88a3 3 0 0 0 4.24 4.24" />
        <path d="M12 5.25c3.46 0 6.52 2.04 8.52 5.03" />
      </>
    )}
  </svg>
);

const BrandLockup = () => (
  <div className="flex items-center gap-3">
    <img
      src="/faresovista-logo.png"
      alt="Faresovista"
      className="size-10 rounded-xl object-cover shadow-sm ring-1 ring-white/20"
    />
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

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user, isAuthenticated } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const stat = params.get('stat');
    if (stat === 'Invalid username or password') {
      setError('Invalid username or password');
    }

    if (!isAuthenticated || !user) return;

    let active = true;
    const redirectAfterLogin = async () => {
      if (isAdminUser(user)) {
        navigate('/dashboard', { replace: true });
        return;
      }

      try {
        const permission = await loadUserPermission(user);
        if (active) {
          navigate(
            permission ? getFirstAllowedPath(permission.allowedPaths) : '/dashboard',
            { replace: true }
          );
        }
      } catch {
        if (active) navigate('/dashboard', { replace: true });
      }
    };

    redirectAfterLogin();
    return () => {
      active = false;
    };
  }, [location, isAuthenticated, navigate, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (!email || !password) {
        setError('Please enter both username/email and password');
        setIsLoading(false);
        return;
      }
      await login(email, password);
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;
      if (status === 401) {
        setError('Incorrect username or password');
      } else if (status === 404) {
        setError('Login service was not found. Please contact support.');
      } else if (status >= 500) {
        setError(serverMessage || 'The server could not sign you in. Please try again.');
      } else if (!err?.response) {
        setError('Could not connect to the server. Check your connection and try again.');
      } else {
        setError(serverMessage || 'Unable to sign in. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 overflow-x-hidden bg-slate-50 font-sans text-slate-900 lg:grid-cols-[minmax(420px,1fr)_minmax(440px,1fr)]">

      {/* ---------- Left Section — Brand + hero image ---------- */}
      <aside className="relative hidden min-h-screen overflow-hidden bg-slate-900 lg:block">
        {/* hero image */}
        <img
          src="https://plus.unsplash.com/premium_photo-1679830513886-e09cd6dc3137?w=1200&auto=format&fit=crop&q=80&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8ZmxpZ2h0fGVufDB8fDB8fHww"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
          aria-hidden="true"
        />
        {/* gradient overlay + flight grid */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/75 via-slate-900/50 to-slate-800/40" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/10" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/10" />
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/10" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/10" />

          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 900" fill="none" preserveAspectRatio="none">
            <path d="M 50 200 Q 400 50 750 250" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M 80 700 Q 400 450 720 800" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" strokeDasharray="4 6" />
          </svg>

          <span className="absolute top-[22%] left-[8%] w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.3)]" />
          <span className="absolute top-[48%] left-[42%] w-2 h-2 rounded-full bg-white/70" />
          <span className="absolute top-[78%] right-[12%] w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.3)]" />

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
              TRAVEL &amp; AIRLINE OPERATIONS
            </p>
            <h1 className="m-0 text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight text-white">
              Precision in
              <br />
              <span className="text-amber-200">every operation.</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/80">
              One intelligent workspace for the people, routes, and decisions that keep your network moving.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-white/70">
            <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.25)] animate-pulse" />
            <span>Systems operational</span>
            <span className="h-px w-7 bg-white/20" />
            <span>v2.4.0</span>
          </div>
        </div>
      </aside>

      {/* ---------- Right Section — Form ---------- */}
      <section className="relative flex min-h-screen min-w-0 flex-col justify-center overflow-x-hidden bg-white px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
        {/* Mobile brand */}
        <div className="mb-12 flex lg:hidden">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white shadow-md">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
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
              WELCOME BACK
            </p>
            <h2 className="m-0 text-2xl sm:text-3xl font-bold leading-tight text-slate-900">
              Sign in to your workspace
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Enter your credentials to access the airline operations control center.
            </p>
          </div>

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
              Username or email
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </span>
                <input
                  autoComplete="username"
                  type="text"
                  placeholder="you@faresovista.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="w-full h-12 pl-9 pr-3.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800
                             placeholder:text-slate-400 outline-none transition
                             hover:border-sky-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500
                             disabled:bg-slate-50 disabled:opacity-70 disabled:cursor-not-allowed"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700" htmlFor="password">
              Password
              <span className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(error)}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="w-full h-12 pl-9 pr-12 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800
                             placeholder:text-slate-400 outline-none transition
                             hover:border-sky-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500
                             disabled:bg-slate-50 disabled:opacity-70 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-slate-400 hover:text-sky-600 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </span>
            </label>

            <div className="flex items-center justify-between gap-3 text-xs">
              <Link to="/forgot-password" className="font-semibold text-sky-700 hover:text-sky-800 hover:underline transition-colors">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg
                         bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                         shadow-sm transition-all hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                         active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 disabled:hover:shadow-sm"
            >
              {isLoading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-[12px] leading-relaxed text-slate-500">
            Need help accessing your account?{' '}
            <a href="mailto:support@faresovista.com" className="font-semibold text-sky-700 hover:text-sky-800 hover:underline transition-colors">
              Contact support
            </a>
          </p>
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

export default Login;
