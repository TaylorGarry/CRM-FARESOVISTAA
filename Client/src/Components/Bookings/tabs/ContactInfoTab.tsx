import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  canViewContacts: boolean;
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

const ContactInfoTab: React.FC<Props> = ({ booking, readOnly, canViewContacts, onSaved }) => {
  const [form, setForm] = useState({
    customer_name: booking.customer_name || '',
    billing_phone: booking.billing_phone || '',
    alternate_phone: booking.alternate_phone || '',
    email: booking.email || '',

    address: booking.address || booking.billing_address || '',
    address1: booking.address1 || '',
    country_code: booking.country_code || '',
    state: booking.state || '',
    city: booking.city || '',
    pincode: booking.pincode || '',
  });
  const [saving, setSaving] = useState(false);

  const update = (key: keyof typeof form, value: string) =>
    setForm((p) => ({ ...p, [key]: value }));

  const displayEmail = canViewContacts ? form.email : (() => {
    const at = form.email.indexOf('@');
    return at < 0 ? '*'.repeat(form.email.length) : `${'*'.repeat(Math.max(3, at))}${form.email.slice(at)}`;
  })();
  const displayPhone = (value: string) => canViewContacts ? value : value.replace(/\d/g, '*');

  const handleSave = async () => {
    if (!form.customer_name.trim()) {
      toast.error('Customer name is required');
      return;
    }
    setSaving(true);
    try {
      const res = await bookingApi.updateContactInfo(booking._id, form);
      if (res.data.success) {
        toast.success('Contact info updated');
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update contact info');
    } finally {
      setSaving(false);
    }
  };

 const inputCls =
  'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ' +
  'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed';
const labelCls = 'block text-[12px] sm:text-[13px] font-medium text-gray-700 mb-1.5';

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
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </span>
        <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Contact
        </h2>
      </div>

      <div className="border-t border-dashed border-gray-200 mb-5" />

      {!canViewContacts && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Email and phone details are masked. The View Booking Contact Details permission is required to view or edit them.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {/* ---------- LEFT: person ---------- */}
        <Section
          title="Contact Details"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          }
        >
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Customer Name :</label>
              <input
                type="text"
                value={form.customer_name}
                onChange={(e) => update('customer_name', e.target.value)}
                disabled={readOnly}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Phone :</label>
              <input
                type="text"
                value={displayPhone(form.billing_phone)}
                onChange={(e) => update('billing_phone', e.target.value)}
                disabled={readOnly || !canViewContacts}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Alternate Phone :</label>
              <input
                type="text"
                value={displayPhone(form.alternate_phone)}
                onChange={(e) => update('alternate_phone', e.target.value)}
                disabled={readOnly || !canViewContacts}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Email :</label>
              <input
                type="email"
                value={displayEmail}
                onChange={(e) => update('email', e.target.value)}
                disabled={readOnly || !canViewContacts}
                className={inputCls}
              />
            </div>
          </div>
        </Section>

        {/* ---------- RIGHT: address ---------- */}
        <Section
          title="Address Details"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          }
        >
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Address :</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                disabled={readOnly}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Address1 :</label>
              <input
                type="text"
                value={form.address1}
                onChange={(e) => update('address1', e.target.value)}
                disabled={readOnly}
                className={inputCls}
                placeholder="address1"
              />
            </div>

            <div>
              <label className={labelCls}>Country Code :</label>
              <input
                type="text"
                value={form.country_code}
                onChange={(e) => update('country_code', e.target.value)}
                disabled={readOnly}
                className={inputCls}
                placeholder="country"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>State :</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => update('state', e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                  placeholder="state"
                />
              </div>

              <div>
                <label className={labelCls}>City :</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                  placeholder="city"
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Pincode :</label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => update('pincode', e.target.value)}
                disabled={readOnly}
                className={inputCls}
                placeholder="pincode"
              />
            </div>
          </div>
        </Section>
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
            {saving ? 'Saving...' : 'Update Contact Info'}
          </button>
        </div>
      )}
    </div>
  </div>
);
};

export default ContactInfoTab;
