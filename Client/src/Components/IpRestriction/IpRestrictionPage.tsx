import { formatPacificDate } from '../../utils/pacificTime';
import React, { useEffect, useState } from 'react';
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
  const [total, setTotal] = useState(0);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<IpRestrictionRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await ipRestrictionApi.getAll({ page, limit: perPage });
      if (res.data.success) { setData(res.data.data); setTotal(res.data.total); }
    } catch {
      toast.error('Failed to fetch IP restrictions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, perPage]);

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
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, pageCount);
  const visibleData = data;
  const firstVisible = total ? (currentPage - 1) * perPage + 1 : 0;
  const lastVisible = Math.min(currentPage * perPage, total);

 const columns = [
  {
    key: 'user_ip',
    label: 'User IP',
    render: (v: string) => (
      <span className="font-mono font-medium text-black">{v}</span>
    ),
  },
  {
    key: 'username',
    label: 'User Name',
    render: (v: string) => <span className="font-medium text-black">{v}</span>,
  },
  {
    key: 'add_by',
    label: 'Added By',
    render: (v: any) => {
      if (!v) return <span className="text-black/50">-</span>;
      if (typeof v === 'object' && v !== null) {
        return (
          <span className="text-black">
            {v.user_name || v.name || v.email || '-'}
          </span>
        );
      }
      if (v === '0' || v === 0) return <span className="text-black">Admin</span>;
      return <span className="text-black">{String(v)}</span>;
    },
  },
  {
    key: 'add_date',
    label: 'Add Date',
    render: (v: string) => (
      <span className="text-black whitespace-nowrap">
        {v ? formatPacificDate(v) : '-'}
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
      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[rgb(97,118,101)] hover:bg-gray-100 active:scale-95 transition"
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
      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 active:scale-95 transition"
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
    <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6 mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight">IP Restriction</h1>
            <p className="text-[12px] sm:text-sm text-black/60 mt-0.5">
              Manage allowed IP addresses and users
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 px-3 py-1 text-[11px] font-medium text-black">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[rgb(97,118,101)]" />
            {total} {total === 1 ? 'record' : 'records'}
          </span>

          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                       bg-[rgb(97,118,101)] text-white
                       hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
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
            <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
              User IP <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.user_ip}
              onChange={(e) =>
                setFormData({ ...formData, user_ip: e.target.value })
              }
              className="w-full px-3 py-2.5 text-sm font-mono border border-gray-200 rounded-lg bg-white text-black
                         placeholder:text-gray-400 hover:border-gray-300
                         focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
              required
              placeholder="Enter IP address (e.g. 192.168.1.1)"
            />
          </div>
          <div>
            <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
              User Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-black
                         placeholder:text-gray-400 hover:border-gray-300
                         focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
              required
              placeholder="Enter user name"
            />
          </div>
          <div>
            <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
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
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-black
                         hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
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
    {!loading && total > 0 && (
      <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
        <div className="text-[12px] sm:text-[13px] text-black">
          Showing <span className="font-semibold text-black">{firstVisible}</span> to{' '}
          <span className="font-semibold text-black">{lastVisible}</span> of{' '}
          <span className="font-semibold text-black">{total}</span> records
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                         hover:bg-gray-50 hover:border-gray-300 transition
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Previous</span>
            </button>

            <span className="inline-flex items-center justify-center min-w-8 h-8 px-2.5 rounded-lg bg-[rgb(97,118,101)] text-white text-[12px] font-semibold mx-1">
              {currentPage}
            </span>

            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === pageCount}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                         hover:bg-gray-50 hover:border-gray-300 transition
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-gray-200"
            >
              <span className="hidden sm:inline">Next</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] text-black">Rows:</span>
            <div className="relative">
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="appearance-none pl-2.5 pr-7 py-1.5 text-[13px] text-black bg-white
                           border border-gray-200 rounded-lg hover:border-gray-300 cursor-pointer
                           focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 transition"
              >
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 px-4"
        onClick={closeDeleteModal}
      >
        <div
          className="w-full max-w-md bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Danger header */}
          <div className="p-4 sm:p-5 border-b border-gray-200 bg-red-50">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-red-100 text-red-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-semibold text-black leading-tight">Delete IP Restriction</h3>
                <p className="text-[12px] text-black/60 mt-0.5">This action cannot be undone</p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-sm text-black leading-relaxed">
              Are you sure you want to delete the IP restriction for{' '}
              <span className="font-semibold text-black">{deleteTarget.username}</span>{' '}
              (<span className="font-mono font-semibold text-black">{deleteTarget.user_ip}</span>)?
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={isDeleting}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg border border-gray-200 text-black bg-white text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={isDeleting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-medium
                         hover:bg-red-700 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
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
