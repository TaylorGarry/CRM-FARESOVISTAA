import { formatPacificDateTime } from '../../../utils/pacificTime';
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
  <div className="bg-white rounded-lg border border-gray-200">
    {/* Top accent bar — solid, muted green */}
    <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

    <div className="p-4 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </span>
        <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Assignment History
        </h2>
        <span className="ml-auto text-[11px] font-medium text-[rgb(97,118,101)] bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 rounded-full px-2.5 py-0.5">
          {assignments.length} {assignments.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      <div className="border-t border-dashed border-gray-200 mb-4" />

      {!assignments.length ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 text-gray-400 mb-3">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.6}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </span>
          <p className="text-[13px] font-medium text-gray-600">No assignments yet.</p>
          <p className="text-[12px] text-gray-400 mt-0.5">
            Assignment activity will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* ---------- Desktop / tablet table (md and up) ---------- */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left border-b border-gray-200">
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Assign By</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">To Department</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Claimed By</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Booking Status</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Done By</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Remarks</th>
                  <th className="px-3 py-2.5 font-semibold text-[11px] uppercase tracking-wide text-gray-500">Assign Date</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((row, idx) => (
                  <tr
                    key={row._id}
                    className={`border-b border-gray-100 transition-colors hover:bg-gray-50 ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    <td className="px-3 py-2.5 text-gray-700 text-[13px] font-medium">
                      {row.assign_by_name || row.assign_by_login || '-'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 text-[13px]">
                      {row.department || '-'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 text-[13px]">
                      {row.assign_to_name || row.assign_to_login || 'Department queue (unclaimed)'}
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
                    <td className="px-3 py-2.5 text-gray-600 text-[13px]">
                      {row.done_by_name || row.done_by_login || 'N/A'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-700 text-[13px] max-w-[22rem]">
                      <span className="line-clamp-2 break-words" title={row.remarks || ''}>
                        {row.remarks || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-gray-500 text-[13px] whitespace-nowrap">
                      {row.assign_date ? formatPacificDateTime(row.assign_date) : '-'}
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
                className="rounded-lg border border-gray-200 bg-white overflow-hidden"
              >
                {/* Card header — status + date */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
                  {row.booking_status ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 text-[rgb(97,118,101)] px-2 py-0.5 text-[11px] font-medium truncate">
                      {row.booking_status}
                    </span>
                  ) : (
                    <span className="text-[11px] text-gray-400 font-medium">No status</span>
                  )}
                  <span className="text-[11px] text-gray-500 whitespace-nowrap">
                    {row.assign_date ? formatPacificDateTime(row.assign_date) : '-'}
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
                    label="Claimed By"
                    value={row.assign_to_name || row.assign_to_login || 'Department queue (unclaimed)'}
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
