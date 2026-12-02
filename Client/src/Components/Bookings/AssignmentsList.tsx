import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type BookingAssignmentRecord } from '../../services/bookingApi';
import { BOOKING_STATUSES } from '../../constants/bookingConstants';

const AssignmentsList: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<BookingAssignmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [handleTarget, setHandleTarget] = useState<BookingAssignmentRecord | null>(null);
  const [handleStatus, setHandleStatus] = useState('');
  const [handleRemarks, setHandleRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    if (!previewImage) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [previewImage]);

  const load = async (nextPage = page) => {
    try {
      setLoading(true);
      const response = await bookingApi.listAssignments({ page: nextPage, limit: 10 });
      if (response.data.success) {
        setRows(response.data.data || []);
        setTotal(Number(response.data.total || 0));
      }
    } catch {
      toast.error('Failed to fetch assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, []);

  const openHandle = (row: BookingAssignmentRecord) => {
    setHandleTarget(row);
    setHandleStatus(row.booking_status || 'New Booking');
    setHandleRemarks(row.remarks || '');
  };

  const saveHandle = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!handleTarget) return;

    try {
      setSaving(true);
      await bookingApi.handleAssignment(handleTarget._id, {
        booking_status: handleStatus,
        remarks: handleRemarks,
        handled: true,
      });
      toast.success('Assignment updated');
      setHandleTarget(null);
      await load(page);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update assignment');
    } finally {
      setSaving(false);
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / 10));

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors';

  /* small labeled field used in mobile cards */
  const Field: React.FC<{ label: string; value: React.ReactNode; mono?: boolean }> = ({
    label,
    value,
    mono,
  }) => (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">{label}</p>
      <p className={`text-[13px] text-slate-800 break-words ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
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
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">Assignments</h1>
              <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">Booking assignment history</p>
            </div>
          </div>

          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
            {total} {total === 1 ? 'assignment' : 'assignments'}
          </span>
        </div>
      </div>

      {/* ---------- Desktop table (lg+) ---------- */}
      <div className="hidden lg:block overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full min-w-[1050px] text-sm">
          <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white border-b border-slate-200">
            <tr>
              {['PNR', 'Assign By', 'To Department', 'Done By', 'Booking Status', 'Remarks', 'Screenshot / Itinerary', 'Assign Date', 'Actions'].map((label) => (
                <th key={label} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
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
            {!loading && !rows.length && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-slate-500">No assignments found.</td>
              </tr>
            )}
            {!loading && rows.map((row) => (
              <tr key={row._id} className="hover:bg-sky-50/50 transition-colors">
                <td className="px-4 py-3 font-mono font-semibold text-slate-800">{row.pnr || row.booking?.pnr || '-'}</td>
                <td className="px-4 py-3 text-slate-700">{row.assign_by_name || row.assign_by_login || '-'}</td>
                <td className="px-4 py-3 text-slate-700">{row.department || '-'}</td>
                <td className="px-4 py-3 text-slate-700">{row.done_by_name || row.done_by_login || 'N/A'}</td>
                <td className="px-4 py-3 text-slate-700">
                  {row.booking_status ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 text-sky-700 px-2 py-0.5 text-[11px] font-semibold">
                      {row.booking_status}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-4 py-3 text-slate-700 max-w-[220px] truncate" title={row.remarks || ''}>{row.remarks || '-'}</td>
                <td className="px-4 py-3 text-slate-700">
                  {row.itinerary_html || row.booking?.itinerary_html ? (
                    <details>
                      <summary className="cursor-pointer text-sky-700 font-medium hover:text-sky-800">View</summary>
                      <div
                        className="prose prose-sm max-w-xs mt-2 [&_img]:cursor-zoom-in"
                        onClick={(event) => {
                          const target = event.target;
                          if (target instanceof HTMLImageElement) {
                            setPreviewImage(target.src);
                          }
                        }}
                        dangerouslySetInnerHTML={{ __html: row.itinerary_html || row.booking?.itinerary_html || '' }}
                      />
                    </details>
                  ) : 'N/A'}
                </td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.assign_date ? new Date(row.assign_date).toLocaleString() : '-'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => navigate(`/bookings/view/${row.booking_id}`)} className="text-slate-600 hover:text-sky-700" title="View" aria-label="View">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                    <button type="button" onClick={() => navigate(`/bookings/assign/${row.booking_id}`)} className="text-sky-600 hover:text-sky-800 text-xs font-semibold" title="Assign">Assign</button>
                    {!row.handled && <button type="button" onClick={() => openHandle(row)} className="text-emerald-600 hover:text-emerald-800 text-xs font-semibold" title="Handle">Handle</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------- Mobile / tablet stacked cards (< lg) ---------- */}
      <div className="lg:hidden space-y-3">
        {loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <svg className="w-4 h-4 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading...
          </div>
        )}

        {!loading && !rows.length && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 flex flex-col items-center justify-center text-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500 mb-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </span>
            <p className="text-[13px] font-medium text-slate-600">No assignments found.</p>
          </div>
        )}

        {!loading && rows.map((row) => (
          <div key={row._id} className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Card header — PNR + status */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-slate-800 font-mono truncate">
                {row.pnr || row.booking?.pnr || '-'}
              </span>
              {row.booking_status ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 text-sky-700 px-2 py-0.5 text-[11px] font-semibold truncate">
                  {row.booking_status}
                </span>
              ) : (
                <span className="text-[11px] text-slate-400 font-semibold">No status</span>
              )}
            </div>

            {/* Card body */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
              <Field label="Assign By" value={row.assign_by_name || row.assign_by_login || '-'} />
              <Field label="To Department" value={row.department || '-'} />
              <Field label="Done By" value={row.done_by_name || row.done_by_login || 'N/A'} />
              <Field label="Assign Date" value={row.assign_date ? new Date(row.assign_date).toLocaleString() : '-'} />
              <div className="col-span-2">
                <Field label="Remarks" value={row.remarks || '-'} />
              </div>
              <div className="col-span-2">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Screenshot / Itinerary</p>
                {row.itinerary_html || row.booking?.itinerary_html ? (
                  <details>
                    <summary className="cursor-pointer text-sky-700 font-medium text-[13px] hover:text-sky-800">View</summary>
                    <div
                      className="prose prose-sm max-w-full mt-2 [&_img]:cursor-zoom-in break-words"
                      onClick={(event) => {
                        const target = event.target;
                        if (target instanceof HTMLImageElement) {
                          setPreviewImage(target.src);
                        }
                      }}
                      dangerouslySetInnerHTML={{ __html: row.itinerary_html || row.booking?.itinerary_html || '' }}
                    />
                  </details>
                ) : (
                  <p className="text-[13px] text-slate-600">N/A</p>
                )}
              </div>
            </div>

            {/* Card actions */}
            <div className="flex items-center justify-end gap-2 px-3 py-2.5 border-t border-slate-200 bg-slate-50/60">
              <button
                type="button"
                onClick={() => navigate(`/bookings/view/${row.booking_id}`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-white hover:border-sky-300 hover:text-sky-700 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View
              </button>
              <button
                type="button"
                onClick={() => navigate(`/bookings/assign/${row.booking_id}`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
              >
                Assign
              </button>
              {!row.handled && (
                <button
                  type="button"
                  onClick={() => openHandle(row)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  Handle
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ---------- Pagination ---------- */}
      {!loading && total > 0 && (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1 text-sm text-slate-500">
          <span>
            Page <span className="font-semibold text-slate-700">{page}</span> of{' '}
            <span className="font-semibold text-slate-700">{pageCount}</span>
          </span>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => { const next = page - 1; setPage(next); load(next); }}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-700 font-medium
                         hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50 transition-colors
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:text-slate-700 disabled:hover:bg-white"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            <button
              type="button"
              disabled={page === pageCount}
              onClick={() => { const next = page + 1; setPage(next); load(next); }}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-700 font-medium
                         hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50 transition-colors
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:text-slate-700 disabled:hover:bg-white"
            >
              Next
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ---------- Handle modal ---------- */}
      {handleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={saveHandle}
            className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden"
          >
            {/* Modal header */}
            <div className="relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold leading-tight">Handle Assignment</h2>
                  <p className="text-[12px] text-white/80 mt-0.5">
                    PNR: <span className="font-mono font-semibold text-white">{handleTarget.pnr}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHandleTarget(null)}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/15 border border-white/25 text-white hover:bg-white/25 transition-colors shrink-0"
                  aria-label="Close"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal body */}
            <div className="p-4 sm:p-5 space-y-4">
              <label className="flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700">
                Booking Status
                <select
                  value={handleStatus}
                  onChange={(event) => setHandleStatus(event.target.value)}
                  className={inputCls}
                >
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700">
                Remark
                <textarea
                  value={handleRemarks}
                  onChange={(event) => setHandleRemarks(event.target.value)}
                  rows={4}
                  className={`${inputCls} resize-y`}
                />
              </label>
            </div>

            {/* Modal footer */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setHandleTarget(null)}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white
                           bg-gradient-to-r from-sky-600 to-blue-600 rounded-lg shadow-sm
                           hover:from-sky-700 hover:to-blue-700 active:scale-[0.98] transition-all
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  'Mark Handled'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------- Image preview ---------- */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setPreviewImage(null)}
        >
          <img
            src={previewImage}
            alt="Itinerary preview"
            className="max-h-[92vh] max-w-[92vw] object-contain rounded-lg shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
          <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-[11px] tracking-wider">
            Click anywhere or press Esc to close
          </span>
        </div>
      )}
    </div>
  );
};

export default AssignmentsList;