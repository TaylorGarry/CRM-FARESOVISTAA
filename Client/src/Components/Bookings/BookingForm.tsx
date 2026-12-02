import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type BookingPax, type BookingPayload } from '../../services/bookingApi';
import { cardTypeApi, saleTypeApi } from '../../services/masterApi';
import { type CardType, type SaleType } from '../../types/master';
import RichTextEditor from "./RichTextEditor";
import {
  PAX_TYPES,
  GENDERS,
  TRIP_TYPES,
  CURRENCIES,
  EXPIRY_MONTHS,
  EXPIRY_YEARS,
  BOOKING_STATUSES,
} from '../../constants/bookingConstants';
import { handleFormKeyDown } from '../../utils/handleFormKeyDown';
import DateInput from '../../utils/DateInput';
import MaskedInput from '../../utils/MaskedInput';

const emptyPax: BookingPax = {
  type: 'Adult',
  gender: 'Male',
  first_name: '',
  middle_name: '',
  last_name: '',
  dob: '',
};

const RequiredDot = () => (
  <span className="ml-1 inline-block text-[9px] leading-none text-red-500" aria-label="required">●</span>
);

const formatPersonName = (value: string) =>
  value.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_match, separator: string, letter: string) =>
    `${separator}${letter.toUpperCase()}`,
  );

const initialForm = {
  pnr: '',
  airline_pnr: '',
  customer_name: '',
  email: '',
  billing_phone: '',
  alternate_phone: '',
  pax: [{ ...emptyPax }] as BookingPax[],
  trip_type: 'Oneway' as 'Oneway' | 'Roundtrip',
  from: '',
  destination: '',
  departure_date: '',
  return_date: '',
  reason_of_sale: '',
  itinerary_html: '',
  total_amount: '',
  ticket_cost: '',
  airline_fee: '',
  mco: '',
  currency: 'USD' as 'USD' | 'CAD',
  card_number: '',
  card_holder_name: '',
  cvv: '',
  card_type: '',
  card_expiry_month: '',
  card_expiry_year: '',
  billing_address: '',
  booking_status: 'New Booking',
  remarks: '',
};

type FormState = typeof initialForm;

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ icon, title, right, children }) => (
  <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm mb-5">
    <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
    <div className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
          {icon}
        </span>
        <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">{title}</h2>
        {right && <div className="ml-auto">{right}</div>}
      </div>
      <div className="border-t border-dashed border-slate-300 mb-5" />
      {children}
    </div>
  </div>
);

const BookingForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<FormState>(initialForm);
  const [saleTypes, setSaleTypes] = useState<SaleType[]>([]);
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchSaleTypes = async () => {
      try {
        const res = await saleTypeApi.getAll();
        if (active && res.data.success) {
          setSaleTypes(
            res.data.data.filter(
              (saleType) => saleType.seal_status === 'Enabled' && saleType.seal_type.trim()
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

  useEffect(() => {
    let active = true;
    const fetchCardTypes = async () => {
      try {
        const res = await cardTypeApi.getAll();
        if (active && res.data.success) {
          setCardTypes(
            res.data.data.filter(
              (cardType) => cardType.card_type_status === 'Enabled' && cardType.card_type_name.trim()
            )
          );
        }
      } catch {
        if (active) toast.error('Failed to load card types');
      }
    };

    fetchCardTypes();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isEdit || !id) return;
    const fetchOne = async () => {
      setLoading(true);
      try {
        const res = await bookingApi.getById(id);
        if (res.data.success) {
          const b = res.data.data;
          setForm({
            pnr: b.pnr || '',
            airline_pnr: b.airline_pnr || '',
            customer_name: b.customer_name || '',
            email: b.email || '',
            billing_phone: b.billing_phone || '',
            alternate_phone: b.alternate_phone || '',
            pax: b.pax?.length ? b.pax : [{ ...emptyPax }],
            trip_type: b.trip_type || 'Oneway',
            from: b.from || '',
            destination: b.destination || '',
            departure_date: b.departure_date || '',
            return_date: b.return_date || '',
            reason_of_sale: b.reason_of_sale || '',
            itinerary_html: b.itinerary_html || '',
            total_amount: String(b.total_amount ?? ''),
            ticket_cost: String(b.ticket_cost ?? ''),
            airline_fee: String(b.airline_fee ?? ''),
            mco: String(b.mco ?? ''),
            currency: b.currency || 'USD',
            card_number: b.card_number || '',
            cvv: b.cvv || '',
            card_holder_name: b.card_holder_name || '',
            card_type: b.card_type || '',
            card_expiry_month: b.card_expiry_month || '',
            card_expiry_year: b.card_expiry_year || '',
            billing_address: b.billing_address || '',
            booking_status: b.booking_status || 'New Booking',
            remarks: b.remarks || '',
          });
        }
      } catch {
        toast.error('Failed to load booking');
      } finally {
        setLoading(false);
      }
    };
    fetchOne();
  }, [id, isEdit]);

  // Auto-calculate MCO whenever the contributing fields change
  useEffect(() => {
    const total = Number(form.total_amount) || 0;
    const ticket = Number(form.ticket_cost) || 0;
    const fee = Number(form.airline_fee) || 0;
    const computed = total - (ticket + fee);

    const hasFareInputs = [form.total_amount, form.ticket_cost, form.airline_fee]
      .every((value) => value.trim() !== '');
    const next = hasFareInputs ? String(computed) : '';
    setForm((prev) => (prev.mco === next ? prev : { ...prev, mco: next }));
  }, [form.total_amount, form.ticket_cost, form.airline_fee]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const addPax = () =>
    setForm((prev) => ({ ...prev, pax: [...prev.pax, { ...emptyPax }] }));

  const removePax = (index: number) =>
    setForm((prev) => ({
      ...prev,
      pax: prev.pax.length > 1 ? prev.pax.filter((_, i) => i !== index) : prev.pax,
    }));

  const updatePax = <K extends keyof BookingPax>(index: number, key: K, value: BookingPax[K]) =>
    setForm((prev) => ({
      ...prev,
      pax: prev.pax.map((p, i) => (i === index ? { ...p, [key]: value } : p)),
    }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missingFields: string[] = [];
    if (!form.pnr.trim()) missingFields.push('PNR');
    if (!form.customer_name.trim()) missingFields.push('Customer Name');
    if (!form.email.trim()) missingFields.push('Email');
    if (!form.billing_phone.trim()) missingFields.push('Billing Phone Number');
    if (form.pax.length === 0) missingFields.push('Passenger details');
    form.pax.forEach((pax, index) => {
      const passenger = `Passenger ${index + 1}`;
      if (!pax.type) missingFields.push(`${passenger} Type`);
      if (!pax.gender) missingFields.push(`${passenger} Gender`);
      if (!pax.first_name.trim()) missingFields.push(`${passenger} First Name`);
      if (!pax.dob?.trim()) missingFields.push(`${passenger} DOB`);
    });
    if (!form.trip_type) missingFields.push('Trip Type');
    if (!form.from.trim()) missingFields.push('From');
    if (!form.destination.trim()) missingFields.push('Destination');
    if (!form.departure_date.trim()) missingFields.push('Departure Date');
    if (form.trip_type === 'Roundtrip' && !form.return_date.trim()) missingFields.push('Return Date');
    if (!form.total_amount.trim()) missingFields.push('Total Amount');
    if (!form.ticket_cost.trim()) missingFields.push('Ticket Cost');
    if (!form.mco.trim()) missingFields.push('MCO');
    if (!form.airline_fee.trim()) missingFields.push('Airline Fee');
    if (!form.currency) missingFields.push('Currency');
    if (!form.card_number.trim()) missingFields.push('Card Number');
    if (!form.card_holder_name.trim()) missingFields.push('Card Holder Name');
    if (!form.card_type.trim()) missingFields.push('Select Card');
    if (!form.card_expiry_year.trim()) missingFields.push('Card Expiry Year');
    if (!form.card_expiry_month.trim()) missingFields.push('Card Expiry Month');
    if (!form.booking_status.trim()) missingFields.push('Booking Status');

    if (missingFields.length > 0) {
      toast.error(`Please enter the following required details: ${missingFields.join(', ')}`, { duration: 7000 });
      return;
    }
    const validPax = form.pax;

    setSaving(true);
    try {
      const computedMco =
        (Number(form.total_amount) || 0) -
        ((Number(form.ticket_cost) || 0) + (Number(form.airline_fee) || 0));

      const payload: BookingPayload = {
        pnr: form.pnr.trim(),
        airline_pnr: form.airline_pnr.trim(),
        customer_name: formatPersonName(form.customer_name.trim()),
        email: form.email.trim(),
        billing_phone: form.billing_phone.trim(),
        alternate_phone: form.alternate_phone.trim(),
        pax: validPax.map((pax) => ({
          ...pax,
          first_name: formatPersonName(pax.first_name.trim()),
          middle_name: formatPersonName((pax.middle_name || '').trim()),
          last_name: formatPersonName(pax.last_name.trim()),
        })),
        trip_type: form.trip_type,
        from: form.from.trim(),
        destination: form.destination.trim(),
        departure_date: form.departure_date,
        return_date: form.return_date,
        reason_of_sale: form.reason_of_sale,
        itinerary_html: form.itinerary_html,
        total_amount: Number(form.total_amount) || 0,
        ticket_cost: Number(form.ticket_cost) || 0,
        airline_fee: Number(form.airline_fee) || 0,
        mco: computedMco,
        currency: form.currency,
        card_number: form.card_number.trim(),
        cvv: form.cvv.trim(),
        card_holder_name: form.card_holder_name.trim(),
        card_type: form.card_type,
        card_expiry_month: form.card_expiry_month,
        card_expiry_year: form.card_expiry_year,
        billing_address: form.billing_address.trim(),
        booking_status: form.booking_status,
        remarks: form.remarks,
      };

      const res = isEdit && id
        ? await bookingApi.update(id, payload)
        : await bookingApi.create(payload);

      if (res.data.success) {
        toast.success(isEdit ? 'Booking updated' : 'Booking created');
        navigate('/bookings/all');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save booking');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors ' +
    'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';
  const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

  if (loading) {
    return (
      <div className="p-4 sm:p-6">
        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
          <div className="p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
            <svg className="w-5 h-5 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading booking...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 pb-24 sm:pb-6">
      {/* ---------- Page header ---------- */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-6 mb-5 shadow-md">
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
                {isEdit ? 'Edit Booking' : 'Add Booking'}
              </h1>
              <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                {isEdit ? 'Update booking details below' : 'Create a new flight booking'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/bookings/all')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                       bg-white/15 border border-white/25 text-white
                       hover:bg-white/25 active:scale-[0.98] transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back To Booking
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
        {/* CONTACT INFORMATION */}
        <Section
          title="Contact Information"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>PNR<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.pnr}
                onChange={(e) => update('pnr', e.target.value.toUpperCase())}
                placeholder="PNR"
              />
            </div>
            <div>
              <label className={labelCls}>Airline PNR</label>
              <input
                className={inputCls}
                value={form.airline_pnr}
                onChange={(e) => update('airline_pnr', e.target.value.toUpperCase())}
                placeholder="Airline PNR"
              />
            </div>
            <div>
              <label className={labelCls}>Customer Name<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.customer_name}
                onChange={(e) => update('customer_name', formatPersonName(e.target.value))}
                placeholder="Customer Name"
              />
            </div>
            <div>
              <label className={labelCls}>Email<RequiredDot /></label>
              <input
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="Email"
              />
            </div>
            <div>
              <label className={labelCls}>Billing Phone Number<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.billing_phone}
                onChange={(e) => update('billing_phone', e.target.value)}
                placeholder="Billing Phone Number"
              />
            </div>
            <div>
              <label className={labelCls}>Alternate Phone</label>
              <input
                className={inputCls}
                value={form.alternate_phone}
                onChange={(e) => update('alternate_phone', e.target.value)}
                placeholder="Alternate Phone"
              />
            </div>
          </div>
        </Section>

        {/* PAX INFORMATION */}
        <Section
          title="Pax Information"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
          right={
            <button
              type="button"
              onClick={addPax}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold rounded-lg
                         border border-sky-200 text-sky-700 bg-sky-50
                         hover:bg-sky-100 hover:border-sky-300 active:scale-[0.98] transition-all"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Add Pax
            </button>
          }
        >
          {/* Desktop table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
                <tr className="text-left text-[11px] font-semibold uppercase tracking-wide">
                  <th className="px-3 py-2.5">Type<RequiredDot /></th>
                  <th className="px-3 py-2.5">Gender<RequiredDot /></th>
                  <th className="px-3 py-2.5">Fname<RequiredDot /></th>
                  <th className="px-3 py-2.5">Mname</th>
                  <th className="px-3 py-2.5">Lname</th>
                  <th className="px-3 py-2.5">DOB (MM/DD/YYYY)<RequiredDot /></th>
                  <th className="px-3 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {form.pax.map((p, idx) => (
                  <tr key={idx} className="hover:bg-sky-50/50 transition-colors">
                    <td className="px-2 py-1.5">
                      <select
                        className={inputCls}
                        value={p.type}
                        onChange={(e) => updatePax(idx, 'type', e.target.value as BookingPax['type'])}
                      >
                        {PAX_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        className={inputCls}
                        value={p.gender}
                        onChange={(e) => updatePax(idx, 'gender', e.target.value as BookingPax['gender'])}
                      >
                        {GENDERS.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        className={inputCls}
                        value={p.first_name}
                        onChange={(e) => updatePax(idx, 'first_name', formatPersonName(e.target.value))}
                        placeholder="First name"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        className={inputCls}
                        value={p.middle_name || ''}
                        onChange={(e) => updatePax(idx, 'middle_name', formatPersonName(e.target.value))}
                        placeholder="Middle name"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        className={inputCls}
                        value={p.last_name}
                        onChange={(e) => updatePax(idx, 'last_name', formatPersonName(e.target.value))}
                        placeholder="Last name"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <DateInput
                        className={inputCls}
                        value={p.dob || ''}
                        onChange={(v) => updatePax(idx, 'dob', v)}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removePax(idx)}
                        disabled={form.pax.length === 1}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg
                                   bg-red-50 text-red-600 hover:bg-red-100
                                   active:scale-[0.98] transition-all
                                   disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-red-50"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile / small tablets stacked cards (< md) */}
          <div className="md:hidden space-y-3">
            {form.pax.map((p, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-700">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold">
                      {idx + 1}
                    </span>
                    Passenger {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePax(idx)}
                    disabled={form.pax.length === 1}
                    aria-label="Delete passenger"
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md
                               border border-slate-200 text-slate-500
                               hover:bg-red-50 hover:text-red-600 hover:border-red-200
                               active:scale-95 transition-all
                               disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Type<RequiredDot /></label>
                    <select
                      className={inputCls}
                      value={p.type}
                      onChange={(e) => updatePax(idx, 'type', e.target.value as BookingPax['type'])}
                    >
                      {PAX_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Gender<RequiredDot /></label>
                    <select
                      className={inputCls}
                      value={p.gender}
                      onChange={(e) => updatePax(idx, 'gender', e.target.value as BookingPax['gender'])}
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">First Name<RequiredDot /></label>
                    <input
                      className={inputCls}
                      value={p.first_name}
                      onChange={(e) => updatePax(idx, 'first_name', formatPersonName(e.target.value))}
                      placeholder="First name"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Last Name</label>
                    <input
                      className={inputCls}
                      value={p.last_name}
                      onChange={(e) => updatePax(idx, 'last_name', formatPersonName(e.target.value))}
                      placeholder="Last name"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">Middle Name</label>
                    <input
                      className={inputCls}
                      value={p.middle_name || ''}
                      onChange={(e) => updatePax(idx, 'middle_name', formatPersonName(e.target.value))}
                      placeholder="Middle name"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">DOB (MM/DD/YYYY)<RequiredDot /></label>
                    <DateInput
                      className={inputCls}
                      value={p.dob || ''}
                      onChange={(v) => updatePax(idx, 'dob', v)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* ITINERARY DETAILS */}
        <Section
          title="Itinerary Details"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Trip Type<RequiredDot /></label>
              <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                {TRIP_TYPES.map((t) => {
                  const checked = form.trip_type === t;
                  return (
                    <label
                      key={t}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] sm:text-[13px] font-semibold transition-all cursor-pointer ${
                        checked
                          ? 'bg-white text-sky-700 shadow-sm border border-sky-200'
                          : 'text-slate-600 hover:text-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="trip_type"
                        checked={checked}
                        onChange={() => update('trip_type', t)}
                        className="sr-only"
                      />
                      {t}
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <label className={labelCls}>From<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.from}
                onChange={(e) => update('from', e.target.value)}
                placeholder="Enter origin"
              />
            </div>
            <div>
              <label className={labelCls}>Destination<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.destination}
                onChange={(e) => update('destination', e.target.value)}
                placeholder="Enter destination"
              />
            </div>
            <div>
              <label className={labelCls}>Reason of Sale</label>
              <select
                className={inputCls}
                value={form.reason_of_sale}
                onChange={(e) => update('reason_of_sale', e.target.value)}
              >
                <option value="">Select reason of sale</option>
                {form.reason_of_sale && !saleTypes.some((saleType) => saleType.seal_type === form.reason_of_sale) && (
                  <option value={form.reason_of_sale}>{form.reason_of_sale}</option>
                )}
                {saleTypes.map((saleType) => (
                  <option key={saleType._id} value={saleType.seal_type}>{saleType.seal_type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Departure Date<RequiredDot /></label>
              <DateInput
                className={inputCls}
                value={form.departure_date}
                onChange={(v) => update('departure_date', v)}
              />
            </div>
            {form.trip_type === 'Roundtrip' && (
              <div>
                <label className={labelCls}>Return Date<RequiredDot /></label>
                <DateInput
                  className={inputCls}
                  value={form.return_date}
                  onChange={(v) => update('return_date', v)}
                />
              </div>
            )}
          </div>

          <div className="mt-5">
            <label className={labelCls}>Itinerary</label>
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 transition">
              <RichTextEditor
                value={form.itinerary_html}
                onChange={(html) => update('itinerary_html', html)}
              />
            </div>
          </div>
        </Section>

        {/* FARE INFORMATION */}
        <Section
          title="Fare Information"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Total Amount<RequiredDot /></label>
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={form.total_amount}
                onChange={(e) => update('total_amount', e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className={labelCls}>Ticket Cost<RequiredDot /></label>
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={form.ticket_cost}
                onChange={(e) => update('ticket_cost', e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className={labelCls}>Airline Fee<RequiredDot /></label>
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={form.airline_fee}
                onChange={(e) => update('airline_fee', e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className={labelCls}>MCO<RequiredDot /><span className="text-[10px] font-normal normal-case text-slate-400 ml-1">(auto)</span></label>
              <input
                type="number"
                step="0.01"
                className={`${inputCls} bg-slate-50 text-slate-600 cursor-not-allowed border-dashed`}
                value={form.mco}
                readOnly
                tabIndex={-1}
                placeholder="0.00"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Total Amount − (Ticket Cost + Airline Fee)
              </p>
            </div>
            <div>
              <label className={labelCls}>Currency<RequiredDot /></label>
              <select
                className={inputCls}
                value={form.currency}
                onChange={(e) => update('currency', e.target.value as 'USD' | 'CAD')}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        {/* PAYMENT INFO */}
        <Section
          title="Payment Info"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Card Number<RequiredDot /></label>
              <MaskedInput
                className={inputCls}
                value={form.card_number}
                onChange={(v) => update('card_number', v)}
                placeholder="Card Number"
                digitsOnly
                maxLength={19}
              />
            </div>
            <div>
              <label className={labelCls}>Card Holder Name<RequiredDot /></label>
              <input
                className={inputCls}
                value={form.card_holder_name}
                onChange={(e) => update('card_holder_name', e.target.value)}
                placeholder="Card Holder Name"
              />
            </div>
            <div>
              <label className={labelCls}>Card Security Code (CVV)</label>
              <MaskedInput
                className={inputCls}
                value={form.cvv}
                onChange={(v) => update('cvv', v)}
                placeholder="CVV"
                digitsOnly
                maxLength={4}
              />
            </div>
            <div>
              <label className={labelCls}>Select Card<RequiredDot /></label>
              <select
                className={inputCls}
                value={form.card_type}
                onChange={(e) => update('card_type', e.target.value)}
              >
                <option value="">Select Card</option>
                {form.card_type && !cardTypes.some((cardType) => cardType.card_type_name === form.card_type) && (
                  <option value={form.card_type}>{form.card_type}</option>
                )}
                {cardTypes.map((cardType) => (
                  <option key={cardType._id} value={cardType.card_type_name}>{cardType.card_type_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Card Expiry Year<RequiredDot /></label>
              <select
                className={inputCls}
                value={form.card_expiry_year}
                onChange={(e) => update('card_expiry_year', e.target.value)}
              >
                <option value="">Select Expiry Year</option>
                {EXPIRY_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Card Expiry Month<RequiredDot /></label>
              <select
                className={inputCls}
                value={form.card_expiry_month}
                onChange={(e) => update('card_expiry_month', e.target.value)}
              >
                <option value="">Select Expiry Month</option>
                {EXPIRY_MONTHS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </Section>

        {/* BILLING ADDRESS + STATUS */}
        <Section
          title="Billing Address & Status"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Billing Address</label>
              <textarea
                className={`${inputCls} resize-y`}
                rows={3}
                value={form.billing_address}
                onChange={(e) => update('billing_address', e.target.value)}
                placeholder="Billing Address"
              />
            </div>
            <div>
              <label className={labelCls}>Booking Status<RequiredDot /></label>
              <select
                className={inputCls}
                value={form.booking_status}
                onChange={(e) => update('booking_status', e.target.value)}
              >
                <option value="">Select Booking status</option>
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Remarks</label>
              <textarea
                className={`${inputCls} resize-y`}
                rows={3}
                value={form.remarks}
                onChange={(e) => update('remarks', e.target.value)}
                placeholder="Remarks"
              />
            </div>
          </div>
        </Section>

        {/* Actions — inline on sm+, sticky bottom bar on mobile */}
        <div className="hidden sm:flex items-center justify-end gap-3 mt-2">
          <button
            type="button"
            onClick={() => navigate('/bookings/all')}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-200 active:scale-[0.98] transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            {saving ? 'Saving...' : isEdit ? 'Update Booking' : 'Submit'}
          </button>
        </div>

        {/* Mobile sticky footer */}
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-3 flex gap-3 shadow-lg">
          <button
            type="button"
            onClick={() => navigate('/bookings/all')}
            className="flex-1 inline-flex items-center justify-center px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-200 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
              isEdit ? 'Update' : 'Submit'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BookingForm;
