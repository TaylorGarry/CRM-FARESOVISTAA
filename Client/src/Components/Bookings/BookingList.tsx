import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import { MasterTable } from '../MangeMasters/MasterTable';
import { api, type ActiveUser } from '../../services/api';

interface BookingFilters {
  pnr: string;
  customer_name: string;
  phone: string;
  email: string;
  user_agent: string;
  booking_status: string;
  from_date: string;
  to_date: string;
}

const initialFilters: BookingFilters = {
  pnr: '',
  customer_name: '',
  phone: '',
  email: '',
  user_agent: '',
  booking_status: '',
  from_date: '',
  to_date: '',
};

const BOOKING_STATUSES = [
  'Decline for MILES',
  'Decline for HK',
  'Withdrawl limit Exceed',
  'Pick-Up Card',
  'AVS Failure',
  'Do Not Honor',
  'Insufficient Funds',
  'Follow Up',
  'Need Approval fpr TKT',
  'Need Approval for MCO',
  'Escalation',
  'Verbal Auth',
  'No Action taken by Agent',
  'WIP',
  'Missing Details',
  'Under Agent Follow up',
  'Under Follow up',
  'Exchange Not Permitted for Refund',
  'Exchange Not Permitted for Credit',
  'Seats not available',
  'CCD on AL',
  'Changes Denied by AL',
  'Work Done',
  'Work Done Charge MCO',
  'CUX Cancellation',
  'Cancel Due to Decline',
  'Partial Refund',
  'Void',
  'Refund',
  'Re-Run',
  'CCD on AL, Hold MCO',
  'Issue HK + Charge MCO',
  'CCD on AL-Charge MCO',
  'Work Pending Charge MCO',
  'Miles Booking',
  'Mileage + Cash',
  'New Booking with Upgrade',
  'Unable to Process Online',
  'Card Decline Online',
  'Pet Booking',
  'Upgrade',
  'Booking Confirmation',
  'Seat Assignment',
  'New Booking',
  'Exchange with Credit',
  'Change',
  'Add Remark',
];

