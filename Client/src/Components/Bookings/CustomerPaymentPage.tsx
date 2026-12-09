import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type CustomerPaymentData } from '../../services/bookingApi';

const CustomerPaymentPage: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const [record, setRecord] = useState<CustomerPaymentData | null>(null);
  const [form, setForm] = useState({
    pnr: '',
    amount: '',
    passengerName: '',
    billingPhone: '',
    billingAddress: '',
    cardNumber: '',
    expiration: '',
    cvv: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    bookingApi.getCustomerPayment(token)
      .then(({ data }) => {
        const payment = data.data;
        if (payment.status === 'DETAILS_SAVED') {
          window.location.assign(payment.returnUrl);
          return;
        }
        setRecord(payment);
        setForm({
          pnr: payment.pnr,
          amount: String(payment.amount),
          passengerName: payment.passengerName,
          billingPhone: payment.billingPhone,
          billingAddress: payment.billingAddress,
          cardNumber: payment.cardNumber || '',
          expiration: payment.expiration || '',
          cvv: payment.cvv || '',
        });
        setSecondsLeft(Math.max(0, Math.ceil((new Date(payment.expiresAt).getTime() - Date.now()) / 1000)));
      })
      .catch((e: any) => setError(e?.response?.data?.message || 'This payment link is invalid or expired.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!record || record.status !== 'PENDING') return;
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((new Date(record.expiresAt).getTime() - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [record]);

  const setField = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const saveDetails = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await bookingApi.saveCustomerPaymentDetails(token, {
        ...form,
        amount: Number(form.amount),
        customerEmail: record?.customerEmail || '',
      });
      toast.success('Details saved. Returning to the CCA form.');
      window.location.assign(response.data.data.returnUrl);
    } catch (e: any) {
      const message = e?.response?.data?.message || 'Could not save the details.';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- shared input ---------- */
  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-black placeholder:text-gray-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ' +
    'disabled:bg-gray-50 disabled:cursor-not-allowed';
  const labelCls = 'block text-[12px] sm:text-[13px] font-medium text-black mb-1.5';

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white border border-gray-200 rounded-lg max-w-sm w-full">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-10 flex flex-col items-center justify-center gap-3">
            <svg className="w-8 h-8 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-sm font-medium text-black">Loading payment details...</p>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Link error (no record) ---------- */
  if (error && !record) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white border border-gray-200 rounded-lg max-w-md w-full">
          <div className="h-0.5 w-full bg-red-500" />
          <div className="p-6 sm:p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-50 border border-red-100 text-red-600 mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-black mb-2">Payment link unavailable</h1>
            <p className="text-sm text-black leading-relaxed">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!record) return null;

  const expired = secondsLeft <= 0;
  const isCardOption = record.paymentOption === 'GIVE_CARD_DETAILS';
  const timeLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">

        {/* ---------- Header card ---------- */}
        <div className="bg-white border border-gray-200 rounded-lg mb-5">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-black/60">
                Payment Details
              </p>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold text-black leading-tight">
              {record.paymentOption === 'SELF_PAYMENT' ? 'Self Payment' : 'Give Card Details'}
            </h1>
            <p className="mt-2 text-[13px] sm:text-sm text-black/60 leading-relaxed">
              Review or update your booking and billing information, then save it to return to the CCA form.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                expired
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                <span className={`inline-block w-1.5 h-1.5 rounded-full ${expired ? 'bg-red-500' : 'bg-amber-500'}`} />
                {expired ? 'Link expired' : `Expires in ${timeLabel}`}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border bg-gray-50 text-black border-gray-200">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-400" />
                {record.paymentOption === 'SELF_PAYMENT' ? 'Self Payment' : 'Give Card Details'}
              </span>
            </div>
          </div>
        </div>

        {/* ---------- Notice ---------- */}
        <div className="bg-white border border-gray-200 rounded-lg mb-5">
          <div className="p-4 sm:p-5 flex items-start gap-2.5">
            <svg className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-[12px] sm:text-[13px] text-black leading-relaxed">
              Every details saved here are highly secured
            </p>
          </div>
        </div>

        {/* ---------- Form ---------- */}
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-black/60">Secure Form</p>
                <h2 className="text-base sm:text-lg font-semibold text-black leading-tight">Booking & Billing Details</h2>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-200 mb-5" />

            <form onSubmit={saveDetails} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>PNR <span className="text-red-500">*</span></label>
                  <input
                    required
                    value={form.pnr}
                    onChange={(e) => setField('pnr', e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Amount <span className="text-red-500">*</span></label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setField('amount', e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Passenger Name <span className="text-red-500">*</span></label>
                <input
                  required
                  value={form.passengerName}
                  onChange={(e) => setField('passengerName', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Billing Phone <span className="text-red-500">*</span></label>
                <input
                  required
                  type="tel"
                  value={form.billingPhone}
                  onChange={(e) => setField('billingPhone', e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Billing Address <span className="text-red-500">*</span></label>
                <textarea
                  required
                  rows={3}
                  value={form.billingAddress}
                  onChange={(e) => setField('billingAddress', e.target.value)}
                  className={`${inputCls} resize-y`}
                />
              </div>

              {/* ---------- Card fields (only for GIVE_CARD_DETAILS) ---------- */}
              {isCardOption && (
                <>
                  <div className="border-t border-dashed border-gray-200 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-black/60 mb-3">
                      Card Information
                    </p>

                    <div>
                      <label className={labelCls}>Card Number <span className="text-red-500">*</span></label>
                      <input
                        required
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        maxLength={19}
                        value={form.cardNumber}
                        onChange={(e) => {
                          let value = e.target.value.replace(/\D/g, '');
                          value = value.replace(/(.{4})/g, '$1 ').trim();
                          setField('cardNumber', value);
                        }}
                        placeholder="4242 4242 4242 4242"
                        className={`${inputCls} font-mono`}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 mt-4">
                      <div>
                        <label className={labelCls}>Expiration <span className="text-red-500">*</span></label>
                        <input
                          required
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          maxLength={5}
                          value={form.expiration}
                          onChange={(e) => {
                            let value = e.target.value.replace(/\D/g, '');
                            if (value.length >= 2) {
                              value = value.slice(0, 2) + '/' + value.slice(2);
                            }
                            setField('expiration', value);
                          }}
                          placeholder="MM/YY"
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>CVV <span className="text-red-500">*</span></label>
                        <input
                          required
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          value={form.cvv}
                          onChange={(e) => setField('cvv', e.target.value.replace(/\D/g, ''))}
                          placeholder="123"
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
                  <svg className="w-4 h-4 mt-0.5 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p role="alert" className="text-[12px] text-black leading-relaxed">{error}</p>
                </div>
              )}

              {expired && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
                  <svg className="w-4 h-4 mt-0.5 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-[12px] text-black leading-relaxed">
                    This link expired. Return to the CCA form to create a new one.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || expired}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5
                           bg-[rgb(97,118,101)] text-white text-sm font-medium rounded-lg
                           hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving details...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    Authorize Details
                  </>
                )}
              </button>

              <div className="flex items-start gap-2 rounded-lg bg-gray-50 border border-gray-200 p-3">
                <svg className="w-4 h-4 mt-0.5 text-[rgb(97,118,101)] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <p className="text-[12px] text-black/60 leading-relaxed">
                  Your information is secure and will be encrypted.
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
};

export default CustomerPaymentPage;