import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.ts';
import { isAdminUser } from '../utils/permissions';
import { formatPacificDateTime } from '../utils/pacificTime';
import { apiService } from '../services/api';

interface HeaderProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const Header: React.FC<HeaderProps> = ({ isSidebarOpen, setIsSidebarOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [pendingCardRequests, setPendingCardRequests] = useState(0);
  const [adminCardRequests, setAdminCardRequests] = useState<any[]>([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const seenPendingRequestIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        if (isAdminUser(user)) {
          const response = await apiService.get('/bookings/card-access/requests');
          const pending = response.data.data.filter((r: any) => r.status === 'Pending');
          const currentIds = new Set<string>(pending.map((r: any) => String(r._id)));
          const previousIds = seenPendingRequestIds.current;
          if (!previousIds || pending.some((r: any) => !previousIds.has(String(r._id)))) {
            if (pending.length) setNotificationOpen(true);
          }
          seenPendingRequestIds.current = currentIds;
          setAdminCardRequests(pending);
          setPendingCardRequests(pending.length);
        } else {
          const [supervisorResponse, targetResponse] = await Promise.all([
            apiService.get('/bookings/card-access/mine', { params: { scope: 'supervisor' } }),
            apiService.get('/bookings/card-access/mine', { params: { scope: 'target' } }),
          ]);
          const pending = supervisorResponse.data.data.filter((r: any) => r.status === 'Pending').length;
          const active = targetResponse.data.data.filter((r: any) => r.status === 'Approved' && r.access_expires_at && new Date(r.access_expires_at).getTime() > Date.now()).length;
          setPendingCardRequests(pending + active);
        }
      }
      catch { setPendingCardRequests(0); }
    };
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [user]);

  const name = user?.user_name || (user?.isAdmin ? 'Admin' : user?.user_login || 'User');

  return (
  <header className="fixed left-0 right-0 top-0 z-50 h-16 bg-white border-b border-gray-200">
    <div className="flex h-full items-center justify-between px-3 sm:px-4 lg:px-6">

      {/* ---------- Left: menu button + brand ---------- */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          data-sidebar-toggle
          onClick={() => setIsSidebarOpen(open => !open)}
          aria-expanded={isSidebarOpen}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-600
                     hover:bg-gray-100 hover:text-gray-900 active:scale-95 transition"
          aria-label="Toggle navigation"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <span className="mx-1 hidden h-5 w-px bg-gray-200 lg:block" />
      </div>

      {/* ---------- Right: clock + notifications + user ---------- */}
      <div className="flex items-center gap-1.5 sm:gap-3">

        {/* Live clock */}
        <time className="hidden xl:flex items-center gap-1.5 text-[13px] font-bold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5">
          <svg className="w-3.5 h-3.5 text-[rgb(97,118,101)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {formatPacificDateTime(now, {
            weekday: 'short', month: 'short', day: 'numeric',
            hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZoneName: 'short'
          })}
        </time>

        {/* Notifications */}
        <div className="relative">
          {isAdminUser(user) ? (
            <button onClick={() => setNotificationOpen(open => !open)} className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 active:scale-95 transition" aria-label="Notifications">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 01-6 0v-1" /></svg>
              {pendingCardRequests > 0 && <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[rgb(97,118,101)] text-[9px] font-semibold text-white ring-2 ring-white">{pendingCardRequests}</span>}
            </button>
          ) : (
            <Link to="/card-access/verify" className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 active:scale-95 transition" aria-label="Notifications">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 01-6 0v-1" /></svg>
              {pendingCardRequests > 0 && <span className="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[rgb(97,118,101)] text-[9px] font-semibold text-white ring-2 ring-white">{pendingCardRequests}</span>}
            </Link>
          )}
          {isAdminUser(user) && notificationOpen && <div className="absolute right-0 top-11 z-[70] w-[min(92vw,380px)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3"><div><p className="text-sm font-semibold text-gray-900">Card access requests</p><p className="text-xs text-gray-500">New requests appear automatically</p></div><button onClick={() => setNotificationOpen(false)} aria-label="Close notifications" className="rounded p-1 text-gray-500 hover:bg-gray-200">×</button></div>
            <div className="max-h-80 overflow-y-auto">{adminCardRequests.slice(0, 8).map(request => <div key={request._id} className="border-b px-4 py-3 text-sm"><div className="flex justify-between gap-2"><strong className="text-gray-900">PNR {request.pnr}</strong><span className="font-mono font-bold tracking-wider text-teal-800">OTP {request.otp || '—'}</span></div><p className="mt-1 text-xs text-gray-600">For {request.target_user_name} · {request.department}</p><p className="text-xs text-gray-500">Requested by {request.supervisor_name}</p></div>)}{!adminCardRequests.length && <p className="p-4 text-sm text-gray-500">No pending card access requests.</p>}</div>
            <Link to="/admin/card-access-log" onClick={() => setNotificationOpen(false)} className="block px-4 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">Open request log</Link>
          </div>}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(v => !v)}
            className="flex items-center gap-2 rounded-lg p-1 sm:p-1.5 hover:bg-gray-100 transition"
          >
            <span className="grid place-items-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)] text-white text-xs font-semibold shrink-0">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block text-left min-w-0 max-w-[10rem]">
              <strong className="block text-[12px] font-semibold text-gray-800 truncate">{name}</strong>
              <small className="block text-[10px] text-gray-500 truncate">
                {user?.isAdmin ? 'Administrator' : 'Operations user'}
              </small>
            </span>
            <svg className="hidden sm:block w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {dropdownOpen && (
            <>
              {/* click-away overlay */}
              <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />

              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white py-1 shadow-lg z-50 overflow-hidden">
                {/* header pill */}
                <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/70">
                  <p className="text-[11px] uppercase tracking-wider font-medium text-gray-500">Signed in as</p>
                  <p className="text-[13px] font-semibold text-gray-800 truncate">{name}</p>
                </div>

                {isAdminUser(user) && (
                  <Link
                    to="/change-password"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-gray-700
                               hover:bg-gray-50 hover:text-[rgb(97,118,101)] transition"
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
                             hover:bg-red-50 transition border-t border-gray-100"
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
