import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import { MasterTable } from '../MangeMasters/MasterTable';
import { api, type ActiveUser } from '../../services/api';
import { assignBookingStatusApi } from '../../services/masterApi';
import type { AssignBookingStatus } from '../../types/master';
import { useAuth } from '../../hooks/useAuth';
import { loadRolePermission } from '../../utils/permissions';
import DateInput from '../../utils/DateInput';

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

const isoToCalendarDate = (value: string) => value ? `${value.slice(5, 7)}/${value.slice(8, 10)}/${value.slice(0, 4)}` : '';
const calendarToIsoDate = (value: string) => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return match ? `${match[3]}-${match[1]}-${match[2]}` : '';
};

const BookingsList: React.FC<{ upcoming?: boolean }> = ({ upcoming = false }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<BookingFilters>(initialFilters);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [canDownloadBookings, setCanDownloadBookings] = useState(false);
  const [showExportRange, setShowExportRange] = useState(false);
  const [exportStart, setExportStart] = useState('');
  const [exportEnd, setExportEnd] = useState('');
  const [exporting, setExporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BookingRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [openActionId, setOpenActionId] = useState<string | null>(null);

  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [bookingStatuses, setBookingStatuses] = useState<AssignBookingStatus[]>([]);
  const [bookingStatusColors, setBookingStatusColors] = useState<AssignBookingStatus[]>([]);

  useEffect(() => {
    let active = true;
    loadRolePermission(user)
      .then(permission => { if (active) setCanDownloadBookings(Boolean(permission?.downloadBookings)); })
      .catch(() => { if (active) setCanDownloadBookings(false); });
    return () => { active = false; };
  }, [user]);

  const downloadBookingRange = async () => {
    if (!exportStart || !exportEnd) return;
    if (exportEnd < exportStart) {
      toast.error('End date must be on or after start date');
      return;
    }
    try {
      setExporting(true);
      const response = await bookingApi.downloadBookings(exportStart, exportEnd);
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `bookings-${exportStart}-to-${exportEnd}.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setShowExportRange(false);
      toast.success('Booking details downloaded');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to download bookings');
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    let active = true;
    assignBookingStatusApi.getAll()
      .then((res) => {
        if (active && res.data.success) {
          const allStatuses = res.data.data.filter((status) => status.bookingstatusname.trim());
          setBookingStatusColors(allStatuses);
          setBookingStatuses(allStatuses.filter((status) => status.status === 'Enabled'));
        }
      })
      .catch(() => { if (active) toast.error('Failed to load booking statuses'); });
    return () => { active = false; };
  }, []);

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
        upcoming_from: upcoming ? (() => {
          const now = new Date();
          return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        })() : undefined,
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
    setPage(1);
    setOpenActionId(null);
    fetchData(1, perPage, search, filters);
  }, [upcoming]);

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
        <span className="text-sm text-gray-700">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'pnr',
      label: 'PNR',
      render: (v: string) => (
        <span className="text-sm font-medium text-gray-800">{v || '-'}</span>
      ),
    },
    {
      key: 'customer_name',
      label: 'Customer',
      render: (v: string) => (
        <span className="text-sm text-gray-800">{v || '-'}</span>
      ),
    },
    {
      key: 'add_by',
      label: 'Add By',
      render: (v: string) => (
        <span className="text-sm text-gray-700">{v || '-'}</span>
      ),
    },
    {
      key: 'assign_by',
      label: 'Assign By',
      render: (v: string, record: BookingRecord) => (
        <span className="flex flex-col text-sm">
          <span className="text-gray-700">{v || 'N/A'}</span>
          {record.assign_by_department && (
            <span className="text-xs text-gray-500">{record.assign_by_department}</span>
          )}
        </span>
      ),
    },
    {
      key: 'assign_to',
      label: 'Assign To',
      render: (v: string, record: BookingRecord) => (
        <span className="flex flex-col text-sm">
          <span className="text-gray-700">{v || 'N/A'}</span>
          {record.assign_department && (
            <span className="text-xs text-gray-500">{record.assign_department}</span>
          )}
        </span>
      ),
    },
    {
      key: 'departure_date',
      label: 'Departure',
      render: (v: string) => (
        <span className="text-sm text-gray-700">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'booking_status',
      label: 'Status',
      render: (v: string) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[rgb(97,118,101)]/10 text-[rgb(1, 12, 3)]">
          {v || '-'}
        </span>
      ),
    },
    {
      key: 'cca_status',
      label: 'CCA Status',
      render: (v: string) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
            v === 'DONE'
              ? 'bg-emerald-50 text-emerald-700'
              : v === 'SENT'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-gray-100 text-gray-600'
          }`}
        >
          <span
            className={`inline-block w-1.5 h-1.5 rounded-full ${
              v === 'DONE' ? 'bg-emerald-500' : v === 'SENT' ? 'bg-amber-500' : 'bg-gray-400'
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
        <span className="text-sm text-gray-700">{Number(v || 0).toFixed(2)}</span>
      ),
    },
  ];

  const rowStyle = (record: BookingRecord): React.CSSProperties | undefined => {
    const bookingStatus = String(record.booking_status || '').trim().toLowerCase();
    const matchingStatuses = bookingStatusColors.filter((status) =>
      status.bookingstatusname.trim().toLowerCase() === bookingStatus
    );
    const rowDepartment = String(record.assign_department || '').trim().toLowerCase();
    const departmentStatus = matchingStatuses.find((status) => {
      const statusRoleName = typeof status.role_id === 'object' && status.role_id
        ? status.role_id.role_name
        : status.role_name;
      return String(statusRoleName || '').trim().toLowerCase() === rowDepartment;
    });
    const color = (departmentStatus || matchingStatuses[0])?.color;
    const match = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(String(color || '').trim());
    if (!match) return undefined;
    const hex = match[1].length === 3 ? match[1].split('').map((part) => part + part).join('') : match[1];
    const [red, green, blue] = [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
    return {
      backgroundColor: `rgba(${red}, ${green}, ${blue}, 0.2)`,
      boxShadow: `inset 4px 0 0 ${color}`,
    };
  };

  const actions = (record: BookingRecord) => (
    <div className="relative flex justify-end">
      <button
        type="button"
        onClick={() => setOpenActionId((current) => current === record._id ? null : record._id)}
        className="text-gray-400 hover:text-gray-700 transition p-1 rounded-full hover:bg-gray-100"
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

      {openActionId === record._id && (
        <div
          onClick={() => setOpenActionId(null)}
          className="absolute right-0 bottom-full mb-2 z-50 flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 shadow-lg whitespace-nowrap"
        >
          <button
            type="button"
            onClick={() => navigate(`/bookings/view/${record._id}`)}
            className="text-gray-500 hover:text-[rgb(97,118,101)] transition"
            title="View"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/bookings/${record._id}/cca`)}
            className="px-1.5 py-0.5 text-[11px] font-medium rounded text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
            title="CCA"
          >
            CCA
          </button>

          <button
            type="button"
            onClick={() => navigate(`/bookings/ticketing/${record._id}`)}
            className="px-1.5 py-0.5 text-[11px] font-medium rounded text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
            title="Ticketing"
          >
            Ticketing
          </button>

          <button
            type="button"
            onClick={() => navigate(`/bookings/assign/${record._id}`)}
            className="px-1.5 py-0.5 text-[11px] font-medium rounded text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
            title="Assign"
          >
            Assign
          </button>

          <button
            type="button"
            onClick={() => navigate(`/mailconfig?page=template_mail&bookingmaster_id=${encodeURIComponent(record._id)}`)}
            className="text-gray-500 hover:text-[rgb(97,118,101)] transition"
            title="Email"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </button>

          <button
            onClick={() => openDeleteModal(record)}
            className="text-red-500 hover:text-red-700 transition"
            title="Delete"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );

  const inputCls =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition';
  const filterLabelCls = 'block text-xs font-medium text-gray-600 mb-1.5';

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {upcoming ? 'Upcoming Travels' : 'All Bookings'}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {upcoming
                ? 'Bookings with travel dates from today onward'
                : 'Manage flight bookings and assignments'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 shadow-sm">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[rgb(97,118,101)]" />
              {total} {total === 1 ? 'booking' : 'bookings'}
            </span>
            {!upcoming && canDownloadBookings && (
              <button
                type="button"
                onClick={() => setShowExportRange(open => !open)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-gray-200 bg-white text-sm font-medium text-black hover:bg-gray-50"
              >
                Download Bookings
              </button>
            )}
            <button
              onClick={() => navigate('/bookings/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[rgb(97,118,101)] rounded-lg shadow-sm hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Add New
            </button>
          </div>
        </div>

        {showExportRange && canDownloadBookings && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 rounded-lg border border-gray-200 bg-white p-4">
            <div>
              <label className={filterLabelCls}>Start date</label>
              <DateInput value={isoToCalendarDate(exportStart)} onChange={value => setExportStart(calendarToIsoDate(value))} />
            </div>
            <div>
              <label className={filterLabelCls}>End date</label>
              <DateInput value={isoToCalendarDate(exportEnd)} onChange={value => setExportEnd(calendarToIsoDate(value))} />
            </div>
            <button
              type="button"
              disabled={exporting || !exportStart || !exportEnd}
              onClick={downloadBookingRange}
              className="inline-flex items-center justify-center rounded-lg bg-[rgb(97,118,101)] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {exporting ? 'Preparing...' : 'Download CSV'}
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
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
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen((previous) => !previous)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98] transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h18M6 12h12M10 20h4" />
            </svg>
            {isFilterOpen ? 'Hide Filters' : 'Filters'}
          </button>
        </div>

        {/* Filter Panel */}
        <div
          className={`overflow-hidden transition-all ease-in-out ${
            isFilterOpen ? 'max-h-[900px] opacity-100 mb-5 duration-500' : 'max-h-0 opacity-0 mb-0 duration-300'
          }`}
        >
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 4h18M6 12h12M10 20h4" />
                </svg>
              </span>
              <h2 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Advance Search
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

              <div>
                <label className={filterLabelCls}>
                  <span className="text-red-500">*</span> Select User Agent
                </label>
                <select
                  value={filters.user_agent}
                  onChange={(e) => updateFilter('user_agent', e.target.value)}
                  disabled={usersLoading}
                  className={`${inputCls} disabled:bg-gray-50 disabled:cursor-not-allowed`}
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

              <div>
                <label className={filterLabelCls}>Booking Status</label>
                <select
                  value={filters.booking_status}
                  onChange={(e) => updateFilter('booking_status', e.target.value)}
                  className={inputCls}
                >
                  <option value="">Select Status</option>
                  {bookingStatuses.map((status) => (
                    <option key={status._id} value={status.bookingstatusname}>
                      {status.bookingstatusname}
                    </option>
                  ))}
                </select>
              </div>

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

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-5 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={clearFilters}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 active:scale-[0.98] transition"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={applyFilters}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[rgb(97,118,101)] rounded-lg shadow-sm hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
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

        {/* Table */}
        <div className="relative bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className={loading && hasLoaded ? 'opacity-60 transition-opacity duration-200' : 'transition-opacity duration-200'}>
            <MasterTable
              columns={columns}
              data={data}
              loading={loading && !hasLoaded}
              actions={actions}
              rowStyle={rowStyle}
              emptyMessage="No bookings found."
            />
          </div>
          {loading && hasLoaded && (
            <div className="absolute inset-0 flex items-start justify-center pt-8 pointer-events-none">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/95 border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 shadow-sm">
                <svg className="w-3 h-3 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Updating...
              </span>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 bg-white border border-gray-200 rounded-xl shadow-sm">
            <div className="text-xs sm:text-sm text-gray-500">
              Showing{' '}
              <span className="font-semibold text-gray-700">{firstVisible}</span>{' '}
              to{' '}
              <span className="font-semibold text-gray-700">{lastVisible}</span>{' '}
              of{' '}
              <span className="font-semibold text-gray-700">{total}</span>{' '}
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="hidden sm:inline">Previous</span>
                </button>

                <span className="inline-flex items-center justify-center min-w-8 h-8 px-2.5 rounded-lg bg-[rgb(97,118,101)] text-white text-xs font-semibold mx-1">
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-600 rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
                >
                  <span className="hidden sm:inline">Next</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Rows:</span>
                <select
                  value={perPage}
                  onChange={(e) => {
                    const nextLimit = Number(e.target.value);
                    setPerPage(nextLimit);
                    setPage(1);
                    fetchData(1, nextLimit, search, filters);
                  }}
                  className="pl-2.5 pr-7 py-1.5 text-xs text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 transition"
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

        {/* Delete Modal */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 px-4"
            onClick={closeDeleteModal}
          >
            <div
              className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-red-50 border-b border-red-100 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-red-100 text-red-600 shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-gray-900">Delete Booking</h3>
                    <p className="text-xs text-gray-500 mt-0.5">This action cannot be undone</p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <p className="text-sm text-gray-600 leading-relaxed">
                  Are you sure you want to delete booking{' '}
                  <span className="font-medium text-gray-800">{deleteTarget.pnr}</span>{' '}
                  for{' '}
                  <span className="font-medium text-gray-800">{deleteTarget.customer_name}</span>
                  ?
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={isDeleting}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg border border-gray-200 text-gray-700 bg-white text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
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
    </div>
  );
};

export default BookingsList;
