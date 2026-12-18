import { formatPacificDate } from '../../../utils/pacificTime';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import { assignBookingStatusApi, currencyApi, saleTypeApi } from '../../../services/masterApi';
import { type AssignBookingStatus, type Currency, type SaleType } from '../../../types/master';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  canChangeFares?: boolean;
  onSaved: (updated: BookingRecord) => void;
}

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-3 sm:p-4">
    <div className="flex items-center gap-2 mb-3">
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">{icon}</span>
      <h3 className="text-[12px] sm:text-[13px] font-semibold text-gray-700 uppercase tracking-wide">{title}</h3>
    </div>
    {children}
  </div>
);

const BookingInfoTab: React.FC<Props> = ({ booking, readOnly, canChangeFares = false, onSaved }) => {
  const [form, setForm] = useState({
    booking_status: booking.booking_status || '',
    reason_of_sale: booking.reason_of_sale || '',
    pnr: booking.pnr || '',
    gk_pnr: booking.gk_pnr || '',
    hk_pnr: booking.hk_pnr || '',
    airline_pnr: booking.airline_pnr || '',
    airline_name: booking.airline_name || '',

    currency: booking.currency || '',
    ticket_cost: String(booking.ticket_cost ?? 0),
    mco: String(booking.mco ?? 0),
    airline_fee: String(booking.airline_fee ?? 0),
    quoted_fare: String(booking.quoted_fare ?? 0),
    issuance_fee: String(booking.issuance_fee ?? 0),
    arc: booking.arc || '',
    net_mco: String(booking.net_mco ?? 0),
  });
  const [saleTypes, setSaleTypes] = useState<SaleType[]>([]);
  const [bookingStatuses, setBookingStatuses] = useState<AssignBookingStatus[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchMasterOptions = async () => {
      try {
        const [salesRes, statusesRes, currenciesRes] = await Promise.all([
          saleTypeApi.getAll({ page: 1, limit: 500 }),
          assignBookingStatusApi.getAll({ page: 1, limit: 500 }),
          currencyApi.getAll({ page: 1, limit: 500 }),
        ]);
        if (!active) return;
        if (salesRes.data.success) setSaleTypes(salesRes.data.data.filter((item) => item.seal_status === 'Enabled' && item.seal_type.trim()));
        if (statusesRes.data.success) setBookingStatuses(statusesRes.data.data.filter((item) => item.status === 'Enabled' && item.bookingstatusname.trim()));
        if (currenciesRes.data.success) setCurrencies(currenciesRes.data.data.filter((item) => item.currency_status === 'Enabled' && item.currency_name.trim()));
      } catch {
        if (active) toast.error('Failed to load booking master options');
      }
    };

    fetchMasterOptions();
    return () => { active = false; };
  }, []);

  const update = (key: keyof typeof form, value: string) =>
    setForm((p) => ({ ...p, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await bookingApi.updateBookingInfo(booking._id, {
        booking_status: form.booking_status,
        reason_of_sale: form.reason_of_sale,
        pnr: form.pnr,
        gk_pnr: form.gk_pnr,
        hk_pnr: form.hk_pnr,
        airline_pnr: form.airline_pnr,
        airline_name: form.airline_name,
        currency: form.currency,
        ticket_cost: Number(form.ticket_cost) || 0,
        mco: Number(form.mco) || 0,
        airline_fee: Number(form.airline_fee) || 0,
        quoted_fare: Number(form.quoted_fare) || 0,
        issuance_fee: Number(form.issuance_fee) || 0,
        arc: form.arc,
        net_mco: Number(form.net_mco) || 0,
      });
      if (res.data.success) {
        toast.success('Booking info updated');
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update booking info');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
  'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ' +
  'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed';

/* Row: stacks label above input on mobile, side-by-side from sm up */
const rowCls =
  'grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-3 mb-3';
const labelCls = 'text-[12px] sm:text-[13px] text-gray-600 font-medium';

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
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </span>
        <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Booking Info
        </h2>
      </div>

      <div className="border-t border-dashed border-gray-200 mb-5" />

      {/* Read-only metadata cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
          <p className="text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-0.5">
            Booking IP Address
          </p>
          <p className="text-[13px] font-medium text-gray-800 break-all">
            {booking.booking_ip || '-'}
          </p>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
          <p className="text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-0.5">
            Booking Date
          </p>
          <p className="text-[13px] font-medium text-gray-800">
            {booking.booking_date
              ? formatPacificDate(booking.booking_date)
              : booking.add_date
                ? formatPacificDate(booking.add_date)
                : '-'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* ---------------- LEFT COLUMN ---------------- */}
        <div className="space-y-4">
          <Section
            title="Status & Source"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          >
            {/* Booking Status — dropdown */}
            <div className={rowCls}>
              <span className={labelCls}>Booking Status :</span>
              <select
                value={form.booking_status}
                onChange={(e) => update('booking_status', e.target.value)}
                disabled={readOnly}
                className={inputCls}
              >
                {form.booking_status && !bookingStatuses.some((status) => status.bookingstatusname === form.booking_status) && (
                  <option value={form.booking_status}>{form.booking_status}</option>
                )}
                {bookingStatuses.map((status) => (
                  <option key={status._id} value={status.bookingstatusname}>{status.bookingstatusname}</option>
                ))}
              </select>
            </div>

            {/* Reason of Sale — dropdown */}
            <div className={`${rowCls} mb-0`}>
              <span className={labelCls}>Reason of Sale :</span>
              <select
                value={form.reason_of_sale}
                onChange={(e) => update('reason_of_sale', e.target.value)}
                disabled={readOnly}
                className={inputCls}
              >
                <option value="">Select reason</option>
                {form.reason_of_sale &&
                  !saleTypes.some((saleType) => saleType.seal_type === form.reason_of_sale) && (
                    <option value={form.reason_of_sale}>{form.reason_of_sale}</option>
                  )}
                {saleTypes.map((saleType) => (
                  <option key={saleType._id} value={saleType.seal_type}>{saleType.seal_type}</option>
                ))}
              </select>
            </div>
          </Section>

          <Section
            title="PNR & Airline"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            }
          >
            <div className={rowCls}>
              <span className={labelCls}>PNR :</span>
              <input
                type="text"
                value={form.pnr}
                onChange={(e) => update('pnr', e.target.value.toUpperCase())}
                disabled={readOnly}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>GK PNR :</span>
              <input
                type="text"
                value={form.gk_pnr}
                onChange={(e) => update('gk_pnr', e.target.value.toUpperCase())}
                disabled={readOnly}
                className={inputCls}
                placeholder="gk_pnr"
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>HK PNR :</span>
              <input
                type="text"
                value={form.hk_pnr}
                onChange={(e) => update('hk_pnr', e.target.value.toUpperCase())}
                disabled={readOnly}
                className={inputCls}
                placeholder="hk_pnr"
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>Airline PNR :</span>
              <input
                type="text"
                value={form.airline_pnr}
                onChange={(e) => update('airline_pnr', e.target.value.toUpperCase())}
                disabled={readOnly}
                className={inputCls}
              />
            </div>

            <div className={`${rowCls} mb-0`}>
              <span className={labelCls}>Airline Name :</span>
              <input
                type="text"
                value={form.airline_name}
                onChange={(e) => update('airline_name', e.target.value)}
                disabled={readOnly}
                className={inputCls}
                placeholder="Airline Code"
              />
            </div>
          </Section>
        </div>

        {/* ---------------- RIGHT COLUMN ---------------- */}
        <div>
          <Section
            title="Fare & Pricing"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          >
            <div className={rowCls}>
              <span className={labelCls}>Currency :</span>
              <select
                value={form.currency}
                onChange={(e) => update('currency', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              >
                {form.currency && !currencies.some((currency) => currency.currency_name === form.currency) && (
                  <option value={form.currency}>{form.currency}</option>
                )}
                {currencies.map((currency) => (
                  <option key={currency._id} value={currency.currency_name}>{currency.currency_name}</option>
                ))}
              </select>
            </div>

            <div className={rowCls}>
              <span className={labelCls}>Ticket Cost :</span>
              <input
                type="number"
                step="0.01"
                value={form.ticket_cost}
                onChange={(e) => update('ticket_cost', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>MCO :</span>
              <input
                type="number"
                step="0.01"
                value={form.mco}
                onChange={(e) => update('mco', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>Airline Fee :</span>
              <input
                type="number"
                step="0.01"
                value={form.airline_fee}
                onChange={(e) => update('airline_fee', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>Quoted Fare :</span>
              <input
                type="number"
                step="0.01"
                value={form.quoted_fare}
                onChange={(e) => update('quoted_fare', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>Issuance Fee :</span>
              <input
                type="number"
                step="0.01"
                value={form.issuance_fee}
                onChange={(e) => update('issuance_fee', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
              />
            </div>

            <div className={rowCls}>
              <span className={labelCls}>ARC :</span>
              <input
                type="text"
                value={form.arc}
                onChange={(e) => update('arc', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
                placeholder="arc"
              />
            </div>

            <div className={`${rowCls} mb-0`}>
              <span className={labelCls}>Net MCO :</span>
              <input
                type="number"
                step="0.01"
                value={form.net_mco}
                onChange={(e) => update('net_mco', e.target.value)}
                disabled={readOnly || !canChangeFares}
                className={inputCls}
                placeholder="net_mco"
              />
            </div>
          </Section>
        </div>
      </div>

      {/* Save */}
      {!readOnly && (
        <div className="mt-8 flex justify-center sm:justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-[rgb(97,118,101)] text-white text-sm font-medium
                       rounded-lg hover:bg-[rgb(80,100,85)]
                       active:scale-[0.98] transition
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            {saving ? 'Saving...' : 'Update Booking Info'}
          </button>
        </div>
      )}
    </div>
  </div>
);
};

export default BookingInfoTab;
