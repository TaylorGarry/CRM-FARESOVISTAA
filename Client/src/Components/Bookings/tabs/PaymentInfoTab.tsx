import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import { cardTypeApi } from '../../../services/masterApi';
import { type CardType } from '../../../types/master';
import MaskedInput from '../../../utils/MaskedInput';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  isAdmin: boolean;
  canViewSavedCard?: boolean;
  onSaved: (updated: BookingRecord) => void;
}

const SectionTitle: React.FC<{ icon: React.ReactNode; title: string; right?: React.ReactNode }> = ({ icon, title, right }) => (
  <div className="flex items-center gap-2 mb-3">
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">{icon}</span>
    <h3 className="text-[12px] sm:text-[13px] font-semibold text-gray-700 uppercase tracking-wide">{title}</h3>
    {right && <div className="ml-auto">{right}</div>}
  </div>
);

// ---------- Icons ----------
const EyeIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const EyeOffIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
  </svg>
);

// ---------- Reusable per-field reveal wrapper ----------
interface RevealFieldProps {
  label: string;
  value: string;
  maskedValue?: string;
  visible: boolean;
  onToggle: () => void;
  inputCls: string;
  labelCls: string;
  dark?: boolean; // on-card styling
}

const RevealField: React.FC<RevealFieldProps> = ({
  label,
  value,
  maskedValue,
  visible,
  onToggle,
  inputCls,
  labelCls,
  dark,
}) => {
  const display = value || '-';
  const shown = visible ? display : maskedValue ?? display;

  return (
    <div>
      <label className={dark ? 'block text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-1' : labelCls}>
        {label}
      </label>
      <div className="relative">
        <input
          type="text"
          value={shown}
          disabled
          className={`${dark
            ? 'w-full px-3 py-2 text-sm rounded-lg bg-white text-gray-800 border border-gray-200 pr-10 font-mono tracking-wider disabled:cursor-not-allowed'
            : `${inputCls} pr-10`}`}
        />
        <button
          type="button"
          onClick={onToggle}
          className={`absolute inset-y-0 right-0 flex items-center px-2.5 rounded-r-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(97,118,101)]/30 ${
            dark
              ? 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
              : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50'
          }`}
          title={visible ? `Hide ${label}` : `Show ${label}`}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

// ---------- Mask helpers ----------
const maskCardNumber = (num?: string) => {
  if (!num) return 'XXX';
  const digits = String(num).replace(/\D/g, '');
  return `•••• •••• •••• ${digits.slice(-4)}`;
};

const maskCvv = (cvv?: string) => {
  if (!cvv) return 'XXX';
  return '•'.repeat(String(cvv).length);
};

const maskName = (name?: string) => {
  if (!name) return '-';
  return '•'.repeat(Math.max(name.length, 6));
};

const maskYear = (year?: string) => {
  if (!year) return '-';
  return '••••';
};

const maskMonth = (month?: string) => {
  if (!month) return '-';
  return '••';
};

// ---------- Main Component ----------
type FieldKey =
  | 'card_holder_name'
  | 'card_number'
  | 'cvv'
  | 'card_expiry_year'
  | 'card_expiry_month';

const PaymentInfoTab: React.FC<Props> = ({ booking, readOnly, isAdmin, canViewSavedCard = false, onSaved }) => {
  // Draft for the "new card" section
  const [draft, setDraft] = useState({
    card_number: '',
    card_holder_name: '',
    cvv: '',
    card_type: '',
    card_expiry_year: '',
    card_expiry_month: '',
  });
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchCardTypes = async () => {
      try {
        const res = await cardTypeApi.getAll();
        if (active && res.data.success) {
          setCardTypes(
            res.data.data.filter(
              (cardType) =>
                cardType.card_type_status === 'Enabled' && cardType.card_type_name.trim()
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

  // Per-field visibility state — all start hidden (masked)
  const [visible, setVisible] = useState<Record<FieldKey, boolean>>({
    card_holder_name: false,
    card_number: false,
    cvv: false,
    card_expiry_year: false,
    card_expiry_month: false,
  });

  const toggle = (key: FieldKey) =>
    setVisible((prev) => ({ ...prev, [key]: !prev[key] }));

  const update = (key: keyof typeof draft, value: string) =>
    setDraft((p) => ({ ...p, [key]: value }));

  const handleSave = async () => {
    const hasAny = Object.values(draft).some((v) => String(v).trim() !== '');
    if (!hasAny) {
      toast('No new card entered — nothing to save.', { icon: 'ℹ️' });
      return;
    }

    if (!draft.card_number.trim() || !draft.card_holder_name.trim()) {
      toast.error('Card number and holder name are required for a new card');
      return;
    }

    setSaving(true);
    try {
      const res = await bookingApi.updatePaymentInfo(booking._id, {
        card_number: draft.card_number.trim(),
        card_holder_name: draft.card_holder_name.trim(),
        cvv: draft.cvv.trim(),
        card_type: draft.card_type,
        card_expiry_month: draft.card_expiry_month,
        card_expiry_year: draft.card_expiry_year,
      });
      if (res.data.success) {
        toast.success('Card info updated');
        setDraft({
          card_number: '',
          card_holder_name: '',
          cvv: '',
          card_type: '',
          card_expiry_year: '',
          card_expiry_month: '',
        });
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update payment info');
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Payment Info
          </h2>
        </div>

        <div className="border-t border-dashed border-gray-200 mb-5" />

        {/* ---------- CURRENT CARD: admin only ---------- */}
        {isAdmin || canViewSavedCard ? <>
        <SectionTitle
          title="Saved Card"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          }
        />

        {/* Flat "saved card" panel */}
        <div className="mb-8 rounded-lg border border-gray-200 bg-gray-50/60 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-[11px] uppercase tracking-widest font-medium text-gray-500">
                Current Card
              </span>
            </div>
            <span className="text-[11px] font-medium text-gray-700 bg-white border border-gray-200 rounded-full px-2.5 py-0.5">
              {booking.card_type || '—'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <RevealField
              label="Card Holder"
              value={booking.card_holder_name || ''}
              maskedValue={maskName(booking.card_holder_name)}
              visible={visible.card_holder_name}
              onToggle={() => toggle('card_holder_name')}
              inputCls={inputCls}
              labelCls={labelCls}
              dark
            />
            <RevealField
              label="Card Number"
              value={booking.card_number || ''}
              maskedValue={maskCardNumber(booking.card_number)}
              visible={visible.card_number}
              onToggle={() => toggle('card_number')}
              inputCls={inputCls}
              labelCls={labelCls}
              dark
            />
            <RevealField
              label="Security Code"
              value={booking.cvv || ''}
              maskedValue={maskCvv(booking.cvv)}
              visible={visible.cvv}
              onToggle={() => toggle('cvv')}
              inputCls={inputCls}
              labelCls={labelCls}
              dark
            />
            <RevealField
              label="Expiry Year"
              value={booking.card_expiry_year || ''}
              maskedValue={maskYear(booking.card_expiry_year)}
              visible={visible.card_expiry_year}
              onToggle={() => toggle('card_expiry_year')}
              inputCls={inputCls}
              labelCls={labelCls}
              dark
            />
            <RevealField
              label="Expiry Month"
              value={booking.card_expiry_month || ''}
              maskedValue={maskMonth(booking.card_expiry_month)}
              visible={visible.card_expiry_month}
              onToggle={() => toggle('card_expiry_month')}
              inputCls={inputCls}
              labelCls={labelCls}
              dark
            />
            {/* Card Brand — always visible */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-1">
                Card Brand
              </label>
              <input
                type="text"
                value={booking.card_type || '-'}
                disabled
                className="w-full px-3 py-2 text-sm rounded-lg bg-white text-gray-800 border border-gray-200 font-mono tracking-wider disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>
        </> : (
          <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Saved card details are visible to admins only.
          </div>
        )}

        {/* ---------- NEW CARD ---------- */}
        {!readOnly && (
          <>
            <SectionTitle
              title="Add New Card"
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 4v16m8-8H4" />
                </svg>
              }
              right={
                <span className="text-[10px] sm:text-[11px] font-medium text-gray-500">
                  Optional — leave blank to keep current card
                </span>
              }
            />

            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/40 p-3 sm:p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <label className={labelCls}>Card Brand</label>
                  <select
                    value={draft.card_type}
                    onChange={(e) => update('card_type', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select Card</option>
                    {cardTypes.map((cardType) => (
                      <option key={cardType._id} value={cardType.card_type_name}>
                        {cardType.card_type_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Card Holder</label>
                  <input
                    type="text"
                    value={draft.card_holder_name}
                    onChange={(e) => update('card_holder_name', e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Card Number</label>
                  <MaskedInput
                    className={inputCls}
                    value={draft.card_number}
                    onChange={(v) => update('card_number', v)}
                    placeholder="Card Number"
                    digitsOnly
                    maxLength={19}
                  />
                </div>

                <div>
                  <label className={labelCls}>Security Code</label>
                  <MaskedInput
                    className={inputCls}
                    value={draft.cvv}
                    onChange={(v) => update('cvv', v)}
                    placeholder="CVV"
                    digitsOnly
                    maxLength={4}
                  />
                </div>

                <div>
                  <label className={labelCls}>Expiry Year</label>
                  <select
                    value={draft.card_expiry_year}
                    onChange={(e) => update('card_expiry_year', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select Expiry Year</option>
                    {Array.from({ length: 31 }, (_, index) => String(new Date().getFullYear() + index)).map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Expiry Month</label>
                  <select
                    value={draft.card_expiry_month}
                    onChange={(e) => update('card_expiry_month', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Select Expiry Month</option>
                    {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0')).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-center sm:justify-end">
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
                {saving ? 'Saving...' : 'Update Card Info'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentInfoTab;
