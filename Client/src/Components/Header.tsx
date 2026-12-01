import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.ts';
import { isAdminUser } from '../utils/permissions';

interface HeaderProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const Header: React.FC<HeaderProps> = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const name = user?.user_name || (user?.isAdmin ? 'Admin' : user?.user_login || 'User');
  const page = location.pathname.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'dashboard';

  return (
    <header className="fixed left-0 right-0 top-0 z-50 h-16 bg-white border-b border-slate-200 shadow-sm">
      <div className="flex h-full items-center justify-between px-3 sm:px-4 lg:px-6">

        {/* ---------- Left: menu button + brand ---------- */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600
                       hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
            aria-label="Toggle navigation"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/faresovista-logo.png"
              alt="Faresovista"
              className="size-8 rounded-lg object-cover ring-1 ring-slate-200"
            />
            <span className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-bold tracking-[.16em] text-slate-800 truncate">
                FARESOVISTA
              </span>
              <small className="text-[10px] font-semibold tracking-[.12em] text-slate-500 bg-slate-50 border border-slate-200 rounded-full px-2 py-0.5">
                AIRLINE CRM
              </small>
            </span>
          </Link>

          <span className="mx-1 hidden h-5 w-px bg-slate-200 lg:block" />
        </div>

        {/* ---------- Right: clock + notifications + user ---------- */}
        <div className="flex items-center gap-1.5 sm:gap-3">

          {/* Live clock */}
          <time className="hidden xl:flex items-center gap-1.5 text-[12px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <svg className="w-3.5 h-3.5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {now.toLocaleString(undefined, {
              weekday: 'short', month: 'short', day: 'numeric',
              hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
            })}
          </time>

          {/* Notifications */}
          <button
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600
                       hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
            aria-label="Notifications"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 01-6 0v-1" />
            </svg>
            <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-sky-600 to-blue-600 text-[9px] font-bold text-white ring-2 ring-white">
              8
            </span>
          </button>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(v => !v)}
              className="flex items-center gap-2 rounded-lg p-1 sm:p-1.5 hover:bg-sky-50 transition-colors"
            >
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white text-xs font-bold shadow-sm shrink-0">
                {name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:block text-left min-w-0 max-w-[10rem]">
                <strong className="block text-[12px] font-semibold text-slate-800 truncate">{name}</strong>
                <small className="block text-[10px] text-slate-500 truncate">
                  {user?.isAdmin ? 'Administrator' : 'Operations user'}
                </small>
              </span>
              <svg className="hidden sm:block w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {dropdownOpen && (
              <>
                {/* click-away overlay */}
                <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />

                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-50 overflow-hidden">
                  {/* header pill */}
                  <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/60">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">Signed in as</p>
                    <p className="text-[13px] font-semibold text-slate-800 truncate">{name}</p>
                  </div>

                  {isAdminUser(user) && (
                    <Link
                      to="/change-password"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-slate-700
                                 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                    >
                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      Change Password
                    </Link>
                  )}

                  <button
                    onClick={async () => {
                      setDropdownOpen(false);
                      await logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-[13px] font-semibold text-red-600
                               hover:bg-red-50 transition-colors border-t border-slate-100"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Log Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;