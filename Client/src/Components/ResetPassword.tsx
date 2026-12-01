import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { apiService } from "../services/api.ts";

const inputCls =
  'w-full h-12 px-3.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 ' +
  'outline-none transition hover:border-sky-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500 ' +
  'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [new_password, setNewPassword] = useState('');
  const [confirm_password, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const navigate = useNavigate();

  const code = searchParams.get('code');
  const type = searchParams.get('type');

  useEffect(() => {
    const validate = async () => {
      if (!code || !type) {
        navigate('/login');
        return;
      }
      try {
        const data = await apiService.getResetPasswordData(code, type);
        if (data.success) {
          setIsValid(true);
        } else {
          navigate('/forgot-password-error');
        }
      } catch (error) {
        navigate('/forgot-password-error');
      }
    };
    validate();
  }, [code, type, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setIsLoading(true);

    try {
      if (new_password !== confirm_password) {
        setMsg('Passwords do not match');
        setIsLoading(false);
        return;
      }
      if (!code || !type) {
        setMsg('Invalid reset link');
        setIsLoading(false);
        return;
      }
      await apiService.resetPassword({
        code,
        type,
        new_password,
        confirm_password,
      });
      navigate('/login?reset=success');
    } catch (err: any) {
      setMsg(err.response?.data?.message || 'Password reset failed');
    } finally {
      setIsLoading(false);
    }
  };

  /* ---------- Validating reset link ---------- */
  if (!isValid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm max-w-sm w-full">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
          <div className="p-10 flex flex-col items-center justify-center gap-3">
            <svg className="w-8 h-8 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-sm font-medium text-slate-600">Validating reset link…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="w-full max-w-md">

        {/* ---------- Brand lockup ---------- */}
        <div className="flex items-center justify-center gap-3 mb-6">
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

        {/* ---------- Card ---------- */}
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

          <div className="p-6 sm:p-8">
            {/* Header */}
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 border border-sky-100 text-sky-600 mb-3">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Set New Password
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your new password below
              </p>
            </div>

            {/* Error message */}
            {msg && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-red-50 border border-red-200 px-3.5 py-3 text-red-800">
                <svg className="w-5 h-5 shrink-0 text-red-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium leading-relaxed">{msg}</p>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </span>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    value={new_password}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`${inputCls} pl-9`}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </span>
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={confirm_password}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputCls} pl-9`}
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Password hint */}
              <div className="flex items-start gap-2 rounded-lg bg-sky-50 border border-sky-100 p-3">
                <svg className="w-4 h-4 mt-0.5 text-sky-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-[12px] text-sky-800 leading-relaxed">
                  Choose a strong password with at least 8 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-lg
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
                    Resetting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                        d="M5 13l4 4L19 7" />
                    </svg>
                    Reset Password
                  </>
                )}
              </button>
            </form>

            {/* Back to login */}
            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold text-sky-700 hover:text-sky-800 hover:underline transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                    d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to login
              </Link>
            </div>
          </div>
        </div>

        {/* Footer hint */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-center text-[8px] sm:text-[9px] uppercase tracking-widest text-slate-400">
          <span>SECURE ENTERPRISE WORKSPACE</span>
          <span className="h-px w-7 bg-slate-200" />
          <span>AUTHENTICATION</span>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
