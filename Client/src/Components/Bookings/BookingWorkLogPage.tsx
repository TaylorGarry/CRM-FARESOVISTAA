import { formatPacificDateTime } from '../../utils/pacificTime';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingWorkLogEntry } from '../../services/bookingApi';

const BookingWorkLogPage: React.FC = () => {
  const [entries, setEntries] = useState<BookingWorkLogEntry[]>([]);
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    bookingApi.getBookingWorkLog({ page, limit })
      .then(response => {
        if (!active) return;
        setEntries(response.data.data);
        setDepartment(response.data.department || '');
        setTotal(response.data.total || 0);
      })
      .catch((error: any) => {
        if (active) toast.error(error?.response?.data?.message || 'Failed to load booking work log');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, limit]);

  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div>
          <h1 className="text-2xl font-semibold text-black">Booking Work Log</h1>
          <p className="mt-1 text-sm text-black/60">
            {department ? `Work performed by ${department} team members` : 'Bookings your department has worked on'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-left">
              <tr>
                {['Date', 'PNR', 'Activity', 'Department', 'Person', 'Details'].map(label => (
                  <th key={label} className="whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-black">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-black/60">Loading work log...</td></tr>
              ) : entries.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-black/60">No booking activity found for your department.</td></tr>
              ) : entries.map((entry, index) => (
                <tr key={`${entry.booking_id}-${entry.happened_at}-${index}`} className="align-top hover:bg-gray-50">
                  <td className="whitespace-nowrap px-4 py-3 text-black">{entry.happened_at ? formatPacificDateTime(entry.happened_at) : '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-black">{entry.pnr || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-black">{entry.activity}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-black">{entry.department || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-black">{entry.person || '-'}</td>
                  <td className="min-w-64 px-4 py-3 text-black">{entry.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ---------- Pagination ---------- */}
        {!loading && total > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-5 py-3.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 shadow-sm">
            {/* Left: Showing X to Y of Z records */}
            <span className="font-medium">
              Showing{' '}
              <span className="font-semibold">
                {total === 0 ? 0 : (page - 1) * limit + 1}
              </span>{' '}
              to{' '}
              <span className="font-semibold">
                {Math.min(page * limit, total)}
              </span>{' '}
              of <span className="font-semibold">{total}</span> records
            </span>

            {/* Right: Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Previous Button */}
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                           hover:border-gray-300 hover:bg-gray-50 transition
                           disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1.5">
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      if (p !== page) setPage(p);
                    }}
                    className={`w-9 h-9 flex items-center justify-center rounded-lg font-medium transition ${
                      p === page
                        ? 'bg-[#4b6358] text-white shadow-sm'
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Next Button */}
              <button
                type="button"
                disabled={page === pageCount || pageCount === 0}
                onClick={() => setPage(prev => Math.min(pageCount, prev + 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                           hover:border-gray-300 hover:bg-gray-50 transition
                           disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
              >
                Next
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              {/* Rows Per Page Select */}
              <div className="flex items-center gap-2 ml-2">
                <label htmlFor="rowsPerPage" className="font-medium text-gray-900">
                  Rows:
                </label>
                <select
                  id="rowsPerPage"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-3 py-2 pr-8 border border-gray-300 rounded-lg bg-white text-gray-900 font-medium
                             focus:outline-none focus:border-[#4b6358] cursor-pointer"
                >
                  {[10, 25, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingWorkLogPage;