import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ipRestrictionApi,
  type IpRestrictionRecord,
} from '../../services/ipRestrictionApi';
import { MasterForm } from '../MangeMasters/MasterForm';
import { MasterTable } from '../MangeMasters/MasterTable';
import { StatusBadge } from '../MangeMasters/StatusBadge';

interface FormData {
  user_ip: string;
  username: string;
  status: 'Enabled' | 'Disabled';
}

const initialFormData: FormData = {
  user_ip: '',
  username: '',
  status: 'Enabled',
};

const IpRestriction: React.FC = () => {
  const [data, setData] = useState<IpRestrictionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<IpRestrictionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await ipRestrictionApi.getAll();
      if (res.data.success) setData(res.data.data);
    } catch {
      toast.error('Failed to fetch IP restrictions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [data.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedIp = formData.user_ip.trim();
    const trimmedUser = formData.username.trim();

    if (!trimmedIp || !trimmedUser) {
      toast.error('User IP and User Name are required');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        user_ip: trimmedIp,
        username: trimmedUser,
        status: formData.status,
      };

      const res = editingId
        ? await ipRestrictionApi.update(editingId, payload)
        : await ipRestrictionApi.create(payload);

      if (res.data.success) {
        toast.success(editingId ? 'Updated successfully' : 'Created successfully');
        resetForm();
        await fetchData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (record: IpRestrictionRecord) => {
    setEditingId(record._id);
    setFormData({
      user_ip: record.user_ip,
      username: record.username,
      status: record.status,
    });
    setShowForm(true);
  };

  const openDeleteModal = (record: IpRestrictionRecord) => setDeleteTarget(record);

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await ipRestrictionApi.delete(deleteTarget._id);
      if (res.data.success) {
        toast.success('Deleted successfully');
        setDeleteTarget(null);
        await fetchData();
      }
    } catch {
      toast.error('Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * No dedicated status-toggle endpoint exists.
   * Reuse PUT /:id with the same user_ip/username and flipped status —
   * matching the backend's editIpRestriction contract.
   */
  const handleToggleStatus = async (
    record: IpRestrictionRecord,
    currentStatus: string
  ) => {
    try {
      const nextStatus = currentStatus === 'Enabled' ? 'Disabled' : 'Enabled';
      const res = await ipRestrictionApi.update(record._id, {
        user_ip: record.user_ip,
        username: record.username,
        status: nextStatus,
      });
      if (res.data.success) {
        toast.success('Status updated');
        await fetchData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(initialFormData);
  };

  // Pagination computation
  const pageCount = Math.max(1, Math.ceil(data.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const startIndex = (currentPage - 1) * perPage;
  const endIndex = Math.min(startIndex + perPage, data.length);
  const visibleData = useMemo(
    () => data.slice(startIndex, endIndex),
    [data, startIndex, endIndex]
  );
  const firstVisible = data.length ? startIndex + 1 : 0;
  const lastVisible = endIndex;

  const columns = [
    {
      key: 'user_ip',
      label: 'User IP',
      render: (v: string) => (
        <span className="font-mono font-semibold text-slate-800">{v}</span>
      ),
    },
    {
      key: 'username',
      label: 'User Name',
      render: (v: string) => <span className="font-medium text-slate-700">{v}</span>,
    },
    {
      key: 'add_by',
      label: 'Added By',
      render: (v: any) => {
        if (!v) return <span className="text-slate-400">-</span>;
        if (typeof v === 'object' && v !== null) {
          return (
            <span className="text-slate-700">
              {v.user_name || v.name || v.email || '-'}
            </span>
          );
        }
        if (v === '0' || v === 0) return <span className="text-slate-700">Admin</span>;
        return <span className="text-slate-700">{String(v)}</span>;
      },
    },
    {
      key: 'add_date',
      label: 'Add Date',
      render: (v: string) => (
        <span className="text-slate-600 whitespace-nowrap">
          {v ? new Date(v).toLocaleDateString() : '-'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (v: string, r: IpRestrictionRecord) => (
        <StatusBadge
          status={v as 'Enabled' | 'Disabled'}
          onToggle={() => handleToggleStatus(r, v)}
          showToggle
          toggleStyle="pill"
        />
      ),
    },
  ];

  const actions = (record: IpRestrictionRecord) => (
    <>
      <button
        onClick={() => handleEdit(record)}
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sky-600 hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
        title="Edit"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        </svg>
      </button>
      <button
        onClick={() => openDeleteModal(record)}
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 active:scale-95 transition-all"
        title="Delete"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>
    </>
  );

  return (
    <div className="p-4 sm:p-6">

      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-6 mb-5 shadow-md">
        <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute right-10 top-16 w-24 h-24 rounded-full bg-white/10" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">IP Restriction</h1>
              <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                Manage allowed IP addresses and users
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
              {data.length} {data.length === 1 ? 'record' : 'records'}
            </span>

            <button
              onClick={() => {
                resetForm();
                setShowForm(!showForm);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                         bg-white text-sky-700 shadow-sm
                         hover:bg-white/95 hover:shadow-md active:scale-[0.98] transition-all"
            >
              {showForm ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Close
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  Add New
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <MasterForm
          title="IP Restriction"
          onSubmit={handleSubmit}
          onCancel={resetForm}
          isSubmitting={isSubmitting}
          isEdit={!!editingId}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
                User IP <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.user_ip}
                onChange={(e) =>
                  setFormData({ ...formData, user_ip: e.target.value })
                }
                className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-800
                           placeholder:text-slate-400 hover:border-sky-400
                           focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
                required
                placeholder="Enter IP address (e.g. 192.168.1.1)"
              />
            </div>
            <div>
              <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
                User Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800
                           placeholder:text-slate-400 hover:border-sky-400
                           focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
                required
                placeholder="Enter user name"
              />
            </div>
            <div>
              <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as 'Enabled' | 'Disabled',
                  })
                }
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800
                           hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
              >
                <option value="Enabled">Enabled</option>
                <option value="Disabled">Disabled</option>
              </select>
            </div>
          </div>
        </MasterForm>
      )}

      <MasterTable
        columns={columns}
        data={visibleData}
        loading={loading}
        actions={actions}
        emptyMessage="No IP restrictions found."
      />

      {/* ---------- Pagination ---------- */}
      {!loading && data.length > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="text-[12px] sm:text-[13px] text-slate-500">
            Showing <span className="font-semibold text-slate-700">{firstVisible}</span> to{' '}
            <span className="font-semibold text-slate-700">{lastVisible}</span> of{' '}
            <span className="font-semibold text-slate-700">{data.length}</span> records
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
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
                onClick={() => setPage(currentPage + 1)}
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
              <div className="relative">
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className="appearance-none pl-2.5 pr-7 py-1.5 text-[13px] text-slate-700 bg-white
                             border border-slate-200 rounded-lg hover:bg-sky-50 hover:border-sky-300 cursor-pointer
                             focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
                >
                  {[10, 25, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                  ▾
                </span>
              </div>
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
            {/* Danger header */}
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
                  <h3 className="text-base sm:text-lg font-bold leading-tight">Delete IP Restriction</h3>
                  <p className="text-[12px] text-white/80 mt-0.5">This action cannot be undone</p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to delete the IP restriction for{' '}
                <span className="font-semibold text-slate-800">{deleteTarget.username}</span>{' '}
                (<span className="font-mono font-semibold text-slate-800">{deleteTarget.user_ip}</span>)?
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

export default IpRestriction;