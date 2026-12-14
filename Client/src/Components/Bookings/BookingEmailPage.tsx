import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import BookingEmailComposer from './BookingEmailComposer';
import { useAuth } from '../../hooks/useAuth';
import { isAdminUser, loadRolePermission } from '../../utils/permissions';

const BookingEmailPage: React.FC = () => {
  const { id: routeId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const id = routeId || searchParams.get('bookingmaster_id') || '';
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const [canViewContacts, setCanViewContacts] = useState(isAdmin);
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const returnToBookings = () => navigate('/bookings/all');

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      setCanViewContacts(true);
      return () => { active = false; };
    }
    loadRolePermission(user).then(permission => {
      if (active) setCanViewContacts(Boolean(permission?.viewBookingContacts));
    }).catch(() => { if (active) setCanViewContacts(false); });
    return () => { active = false; };
  }, [user, isAdmin]);

  useEffect(() => {
    if (!id) {
      setBooking(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    bookingApi.getById(id).then((response) => {
      if (active && response.data.success) setBooking(response.data.data);
    }).catch(() => {
      if (active) setBooking(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <button type="button" onClick={returnToBookings} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
          <span aria-hidden="true">←</span> Back to All Bookings
        </button>
        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-sm text-gray-500">Loading booking…</div>
        ) : booking ? (
          <BookingEmailComposer booking={booking} canSend={canViewContacts} onClose={returnToBookings} />
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-sm text-gray-600">
            Booking not found. <button type="button" onClick={returnToBookings} className="font-medium text-blue-700 hover:underline">Return to All Bookings</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingEmailPage;
