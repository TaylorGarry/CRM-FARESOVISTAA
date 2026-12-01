import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { api } from '../../services/api';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import { BOOKING_STATUSES } from '../../constants/bookingConstants';
import RichTextEditor from './RichTextEditor';
import { useAuth } from '../../hooks/useAuth';

interface DepartmentOption {
  id: string;
  name: string;
}

const AssignmentForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  // Logged-in employee
  const { user, isLoading: authLoading } = useAuth();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [department, setDepartment] = useState('');
  const [bookingStatus, setBookingStatus] = useState('New Booking');
  const [remarks, setRemarks] = useState('');
  const [itineraryHtml, setItineraryHtml] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id || authLoading) return;

    const load = async () => {
      setLoading(true);

      try {
        const [bookingResponse, roles] = await Promise.all([
          bookingApi.getById(id),
          api.listRoles(),
        ]);

        if (!bookingResponse.data.success || !bookingResponse.data.data) {
          toast.error('Booking not found');
          navigate('/bookings/all');
          return;
        }

        // Keep only active departments.
        const activeRoles = roles.filter(
          (role) =>
            role.status === 'Enabled' &&
            role.delete_status !== 'True'
        );

        // Preserve existing MongoDB _id dropdown values.
        const departmentOptions = activeRoles
          .map((role) => ({
            id: role._id || String(role.role_id),
            name: role.role_name?.trim() || String(role.role_id),
          }))
          .filter(
            (option, index, options) =>
              options.findIndex((item) => item.id === option.id) === index
          )
          .sort((a, b) => a.name.localeCompare(b.name));

        // Find the logged-in employee's role using role_id.
        const userRoleId = String(user?.user_role ?? '').trim();

        const matchingRole = activeRoles.find(
          (role) => String(role.role_id) === userRoleId
        );

        console.log('Logged-in user:', user?.user_name);
        console.log('User role ID:', userRoleId);
        console.log('Matching role:', matchingRole);

        setBooking(bookingResponse.data.data);
        setDepartments(departmentOptions);

        // Use the same value as the dropdown option.
        setDepartment(
          matchingRole ? matchingRole._id || String(matchingRole.role_id) : ''
        );

        setItineraryHtml(bookingResponse.data.data.itinerary_html || '');
      } catch (error) {
        console.error(error);
        toast.error('Failed to load assignment form');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, navigate, authLoading, user?.user_role]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id || !department || !bookingStatus) return;

    try {
      setSaving(true);

      await bookingApi.createAssignment({
        booking_id: id,
        department,
        booking_status: bookingStatus,
        remarks,
        itinerary_html: itineraryHtml,
      });

      toast.success('Booking assigned successfully');

      navigate('/bookings/assignments');
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Failed to assign booking'
      );
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Loading state ---------- */
  if (loading) {
    return (
      <div className="w-full p-4 sm:p-6">
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
          <div className="p-6 flex items-center gap-3 text-sm text-slate-500">
            <svg className="w-4 h-4 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading...
          </div>
        </div>
      </div>
    );
  }

  if (!booking) return null;

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors';
  const labelCls = 'flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700';

  return (
    <div className="w-full p-4 sm:p-6">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-6 mb-5 shadow-md">
        {/* decorative circles */}
        <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute right-10 top-16 w-24 h-24 rounded-full bg-white/10" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold leading-tight">
                Assign Booking
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-[12px] sm:text-sm text-white/80">
                  PNR: <span className="font-mono font-semibold text-white">{booking.pnr || '-'}</span>
                </p>
                {booking.booking_status && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-2 py-0.5 text-[11px] font-semibold">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
                    {booking.booking_status}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                       bg-white/15 border border-white/25 text-white
                       hover:bg-white/25 active:scale-[0.98] transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
        </div>
      </div>

      {/* ---------- Form card ---------- */}
      <form
        onSubmit={handleSubmit}
        className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm"
      >
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

        <div className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <label className={labelCls}>
              Department
              <select
                required
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                className={inputCls}
              >
                <option value="">Select department</option>
                {departments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelCls}>
              Booking Status
              <select
                required
                value={bookingStatus}
                onChange={(event) => setBookingStatus(event.target.value)}
                className={inputCls}
              >
                {BOOKING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className={labelCls}>
            Remark
            <textarea
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              rows={5}
              placeholder="Add a remark"
              className={`${inputCls} resize-y`}
            />
          </label>

          <section className="border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                Itineraries / Screenshots
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 transition">
              <RichTextEditor value={itineraryHtml} onChange={setItineraryHtml} />
            </div>
          </section>

          {/* ---------- Footer ---------- */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-slate-700
                         border border-slate-300 rounded-lg hover:bg-slate-50 active:scale-[0.98] transition-all"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || !departments.length || !department}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white
                         bg-gradient-to-r from-sky-600 to-blue-600 rounded-lg shadow-sm
                         hover:from-sky-700 hover:to-blue-700 hover:shadow-md active:scale-[0.98] transition-all
                         disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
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
                  Save Assignment
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AssignmentForm;