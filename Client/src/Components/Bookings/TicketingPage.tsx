import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../services/bookingApi';
import { assignBookingStatusApi, merchantApi } from '../../services/masterApi';
import type { AssignBookingStatus, Merchant } from '../../types/master';
import { useAuth } from '../../hooks/useAuth';
import { loadRolePermission } from '../../utils/permissions';
import DateTimeInput from '../../utils/DateTimeInput';

interface TicketingFormState {
  doi_doc: string;
  airline_name: string;
  merchant: string;
  charged_on: 'Total Amount' | 'Total Charged';
  booking_status: string;
  ticket_cost: string;
  mco: string;
  issuance_fee: string;
  company_card: string;
  transaction_id: string;
  charged_time: string;
  decline_time: string;
  ticketing_pax_count: string;
  charged_merchant: string;
  no_of_attempts: string;
  remarks: string;
}

const localDateTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
};

const dateValue = (value?: string | null) => value ? value.slice(0, 10) : '';

const Field: React.FC<{
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
  disabled?: boolean;
  options?: Array<{ value: string; label: string }>;
  step?: string;
}> = ({ label, value, onChange, placeholder, type = 'text', readOnly = false, disabled = false, options, step }) => {
  const className = `w-full h-10 px-3 text-sm border border-gray-200 rounded-md text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ${readOnly || disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`;
  return (
    <label className="block min-w-0">
      <span className="block text-[12px] font-medium text-black mb-1">{label}</span>
      {type === 'datetime-local' ? (
        <DateTimeInput value={value} onChange={(nextValue) => onChange?.(nextValue)} disabled={readOnly || disabled} />
      ) : options ? (
        <select className={className} value={value} disabled={readOnly || disabled} onChange={(event) => onChange?.(event.target.value)}>
          <option value="">Select {label}</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <input
          className={className}
          type={type}
          value={value}
          readOnly={readOnly}
          disabled={disabled}
          placeholder={placeholder}
          step={step}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
    </label>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-6">
    <h2 className="bg-blue-200 text-slate-800 font-bold text-sm px-3 py-2 mb-4 uppercase">{title}</h2>
    {children}
  </section>
);

const TicketingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [canChangeFares, setCanChangeFares] = useState(false);

  useEffect(() => {
    let active = true;
    loadRolePermission(user).then(permission => {
      if (active) setCanChangeFares(Boolean(permission?.changeBookingFares));
    }).catch(() => { if (active) setCanChangeFares(false); });
    return () => { active = false; };
  }, [user]);
  const navigate = useNavigate();
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [form, setForm] = useState<TicketingFormState | null>(null);
  const [statuses, setStatuses] = useState<AssignBookingStatus[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [bookingResponse, statusResponse, merchantResponse] = await Promise.all([
          bookingApi.getById(id || ''),
          assignBookingStatusApi.getAll(),
          merchantApi.getAll(),
        ]);
        if (!active) return;
        const record = bookingResponse.data.data;
        if (!bookingResponse.data.success || !record) throw new Error('Booking not found');
        const activeStatuses = statusResponse.data.success
          ? statusResponse.data.data.filter((status) => status.status === 'Enabled' && status.bookingstatusname.trim())
          : [];
        const activeMerchants = merchantResponse.data.success
          ? merchantResponse.data.data.filter((merchant) => merchant.merchant_status === 'Enabled' && merchant.merchant_name.trim())
          : [];
        setBooking(record);
        setStatuses(activeStatuses);
        setMerchants(activeMerchants);
        setForm({
          doi_doc: dateValue(record.doi_doc),
          airline_name: record.airline_name || '',
          merchant: record.merchant || '',
          charged_on: record.charged_on || 'Total Amount',
          booking_status: record.booking_status || '',
          ticket_cost: String(record.ticket_cost ?? 0),
          mco: String(record.mco ?? 0),
          issuance_fee: String(record.issuance_fee ?? 0),
          company_card: record.company_card || '',
          transaction_id: record.transaction_id || '',
          charged_time: localDateTime(record.charged_time),
          decline_time: localDateTime(record.decline_time),
          ticketing_pax_count: String(record.ticketing_pax_count || record.pax?.length || 0),
          charged_merchant: record.charged_merchant || '',
          no_of_attempts: String(record.no_of_attempts ?? 0),
          remarks: record.remarks || '',
        });
      } catch (error: any) {
        if (active) {
          toast.error(error?.response?.data?.message || error.message || 'Failed to load ticketing details');
          navigate('/bookings/all');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id, navigate]);

  const update = (key: keyof TicketingFormState, value: string) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  const getMerchantRate = (merchantName: string) => {
    const configured = merchants.find((merchant) => merchant.merchant_name === merchantName);
    if (configured) return configured.charge_percentage;
    return merchantName && merchantName === booking?.merchant
      ? booking.merchant_charge_percentage ?? 0
      : 0;
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !form) return;
    setSaving(true);
    try {
      const mco = Number(form.mco) || 0;
      const merchantPercentage = getMerchantRate(form.merchant);
      const totalAmount = booking?.quoted_fare || booking?.total_amount || 0;
      const chargedBase = form.charged_on === 'Total Charged' ? mco : Number(totalAmount);
      const arc = form.merchant ? chargedBase * merchantPercentage / 100 : Number(booking?.arc) || 0;
      const result = await bookingApi.updateTicketingInfo(id, {
        doi_doc: form.doi_doc,
        airline_name: form.airline_name,
        merchant: form.merchant,
        merchant_charge_percentage: merchantPercentage,
        charged_on: form.charged_on,
        booking_status: form.booking_status,
        ticket_cost: Number(form.ticket_cost) || 0,
        mco,
        issuance_fee: Number(form.issuance_fee) || 0,
        company_card: form.company_card,
        transaction_id: form.transaction_id,
        charged_time: form.charged_time,
        decline_time: form.decline_time,
        ticketing_pax_count: Number(form.ticketing_pax_count) || 0,
        charged_merchant: form.charged_merchant,
        no_of_attempts: Number(form.no_of_attempts) || 0,
        net_mco: mco - arc,
        arc: arc.toFixed(2),
        remarks: form.remarks,
      });
      if (result.data.success) {
        toast.success('Ticketing details saved');
        navigate('/bookings/all');
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to save ticketing details');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !booking || !form) {
    return <div className="p-6 text-sm text-slate-500">Loading ticketing details…</div>;
  }

  const statusOptions = [
    ...(form.booking_status && !statuses.some((status) => status.bookingstatusname === form.booking_status)
      ? [{ value: form.booking_status, label: form.booking_status }]
      : []),
    ...statuses.map((status) => ({ value: status.bookingstatusname, label: status.bookingstatusname })),
  ];
  const amountQuoted = booking.quoted_fare || booking.total_amount || 0;
  const merchantPercentage = getMerchantRate(form.merchant);
  const chargedBase = form.charged_on === 'Total Charged' ? (Number(form.mco) || 0) : Number(amountQuoted);
  const calculatedArc = form.merchant ? chargedBase * merchantPercentage / 100 : Number(booking.arc) || 0;
  const netMco = (Number(form.mco) || 0) - calculatedArc;
  const paxCount = form.ticketing_pax_count;
  const merchantOptions = [
    ...(form.merchant && !merchants.some((merchant) => merchant.merchant_name === form.merchant)
      ? [{ value: form.merchant, label: `${form.merchant} (inactive)` }]
      : []),
    ...merchants.map((merchant) => ({
      value: merchant.merchant_name,
      label: `${merchant.merchant_name} (${merchant.charge_percentage}%)`,
    })),
  ];
  const set = (key: keyof TicketingFormState) => (value: string) => update(key, value);
  const readonlyField = (label: string, value: string) => <Field label={label} value={value} readOnly />;

  return (
  <div className="max-w-6xl mx-auto p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3 mb-6">
      <div>
        <h1 className="text-xl font-semibold text-black">Ticketing</h1>
        <p className="text-sm text-black/60 mt-1">PNR {booking.pnr} · {booking.customer_name}</p>
      </div>
      <button
        type="button"
        onClick={() => navigate('/bookings/all')}
        className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 text-black hover:bg-gray-50 transition"
      >
        Back to All Bookings
      </button>
    </div>

    <form onSubmit={save} className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6">
      <Section title="Booking Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {readonlyField('Booking Date', booking.booking_date ? new Date(booking.booking_date).toLocaleString() : booking.add_date ? new Date(booking.add_date).toLocaleString() : '-')}
          {readonlyField('Agent', booking.add_by || '-')}
          {readonlyField('GK PNR', booking.gk_pnr || '')}
          {readonlyField('Airline PNR', booking.airline_pnr || '')}
          <Field label="Doi/Doc" type="date" value={form.doi_doc} onChange={set('doi_doc')} />
          {readonlyField('Date of Travel', booking.departure_date ? new Date(booking.departure_date).toLocaleDateString() : '-')}
        </div>
      </Section>

      <Section title="PAX Information">
        <div className="space-y-4">
          {(booking.pax || []).map((pax, index) => (
            <div key={`${pax.first_name}-${index}`} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {readonlyField('Pax Type', pax.type || '-')}
              {readonlyField('First Name', pax.first_name || '-')}
              {readonlyField('Middle Name', pax.middle_name || '')}
              {readonlyField('Last Name', pax.last_name || '-')}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          {readonlyField('HK PNR', booking.hk_pnr || '')}
          <Field label="Airline" value={form.airline_name} onChange={set('airline_name')} placeholder="Enter Airline Code" />
          <div>
            <Field label="Merchant" value={form.merchant} onChange={set('merchant')} options={merchantOptions} />
            {form.merchant && <p className="mt-1 text-[11px] text-black/60">Charge rate: {merchantPercentage}%</p>}
          </div>
          <Field label="Booking status" value={form.booking_status} onChange={set('booking_status')} options={statusOptions} />
        </div>
      </Section>

      <Section title="Fare Information">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Ticket Amount" type="number" step="0.01" value={form.ticket_cost} onChange={set('ticket_cost')} disabled={!canChangeFares} />
          <Field label="MCO" type="number" step="0.01" value={form.mco} onChange={set('mco')} disabled={!canChangeFares} />
          {readonlyField('Total Amount/Quoted', Number(amountQuoted).toFixed(2))}
          <Field label="Charged on" value={form.charged_on} onChange={(value) => update('charged_on', value as TicketingFormState['charged_on'])} disabled={!canChangeFares} options={[
            { value: 'Total Amount', label: 'Total Amount' },
            { value: 'Total Charged', label: 'Total Charged' },
          ]} />
          {readonlyField('ARC', calculatedArc.toFixed(2))}
          <Field label="No of Pax" type="number" step="1" value={paxCount} onChange={set('ticketing_pax_count')} />
          <Field label="Issuance cost" type="number" step="0.01" value={form.issuance_fee} onChange={set('issuance_fee')} disabled={!canChangeFares} />
          <Field label="Company Card" value={form.company_card} onChange={set('company_card')} placeholder="Enter company card" />
          {readonlyField('Net MCO', netMco.toFixed(2))}
          <Field label="Transaction ID" value={form.transaction_id} onChange={set('transaction_id')} placeholder="Enter transaction ID" />
          <Field label="Charged Time" type="datetime-local" value={form.charged_time} onChange={set('charged_time')} />
          <Field label="Decline Time" type="datetime-local" value={form.decline_time} onChange={set('decline_time')} />
          <Field label="Reason of sale" value={booking.reason_of_sale || ''} readOnly />
          <Field label="Charged Merchant" value={form.charged_merchant} onChange={set('charged_merchant')} placeholder="Enter charged merchant" />
          <Field label="No of Attempts" type="number" step="1" value={form.no_of_attempts} onChange={set('no_of_attempts')} />
          <label className="block min-w-0 sm:col-span-2">
            <span className="block text-[12px] font-medium text-black mb-1">Remarks</span>
            <textarea
              className="w-full min-h-28 px-3 py-2 text-sm border border-gray-200 rounded-md text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition"
              value={form.remarks}
              onChange={(event) => update('remarks', event.target.value)}
              placeholder="Remarks"
            />
          </label>
        </div>
      </Section>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('/bookings/all')}
          className="px-5 py-2.5 text-sm font-medium rounded-lg border border-gray-200 text-black hover:bg-gray-50 transition"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[rgb(97,118,101)] text-white hover:bg-[rgb(80,100,85)] disabled:opacity-60 transition"
        >
          {saving ? 'Saving…' : 'Submit'}
        </button>
      </div>
    </form>
  </div>
);
};

export default TicketingPage;