const BookingsList: React.FC = () => {
  const navigate = useNavigate();

  const [data, setData] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<BookingFilters>(initialFilters);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<BookingRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const fetchData = async (
    nextPage = page,
    nextLimit = perPage,
    nextSearch = search,
    nextFilters = filters
  ) => {
    try {
      setLoading(true);

      const res = await bookingApi.getAll({
        page: nextPage,
        limit: nextLimit,
        search: nextSearch.trim() || undefined,

        pnr: nextFilters.pnr.trim() || undefined,
        customer_name: nextFilters.customer_name.trim() || undefined,
        phone: nextFilters.phone.trim() || undefined,
        email: nextFilters.email.trim() || undefined,
        user_agent: nextFilters.user_agent || undefined,
        booking_status: nextFilters.booking_status || undefined,
        from_date: nextFilters.from_date || undefined,
        to_date: nextFilters.to_date || undefined,
      });

      if (res.data.success) {
        setData(res.data.data);
        setTotal(Number(res.data.total || 0));
      }
    } catch {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  };

  useEffect(() => {
    fetchData(1, perPage, '', initialFilters);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(1, perPage, search, filters);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const fetchActiveUsers = async () => {
      try {
        setUsersLoading(true);
        const users = await api.listActiveUsers();
        setActiveUsers(users);
      } catch (error) {
        console.error('Failed to fetch active users:', error);
        toast.error('Failed to load active users');
      } finally {
        setUsersLoading(false);
      }
    };

    fetchActiveUsers();
  }, []);

  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, pageCount);

  const firstVisible = total ? (currentPage - 1) * perPage + 1 : 0;
  const lastVisible = Math.min(currentPage * perPage, total);

  const updateFilter = (key: keyof BookingFilters, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const applyFilters = () => {
    setPage(1);
    fetchData(1, perPage, search, filters);
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    setSearch('');
    setPage(1);
    fetchData(1, perPage, '', initialFilters);
  };

  const openDeleteModal = (record: BookingRecord) => {
    setDeleteTarget(record);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    try {
      const res = await bookingApi.delete(deleteTarget._id);

      if (res.data.success) {
        toast.success('Deleted successfully');
        setDeleteTarget(null);
        await fetchData(currentPage, perPage, search, filters);
      }
    } catch {
      toast.error('Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      key: 'add_date',
      label: 'Add Date',
      render: (v: string) => (
        <span className="font-semibold text-slate-800">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'pnr',
      label: 'PNR',
      render: (v: string) => (
        <span className="font-mono font-semibold text-slate-800">{v || '-'}</span>
      ),
    },
    {
      key: 'customer_name',
      label: 'Customer',
      render: (v: string) => (
        <span className="font-medium text-slate-800">{v || '-'}</span>
      ),
    },
    {
      key: 'add_by',
      label: 'Add By',
      render: (v: string) => (
        <span className="font-medium text-slate-800">{v || '-'}</span>
      ),
    },
    {
      key: 'assign_by',
      label: 'Assign By',
      render: (v: string) => <span className="font-medium text-slate-700">{v || 'N/A'}</span>,
    },
    {
      key: 'assign_to',
      label: 'Assign To',
      render: (v: string, record: BookingRecord) => (
        <span className="flex flex-col">
          <span className="font-medium text-slate-700">{v || 'N/A'}</span>
          {record.assign_department && (
            <span className="text-xs text-slate-500">{record.assign_department}</span>
          )}
        </span>
      ),
    },
    {
      key: 'departure_date',
      label: 'Departure',
      render: (v: string) => (
        <span className="font-semibold text-slate-800">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'booking_status',
      label: 'Status',
      render: (v: string) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          {v || '-'}
        </span>
      ),
    },
    {
      key: 'cca_status',
      label: 'CCA Status',
      render: (v: string) => (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
            v === 'DONE'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : v === 'SENT'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
          }`}
        >
          <span
            className={`inline-block w-1.5 h-1.5 rounded-full ${
              v === 'DONE' ? 'bg-emerald-500' : v === 'SENT' ? 'bg-amber-500' : 'bg-slate-400'
            }`}
          />
          {v || 'NOT SENT'}
        </span>
      ),
    },
    {
      key: 'total_amount',
      label: 'Total',
      render: (v: number) => (
        <span className="font-medium text-slate-700">{Number(v || 0).toFixed(2)}</span>
      ),
    },
  ];

  const actions = (record: BookingRecord) => (
    <div className="relative flex justify-end">
      {/* Trigger — always visible, compact */}
      <button
        type="button"
        onClick={() => setOpenActionId((current) => current === record._id ? null : record._id)}
        className="text-slate-500 hover:text-slate-800 transition p-1 rounded-full hover:bg-slate-100"
        title="Actions"
        aria-label="Actions"
        aria-expanded={openActionId === record._id}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
          />
        </svg>
      </button>

      {/* Popover — appears above the row, does NOT affect table layout */}
      {openActionId === record._id && <div
        onClick={() => setOpenActionId(null)}
        className="
          absolute right-0 bottom-full mb-2 z-50
          flex items-center gap-2
          px-3 py-2 rounded-lg
          bg-white border border-slate-200 shadow-lg
          whitespace-nowrap
        "
      >
        {/* View — eye */}
        <button
          type="button"
          onClick={() => navigate(`/bookings/view/${record._id}`)}
          className="text-slate-600 hover:text-sky-700 transition"
          title="View"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>

        {/* CCA */}
        <button
          type="button"
          onClick={() => navigate(`/bookings/${record._id}/cca`)}
          className="px-1.5 py-0.5 text-[11px] font-semibold rounded text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
          title="CCA"
        >
          CCA
        </button>

        {/* Ticketing */}
        <button
          type="button"
          className="px-1.5 py-0.5 text-[11px] font-semibold rounded text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
          title="Ticketing"
        >
          Ticketing
        </button>

        {/* Assign */}
        <button
          type="button"
          onClick={() => navigate(`/bookings/assign/${record._id}`)}
          className="px-1.5 py-0.5 text-[11px] font-semibold rounded text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
          title="Assign"
        >
          Assign
        </button>

        {/* Email — envelope */}
        <button
          type="button"
          className="text-slate-600 hover:text-sky-700 transition"
          title="Email"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </button>

        {/* Divider */}
        <span className="w-px h-4 bg-slate-200" />

        {/* Edit */}
        <button
          onClick={() => navigate(`/bookings/edit/${record._id}`)}
          className="text-sky-600 hover:text-sky-800 transition"
          title="Edit"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>

        {/* Delete */}
        <button
          onClick={() => openDeleteModal(record)}
          className="text-red-600 hover:text-red-800 transition"
          title="Delete"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>}
    </div>
  );

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors';
  const filterLabelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

  return (
    <div className="px-4 sm:px-6 py-4 sm:py-6">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-6 mb-5 shadow-md">
        <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute right-10 top-16 w-24 h-24 rounded-full bg-white/10" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">All Bookings</h1>
              <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                Manage flight bookings and assignments
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
            {total} {total === 1 ? 'booking' : 'bookings'}
          </span>
        </div>
      </div>

      {/* ---------- Toolbar ---------- */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-0">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PNR, customer, email..."
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400
                       focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setIsFilterOpen((previous) => !previous)}
            className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 bg-white border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg
                       hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 active:scale-[0.98] transition-all flex-1 sm:flex-initial"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18M6 12h12M10 20h4" />
            </svg>
            {isFilterOpen ? 'Hide Filters' : 'Filters'}
          </button>

          <button
            onClick={() => navigate('/bookings/new')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 text-sm font-semibold text-white
                       bg-gradient-to-r from-sky-600 to-blue-600 rounded-lg shadow-sm
                       hover:from-sky-700 hover:to-blue-700 hover:shadow-md active:scale-[0.98] transition-all
                       flex-1 sm:flex-initial"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Add New
          </button>
        </div>
      </div>

      {/* ---------- Animated Filter Panel ---------- */}
      <div
        className={`overflow-hidden transition-all ease-in-out ${
          isFilterOpen
            ? 'max-h-225 opacity-100 mb-5 duration-700'
            : 'max-h-0 opacity-0 mb-0 duration-500'
        }`}
      >
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 4h18M6 12h12M10 20h4" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                Advance Search
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* PNR */}
              <div>
                <label className={filterLabelCls}>PNR</label>
                <input
                  type="text"
                  value={filters.pnr}
                  onChange={(e) => updateFilter('pnr', e.target.value)}
                  placeholder="Search by pnr"
                  className={inputCls}
                />
              </div>

              {/* Customer Name */}
              <div>
                <label className={filterLabelCls}>Customer Name</label>
                <input
                  type="text"
                  value={filters.customer_name}
                  onChange={(e) => updateFilter('customer_name', e.target.value)}
                  placeholder="Search by name"
                  className={inputCls}
                />
              </div>

              {/* Phone */}
              <div>
                <label className={filterLabelCls}>Phone</label>
                <input
                  type="text"
                  value={filters.phone}
                  onChange={(e) => updateFilter('phone', e.target.value)}
                  placeholder="Search by phone"
                  className={inputCls}
                />
              </div>

              {/* Email */}
              <div>
                <label className={filterLabelCls}>Email</label>
                <input
                  type="email"
                  value={filters.email}
                  onChange={(e) => updateFilter('email', e.target.value)}
                  placeholder="Search by email"
                  className={inputCls}
                />
              </div>

              {/* User Agent */}
              <div>
                <label className={filterLabelCls}>
                  <span className="text-red-500">*</span> Select User Agent
                </label>
                <select
                  value={filters.user_agent}
                  onChange={(e) => updateFilter('user_agent', e.target.value)}
                  disabled={usersLoading}
                  className={`${inputCls} disabled:bg-slate-50 disabled:cursor-not-allowed`}
                >
                  <option value="">
                    {usersLoading ? 'Loading users...' : 'Select All Agent'}
                  </option>
                  {activeUsers.map((user) => (
                    <option key={user.user_id} value={user.user_login}>
                      {user.user_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Booking Status */}
              <div>
                <label className={filterLabelCls}>Booking Status</label>
                <select
                  value={filters.booking_status}
                  onChange={(e) => updateFilter('booking_status', e.target.value)}
                  className={inputCls}
                >
                  <option value="">Select Status</option>
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {/* From Date */}
              <div>
                <label className={filterLabelCls}>
                  <span className="text-red-500">*</span> From Date
                </label>
                <input
                  type="date"
                  value={filters.from_date}
                  onChange={(e) => updateFilter('from_date', e.target.value)}
                  placeholder="From Date"
                  className={inputCls}
                />
              </div>

              {/* To Date */}
              <div>
                <label className={filterLabelCls}>
                  <span className="text-red-500">*</span> To Date
                </label>
                <input
                  type="date"
                  value={filters.to_date}
                  onChange={(e) => updateFilter('to_date', e.target.value)}
                  placeholder="To Date"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-5 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 active:scale-[0.98] transition-all"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={applyFilters}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white
                           bg-gradient-to-r from-sky-600 to-blue-600 rounded-lg shadow-sm
                           hover:from-sky-700 hover:to-blue-700 active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                </svg>
                Search
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Table ---------- */}
      <div className="relative">
        <div className={loading && hasLoaded ? 'opacity-60 transition-opacity duration-200' : 'transition-opacity duration-200'}>
          <MasterTable
            columns={columns}
            data={data}
            loading={loading && !hasLoaded}
            actions={actions}
            emptyMessage="No bookings found."
          />
        </div>
        {loading && hasLoaded && (
          <div className="absolute inset-0 flex items-start justify-center pt-8 pointer-events-none">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/95 border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
              <svg className="w-3 h-3 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Updating...
            </span>
          </div>
        )}
      </div>

      {/* ---------- Pagination ---------- */}
      {!loading && total > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-[12px] sm:text-[13px] text-slate-500">
            Showing{' '}
            <span className="font-semibold text-slate-700">{firstVisible}</span>{' '}
            to{' '}
            <span className="font-semibold text-slate-700">{lastVisible}</span>{' '}
            of{' '}
            <span className="font-semibold text-slate-700">{total}</span>{' '}
            records
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const nextPage = currentPage - 1;
                  setPage(nextPage);
                  fetchData(nextPage, perPage, search, filters);
                }}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-slate-600 rounded-lg border border-slate-200
                           hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                           disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-slate-200 disabled:hover:text-slate-600"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="hidden sm:inline">Previous</span>
              </button>

              <span className="inline-flex items-center justify-center min-w-8 h-8 px-2.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 text-white text-[12px] font-bold mx-1">
                {currentPage}
              </span>

              <button
                type="button"
                onClick={() => {
                  const nextPage = currentPage + 1;
                  setPage(nextPage);
                  fetchData(nextPage, perPage, search, filters);
                }}
                disabled={currentPage === pageCount}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-slate-600 rounded-lg border border-slate-200
                           hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                           disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-slate-200 disabled:hover:text-slate-600"
              >
                <span className="hidden sm:inline">Next</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[13px] text-slate-500">Rows:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  const nextLimit = Number(e.target.value);
                  setPerPage(nextLimit);
                  setPage(1);
                  fetchData(1, nextLimit, search, filters);
                }}
                className="pl-2.5 pr-7 py-1.5 text-[13px] text-slate-700 bg-white border border-slate-200 rounded-lg
                           hover:bg-sky-50 hover:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
              >
                {[5, 10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Delete Modal ---------- */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4"
          onClick={closeDeleteModal}
        >
          <div
            className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Danger-styled header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-red-500 via-red-600 to-rose-700 text-white p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
              <div className="relative flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 border border-white/25 shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold leading-tight">Delete Booking</h3>
                  <p className="text-[12px] text-white/80 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to delete booking{' '}
                <span className="font-mono font-semibold text-slate-800">{deleteTarget.pnr}</span>{' '}
                for{' '}
                <span className="font-semibold text-slate-800">{deleteTarget.customer_name}</span>
                ?
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg border border-slate-300 text-slate-700 bg-white text-sm font-semibold hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold
                           hover:bg-red-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Deleting...
                  </>
                ) : (
                  'Confirm'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingsList;
