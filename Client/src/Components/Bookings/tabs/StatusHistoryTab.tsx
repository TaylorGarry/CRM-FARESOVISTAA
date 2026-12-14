import { formatPacificDateTime } from '../../../utils/pacificTime';
import React from 'react';
import type { BookingHistoryRecord } from '../../../services/bookingApi';

interface Props {
  history: BookingHistoryRecord[];
}

const StatusHistoryTab: React.FC<Props> = ({ history }) => {
  const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-0.5">
        {label}
      </p>
      <p className="text-[13px] text-gray-800 break-words">{value}</p>
    </div>
  );

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      {/* Top accent bar — solid, muted green */}
      <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2.5 mb-4">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Booking Update Status History
          </h2>
          <span className="ml-auto text-[11px] font-medium text-[rgb(97,118,101)] bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 rounded-full px-2.5 py-0.5">
            {history.length} {history.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="border-t border-dashed border-gray-200 mb-4" />

        {!history.length ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 text-gray-400 mb-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <p className="text-[13px] font-medium text-gray-600">No history yet.</p>
            <p className="text-[12px] text-gray-400 mt-0.5">
              Status changes will appear here as they happen.
            </p>
          </div>
        ) : (
          <>
            {/* ---------- Desktop / tablet table (md and up) ---------- */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-left">
                    <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">PNR</th>
                    <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Booking Status</th>
                    <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Remarks</th>
                    <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Update By</th>
                    <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Status Change Date</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row, idx) => (
                    <tr
                      key={row._id}
                      className={`border-b border-gray-100 transition-colors hover:bg-gray-50 ${
                        row.is_system
                          ? 'bg-gray-50/70'
                          : idx % 2 === 0
                            ? 'bg-white'
                            : 'bg-gray-50/50'
                      }`}
                    >
                      <td className="px-3 py-2.5 text-gray-700 text-[13px] font-mono font-medium">
                        {row.pnr || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[13px]">
                        {row.booking_status ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 text-[rgb(97,118,101)] px-2 py-0.5 text-[11px] font-medium">
                            {row.booking_status}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[13px] max-w-[22rem]">
                        <span
                          className={`line-clamp-2 break-words ${
                            row.is_system ? 'text-gray-500' : 'text-gray-800'
                          }`}
                          title={row.remarks || ''}
                        >
                          {row.remarks || '-'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 text-[13px]">
                        {row.update_by_name || row.update_by_login || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-gray-500 text-[13px] whitespace-nowrap">
                        {row.created_at ? formatPacificDateTime(row.created_at) : '-'}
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
                  className={`rounded-lg border bg-white overflow-hidden ${
                    row.is_system
                      ? 'border-l-2 border-l-[rgb(97,118,101)] border-gray-200'
                      : 'border-gray-200'
                  }`}
                >
                  {/* Card header — status pill + date */}
                  <div className={`flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-200 ${
                    row.is_system ? 'bg-gray-50' : 'bg-gray-50'
                  }`}>
                    {row.booking_status ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 text-[rgb(97,118,101)] px-2 py-0.5 text-[11px] font-medium truncate">
                        {row.booking_status}
                      </span>
                    ) : (
                      <span className="text-[11px] text-gray-400 font-medium">No status</span>
                    )}
                    <span className="text-[11px] text-gray-500 whitespace-nowrap">
                      {row.created_at ? formatPacificDateTime(row.created_at) : '-'}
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
                      <p className="text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-0.5">
                        Remarks
                      </p>
                      <p
                        className={`text-[13px] break-words ${
                          row.is_system ? 'text-gray-500' : 'text-gray-800'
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