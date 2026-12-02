import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import { BOOKING_STATUSES } from '../../constants/bookingConstants';

interface Props {
  bookingId: string;
  pnr: string;
  onSaved: () => void;
}

const BookingLockModal: React.FC<Props> = ({ bookingId, pnr, onSaved }) => {
  const [bookingStatus, setBookingStatus] = useState('New Booking');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [, setBooking] = useState<BookingRecord | null>(null);

  /* Prefill current booking status */
  useEffect(() => {
    bookingApi
      .getById(bookingId)
      .then((res) => {
        if (res.data.success && res.data.data) {
          setBooking(res.data.data);
          setBookingStatus(res.data.data.booking_status || 'New Booking');
        }
      })
      .catch(() => {});
  }, [bookingId]);

  const handleSubmit = async () => {
    if (!remarks.trim()) {
      toast.error('Please enter a remark.');
      return;
    }
    setSaving(true);
    try {
      const res = await bookingApi.addRemark(bookingId, {
        remarks: remarks.trim(),
        booking_status: bookingStatus,
      });
      if (res.data.success) {
        toast.success('Remark added. Lock released.');
        onSaved();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add remark');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors';
  const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

  return (
    /* No backdrop close, no X button — only exit is submitting a remark */
    <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">

        {/* ---------- Header ---------- */}
        <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-amber-600 to-rose-600 text-white p-4 sm:p-5">
          <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute right-12 top-16 w-24 h-24 rounded-full bg-white/10" />

          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/20 border border-white/30 shrink-0 backdrop-blur-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold leading-tight">
                Booking locked to you — PNR{' '}
                <span className="font-mono text-white">{pnr}</span>
              </h3>
              <p className="text-[12px] sm:text-[13px] text-white/85 mt-0.5">
                Add a remark to release this booking and continue.
              </p>
            </div>
          </div>
        </div>

        {/* ---------- Body (scrollable on tiny screens) ---------- */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className={labelCls}>Current Booking Status</label>
            <select
              value={bookingStatus}
              onChange={(e) => setBookingStatus(e.target.value)}
              className={inputCls}
            >
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>
              Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={6}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Why did you open this booking? What did you do?"
              autoFocus
              className={`${inputCls} resize-y`}
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
            <svg className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
            </svg>
            <p className="text-[12px] text-amber-800 leading-relaxed">
              You cannot close this window or navigate away until a remark is entered.
            </p>
          </div>
        </div>

        {/* ---------- Footer ---------- */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200 bg-slate-50/70 flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || !remarks.trim()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                       rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                       active:scale-[0.98] transition-all
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:active:scale-100"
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
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Add Remarks &amp; Unlock
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingLockModal;