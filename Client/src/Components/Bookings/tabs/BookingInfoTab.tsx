import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import { saleTypeApi } from '../../../services/masterApi';
import { type SaleType } from '../../../types/master';
import { BOOKING_STATUSES, CURRENCIES } from '../../../constants/bookingConstants';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  onSaved: (updated: BookingRecord) => void;
}

const BookingInfoTab: React.FC<Props> = ({ booking, readOnly, onSaved }) => {
  const [form, setForm] = useState({
    booking_status: booking.booking_status || 'New Booking',
    reason_of_sale: booking.reason_of_sale || '',
    pnr: booking.pnr || '',
    gk_pnr: booking.gk_pnr || '',
    hk_pnr: booking.hk_pnr || '',
    airline_pnr: booking.airline_pnr || '',
    airline_name: booking.airline_name || '',

    currency: booking.currency || 'USD',
    ticket_cost: String(booking.ticket_cost ?? 0),
    mco: String(booking.mco ?? 0),
    quoted_fare: String(booking.quoted_fare ?? 0),
    issuance_fee: String(booking.issuance_fee ?? 0),
    arc: booking.arc || '',
    net_mco: String(booking.net_mco ?? 0),
  });
  const [saleTypes, setSaleTypes] = useState<SaleType[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchSaleTypes = async () => {
      try {
        const res = await saleTypeApi.getAll();
        if (active && res.data.success) {
          setSaleTypes(
            res.data.data.filter(
              (saleType) =>
                saleType.seal_status === 'Enabled' && saleType.seal_type.trim()
            )
          );
        }
      } catch {
        if (active) toast.error('Failed to load sale types');
      }
    };

    fetchSaleTypes();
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
        currency: form.currency as 'USD' | 'CAD',
        ticket_cost: Number(form.ticket_cost) || 0,
        mco: Number(form.mco) || 0,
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
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors ' +
    'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';

  /* Row: stacks label above input on mobile, side-by-side from sm up */
  const rowCls =
    'grid grid-cols-1 sm:grid-cols-[150px_1fr] items-center gap-1.5 sm:gap-3 mb-3';
  const labelCls = 'text-[12px] sm:text-[13px] text-slate-600 font-medium';

  /* Section wrapper */
  const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({
    icon,
    title,
    children,
  }) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
          {icon}
        </span>
        <h3 className="text-[12px] sm:text-[13px] font-bold text-slate-700 uppercase tracking-wide">
          {title}
        </h3>
      </div>
      {children}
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
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            Booking Info
          </h2>
        </div>

        <div className="border-t border-dashed border-slate-300 mb-5" />

        {/* Read-only metadata cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
              Booking IP Address
            </p>
            <p className="text-[13px] font-semibold text-slate-800 break-all">
              {booking.booking_ip || '-'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
              Booking Date
            </p>
            <p className="text-[13px] font-semibold text-slate-800">
              {booking.booking_date
                ? new Date(booking.booking_date).toLocaleDateString()
                : booking.add_date
                  ? new Date(booking.add_date).toLocaleDateString()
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
                  {BOOKING_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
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
                  disabled={readOnly}
                  className={inputCls}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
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
                  disabled={readOnly}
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
                  disabled={readOnly}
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
                  disabled={readOnly}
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
                  disabled={readOnly}
                  className={inputCls}
                />
              </div>

              <div className={rowCls}>
                <span className={labelCls}>ARC :</span>
                <input
                  type="text"
                  value={form.arc}
                  onChange={(e) => update('arc', e.target.value)}
                  disabled={readOnly}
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
                  disabled={readOnly}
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
                         bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                         rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                         active:scale-[0.98] transition-all
                         disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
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