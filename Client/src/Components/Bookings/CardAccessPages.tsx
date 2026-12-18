import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { apiService } from '../../services/api';

type AccessRequest = {
  _id: string;
  booking_id: string;
  pnr: string;
  request_by_name: string;
  department: string;
  supervisor_name: string;
  target_user_name: string;
  reason: string;
  otp: string;
  status: string;
  requested_at: string;
  access_expires_at?: string;
};
type CardRecordRow = {
  _id: string;
  pnr: string;
  passengerName: string;
  amount: number;
  hasCard: boolean;
  maskedCardNumber: string;
  expiration: string;
  cvv: string;
  billingPhone: string;
  address: string;
  access: string;
};

const labelCls = 'block text-[12px] sm:text-[13px] font-medium text-black mb-1.5';
const inputCls =
  'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-black placeholder:text-gray-400 ' +
  'hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition ' +
  'disabled:bg-gray-50 disabled:cursor-not-allowed';

const cardAccessTimeZone = 'America/Los_Angeles';
const formatCardAccessDateTime = (value: string) => new Date(value).toLocaleString('en-US', {
  timeZone: cardAccessTimeZone,
});
const formatCardAccessTime = (value: string) => new Date(value).toLocaleTimeString('en-US', {
  timeZone: cardAccessTimeZone,
  timeZoneName: 'short',
});

/* ---------- Reusable Pagination Bar ---------- */
type PaginationProps = {
  page: number;
  pageCount: number;
  total: number;
  limit: number;
  setPage: (p: number) => void;
  setLimit?: (l: number) => void;
};

