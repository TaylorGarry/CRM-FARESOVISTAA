import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { bookingApi, type CcaData } from '../../services/bookingApi';
import { useAuth } from '../../hooks/useAuth';
import { isAdminUser } from '../../utils/permissions';
import { apiService } from '../../services/api';

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ icon, title, children }) => (
  <section className="bg-white border border-gray-200 rounded-lg">
    <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
    <div className="p-4 sm:p-6">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
          {icon}
        </span>
        <h2 className="text-xs sm:text-sm font-semibold text-black uppercase tracking-wide">{title}</h2>
      </div>
      <div className="border-t border-dashed border-gray-200 mb-4" />
      {children}
    </div>
  </section>
);

const firstItineraryImage = (html: string) => String(html || '').match(/<img\b[^>]*>/i)?.[0] || '';

const CcaPage: React.FC<{ publicMode?: boolean }> = ({ publicMode = false }) => {
  const { id, token } = useParams<{ id?: string; token?: string }>();
  const isCustomerView = publicMode || Boolean(token);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [canDownload, setCanDownload] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<CcaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paymentOption, setPaymentOption] = useState<'SELF_PAYMENT' | 'GIVE_CARD_DETAILS'>('SELF_PAYMENT');
  const [customerEmail, setCustomerEmail] = useState('');
  const [passengerNames, setPassengerNames] = useState<string[]>([]);
  const [pnr, setPnr] = useState('');
  const [amount, setAmount] = useState('');
  const [savedPaymentLinkToken, setSavedPaymentLinkToken] = useState('');
  const [paymentDetailsSaved, setPaymentDetailsSaved] = useState(false);
  const [airlinePnr, setAirlinePnr] = useState('');
  const [form, setForm] = useState({ contact_no: '', billing_address: '', remarks: '' });
  const [documents, setDocuments] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [signed, setSigned] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingChanges, setDownloadingChanges] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    let active = true;
    const checkDownloadPermission = async () => {
      if (isCustomerView || !user) {
        setCanDownload(false);
        return;
      }
      if (isAdminUser(user)) {
        setCanDownload(true);
        return;
      }
      try {
        const permissions = await apiService.listPermissions();
        const rolePermission = permissions.find((permission: any) =>
          String(permission.roleper_roleid) === String(user.user_role) &&
          permission.roleper_status === 'Enabled'
        );
        if (active) setCanDownload(Boolean(rolePermission?.downloadCcaReport));
      } catch {
        if (active) setCanDownload(false);
      }
    };
    void checkDownloadPermission();
    return () => { active = false; };
  }, [isCustomerView, user]);

  useEffect(() => {
    const load = async () => {
      try {
        const response = isCustomerView ? await bookingApi.getPublicCca(token || '') : await bookingApi.getCca(id || '');
        setData(response.data.data);
        const cca = response.data.data.cca;
        const booking = response.data.data.booking;
        setPaymentOption(cca.payment_option || 'SELF_PAYMENT');
        setPnr(booking.pnr || '');
        setAmount(String(booking.total_amount || ''));
        setCustomerEmail(cca.customer_email || booking.email || '');
        setPassengerNames(cca.passenger_names?.length ? cca.passenger_names : (booking.pax || []).map((pax) => `${pax.first_name} ${pax.middle_name || ''} ${pax.last_name}`.replace(/\s+/g, ' ').trim()));
        setAirlinePnr(cca.airline_pnr || booking.airline_pnr || booking.pnr || '');
        setForm({ contact_no: cca.contact_no || booking.billing_phone || '', billing_address: isCustomerView ? '' : cca.billing_address || booking.billing_address || '', remarks: cca.remarks || '' });
        const paymentLinkToken = new URLSearchParams(window.location.search).get('paymentLink') || '';
        if (paymentLinkToken) {
          const paymentResponse = await bookingApi.getCustomerPayment(paymentLinkToken);
          const payment = paymentResponse.data.data;
          setSavedPaymentLinkToken(paymentLinkToken);
          setPaymentDetailsSaved(payment.status === 'DETAILS_SAVED');
          setPnr(payment.pnr);
          setAmount(String(payment.amount));
          setPassengerNames(payment.passengerName.split(',').map((name) => name.trim()).filter(Boolean));
          setForm((previous) => ({ ...previous, contact_no: payment.billingPhone, billing_address: payment.billingAddress }));
        }
      } catch (error: any) { toast.error(error?.response?.data?.message || 'Failed to load CCA'); }
      finally { setLoading(false); }
    };
    load();
  }, [id, token, isCustomerView]);

  const setField = (key: keyof typeof form, value: string) => setForm((previous) => ({ ...previous, [key]: value }));
  const startDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => { drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId); draw(event); };
  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !canvasRef.current) return;
    const canvas = canvasRef.current; const rect = canvas.getBoundingClientRect(); const context = canvas.getContext('2d'); if (!context) return;
    context.lineWidth = 2; context.lineCap = 'round'; context.strokeStyle = '#172b4d'; context.lineTo((event.clientX - rect.left) * (canvas.width / rect.width), (event.clientY - rect.top) * (canvas.height / rect.height)); context.stroke(); context.beginPath(); context.moveTo((event.clientX - rect.left) * (canvas.width / rect.width), (event.clientY - rect.top) * (canvas.height / rect.height)); setSigned(true);
  };
  const stopDrawing = () => { drawing.current = false; canvasRef.current?.getContext('2d')?.beginPath(); };
  const clearSignature = () => { const canvas = canvasRef.current; canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height); setSigned(false); };
  const selectDocuments = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files || []);
    const allowed = selected.filter((file) => (file.type.startsWith('image/') || file.type === 'application/pdf') && file.size <= 8 * 1024 * 1024);
    if (allowed.length !== selected.length) toast.error('Only image and PDF files can be uploaded');
    if (documents.length + allowed.length > 5) {
      toast.error('You can upload up to 5 supporting documents');
      return;
    }
    setDocuments((previous) => [...previous, ...allowed]);
    event.currentTarget.value = '';
  };
  const removeDocument = (index: number) => setDocuments((previous) => previous.filter((_, documentIndex) => documentIndex !== index));
  const formatFileSize = (size: number) => size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;

  const downloadChanges = async () => {
    if (!id) return;
    try {
      setDownloadingChanges(true);
      const response = await bookingApi.getCcaChanges(id);
      const changes = response.data.data;
      if (!changes.length) {
        toast('No CCA changes have been recorded yet.');
        return;
      }
      const csvCell = (value: unknown) => {
        let text = String(value ?? '');
        if (/^[=+@-]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
      };
      const rows = [
        ['Changed At', 'Field', 'Previous Value', 'New Value'],
        ...changes.map(change => [
          new Date(change.changed_at).toLocaleString(),
          change.label,
          change.old_value,
          change.new_value,
        ]),
      ];
      const csv = `\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}`;
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `CCA-${(data?.booking.pnr || 'booking').replace(/[^a-z0-9_-]/gi, '-')}-changes.csv`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to download CCA changes');
    } finally {
      setDownloadingChanges(false);
    }
  };

  const downloadPdf = async () => {
    if (!id) return;
    try {
      setDownloadingPdf(true);
      const response = await bookingApi.getCcaReport(id);
      const report = response.data.data;
      setData(report);
      const previousTitle = document.title;
      document.title = `CCA-${report.booking.pnr || 'booking'}`;
      window.setTimeout(() => {
        window.print();
        window.setTimeout(() => { document.title = previousTitle; }, 1000);
      }, 100);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to download CCA report');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const send = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      await bookingApi.sendCca(id, {
        ...form,
        customer_email: customerEmail,
        passenger_names: passengerNames,
        airline_pnr: airlinePnr,
      });
      toast.success('CCA link sent successfully');
      navigate('/bookings/all', { replace: true });
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to send CCA');
    } finally {
      setSubmitting(false);
    }
  };
  const submit = async () => {
    setSubmitError('');
    if (!token) { setSubmitError('This secure CCA link is missing or invalid.'); return; }
    if (!data) { setSubmitError('CCA data is still loading. Please try again.'); return; }
    if (!canvasRef.current) { setSubmitError('Signature pad is unavailable. Please reload the form.'); return; }
    const missingFields = [
      !pnr.trim() && 'PNR',
      (!Number.isFinite(Number(amount)) || Number(amount) <= 0) && 'Amount',
      !passengerNames.some((name) => name.trim()) && 'Passenger name',
      !signed && 'Signature',
      !form.contact_no && 'Contact number',
    ].filter(Boolean) as string[];
    if (missingFields.length > 0) { setSubmitError(`Please complete: ${missingFields.join(', ')}.`); toast.error('Please complete the required CCA fields'); return; }
    const body = new FormData(); Object.entries(form).filter(([key]) => !isCustomerView || key !== 'billing_address').forEach(([key, value]) => body.append(key, value)); body.append('payment_option', paymentOption); body.append('pnr', pnr); body.append('amount', amount); body.append('passenger_names', JSON.stringify(passengerNames)); body.append('signature_data', canvasRef.current.toDataURL('image/png')); documents.forEach((file) => body.append('documents', file));
    try {
      setSubmitting(true);
      const response = await bookingApi.submitPublicCca(token, body);
      if (response.data.data?.paymentUrl) { setSubmitted(true); window.location.assign(response.data.data.paymentUrl); return; }
      throw new Error('The demo payment link was not returned');
    } catch (error: any) { const message = error?.response?.data?.message || error?.message || 'Failed to create payment link. Please try again.'; setSubmitError(message); toast.error(message); } finally { setSubmitting(false); }
  };

  const sendFinal = async () => {
    if (!token || !savedPaymentLinkToken || !paymentDetailsSaved) {
      setSubmitError('Save the payment details before sending this CCA.');
      return;
    }
    try {
      setSubmitting(true);
      await bookingApi.finalizePublicCca(token, { customer_link_token: savedPaymentLinkToken });
      setSubmitted(true);
      setPaymentDetailsSaved(false);
      toast.success('CCA sent successfully');
    } catch (error: any) {
      const message = error?.response?.data?.message || 'Failed to send CCA. Please try again.';
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'w-full h-10 px-3 text-sm border border-gray-200 rounded-lg bg-white text-black placeholder:text-gray-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ' +
    'read-only:bg-gray-50 read-only:text-black';
  const textareaClass =
    'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-black placeholder:text-gray-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition resize-y ' +
    'read-only:bg-gray-50 read-only:text-black';
  const labelCls = 'block text-[12px] sm:text-[13px] font-medium text-black mb-1';

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-10 flex items-center justify-center gap-3 text-sm text-black">
            <svg className="w-5 h-5 animate-spin text-[rgb(97,118,101)]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading CCA...
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
          <div className="p-10 flex items-center justify-center gap-3 text-sm text-black">
            <svg className="w-5 h-5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
            </svg>
            CCA unavailable.
          </div>
        </div>
      </div>
    );
  }

  const { booking, cca, content } = data;
  const readOnly = cca.status === 'DONE';

  return (
    <div id="cca-print-area" className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5 font-normal tracking-normal">

      {/* ---------- Page header ---------- */}
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-black/60">
                {isCustomerView ? 'Customer Secure Form' : 'Booking CCA'}
              </p>
              <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight">
                Credit Card Authorization Form
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-[12px] sm:text-sm text-black">
                  PNR: <span className="font-mono font-semibold text-black">{booking.pnr || '-'}</span>
                </p>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium text-black ${
                  cca.status === 'DONE'
                    ? 'border-emerald-200 bg-emerald-50'
                    : cca.status === 'SENT'
                      ? 'border-amber-200 bg-amber-50'
                      : 'border-gray-200 bg-gray-50'
                }`}>
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                    cca.status === 'DONE' ? 'bg-emerald-500' : cca.status === 'SENT' ? 'bg-amber-500' : 'bg-gray-400'
                  }`} />
                  {cca.status}
                </span>
              </div>
            </div>
          </div>

          {!isCustomerView && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="cca-no-print self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                         bg-white border border-gray-200 text-black hover:bg-gray-50 active:scale-[0.98] transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
          )}
          {canDownload && (
            <div className="cca-no-print flex flex-wrap gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={downloadPdf}
                disabled={!data || downloadingPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg bg-[rgb(97,118,101)] text-white hover:bg-[rgb(80,100,85)] disabled:opacity-50"
              >
                {downloadingPdf ? 'Preparing...' : 'Download PDF'}
              </button>
              <button
                type="button"
                onClick={downloadChanges}
                disabled={!data || downloadingChanges}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg bg-white border border-gray-200 text-black hover:bg-gray-50 disabled:opacity-50"
              >
                {downloadingChanges ? 'Preparing...' : 'Download Changes'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ---------- Customer Details ---------- */}
      <Section
        title="Customer Details"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Passenger&apos;s Name</label>
            <div className="space-y-2">
              {passengerNames.map((name, index) => (
                <input
                  key={`passenger-${index}`}
                  value={name}
                  readOnly={readOnly}
                  onChange={(event) =>
                    setPassengerNames((previous) =>
                      previous.map((item, itemIndex) => (itemIndex === index ? event.target.value : item))
                    )
                  }
                  className={fieldClass}
                />
              ))}
            </div>
            <span className="text-[11px] text-black/60 mt-1 inline-block">Add More</span>
          </div>
          <div>
            <label className={labelCls}>Airline PNR</label>
            <input
              value={airlinePnr}
              readOnly={readOnly}
              onChange={(event) => setAirlinePnr(event.target.value)}
              className={`${fieldClass} font-mono`}
            />
            <label className={`${labelCls} mt-4`}>Customer Email</label>
            <input
              type="email"
              value={customerEmail}
              readOnly={readOnly || isCustomerView}
              onChange={(event) => setCustomerEmail(event.target.value)}
              className={fieldClass}
            />
          </div>
        </div>
      </Section>

      {/* ---------- Booking Details ---------- */}
      <Section
        title="Booking Details"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        }
      >
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
          <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
            <p className="text-[10px] uppercase tracking-wider font-medium text-black mb-0.5">PNR</p>
            {isCustomerView && !readOnly
              ? <input aria-label="PNR" value={pnr} onChange={(event) => setPnr(event.target.value)} className={`${fieldClass} font-mono`} />
              : <p className="text-[13px] font-mono font-semibold text-black">{pnr || '-'}</p>}
          </div>
          <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
            <p className="text-[10px] uppercase tracking-wider font-medium text-black mb-0.5">Route</p>
            <p className="text-[13px] font-medium text-black break-words">
              {booking.from} → {booking.destination}
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
            <p className="text-[10px] uppercase tracking-wider font-medium text-black mb-0.5">Fare</p>
            {isCustomerView && !readOnly
              ? <div className="flex items-center gap-2"><span className="text-sm text-black">{booking.currency}</span><input aria-label="Amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className={fieldClass} /></div>
              : <p className="text-[13px] font-semibold text-black">{booking.currency} {Number(amount || 0).toFixed(2)}</p>}
          </div>
        </div>

        {(isCustomerView ? firstItineraryImage(booking.itinerary_html || '') : booking.itinerary_html) ? (
          <div className="prose prose-sm max-w-none mt-4 border-t border-gray-100 pt-4 text-black break-words overflow-x-auto"
               dangerouslySetInnerHTML={{ __html: isCustomerView ? firstItineraryImage(booking.itinerary_html || '') : booking.itinerary_html || '' }} />
        ) : (
          <p className="mt-4 text-sm text-black/60">No itinerary available.</p>
        )}
      </Section>

      {/* ---------- Billing Information ---------- */}
      <Section
        title="Billing Information"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
            <p className="text-[13px] leading-6 text-black">{content.billing}</p>
          </div>
          <div>
            <label className={labelCls}>Remarks</label>
            <textarea
              value={form.remarks}
              readOnly={readOnly}
              onChange={(event) => setField('remarks', event.target.value)}
              rows={3}
              className={textareaClass}
            />
          </div>
        </div>
      </Section>

      {/* ---------- Supporting Documents ---------- */}
      <Section
        title="Supporting Document Notice"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        }
      >
        <p className="text-sm leading-6 text-black">{content.supporting}</p>

        {isCustomerView && !readOnly && (
          <div className="mt-4 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 p-4">
            <label className="flex flex-col items-center justify-center gap-2 cursor-pointer text-center">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-[rgb(97,118,101)] border border-gray-200">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 0115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </span>
              <span className="text-sm font-semibold text-black">Choose supporting files</span>
              <span className="text-[12px] text-black/60">PDF or image files, up to 5 documents and 8 MB per file.</span>
              <input type="file" multiple accept="image/*,.pdf" onChange={selectDocuments} className="sr-only" />
            </label>
            {documents.length > 0 && (
              <div className="mt-4 space-y-2">
                {documents.map((file, index) => (
                  <div key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-black">{file.name}</p>
                      <p className="text-xs text-black/60">{formatFileSize(file.size)}</p>
                    </div>
                    <button type="button" onClick={() => removeDocument(index)} className="shrink-0 rounded-lg bg-red-50 px-2.5 py-1 text-[12px] font-medium text-red-600 hover:bg-red-100 transition">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {cca.supporting_documents && cca.supporting_documents.length > 0 && (
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-wider font-medium text-black mb-2">Submitted documents</p>
            <div className="space-y-2">
              {cca.supporting_documents.map((document) => (
                <a
                  key={document.url}
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-[rgb(97,118,101)] hover:bg-gray-50 hover:border-gray-300 transition"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <svg className="w-4 h-4 shrink-0 text-gray-400 group-hover:text-[rgb(97,118,101)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <span className="truncate">{document.name}</span>
                  </span>
                  <span className="shrink-0 text-xs text-black/60 group-hover:text-[rgb(97,118,101)]">Open</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </Section>

      {/* ---------- Terms & Conditions ---------- */}
      <Section
        title="Terms & Conditions"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        }
      >
        <div className="space-y-4 text-sm leading-6 text-black">
          {content.terms.map((item) => <p key={item}>{item}</p>)}

          <div>
            <h3 className="font-semibold text-black mb-1">Travelers Name</h3>
            <p>{content.travelerTerms}</p>
          </div>

          <div>
            <h3 className="font-semibold text-black mb-1">Fare Policy</h3>
            <p className="whitespace-pre-line">{content.farePolicy}</p>
          </div>

          <div>
            <h3 className="font-semibold text-black mb-1">Payment Policy</h3>
            <ol className="list-decimal pl-5 space-y-1">
              {content.paymentPolicy.map((item) => <li key={item}>{item}</li>)}
            </ol>
          </div>

          <div>
            <h3 className="font-semibold text-black mb-1">Credit Card Declines</h3>
            <p>{content.creditDeclines}</p>
          </div>

          <div>
            <h3 className="font-semibold text-black mb-1">Cancellations and Exchanges</h3>
            <p className="whitespace-pre-line">{content.cancellations}</p>
          </div>

          <p>{content.finalText}</p>
        </div>
      </Section>

      {/* ---------- Signature ---------- */}
      {(isCustomerView || cca.signature_data) && (
        <Section
          title="Signature"
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          }
        >
        <>
          {readOnly ? (
            cca.signature_data ? (
              <div className="inline-block rounded-lg border border-gray-200 bg-gray-50 p-2">
                <img src={cca.signature_data} alt="Customer signature" className="max-w-full sm:max-w-xs h-auto rounded" />
              </div>
            ) : (
              <p className="text-sm text-black">CCA submitted successfully.</p>
            )
          ) : paymentDetailsSaved ? (
            <p className="text-sm text-black">Your signature has been saved with this CCA.</p>
          ) : (
            <div>
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={700}
                  height={180}
                  onPointerDown={startDrawing}
                  onPointerMove={draw}
                  onPointerUp={stopDrawing}
                  onPointerLeave={stopDrawing}
                  className="w-full max-w-2xl h-44 border-2 border-dashed border-gray-300 rounded-lg touch-none bg-gray-50/50"
                />
                {!signed && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 text-black/50 text-[13px] font-medium">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                      Sign here
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={clearSignature}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-lg
                           border border-gray-200 text-black bg-white hover:bg-gray-50 hover:border-gray-300
                           active:scale-[0.98] transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Clear signature
              </button>
            </div>
          )}
          {!isCustomerView && cca.customer_ip_address && (
            <p className="mt-4 text-sm text-black">
              Customer IP Address: <span className="font-medium">{cca.customer_ip_address}</span>
            </p>
          )}
        </>
        </Section>
      )}

      {/* ---------- Payment Links ---------- */}
      {isCustomerView && (
      <Section
        title="Payment Method"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        }
      >
        {/* Status strip */}
        <div className={`flex items-start gap-2.5 rounded-lg border p-3 ${
          paymentDetailsSaved
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-gray-50 border-gray-200'
        }`}>
          {paymentDetailsSaved ? (
            <svg className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4 mt-0.5 text-[rgb(97,118,101)] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-black">
              {paymentDetailsSaved ? 'Payment details saved' : 'Choose a payment method'}
            </p>
            <p className="text-[12px] text-black/60 mt-0.5 leading-relaxed">
              {paymentDetailsSaved
                ? 'Review the form above, then click Send to finalize the CCA.'
                : 'Select how you want to complete the payment for this booking.'}
            </p>
          </div>
        </div>

        {/* Option cards — only when not yet saved */}
        {!paymentDetailsSaved && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([
              ['SELF_PAYMENT', 'Self Payment', 'Choose the demo self payment flow.', 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8'],
              ['GIVE_CARD_DETAILS', 'Give Card Details', 'Choose the demo details flow. No card information is collected.', 'M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'],
            ] as const).map(([value, title, description, iconPath]) => {
              const selected = paymentOption === value;
              return (
                <label
                  key={value}
                  className={`relative flex gap-3 rounded-lg border p-4 transition ${
                    selected
                      ? 'border-[rgb(97,118,101)] bg-[rgb(97,118,101)]/5'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  } ${readOnly ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 ${
                    selected
                      ? 'bg-[rgb(97,118,101)] text-white'
                      : 'bg-gray-100 text-black'
                  }`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={iconPath} />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="block text-sm font-semibold text-black">{title}</span>
                      <input
                        type="radio"
                        name="payment_option"
                        value={value}
                        checked={selected}
                        disabled={readOnly}
                        onChange={() => setPaymentOption(value)}
                        className="accent-[rgb(97,118,101)] shrink-0"
                      />
                    </span>
                    <span className="mt-1 block text-xs text-black/60 leading-relaxed">{description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Action button */}
        {isCustomerView && !readOnly && !paymentDetailsSaved && (
          <button
            type="button"
            onClick={submit}
            disabled={submitting || submitted}
            className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg
                       bg-[rgb(97,118,101)] px-6 py-2.5 text-sm font-medium text-white
                       hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition
                       disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Creating payment link...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                Do Payment
              </>
            )}
          </button>
        )}
      </Section>
      )}

      {/* ---------- Status / error banners ---------- */}
      {submitted && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
          <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm font-medium text-black leading-relaxed">
            CCA submitted successfully. This secure link can no longer be used.
          </p>
        </div>
      )}

      {submitError && !submitted && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
          </svg>
          <p className="text-sm font-medium text-black leading-relaxed">{submitError}</p>
        </div>
      )}

      {/* ---------- Actions ---------- */}
      <div className="cca-no-print flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-3 pb-4">
        {!isCustomerView && cca.status !== 'DONE' && (
          <button
            type="button"
            onClick={send}
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-[rgb(97,118,101)] text-white text-sm font-medium
                       rounded-lg hover:bg-[rgb(80,100,85)]
                       active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Sending...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Send Now
              </>
            )}
          </button>
        )}

        {isCustomerView && paymentDetailsSaved && !submitted && (
          <button
            type="button"
            onClick={sendFinal}
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-[rgb(97,118,101)] text-white text-sm font-medium
                       rounded-lg hover:bg-[rgb(80,100,85)]
                       active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Sending...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Send
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default CcaPage;
