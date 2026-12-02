import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import { assignBookingStatusApi } from '../../../services/masterApi';
import { type AssignBookingStatus } from '../../../types/master';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  isLockHolder: boolean;
  onSaved: () => void;
}

const AddRemarksTab: React.FC<Props> = ({
  booking,
  readOnly,
  isLockHolder,
  onSaved,
}) => {
  const [bookingStatus, setBookingStatus] = useState<string>(
    booking.booking_status || 'New Booking'
  );
  const [bookingStatuses, setBookingStatuses] = useState<AssignBookingStatus[]>([]);
  const [remarks, setRemarks] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (readOnly) return;

    let active = true;
    const fetchBookingStatuses = async () => {
      try {
        const res = await assignBookingStatusApi.getAll();
        if (active && res.data.success) {
          setBookingStatuses(
            res.data.data.filter(
              (status) =>
                status.status === 'Enabled' && status.bookingstatusname.trim()
            )
          );
        }
      } catch {
        if (active) toast.error('Failed to load booking statuses');
      }
    };

    fetchBookingStatuses();
    return () => { active = false; };
  }, [readOnly]);

  const handleSave = async () => {
    if (!remarks.trim()) {
      toast.error('Please enter a remark before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await bookingApi.addRemark(booking._id, {
        remarks: remarks.trim(),
        booking_status: bookingStatus,
      });

      if (res.data.success) {
        toast.success('Remark added. Lock released.');
        onSaved();
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Failed to add remark'
      );
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------------------------------------- */
  /* Read-only view (locked by someone else, or already released)    */
  /* --------------------------------------------------------------- */
  if (readOnly) {
    return (
      <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
        {/* Aviation-themed top accent bar */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

        <div className="p-4 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </span>
            <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
              Update Status
            </h2>
          </div>

          <div className="border-t border-dashed border-slate-300 mb-4" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-500 mb-1">
                Current Booking Status
              </p>
              <p className="text-[13px] sm:text-sm text-slate-800 font-medium break-words">
                {booking.booking_status || '-'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] uppercase tracking-wide font-semibold text-slate-500 mb-1">
                Last Remark
              </p>
              <p className="text-[13px] sm:text-sm text-slate-800 font-medium break-words">
                {booking.remarks || '-'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
            <svg className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
            </svg>
            <p className="text-[12px] text-amber-800 italic leading-relaxed">
              You cannot add a remark for a booking that is locked by another user.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Aviation-themed top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            Update Status
          </h2>
        </div>

        <div className="border-t border-dashed border-slate-300 mb-4" />

        {isLockHolder && (
          <div className="mb-5 flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200">
            <svg className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <p className="text-[12px] text-amber-800 leading-relaxed">
              This booking is locked to you. Adding a remark below will release the
              lock and let you navigate freely.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {/* Status */}
          <div>
            <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
              Current Booking Status
            </label>
            <div className="relative">
              <select
                value={bookingStatus}
                onChange={(e) => setBookingStatus(e.target.value)}
                className="w-full appearance-none px-3 py-2.5 pr-9 text-sm border border-slate-300 rounded-lg bg-white text-slate-800
                           focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500
                           hover:border-sky-400 transition-colors"
              >
                {bookingStatus && !bookingStatuses.some(
                  (status) => status.bookingstatusname === bookingStatus
                ) && (
                  <option value={bookingStatus}>{bookingStatus}</option>
                )}
                {bookingStatuses.map((status) => (
                  <option key={status._id} value={status.bookingstatusname}>
                    {status.bookingstatusname}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Remarks */}
          <div className="md:col-span-2">
            <label className="block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5">
              Remarks <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={8}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Write the reason for opening / working on this booking..."
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800
                         placeholder:text-slate-400 resize-y
                         focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500
                         hover:border-sky-400 transition-colors"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              A remark is required. Saving will also release the lock.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-center sm:justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !remarks.trim()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                       rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                       active:scale-[0.98] transition-all
                       disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
            {saving ? 'Saving...' : 'Add Remarks'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddRemarksTab;