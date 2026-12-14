import { formatPacificDateTime } from '../../utils/pacificTime';
import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingEmailRecord, type BookingRecord } from '../../services/bookingApi';
import { emailTemplateApi } from '../../services/masterApi';
import type { EmailTemplate } from '../../types/master';

interface BookingEmailComposerProps {
  booking: BookingRecord;
  canSend: boolean;
  onClose: () => void;
}

const BookingEmailComposer: React.FC<BookingEmailComposerProps> = ({ booking, canSend, onClose }) => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [cancellationCharge, setCancellationCharge] = useState('');
  const [history, setHistory] = useState<BookingEmailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      emailTemplateApi.getAll({ page: 1, limit: 200 }),
      bookingApi.getEmails(booking._id),
    ]).then(([templatesRes, historyRes]) => {
      if (!active) return;
      setTemplates((templatesRes.data.data || []).filter((template) => template.status === 'Enabled'));
      setHistory(historyRes.data.data || []);
    }).catch(() => {
      if (active) toast.error('Failed to load email templates or history');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [booking._id]);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template._id === selectedTemplateId),
    [templates, selectedTemplateId]
  );
  const isCancellationTemplate = selectedTemplate?.Template_Type === 'Cancellation';
  const emailBody = (selectedTemplate?.email_body || '').replace(/\[total_Fare\]/gi, cancellationCharge || '[total_Fare]');
  const displayEmail = (value: string) => {
    if (canSend) return value;
    const at = value.indexOf('@');
    return at < 0 ? '*'.repeat(value.length) : `${'*'.repeat(Math.max(3, at))}${value.slice(at)}`;
  };

  const sendEmail = async () => {
    if (!canSend || !selectedTemplateId || !booking.email || (isCancellationTemplate && cancellationCharge.trim() === '')) return;
    setSending(true);
    try {
      const response = await bookingApi.sendEmail(booking._id, {
        to: booking.email,
        template_id: selectedTemplateId,
        ...(isCancellationTemplate ? { cancellation_charge: cancellationCharge } : {}),
      });
      if (!response.data?.success) {
        throw new Error((response.data as any)?.message || 'The email was not accepted for delivery');
      }
      toast.success('Email accepted for delivery');
      onClose();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Send Email</h2>
          <p className="text-sm text-gray-500">Booking {booking.pnr || '—'}</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100">Close</button>
      </div>

      <div className="grid w-full gap-4">
        {!canSend && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">The View Booking Contact Details permission is required to send email to the saved customer address.</p>}
        <label className="space-y-1 text-sm font-medium text-gray-700">To
          <input type="email" readOnly value={displayEmail(booking.email || '')} placeholder="Customer email unavailable" className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-normal text-gray-700" />
        </label>
        <label className="space-y-1 text-sm font-medium text-gray-700">Select Template
          <select value={selectedTemplateId} onChange={(event) => { setSelectedTemplateId(event.target.value); setCancellationCharge(''); }} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-normal text-gray-700">
            <option value="">Please Select Template</option>
            {templates.map((template) => <option key={template._id} value={template._id}>{template.tamplate_name}</option>)}
          </select>
        </label>
        {isCancellationTemplate && (
          <label className="space-y-1 text-sm font-medium text-gray-700">Cancelation charge
            <input type="number" min="0" step="0.01" required value={cancellationCharge} onChange={(event) => setCancellationCharge(event.target.value)} placeholder="Enter cancellation charge" className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-normal text-gray-700" />
          </label>
        )}
        <label className="space-y-1 text-sm font-medium text-gray-700">Subject
          <input readOnly value={selectedTemplate?.email_sub || ''} className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-normal text-gray-700" />
        </label>
        <div className="space-y-1 text-sm font-medium text-gray-700">Email Body
          <iframe title="Selected email template body" sandbox="" srcDoc={emailBody} className="h-[32rem] w-full rounded-lg border border-gray-200 bg-white" />
        </div>
        <button type="button" disabled={!canSend || !selectedTemplateId || !booking.email || sending || loading || (isCancellationTemplate && !cancellationCharge.trim())} onClick={() => void sendEmail()} className="w-fit rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
          {sending ? 'Sending…' : 'Send Email'}
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200">
        <h3 className="bg-sky-900 px-4 py-2 text-sm font-semibold text-white">Total Send Email</h3>
        {loading ? <p className="p-4 text-sm text-gray-500">Loading…</p> : history.length === 0 ? <p className="p-4 text-sm text-gray-500">No emails sent for this booking.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs text-gray-600"><tr><th className="px-4 py-2">Subject</th><th className="px-4 py-2">To</th><th className="px-4 py-2">Template</th><th className="px-4 py-2">Add Date</th><th className="px-4 py-2">Add By</th><th className="px-4 py-2">Status</th></tr></thead><tbody>{history.map((email) => <tr key={email._id} className="border-t border-gray-100"><td className="px-4 py-2">{email.subject}</td><td className="px-4 py-2">{displayEmail(email.to)}</td><td className="px-4 py-2">{email.template_name}</td><td className="px-4 py-2">{formatPacificDateTime(email.sent_at)}</td><td className="px-4 py-2">{email.sent_by || '—'}</td><td className="px-4 py-2 text-emerald-700">Sent</td></tr>)}</tbody></table></div>
        )}
      </div>
    </section>
  );
};

export default BookingEmailComposer;
