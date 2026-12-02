import React from 'react';
import type { BookingAssignmentRecord } from '../../../services/bookingApi';

interface Props {
  assignments: BookingAssignmentRecord[];
}

const AssignmentHistoryTab: React.FC<Props> = ({ assignments }) => {
  /* Helper for the mobile card labels */
  const Field: React.FC<{ label: string; value: React.ReactNode; mono?: boolean }> = ({
    label,
    value,
    mono,
  }) => (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
        {label}
      </p>
      <p
        className={`text-[13px] text-slate-800 break-words ${
          mono ? 'whitespace-nowrap' : ''
        }`}
      >
        {value}
      </p>
    </div>
  );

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
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            Assignment History
          </h2>
          <span className="ml-auto text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-100 rounded-full px-2.5 py-0.5">
            {assignments.length} {assignments.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="border-t border-dashed border-slate-300 mb-4" />

        {!assignments.length ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500 mb-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.6}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </span>
            <p className="text-[13px] font-medium text-slate-600">No assignments yet.</p>
            <p className="text-[12px] text-slate-400 mt-0.5">
              Assignment activity will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* ---------- Desktop / tablet table (md and up) ---------- */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-800 to-slate-700 text-white text-left">
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Assign By</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">To Department</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Assign To</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Booking Status</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Done By</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Remarks</th>
                    <th className="px-3 py-2.5 font-semibold text-[12px] uppercase tracking-wide">Assign Date</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((row, idx) => (
                    <tr
                      key={row._id}
                      className={`border-b border-slate-200 transition-colors hover:bg-sky-50/60 ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                      }`}
                    >
                      <td className="px-3 py-2.5 text-slate-700 text-[13px] font-medium">
                        {row.assign_by_name || row.assign_by_login || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 text-[13px]">
                        {row.department || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 text-[13px]">
                        {row.assign_to_name || row.assign_to_login || '-'}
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
                      <td className="px-3 py-2.5 text-slate-600 text-[13px]">
                        {row.done_by_name || row.done_by_login || 'N/A'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 text-[13px] max-w-[22rem]">
                        <span className="line-clamp-2 break-words" title={row.remarks || ''}>
                          {row.remarks || '-'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 text-[13px] whitespace-nowrap">
                        {row.assign_date ? new Date(row.assign_date).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ---------- Mobile stacked cards (< md) ---------- */}
            <div className="md:hidden space-y-3">
              {assignments.map((row) => (
                <div
                  key={row._id}
                  className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden"
                >
                  {/* Card header — status + date, like a boarding pass */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                    {row.booking_status ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 text-sky-700 px-2 py-0.5 text-[11px] font-semibold truncate">
                        {row.booking_status}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-semibold">No status</span>
                    )}
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {row.assign_date ? new Date(row.assign_date).toLocaleString() : '-'}
                    </span>
                  </div>

                  {/* Card body — labeled fields */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
                    <Field
                      label="Assign By"
                      value={row.assign_by_name || row.assign_by_login || '-'}
                    />
                    <Field label="To Department" value={row.department || '-'} />
                    <Field
                      label="Assign To"
                      value={row.assign_to_name || row.assign_to_login || '-'}
                    />
                    <Field
                      label="Done By"
                      value={row.done_by_name || row.done_by_login || 'N/A'}
                    />
                    <div className="col-span-2">
                      <Field label="Remarks" value={row.remarks || '-'} />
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

export default AssignmentHistoryTab;