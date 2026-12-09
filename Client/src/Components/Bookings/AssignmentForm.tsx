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
  roleId: string;
}

interface AssigneeOption { user_id: number; user_name: string; user_login: string; user_role: string }

const AssignmentForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  // Logged-in employee
  const { user, isLoading: authLoading } = useAuth();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [department, setDepartment] = useState('');
  const [assignee, setAssignee] = useState('');
  const [users, setUsers] = useState<AssigneeOption[]>([]);
  const [creator, setCreator] = useState<AssigneeOption | null>(null);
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
        const [bookingResponse, roles, activeUsers] = await Promise.all([
          bookingApi.getById(id),
          api.listRoles(),
          api.listActiveUsers(),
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
            roleId: String(role.role_id),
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
        setUsers(activeUsers);
        const bookingCreator = activeUsers.find((activeUser) =>
          [String(activeUser.user_id), activeUser.user_login, activeUser.user_name]
            .includes(String(bookingResponse.data.data?.add_by || '').trim())
        ) || null;
        setCreator(bookingCreator);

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

  const selectedDepartment = departments.find((item) => item.id === department);
  const isAgentDepartment = selectedDepartment?.name.trim().toLowerCase() === 'agent';
  const departmentUsers = isAgentDepartment
    ? (creator ? [creator] : [])
    : users.filter((item) => item.user_role === selectedDepartment?.roleId || item.user_role === selectedDepartment?.name);

  useEffect(() => {
    setAssignee(isAgentDepartment ? String(creator?.user_id || '') : '');
  }, [department, isAgentDepartment, creator]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id || !department || !bookingStatus) return;
    if (!assignee) { toast.error('Select a person to assign this booking to'); return; }

    try {
      setSaving(true);

      await bookingApi.createAssignment({
        booking_id: id,
        department,
        assign_to: assignee,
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
  if (!booking) return null;
  if (loading) {
  return (
    <div className="w-full p-4 sm:p-6">
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
        <div className="p-6 flex items-center gap-3 text-sm text-gray-500">
          <svg className="w-4 h-4 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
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

const inputCls =
  'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition';
const labelCls = 'flex flex-col gap-1.5 text-[12px] sm:text-[13px] font-medium text-gray-700';

return (
  <div className="w-full p-4 sm:p-6">
    {/* ---------- Page header ---------- */}
    <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6 mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </span>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-semibold text-gray-900 leading-tight">
              Assign Booking
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-[12px] sm:text-sm text-gray-600">
                PNR: <span className="font-mono font-medium text-gray-800">{booking.pnr || '-'}</span>
              </p>
              {booking.booking_status && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 px-2 py-0.5 text-[11px] font-medium text-[rgb(97,118,101)]">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[rgb(97,118,101)]" />
                  {booking.booking_status}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                     bg-white border border-gray-200 text-gray-700
                     hover:bg-gray-50 active:scale-[0.98] transition"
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
      className="bg-white border border-gray-200 rounded-lg overflow-hidden"
    >
      <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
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
            Assign To
            <select required value={assignee} onChange={(event) => setAssignee(event.target.value)} className={inputCls} disabled={isAgentDepartment}>
              <option value="">Select person</option>
              {departmentUsers.map((item) => <option key={item.user_id} value={item.user_id}>{item.user_name} ({item.user_login})</option>)}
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

        <section className="border-t border-gray-200 pt-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
            </span>
            <h2 className="text-[12px] sm:text-[13px] font-semibold text-gray-700 uppercase tracking-wide">
              Itineraries / Screenshots
            </h2>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white overflow-hidden focus-within:border-[rgb(97,118,101)] focus-within:ring-2 focus-within:ring-[rgb(97,118,101)]/15 transition">
            <RichTextEditor value={itineraryHtml} onChange={setItineraryHtml} />
          </div>
        </section>

        {/* ---------- Footer ---------- */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-gray-700
                       border border-gray-200 rounded-lg hover:bg-gray-50 active:scale-[0.98] transition"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !departments.length || !department || !assignee}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white
                       bg-[rgb(97,118,101)] rounded-lg
                       hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition
                       disabled:opacity-50 disabled:cursor-not-allowed"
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
