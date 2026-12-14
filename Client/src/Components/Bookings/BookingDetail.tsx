import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  bookingApi,
  type BookingRecord,
  type BookingHistoryRecord,
  type BookingAssignmentRecord,
} from '../../services/bookingApi';
import { useBookingLock } from "./BookingLockContext";
import { useAuth } from '../../hooks/useAuth';
import { isAdminUser, loadRolePermission } from '../../utils/permissions';

/* Tabs */
import UserSearchTab from "./tabs/UserSearchTab";
import BookingInfoTab from "./tabs/BookingInfoTab";
import ItineraryTab from "./tabs/ItineraryTab";
import ContactInfoTab from "./tabs/ContactInfoTab";
import PassengerInfoTab from "./tabs/PassengerInfoTab";
import PaymentInfoTab from "./tabs/PaymentInfoTab";
import AddRemarksTab from "./tabs/AddRemarksTab";
import StatusHistoryTab from "./tabs/StatusHistoryTab";
import AssignmentHistoryTab from "./tabs/AssignmentHistoryTab";
import CcaSummaryTab from "./tabs/CcaSummaryTab";

/* ------------------------------------------------------------------ */
/* Tab definitions                                                     */
/* ------------------------------------------------------------------ */

type TabKey =
  | 'user-search'
  | 'booking-info'
  | 'itinerary'
  | 'contact-info'
  | 'passenger-info'
  | 'payment-info'
  | 'add-remarks'
  | 'status-history'
  | 'assignment-history'
  | 'cca';

interface TabDef {
  key: TabKey;
  label: string;
}

const TABS: TabDef[] = [
  { key: 'user-search',         label: 'USER SEARCH' },
  { key: 'booking-info',        label: 'BOOKING INFO' },
  { key: 'itinerary',           label: 'ITINERARY' },
  { key: 'contact-info',        label: 'CONTACT INFO' },
  { key: 'passenger-info',      label: 'PASSENGER INFO' },
  { key: 'payment-info',        label: 'PAYMENT INFO' },
  { key: 'add-remarks',         label: 'ADD REMARKS' },
  { key: 'status-history',      label: 'REMARKS & STATUS HISTORY' },
  { key: 'assignment-history',  label: 'ASSIGNMENT HISTORY' },
  { key: 'cca',                label: 'CCA' },
];

