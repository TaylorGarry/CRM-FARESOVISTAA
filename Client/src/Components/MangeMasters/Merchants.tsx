import { formatPacificDateTime } from '../../utils/pacificTime';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { merchantApi } from '../../services/masterApi';
import type { Merchant } from '../../types/master';
import { MasterForm } from './MasterForm';
import { MasterTable } from './MasterTable';
import { StatusBadge } from './StatusBadge';

interface MerchantFormData {
  merchant_name: string;
  charge_percentage: string;
  merchant_status: 'Enabled' | 'Disabled';
}

const initialForm: MerchantFormData = { merchant_name: '', charge_percentage: '', merchant_status: 'Enabled' };
const inputClass = 'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500';
const labelClass = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

export const Merchants: React.FC = () => {
  const [data, setData] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<MerchantFormData>(initialForm);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Merchant | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const response = await merchantApi.getAll({ page, limit });
      if (response.data.success) {
        setData(response.data.data);
        setTotal(Number(response.data.total || response.data.data.length));
      }
    } catch {
      toast.error('Failed to load merchants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, limit]);

  const resetForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(initialForm);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const percentage = Number(form.charge_percentage);
    if (!form.merchant_name.trim()) return toast.error('Enter a merchant name');
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) return toast.error('Enter a percentage from 0 to 100');
    setSaving(true);
    try {
      const payload = { merchant_name: form.merchant_name.trim(), charge_percentage: percentage, merchant_status: form.merchant_status };
      const response = editing ? await merchantApi.update(editing, payload) : await merchantApi.create(payload);
      if (response.data.success) {
        toast.success(editing ? 'Merchant updated' : 'Merchant added');
        resetForm();
        await load();
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to save merchant');
    } finally {
      setSaving(false);
    }
  };

  const edit = (merchant: Merchant) => {
    setEditing(merchant._id);
    setForm({
      merchant_name: merchant.merchant_name,
      charge_percentage: String(merchant.charge_percentage),
      merchant_status: merchant.merchant_status,
    });
    setShowForm(true);
  };

  const toggleStatus = async (merchant: Merchant) => {
    try {
      await merchantApi.toggleStatus(merchant._id, merchant.merchant_status);
      toast.success('Merchant status updated');
      await load();
    } catch {
      toast.error('Failed to update merchant status');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await merchantApi.delete(deleteTarget._id);
      toast.success('Merchant deleted');
      setDeleteTarget(null);
      if (data.length === 1 && page > 1) setPage((current) => current - 1);
      else await load();
    } catch {
      toast.error('Failed to delete merchant');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'merchant_name', label: 'Merchant', render: (value: string) => <span className="font-semibold text-slate-800">{value}</span> },
    { key: 'charge_percentage', label: 'Charge Percentage', render: (value: number) => <span>{Number(value).toFixed(2).replace(/\.00$/, '')}%</span> },
    { key: 'add_by', label: 'Added By', render: (value: string) => <span>{value || '-'}</span> },
    { key: 'add_date', label: 'Added At', render: (value: string) => <span>{value ? formatPacificDateTime(value) : '-'}</span> },
    { key: 'merchant_status', label: 'Status', render: (value: string, record: Merchant) => <StatusBadge status={value as Merchant['merchant_status']} onToggle={() => toggleStatus(record)} showToggle /> },
  ];

  const pageCount = Math.max(1, Math.ceil(total / limit));

const actions = (merchant: Merchant) => (
  <>
    <button type="button" onClick={() => edit(merchant)} className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[rgb(97,118,101)] hover:bg-gray-100 active:scale-95 transition" title="Edit" aria-label="Edit merchant">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828z" /></svg>
    </button>
    <button type="button" onClick={() => setDeleteTarget(merchant)} className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 active:scale-95 transition" title="Delete" aria-label="Delete merchant">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
    </button>
  </>
);

return (
  <div className="p-4 sm:p-6">
    <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-lg sm:text-2xl font-semibold text-black">Merchants</h1>
        <p className="text-[12px] sm:text-sm text-black/60 mt-1">Manage merchant names and their charge percentages</p>
      </div>
      <button
        type="button"
        onClick={() => { resetForm(); setShowForm((open) => !open); }}
        className="self-start sm:self-auto px-4 py-2 rounded-lg bg-[rgb(97,118,101)] text-white text-sm font-medium hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
      >
        {showForm ? 'Close' : 'Add New'}
      </button>
    </div>

    {showForm && <MasterForm title="Merchant" onSubmit={submit} onCancel={resetForm} isSubmitting={saving} isEdit={Boolean(editing)}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label><span className={labelClass}>Merchant Name <span className="text-red-500">*</span></span><input required value={form.merchant_name} onChange={(event) => setForm({ ...form, merchant_name: event.target.value })} className={inputClass} placeholder="Enter merchant name" /></label>
        <label><span className={labelClass}>Charge Percentage <span className="text-red-500">*</span></span><div className="relative"><input required type="number" min="0" max="100" step="0.01" value={form.charge_percentage} onChange={(event) => setForm({ ...form, charge_percentage: event.target.value })} className={`${inputClass} pr-9`} placeholder="16" /><span className="absolute right-3 top-2.5 text-black/60">%</span></div></label>
        <label><span className={labelClass}>Status</span><select value={form.merchant_status} onChange={(event) => setForm({ ...form, merchant_status: event.target.value as Merchant['merchant_status'] })} className={inputClass}><option value="Enabled">Enabled</option><option value="Disabled">Disabled</option></select></label>
      </div>
    </MasterForm>}

    <MasterTable columns={columns} data={data} loading={loading} actions={actions} emptyMessage="No merchants found." />

    {!loading && total > 0 && (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-black">
        <span>Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</span>
        <div className="flex items-center gap-2">
          <select
            value={limit}
            onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }}
            className="rounded-lg border border-gray-200 bg-white text-black px-2 py-1.5 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 transition"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <button
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-lg border border-gray-200 bg-white text-black px-3 py-1.5 hover:bg-gray-50 hover:border-gray-300 transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
          >
            Previous
          </button>
          <span className="text-black">{page} / {pageCount}</span>
          <button
            disabled={page >= pageCount}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-gray-200 bg-white text-black px-3 py-1.5 hover:bg-gray-50 hover:border-gray-300 transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
          >
            Next
          </button>
        </div>
      </div>
    )}

    {deleteTarget && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/50 p-4" onClick={() => !deleting && setDeleteTarget(null)}>
        <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
          <h2 className="text-lg font-semibold text-black">Delete Merchant</h2>
          <p className="mt-2 text-sm text-black">Are you sure you want to delete <strong className="font-semibold">{deleteTarget.merchant_name}</strong>?</p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-gray-200 bg-white text-black px-4 py-2 text-sm font-medium hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              disabled={deleting}
              onClick={confirmDelete}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition disabled:opacity-50"
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
};

export default Merchants;