const PaginationBar: React.FC<PaginationProps> = ({ page, pageCount, total, limit, setPage, setLimit }) => {
  if (total <= 0) return null;

  return (
    <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-5 py-3.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 shadow-sm">
      {/* Left: Showing X to Y of Z records */}
      <span className="font-medium">
        Showing{' '}
        <span className="font-semibold">
          {total === 0 ? 0 : (page - 1) * limit + 1}
        </span>{' '}
        to{' '}
        <span className="font-semibold">
          {Math.min(page * limit, total)}
        </span>{' '}
        of <span className="font-semibold">{total}</span> records
      </span>

      {/* Right: Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Previous Button */}
        <button
          type="button"
          disabled={page === 1}
          onClick={() => setPage(Math.max(1, page - 1))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                     hover:border-gray-300 hover:bg-gray-50 transition
                     disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          Previous
        </button>

        {/* Page Numbers */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                if (p !== page) setPage(p);
              }}
              className={`w-9 h-9 flex items-center justify-center rounded-lg font-medium transition ${
                p === page
                  ? 'bg-[#4b6358] text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Next Button */}
        <button
          type="button"
          disabled={page === pageCount || pageCount === 0}
          onClick={() => setPage(Math.min(pageCount, page + 1))}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                     hover:border-gray-300 hover:bg-gray-50 transition
                     disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
        >
          Next
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Rows Per Page Select */}
        {setLimit && (
          <div className="flex items-center gap-2 ml-2">
            <label htmlFor="rowsPerPage" className="font-medium text-gray-900">
              Rows:
            </label>
            <select
              id="rowsPerPage"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-3 py-2 pr-8 border border-gray-300 rounded-lg bg-white text-gray-900 font-medium
                         focus:outline-none focus:border-[#4b6358] cursor-pointer"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};

/* ====================================================================== */

export const RaiseCardRequestPage: React.FC = () => {
  const [bookings, setBookings] = useState<CardRecordRow[]>([]);
  const [departments, setDepartments] = useState<{ value: string; label: string }[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selected, setSelected] = useState<CardRecordRow | null>(null);
  const [department, setDepartment] = useState('');
  const [targetUser, setTargetUser] = useState('');
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeRequests, setActiveRequests] = useState<AccessRequest[]>([]);

  // Pagination state for Saved card records (client-side)
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const refresh = async () => {
    const [bookingRes, optionRes, roles] = await Promise.all([
      apiService.get('/bookings/card-access/records', { params: { search } }),
      apiService.get('/bookings/card-access/options'),
      apiService.listRoles(),
    ]);
    setBookings(bookingRes.data.data);
    const departmentValues = Array.from(new Set(
      roles.map(role => String(role.department_role || '').trim()).filter(Boolean)
    ));
    const departmentOptions = departmentValues.map(value => {
      const exactName = roles.find(role => role.role_name.trim().toLowerCase() === value.toLowerCase());
      const namesInDepartment = Array.from(new Set(
        roles.filter(role => String(role.department_role || '').trim() === value).map(role => role.role_name.trim()).filter(Boolean)
      )).sort((a, b) => a.localeCompare(b));
      const fallbackRole = roles.find(role => String(role.role_id) === value || String(role._id || '') === value);
      return { value, label: exactName?.role_name || namesInDepartment.join(' / ') || fallbackRole?.role_name || value };
    });
    setDepartments(departmentOptions);
    const activeUsers = optionRes.data.users || [];
    setUsers(activeUsers.map((user: any) => {
      const userRole = roles.find(role => String(role.role_id) === String(user.user_role) || role.role_name === String(user.user_role));
      return { ...user, department: String(userRole?.department_role || '').trim() };
    }));
  };
  useEffect(() => { refresh().catch(() => toast.error('Could not load records')); }, [search]);
  useEffect(() => {
    const load = async () => {
      const response = await apiService.get('/bookings/card-access/mine');
      setActiveRequests(response.data.data);
    };
    load().catch(() => undefined);
    const timer = window.setInterval(() => load().catch(() => undefined), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Reset to page 1 when search or limit changes
  useEffect(() => { setPage(1); }, [search, limit]);

  const submit = async () => {
    if (!selected || !department || !targetUser || !reason.trim()) return toast.error('Complete all request fields');
    setBusy(true);
    try {
      await apiService.post('/bookings/card-access/requests', { bookingId: selected._id, department, targetUserId: targetUser, reason });
      setSelected(null); setReason('');
      toast.success('Request sent to admin. The OTP is available in the admin request log.');
    } catch (error: any) { toast.error(error?.response?.data?.message || 'Could not submit request'); }
    finally { setBusy(false); }
  };

  const total = bookings.length;
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const visible = bookings.slice((page - 1) * limit, page * limit);
  const departmentUsers = users.filter(u => u.department === department);

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">

      {/* ---------- Page header ---------- */}
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-black/60">Card security</p>
            <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight mt-0.5">Raise Request</h1>
            <p className="text-[12px] sm:text-sm text-black/60 mt-0.5">
              Request temporary access to a booking&apos;s saved card details.
            </p>
          </div>
        </div>
      </div>

      {/* ---------- Records table ---------- */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="flex flex-col gap-3 px-4 py-3 border-b border-gray-200 bg-gray-50 lg:flex-row lg:items-center lg:gap-4">
          <div className="min-w-0 shrink-0">
            <h3 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">Saved card records</h3>
          </div>
          <div className="relative w-full lg:flex-1 lg:max-w-md lg:mx-auto">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
            <input
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-lg text-black placeholder:text-gray-400 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
              placeholder="Search PNR or passenger"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['PNR', 'Amount', 'Passenger', 'Card number', 'Expiration', 'CVV', 'Billing phone', 'Address', 'Access'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map(b => (
                <tr key={b._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-black">{b.pnr}</td>
                  <td className="px-4 py-3 text-black">{b.amount}</td>
                  <td className="px-4 py-3 text-black">{b.passengerName || '—'}</td>
                  <td className="px-4 py-3 font-mono text-black">{b.maskedCardNumber}</td>
                  <td className="px-4 py-3 text-black">{b.expiration}</td>
                  <td className="px-4 py-3 font-mono text-black">{b.cvv}</td>
                  <td className="px-4 py-3 text-black">{b.billingPhone}</td>
                  <td className="px-4 py-3 text-black">{b.address}</td>
                  <td className="px-4 py-3">
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-[rgb(97,118,101)] hover:bg-gray-50 active:scale-[0.98] transition"
                      onClick={() => setSelected(b)}
                      aria-label={`Request card access for ${b.pnr}`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      Request
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible.length && (
            <p className="px-4 py-10 text-center text-sm text-black/60">No saved card records found.</p>
          )}
        </div>
      </div>

      {/* ---------- Pagination for Saved card records ---------- */}
      <PaginationBar
        page={page}
        pageCount={pageCount}
        total={total}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      />

      {/* ---------- Your active requests ---------- */}
      {activeRequests.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">Your card access requests</h2>
            </div>
            <div className="border-t border-dashed border-gray-200 mb-3" />
            <ul className="divide-y divide-gray-100">
              {activeRequests.map(r => (
                <li key={r._id} className="py-2.5 text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono font-medium text-black">{r.pnr}</span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                    r.status === 'Approved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : r.status === 'Pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-gray-50 text-black border-gray-200'
                  }`}>
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                      r.status === 'Approved' ? 'bg-emerald-500' : r.status === 'Pending' ? 'bg-amber-500' : 'bg-gray-400'
                    }`} />
                    {r.status}
                  </span>
                  {r.access_expires_at && new Date(r.access_expires_at) > new Date() && (
                    <span className="text-black/60">
                      access until {formatCardAccessTime(r.access_expires_at)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ---------- Request modal ---------- */}
      {selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-gray-900/50 p-4">
          <div className="w-full max-w-lg bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-gray-200">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-semibold text-black leading-tight">
                    Request temporary access · <span className="font-mono">{selected.pnr}</span>
                  </h2>
                  <p className="text-[12px] text-black/60 mt-0.5">
                    The OTP will appear in the admin request log. The supervisor who raises this request enters it to grant the selected user five minutes of access.
                  </p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition shrink-0"
                  aria-label="Close"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-4">
              <div>
                <label className={labelCls}>Department</label>
                <select
                  className={inputCls}
                  value={department}
                  onChange={e => { setDepartment(e.target.value); setTargetUser(''); }}
                >
                  <option value="">Select department</option>
                  {departments.map(d => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>User who needs access</label>
                <select
                  className={inputCls}
                  value={targetUser}
                  onChange={e => setTargetUser(e.target.value)}
                >
                  <option value="">Select user</option>
                  {departmentUsers.map(u => (
                    <option key={u.user_id} value={u.user_id}>{u.user_name} ({u.user_login})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Reason</label>
                <textarea
                  className={`${inputCls} resize-y`}
                  rows={3}
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
              <button
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg border border-gray-200 text-black bg-white text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition"
                onClick={() => setSelected(null)}
              >
                Cancel
              </button>
              <button
                disabled={busy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[rgb(97,118,101)] text-white text-sm font-medium hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={submit}
              >
                {busy ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Sending...
                  </>
                ) : (
                  'Send OTP & Request Access'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ====================================================================== */

export const CardAccessLogPage: React.FC = () => {
  const [rows, setRows] = useState<AccessRequest[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10); // Rows per page state
  const [total, setTotal] = useState(0);

  const load = async (nextPage = page, nextLimit = limit) => {
    const response = await apiService.get('/bookings/card-access/requests', {
      params: { page: nextPage, limit: nextLimit },
    });
    setRows(response.data.data);
    setTotal(response.data.total || 0);
  };

  useEffect(() => {
    load(1, limit).catch(() => toast.error('Could not load access log'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit]);

  useEffect(() => {
    const timer = window.setInterval(
      () => load(page, limit).catch(() => undefined),
      15000
    );
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  const revoke = async (request: AccessRequest) => {
    try {
      await apiService.patch(`/bookings/card-access/requests/${request._id}/revoke`);
      toast.success(`Access revoked for ${request.pnr}`);
      await load(page, limit);
    } catch (error: any) { toast.error(error?.response?.data?.message || 'Could not revoke access'); }
  };

  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">

      {/* ---------- Page header ---------- */}
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-black/60">Administration</p>
              <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight mt-0.5">Log of Request OTP</h1>
            </div>
          </div>

          <button
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg bg-white border border-gray-200 text-black hover:bg-gray-50 active:scale-[0.98] transition"
            onClick={() => load(page, limit)}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* ---------- Log table ---------- */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Requested at', 'PNR', 'Supervisor', 'Department', 'User receiving access', 'Reason', 'OTP', 'Status', 'Action'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map(r => {
                const active = r.status === 'Approved' && Boolean(r.access_expires_at) && new Date(r.access_expires_at!).getTime() > Date.now();
                return <tr key={r._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-black whitespace-nowrap">{formatCardAccessDateTime(r.requested_at)}</td>
                  <td className="px-4 py-3 font-mono font-medium text-black">{r.pnr}</td>
                  <td className="px-4 py-3 text-black">{r.supervisor_name}</td>
                  <td className="px-4 py-3 text-black">{r.department}</td>
                  <td className="px-4 py-3 text-black">{r.target_user_name}</td>
                  <td className="px-4 py-3 text-black max-w-xs">{r.reason}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-black">{r.otp || '—'}</td>
                  <td className="px-4 py-3 text-black">
                    {r.status}
                    {active
                      ? ` · until ${formatCardAccessTime(r.access_expires_at!)}`
                      : ''}
                  </td>
                  <td className="px-4 py-3">{active && <button className="rounded-lg border border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50" onClick={() => revoke(r)}>Revoke</button>}</td>
                </tr>;
              })}
            </tbody>
          </table>
          {!rows.length && (
            <p className="px-4 py-10 text-center text-sm text-black/60">No OTP requests yet.</p>
          )}
        </div>
      </div>

      {/* ---------- Pagination for Log table ---------- */}
      <PaginationBar
        page={page}
        pageCount={pageCount}
        total={total}
        limit={limit}
        setPage={(p) => { setPage(p); load(p, limit); }}
        setLimit={setLimit}
      />
    </div>
  );
};

/* ====================================================================== */

export const SupervisorOtpPage: React.FC = () => {
  const [rows, setRows] = useState<AccessRequest[]>([]);
  const [targetGrants, setTargetGrants] = useState<AccessRequest[]>([]);
  const load = async () => {
    const [supervisorResponse, targetResponse] = await Promise.all([
      apiService.get('/bookings/card-access/mine', { params: { scope: 'supervisor' } }),
      apiService.get('/bookings/card-access/mine', { params: { scope: 'target' } }),
    ]);
    setRows(supervisorResponse.data.data.filter((r: AccessRequest) => r.status === 'Pending'));
    setTargetGrants(targetResponse.data.data.filter((r: AccessRequest) => r.status === 'Approved' && Boolean(r.access_expires_at) && new Date(r.access_expires_at!).getTime() > Date.now()));
  };
  useEffect(() => { load().catch(() => toast.error('Could not load assigned requests')); }, []);
  useEffect(() => {
    const timer = window.setInterval(() => load().catch(() => undefined), 5000);
    return () => window.clearInterval(timer);
  }, []);
  const verify = async (r: AccessRequest) => {
    const otp = window.prompt(`Enter the OTP received from admin for ${r.pnr}`);
    if (!otp) return;
    try { await apiService.post(`/bookings/card-access/requests/${r._id}/verify`, { otp }); toast.success('Access granted for five minutes'); await load(); }
    catch (error: any) { toast.error(error?.response?.data?.message || 'OTP verification failed'); }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">

      {/* ---------- Page header ---------- */}
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-black/60">Card security</p>
            <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight mt-0.5">Supervisor OTP Verification</h1>
            <p className="text-[12px] sm:text-sm text-black/60 mt-0.5">
              The supervisor who raised each request enters the OTP supplied by admin. Verification grants the selected user five minutes of access.
            </p>
          </div>
        </div>
      </div>

      {/* ---------- Pending requests ---------- */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-black/60">No requests are awaiting your verification.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map(r => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-black">{r.pnr}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500" />
                      Pending
                    </span>
                  </div>
                  <p className="text-[13px] text-black mt-1">
                    User receiving access: <span className="font-medium">{r.target_user_name}</span> · {r.department}
                  </p>
                  <p className="text-[13px] text-black/70 mt-0.5">{r.reason}</p>
                </div>
                <button
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[rgb(97,118,101)] px-4 py-2 text-sm font-medium text-white hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
                  onClick={() => verify(r)}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Enter OTP
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ---------- Your temporary card access ---------- */}
      {targetGrants.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="h-0.5 w-full bg-emerald-500" />
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">Your temporary card access</h2>
            </div>
            <div className="border-t border-dashed border-gray-200 mb-3" />
            <ul className="divide-y divide-gray-100">
              {targetGrants.map(r => (
                <li key={r._id} className="py-2.5 text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link
                    className="font-mono font-semibold text-[rgb(97,118,101)] underline underline-offset-2 hover:text-[rgb(80,100,85)]"
                    to={`/bookings/view/${r.booking_id}`}
                  >
                    {r.pnr}
                  </Link>
                  <span className="text-black/60">
                    access expires at {formatCardAccessTime(r.access_expires_at!)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
