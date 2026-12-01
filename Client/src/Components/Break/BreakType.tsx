import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { breakTypeApi, type BreakTypeRecord } from '../../services/breakTypeApi';

const BreakType: React.FC = () => {
  /* ---------- form state ---------- */
  const [breakTypeName, setBreakTypeName] = useState('');
  const [status, setStatus] = useState<'Enabled' | 'Disabled'>('Enabled');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  /* ---------- list state ---------- */
  const [rows, setRows] = useState<BreakTypeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);

  /* ---------- fetch ---------- */
  const fetchRows = async () => {
    setLoading(true);
    try {
      const res = await breakTypeApi.list({ page, limit, search });
      if (res.data.success) {
        setRows(res.data.data);
        setTotal(res.data.total);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load break types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, search]);

  /* ---------- submit (create / update) ---------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!breakTypeName.trim()) {
      toast.error('Break Type Name is required');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const res = await breakTypeApi.update(editingId, {
          break_type_name: breakTypeName.trim(),
          status,
        });
        if (res.data.success) {
          toast.success('Break Type updated');
          resetForm();
          fetchRows();
        }
      } else {
        const res = await breakTypeApi.create({
          break_type_name: breakTypeName.trim(),
          status,
        });
        if (res.data.success) {
          toast.success('Break Type created');
          resetForm();
          fetchRows();
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setBreakTypeName('');
    setStatus('Enabled');
    setEditingId(null);
    setShowForm(false);
  };

  const handleAddNew = () => {
    setBreakTypeName('');
    setStatus('Enabled');
    setEditingId(null);
    setShowForm(true);
  };

  /* ---------- edit ---------- */
  const handleEdit = (row: BreakTypeRecord) => {
    setEditingId(row._id);
    setBreakTypeName(row.break_type_name);
    setStatus(row.status);
    setShowForm(true);
  };

  /* ---------- delete ---------- */
  const handleDelete = async (row: BreakTypeRecord) => {
    const ok = window.confirm(`Delete break type "${row.break_type_name}"?`);
    if (!ok) return;

    try {
      const res = await breakTypeApi.remove(row._id);
      if (res.data.success) {
        toast.success('Break Type deleted');
        if (editingId === row._id) resetForm();
        fetchRows();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Delete failed');
    }
  };

  /* ---------- toggle status ---------- */
  const handleToggleStatus = async (row: BreakTypeRecord) => {
    try {
      const res = await breakTypeApi.toggleStatus(row._id);
      if (res.data.success) {
        toast.success(res.data.message || 'Status updated');
        fetchRows();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Status update failed');
    }
  };

  const formatDate = (d?: string | null) => {
    if (!d) return '-';
    const date = new Date(d);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors ' +
    'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';
  const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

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
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">Break Type</h1>
              <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                Manage break type master data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
              {total} {total === 1 ? 'record' : 'records'}
            </span>

            <button
              type="button"
              onClick={handleAddNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                         bg-white text-sky-700 shadow-sm
                         hover:bg-white/95 hover:shadow-md active:scale-[0.98] transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Add New Break Type
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Form modal ---------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 border border-white/25 shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold leading-tight">
                      {editingId ? 'Edit Break Type' : 'Add New Break Type'}
                    </h2>
                    <p className="text-[12px] text-white/80 mt-0.5">
                      {editingId ? 'Update break type details' : 'Create a new break type'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/15 border border-white/25 text-white hover:bg-white/25 transition-colors shrink-0 disabled:opacity-50"
                  aria-label="Close form"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto">
              <div>
                <label className={labelCls}>
                  Type of Break <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={breakTypeName}
                  onChange={(e) => setBreakTypeName(e.target.value)}
                  placeholder="Enter Type of Break Name"
                  className={inputCls}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Enabled' | 'Disabled')}
                  className={inputCls}
                >
                  <option value="Enabled">Enabled</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              {/* Footer */}
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end items-stretch sm:items-center gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold bg-white hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                             bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                             rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                             active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      {editingId ? 'Update Break Type' : 'Create Break Type'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- Table card ---------- */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/60">
          <div className="flex items-center gap-2 text-[12px] sm:text-sm text-slate-600">
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white
                         hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span>records per page</span>
          </div>

          <div className="relative w-full sm:w-auto">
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
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search..."
              className="w-full sm:w-64 pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white
                         placeholder:text-slate-400 hover:border-sky-400
                         focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
            />
          </div>
        </div>

        {/* Desktop table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white text-left">
              <tr>
                <th className="px-4 py-3 w-10"></th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide">Break Type Name</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide">Add Date</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide">Add By</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wide">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Loading...
                    </span>
                  </td>
                </tr>
              )}

              {!loading && rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No break types found
                  </td>
                </tr>
              )}

              {!loading && rows.map((row) => (
                <tr key={row._id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <input type="checkbox" className="rounded border-slate-300 accent-sky-600" />
                  </td>
                  <td className="px-4 py-3 text-slate-800 font-medium">{row.break_type_name}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDate(row.add_date)}</td>
                  <td className="px-4 py-3 text-slate-600">{row.add_by}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(row)}
                      title={`Status: ${row.status} — click to toggle`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        row.status === 'Enabled'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                      }`}
                      aria-label={`Status: ${row.status}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        row.status === 'Enabled' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`} />
                      {row.status}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(row)}
                        title="Edit"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sky-600 hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        title="Delete"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 active:scale-95 transition-all"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards (< md) */}
        <div className="md:hidden">
          {loading && (
            <div className="px-4 py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <svg className="w-4 h-4 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Loading...
            </div>
          )}

          {!loading && rows.length === 0 && (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              No break types found
            </div>
          )}

          {!loading && rows.length > 0 && (
            <div className="p-3 space-y-3">
              {rows.map((row) => (
                <div key={row._id} className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                    <span className="text-[13px] font-bold text-slate-800 truncate">
                      {row.break_type_name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(row)}
                      title={`Status: ${row.status} — click to toggle`}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold border shrink-0 ${
                        row.status === 'Enabled'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        row.status === 'Enabled' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`} />
                      {row.status}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2 p-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">Add Date</p>
                      <p className="text-[12px] text-slate-800 break-words">{formatDate(row.add_date)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">Add By</p>
                      <p className="text-[12px] text-slate-800 break-words">{row.add_by || '-'}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 px-3 py-2 border-t border-slate-200 bg-slate-50/60">
                    <button
                      type="button"
                      onClick={() => handleEdit(row)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg
                                 border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg
                                 border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/40 text-[12px] sm:text-[13px] text-slate-600">
          <span>
            Showing {rows.length === 0 ? 0 : (page - 1) * limit + 1} to{' '}
            {(page - 1) * limit + rows.length} of {total} records
          </span>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-600 font-medium
                         hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-slate-600"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Previous</span>
            </button>

            <span className="inline-flex items-center justify-center min-w-8 h-8 px-2.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 text-white text-[12px] font-bold">
              {page}
            </span>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-600 font-medium
                         hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-slate-600"
            >
              <span className="hidden sm:inline">Next</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default BreakType;