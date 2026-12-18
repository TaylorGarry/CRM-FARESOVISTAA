import { formatPacificDateTime } from '../../utils/pacificTime';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  const [freeFlowText, setFreeFlowText] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<BookingEmailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const emailBodyFrame = useRef<HTMLIFrameElement>(null);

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
  const escapeHtml = (value: string) => value
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  
const emailBody = useMemo(() => {
  const sourceBody = selectedTemplate?.email_body || '';

  // Always use the original booking fare.
  // Never use cancellationCharge for total_Fare.
  const originalFare = Number(booking.total_amount ?? 0);

  const body = sourceBody.replace(
    /\[total_Fare\]/gi,
    originalFare.toFixed(2)
  );

  const bodyLooksLikeHtml = /<\/?[a-z][\s\S]*?>/i.test(body);
  const placeholderPattern = /\[free_flow_text_(\d+)\]/gi;

  const renderInput = (rawKey: string) => {
    const key = String(Number(rawKey));

    return `<textarea
      aria-label="Free flow text ${key}"
      data-free-flow-key="${key}"
      rows="1"
      style="box-sizing:border-box;display:inline-block;vertical-align:middle;min-width:5rem;width:min(22rem,100%);min-height:1.7em;max-height:12rem;resize:vertical;overflow:auto;border:1px solid #60a5fa;border-radius:5px;background:#eff6ff;color:#1f2937;padding:2px 6px;font:inherit;line-height:1.35;"
      placeholder=""
    ></textarea>`;
  };

  let content: string;

  if (bodyLooksLikeHtml) {
    content = body.replace(
      placeholderPattern,
      (_placeholder, rawKey: string) => renderInput(rawKey)
    );
  } else {
    let cursor = 0;
    const parts: string[] = [];

    for (const match of body.matchAll(placeholderPattern)) {
      const index = match.index ?? cursor;

      parts.push(
        escapeHtml(body.slice(cursor, index)),
        renderInput(match[1])
      );

      cursor = index + match[0].length;
    }

    parts.push(escapeHtml(body.slice(cursor)));

    content = `<div style="font-family:Arial,sans-serif;line-height:1.5;white-space:pre-wrap">${parts.join('')}</div>`;
  }

  return `<!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          html,body {
            margin:0;
            padding:12px;
            max-width:100%;
            box-sizing:border-box;
            overflow-wrap:anywhere;
          }
          img,table {
            max-width:100%;
          }
          table {
            border-collapse:collapse;
          }
        </style>
      </head>
      <body>${content}</body>
    </html>`;
}, [selectedTemplate, booking.total_amount]);


  useEffect(() => {
    const doc = emailBodyFrame.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll<HTMLTextAreaElement>('[data-free-flow-key]').forEach((input) => {
      const value = freeFlowText[input.dataset.freeFlowKey || ''] || '';
      if (doc.activeElement !== input && input.value !== value) input.value = value;
    });
  }, [emailBody, freeFlowText]);

  const handleEmailBodyLoad = () => {
    const doc = emailBodyFrame.current?.contentDocument;
    if (!doc) return;
    doc.addEventListener('input', (event) => {
      const target = event.target;
      if (!target || (target as HTMLElement).tagName !== 'TEXTAREA') return;
      const input = target as HTMLTextAreaElement;
      if (!input.dataset.freeFlowKey) return;
      setFreeFlowText((current) => ({ ...current, [input.dataset.freeFlowKey!]: input.value }));
      input.style.height = 'auto';
      input.style.height = `${Math.min(input.scrollHeight, 192)}px`;
    });
  };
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
        free_flow_text: freeFlowText,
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
          <select value={selectedTemplateId} onChange={(event) => {
            const nextTemplate = templates.find((template) => template._id === event.target.value);
            const nextNumbers = new Set(Array.from(nextTemplate?.email_body?.matchAll(/\[free_flow_text_(\d+)\]/gi) || [], (match) => String(Number(match[1]))).filter((key) => key !== '0'));
            setFreeFlowText((current) => Object.fromEntries(Object.entries(current).filter(([key]) => nextNumbers.has(key))));
            setSelectedTemplateId(event.target.value);
            setCancellationCharge('');
          }} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-normal text-gray-700">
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
          <iframe ref={emailBodyFrame} title="Selected email template body" sandbox="allow-same-origin" srcDoc={emailBody} onLoad={handleEmailBodyLoad} className="h-[32rem] w-full rounded-lg border border-gray-200 bg-white" />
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