const displayLockHolder = (value?: string) => {
  const name = String(value || '').trim();
  return name && name.toLowerCase() !== 'unknown' ? name : 'another user';
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const BookingDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const [canChangeFares, setCanChangeFares] = useState(false);
  const [canViewBookingContacts, setCanViewBookingContacts] = useState(isAdmin);
  const [cardAccessNow, setCardAccessNow] = useState(Date.now());

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      setCanChangeFares(true);
      setCanViewBookingContacts(true);
      return () => { active = false; };
    }
    loadRolePermission(user).then(permission => {
      if (active) {
        setCanChangeFares(Boolean(permission?.changeBookingFares));
        setCanViewBookingContacts(Boolean(permission?.viewBookingContacts));
      }
    }).catch(() => {
      if (active) {
        setCanChangeFares(false);
        setCanViewBookingContacts(false);
      }
    });
    return () => { active = false; };
  }, [user, isAdmin]);

  const { setLock, clearLock, refresh: refreshLock } = useBookingLock();

  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [history, setHistory] = useState<BookingHistoryRecord[]>([]);
  const [assignments, setAssignments] = useState<BookingAssignmentRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('user-search');

  /**
   * Three modes:
   *  - 'edit'      → user holds the lock, can edit everything
   *  - 'readonly'  → locked by someone else OR lock couldn't be acquired
   *  - 'loading'   → still figuring out
   */
  const [mode, setMode] = useState<'loading' | 'edit' | 'readonly'>('loading');
  const [lockedByName, setLockedByName] = useState<string>('');

  useEffect(() => {
    if (!booking?.cardAccessExpiresAt || isAdmin) return;
    const expiry = new Date(booking.cardAccessExpiresAt).getTime();
    const timer = window.setTimeout(() => {
      setBooking(current => current ? { ...current, card_number: '', cvv: '', card_holder_name: '', card_type: '', card_expiry_month: '', card_expiry_year: '' } : current);
      setCardAccessNow(Date.now());
    }, Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [booking?.cardAccessExpiresAt, isAdmin]);

  useEffect(() => {
    if (!id || !booking?.cardAccessExpiresAt || isAdmin) return;
    const refreshCardAuthorization = async () => {
      try {
        const response = await bookingApi.getById(id);
        const latest = response.data.data;
        setBooking(current => current ? {
          ...current,
          card_number: latest.card_number || '',
          cvv: latest.cvv || '',
          card_holder_name: latest.card_holder_name || '',
          card_type: latest.card_type || '',
          card_expiry_month: latest.card_expiry_month || '',
          card_expiry_year: latest.card_expiry_year || '',
          cardAccessExpiresAt: latest.cardAccessExpiresAt || null,
        } : current);
        if (!latest.cardAccessExpiresAt) setCardAccessNow(Date.now());
      } catch { /* Keep the current view if a transient refresh fails. */ }
    };
    const timer = window.setInterval(refreshCardAuthorization, 3000);
    return () => window.clearInterval(timer);
  }, [id, booking?.cardAccessExpiresAt, isAdmin]);

  /* --------------------------------------------------------------- */
  /* Fetch booking + history + acquire lock                          */
  /* --------------------------------------------------------------- */
  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const init = async () => {
      setLoading(true);
      try {
        // 1. Fetch the booking
        const res = await bookingApi.getById(id);
        if (!res.data.success || !res.data.data) {
          toast.error('Booking not found');
          navigate('/bookings/all');
          return;
        }
        if (cancelled) return;
        const b = res.data.data;
        setBooking(b);

        // Admins can edit without taking the agent's exclusive booking lock.
        if (isAdminUser(user)) {
          setMode('edit');
          setLockedByName('');
        } else {

        // 2. Try to acquire (or detect) the lock
        const lockRes = await bookingApi.lock(id);
        if (cancelled) return;

        if (lockRes.data.success && lockRes.data.locked) {
          // We own the lock
          setMode('edit');
          setLock({
            booking_id: String(b._id),
            pnr: b.pnr,
            locked_at: lockRes.data.locked_at || new Date().toISOString(),
            session_id: lockRes.data.session_id || '',
          });
        } else if (lockRes.data.success && !lockRes.data.locked) {
          // Held by someone else
          setMode('readonly');
          setLockedByName(
            displayLockHolder(
              lockRes.data.locked_by_name || lockRes.data.locked_by_login
            )
          );
        } else {
          // Fallback (shouldn't normally happen)
          setMode('readonly');
        }
        }

        // 3. Load history + assignments
        const [histRes, assignRes] = await Promise.all([
          bookingApi.getHistory(id).catch(() => null),
          bookingApi.getAssignments(id).catch(() => null),
        ]);
        if (cancelled) return;
        if (histRes?.data?.success) setHistory(histRes.data.data || []);
        if (assignRes?.data?.success) setAssignments(assignRes.data.data || []);
      } catch (err: any) {
        if (cancelled) return;
        const code = err?.response?.data?.code;
        if (code === 'OTHER_LOCK_ACTIVE') {
          const otherPnr = err?.response?.data?.other_lock?.pnr;
          toast.error(
            `You already have an open booking (${otherPnr || ''}). Add a remark to release it first.`,
            { duration: 5000 }
          );
          const otherId = err?.response?.data?.other_lock?.booking_id;
          if (otherId) {
            navigate(`/bookings/view/${otherId}`, { replace: true });
            return;
          }
          navigate('/bookings/all', { replace: true });
          return;
        }
        toast.error('Failed to load booking');
        navigate('/bookings/all');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user]);

  /* --------------------------------------------------------------- */
  /* If user holds the lock on this booking, default to Add Remarks  */
  /* --------------------------------------------------------------- */
  useEffect(() => {
    if (mode === 'edit') {
      setActiveTab('add-remarks');
    } else if (mode === 'readonly') {
      setActiveTab('user-search');
    }
  }, [mode]);

  /* --------------------------------------------------------------- */
  /* Callbacks passed to tabs                                        */
  /* --------------------------------------------------------------- */

  const onBookingUpdated = (updated: BookingRecord) => {
    setBooking(updated);
  };

  const refreshHistory = async () => {
    if (!id) return;
    try {
      const res = await bookingApi.getHistory(id);
      if (res.data.success) setHistory(res.data.data || []);
    } catch {
      /* silent */
    }
  };

  const handleRemarkSaved = async () => {
    clearLock();
    setMode('readonly');
    setLockedByName('');
    await refreshHistory();
    await refreshLock();
    toast.success('Remark added. You can now navigate freely.');
    navigate('/bookings/all', { replace: true });
  };

  /* --------------------------------------------------------------- */
  /* Guard: no id                                                     */
  /* --------------------------------------------------------------- */
  if (!id) {
    navigate('/bookings/all', { replace: true });
    return null;
  }

  if (!booking) return null;

if (loading) {
  return (
    <div className="-m-4 lg:-m-8 bg-gray-50 min-h-full pt-11">
      <div className="p-4 sm:p-6">
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-sm text-black">
            <svg className="w-8 h-8 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading booking...
          </div>
        </div>
      </div>
    </div>
  );
}

const ccaStyles =
  booking.cca_status === 'DONE'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : booking.cca_status === 'SENT'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-gray-200 bg-gray-50 text-black';

return (
  <div className="-m-4 lg:-m-8 bg-gray-50 min-h-full pt-11">
    {/* ---------- Read-only banner ---------- */}
    {mode === 'readonly' && lockedByName && (
      <div className="border-b border-amber-200 bg-amber-50">
        <div className="px-4 sm:px-6 py-2.5 flex items-start sm:items-center gap-2 text-[12px] sm:text-[13px] text-black">
          <svg className="w-4 h-4 mt-0.5 sm:mt-0 shrink-0 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <span className="min-w-0">
            This booking is being edited by <strong className="font-semibold">{lockedByName}</strong>. You can
            view but not save changes.
          </span>
        </div>
      </div>
    )}

    {/* ---------- Hero / page header ---------- */}
    <div className="p-4 sm:p-6 pb-0">
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight">Booking Detail</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-[12px] sm:text-sm text-black">
                  PNR: <span className="font-mono font-semibold text-black">{booking.pnr || '-'}</span>
                </p>
                {booking.booking_status && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 px-2 py-0.5 text-[11px] font-medium text-black">
                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                      mode === 'edit' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`} />
                    {booking.booking_status}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium text-black ${
              mode === 'edit'
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}>
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                mode === 'edit' ? 'bg-emerald-500' : 'bg-amber-500'
              }`} />
              {mode === 'edit' ? 'Editing' : 'Read-only'}
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* ---------- CCA status strip ---------- */}
    <div className="px-4 sm:px-6 pt-4">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-4 py-2.5">
        <span className="inline-flex items-center gap-2 text-[12px] sm:text-sm font-medium text-black min-w-0">
          <svg className="w-4 h-4 text-[rgb(97,118,101)] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span className="truncate">Credit Card Authorization</span>
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${ccaStyles}`}>
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${
            booking.cca_status === 'DONE'
              ? 'bg-emerald-500'
              : booking.cca_status === 'SENT'
                ? 'bg-amber-500'
                : 'bg-gray-400'
          }`} />
          {booking.cca_status || 'NOT SENT'}
        </span>
      </div>
    </div>

    {/* ---------- Tab bar ---------- */}
    <div className="mt-4 bg-white border-y border-gray-200 relative">
      <div className="flex items-stretch overflow-x-auto overflow-y-hidden scrollbar-thin">
        {TABS.map((t) => {
          const isActive = activeTab === t.key;
          const isRemarks = t.key === 'add-remarks';
          const accent = isRemarks && mode === 'edit' ? 'text-amber-600' : '';
          const underlineColor =
            isRemarks && mode === 'edit' ? 'bg-amber-400' : 'bg-[rgb(97,118,101)]';

          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`
                relative flex-shrink-0 px-4 sm:px-5 py-2.5 text-[12px] font-semibold tracking-wide whitespace-nowrap
                transition-colors
                ${isActive ? 'text-black' : 'text-black/60 hover:text-black hover:bg-gray-50'}
                ${accent}
              `}
            >
              {t.label}
              {isActive && (
                <span className={`absolute left-3 right-3 -bottom-px h-0.5 rounded-full ${underlineColor}`} />
              )}
            </button>
          );
        })}
      </div>
      {/* fade edges to hint at horizontal scroll on mobile */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-transparent" />
    </div>

    {/* ---------- Tab content ---------- */}
    <div className="p-4 sm:p-6">
      {activeTab === 'user-search' && (
        <UserSearchTab
          booking={booking}
          readOnly={mode === 'readonly'}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'booking-info' && (
        <BookingInfoTab
          booking={booking}
          readOnly={mode === 'readonly'}
          canChangeFares={canChangeFares}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'itinerary' && (
        <ItineraryTab
          booking={booking}
          readOnly={mode === 'readonly'}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'contact-info' && (
        <ContactInfoTab
          booking={booking}
          readOnly={mode === 'readonly'}
          canViewContacts={canViewBookingContacts}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'passenger-info' && (
        <PassengerInfoTab
          booking={booking}
          readOnly={mode === 'readonly'}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'payment-info' && (
        <PaymentInfoTab
          booking={booking}
          readOnly={mode === 'readonly'}
          isAdmin={isAdmin}
          canViewSavedCard={Boolean(booking.cardAccessExpiresAt && new Date(booking.cardAccessExpiresAt).getTime() > cardAccessNow && booking.card_number)}
          onSaved={onBookingUpdated}
        />
      )}

      {activeTab === 'add-remarks' && (
        <AddRemarksTab
          booking={booking}
          readOnly={mode === 'readonly'}
          isLockHolder={mode === 'edit'}
          onSaved={handleRemarkSaved}
        />
      )}

      {activeTab === 'status-history' && (
        <StatusHistoryTab history={history} />
      )}

      {activeTab === 'assignment-history' && (
        <AssignmentHistoryTab assignments={assignments} />
      )}

      {activeTab === 'cca' && id && <CcaSummaryTab bookingId={id} />}
    </div>
  </div>
);
};

export default BookingDetail;
