import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import RichTextEditor from "../../../Components/Bookings/RichTextEditor"

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  onSaved: (updated: BookingRecord) => void;
}

const ItineraryTab: React.FC<Props> = ({ booking, readOnly, onSaved }) => {
  const [html, setHtml] = useState<string>(booking.itinerary_html || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await bookingApi.updateItinerary(booking._id, html);
      if (res.data.success) {
        toast.success('Itinerary updated');
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update itinerary');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Aviation-themed top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
              />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            Itinerary
          </h2>
          {readOnly && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Read only
            </span>
          )}
        </div>

        <div className="border-t border-dashed border-slate-300 mb-5" />

        {readOnly ? (
          /* ---------- Read-only document panel ---------- */
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-5">
            {html ? (
              <div
                className="prose prose-sm sm:prose-base max-w-none text-slate-700
                           prose-headings:text-slate-800 prose-headings:font-bold
                           prose-a:text-sky-600 hover:prose-a:text-sky-700
                           prose-strong:text-slate-900
                           break-words overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-sky-50 text-sky-500 mb-2">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </span>
                <p className="text-[13px] font-medium text-slate-600">No itinerary.</p>
                <p className="text-[12px] text-slate-400 mt-0.5">Itinerary details will appear here once added.</p>
              </div>
            )}
          </div>
        ) : (
          /* ---------- Editor mode ---------- */
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 transition">
            <RichTextEditor value={html} onChange={setHtml} />
          </div>
        )}

        {!readOnly && (
          <div className="mt-6 flex justify-center sm:justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                         bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                         rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                         active:scale-[0.98] transition-all
                         disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              {saving ? 'Saving...' : 'Update Itinerary Info'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItineraryTab;