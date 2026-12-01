import React from 'react';
import type { BookingHistoryRecord } from '../../../services/bookingApi';

interface Props {
  history: BookingHistoryRecord[];
}

const StatusHistoryTab: React.FC<Props> = ({ history }) => {
  const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
        {label}
      </p>
      <p className="text-[13px] text-slate-800 break-words">{value}</p>
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Aviation-themed top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            Booking Update Status History
          </h2>
          <span className="ml-auto text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-100 rounded-full px-2.5 py-0.5">
            {history.length} {history.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="border-t border-dashed border-slate-300 mb-4" />

        {!history.length ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500 mb-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <p className="text-[13px] font-medium text-slate-600">No history yet.</p>
            <p className="text-[12px] text-slate-400 mt-0.5">
              Status changes will appear here as they happen.
            </p>
          </div>
        ) : (
          <>
            {/* ---------- Desktop / tablet table (md and up) ---------- */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-800 to-slate-700 text-white text-left">
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">PNR</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Booking Status</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Remarks</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Update By</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Status Change Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row, idx) => (
                    <tr
                      key={row._id}
                      className={`border-b border-slate-200 transition-colors hover:bg-sky-50/50 ${
                        row.is_system
                          ? 'bg-slate-50/60'
                          : idx % 2 === 0
                            ? 'bg-white'
                            : 'bg-slate-50/30'
                      }`}
                    >
                      <td className="px-3 py-2.5 text-slate-700 text-[13px] font-mono font-medium">
                        {row.pnr || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[13px]">
                        {row.booking_status ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 text-sky-700 px-2 py-0.5 text-[11px] font-semibold">
                            {row.booking_status}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[13px] max-w-[22rem]">
                        <span
                          className={`line-clamp-2 break-words ${
                            row.is_system ? 'text-slate-500 italic' : 'text-slate-800'
                          }`}
                          title={row.remarks || ''}
                        >
                          {row.remarks || '-'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 text-[13px]">
                        {row.update_by_name || row.update_by_login || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-[13px] whitespace-nowrap">
                        {row.created_at ? new Date(row.created_at).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ---------- Mobile stacked cards (< md) ---------- */}
            <div className="md:hidden space-y-3">
              {history.map((row) => (
                <div
                  key={row._id}
                  className={`rounded-lg border bg-white shadow-sm overflow-hidden ${
                    row.is_system ? 'border-l-4 border-l-slate-400 border-slate-200' : 'border-slate-200'
                  }`}
                >
                  {/* Card header — status pill + date */}
                  <div className={`flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 ${
                    row.is_system ? 'bg-slate-100/70' : 'bg-slate-50'
                  }`}>
                    {row.booking_status ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 text-sky-700 px-2 py-0.5 text-[11px] font-semibold truncate">
                        {row.booking_status}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-semibold">No status</span>
                    )}
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {row.created_at ? new Date(row.created_at).toLocaleString() : '-'}
                    </span>
                  </div>

                  {/* Card body */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
                    <Field
                      label="PNR"
                      value={<span className="font-mono">{row.pnr || '-'}</span>}
                    />
                    <Field
                      label="Update By"
                      value={row.update_by_name || row.update_by_login || '-'}
                    />
                    <div className="col-span-2">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
                        Remarks
                      </p>
                      <p
                        className={`text-[13px] break-words ${
                          row.is_system ? 'text-slate-500 italic' : 'text-slate-800'
                        }`}
                      >
                        {row.remarks || '-'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StatusHistoryTab;