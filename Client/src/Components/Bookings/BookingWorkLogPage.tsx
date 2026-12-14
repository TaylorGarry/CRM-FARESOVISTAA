import { formatPacificDateTime } from '../../utils/pacificTime';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingWorkLogEntry } from '../../services/bookingApi';

const BookingWorkLogPage: React.FC = () => {
  const [entries, setEntries] = useState<BookingWorkLogEntry[]>([]);
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    bookingApi.getBookingWorkLog()
      .then(response => {
        if (!active) return;
        setEntries(response.data.data);
        setDepartment(response.data.department || '');
      })
      .catch((error: any) => {
        if (active) toast.error(error?.response?.data?.message || 'Failed to load booking work log');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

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
      </div>
    </div>
  );
};

export default BookingWorkLogPage;
