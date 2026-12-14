import { Request, Response } from 'express';
import BookingModel from '../../models/Bookings/bookings.model';
import BookingEmail from '../../models/Bookings/bookingEmail.model';
import { EmailTemplate } from '../../models/ManageMasters/EmailTemplate.model';
import { RolePermission } from '../../models/Auth/RolePermission.model';
import { sendEmail } from '../../services/email.service';
import { verifyToken } from '../../services/token.service';

const escapeHtml = (value: unknown): string => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const safeItineraryHtml = (value: string): string => value
  .replace(/<\s*(script|iframe|object|embed|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
  .replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"');

const buildItineraryHtml = (booking: any): string => {
  if (booking.itinerary_html?.trim()) return safeItineraryHtml(booking.itinerary_html);
  const passengers = (booking.pax || [])
    .map((passenger: any) => [passenger.first_name, passenger.middle_name, passenger.last_name].filter(Boolean).map(escapeHtml).join(' '))
    .filter(Boolean)
    .join(', ');
  return `<table role="presentation" cellspacing="0" cellpadding="6" style="border-collapse:collapse;border:1px solid #ddd"><tr><td><strong>Confirmation</strong></td><td>${escapeHtml(booking.pnr)}</td></tr><tr><td><strong>Trip</strong></td><td>${escapeHtml(booking.from)} to ${escapeHtml(booking.destination)}</td></tr><tr><td><strong>Departure</strong></td><td>${escapeHtml(booking.departure_date)}</td></tr>${booking.return_date ? `<tr><td><strong>Return</strong></td><td>${escapeHtml(booking.return_date)}</td></tr>` : ''}${passengers ? `<tr><td><strong>Travelers</strong></td><td>${passengers}</td></tr>` : ''}</table>`;
};

const populateTemplate = (templateBody: string, booking: any, cancellationCharge?: string): string => {
  const bodyLooksLikeHtml = /<\/?[a-z][\s\S]*?>/i.test(templateBody);
  let html = bodyLooksLikeHtml
    ? templateBody
    : `<div style="font-family:Arial,sans-serif;line-height:1.5;white-space:normal">${escapeHtml(templateBody).replace(/\r?\n/g, '<br>')}</div>`;
  const cardDigits = String(booking.card_number || '').replace(/\D/g, '');
  const address = booking.billing_address || [booking.address, booking.address1, booking.city, booking.state, booking.pincode, booking.country_code].filter(Boolean).join(', ');
  const totalFare = cancellationCharge ?? (booking.total_amount == null ? '' : Number(booking.total_amount).toFixed(2));
  const replacements: Record<string, string> = {
    customer_name: escapeHtml(booking.customer_name),
    pnr_number: escapeHtml(booking.pnr),
    total_Fare: escapeHtml(totalFare),
    fare_currency: escapeHtml(booking.currency),
    // Emails must not disclose a complete card number. Show a mask and the last four digits.
    credit_card_first_twelve: cardDigits.length >= 4 ? '************' : '',
    credit_card_last_four_digit: cardDigits.slice(-4),
    itin_details: buildItineraryHtml(booking),
    cardholder_name: escapeHtml(booking.card_holder_name),
    billing_address: escapeHtml(address),
    customer_phone_number: escapeHtml(booking.billing_phone || booking.alternate_phone),
    card_expiry_month: escapeHtml(booking.card_expiry_month),
    card_expiry_year: escapeHtml(booking.card_expiry_year),
  };
  for (const [placeholder, value] of Object.entries(replacements)) {
    html = html.replace(new RegExp(`\\[${placeholder}\\]`, 'gi'), value);
  }
  return html;
};

const getRequestUser = (req: Request) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  return (req as any).user || (token ? verifyToken(token) : {}) || {};
};

const getSender = (req: Request) => {
  const user = getRequestUser(req);
  return String(user.user_name || user.name || user.user_login || user.login || '');
};

const canViewBookingContacts = async (req: Request): Promise<boolean> => {
  const user = getRequestUser(req);
  if (user.isAdmin || String(user.user_role || '').trim().toLowerCase() === 'admin') return true;
  const roleId = String(user.user_role || '').trim();
  if (!roleId) return false;
  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  }).select('viewBookingContacts').lean();
  return Boolean(permission?.viewBookingContacts);
};

const maskEmail = (value: unknown) => {
  const email = String(value || '');
  const at = email.indexOf('@');
  if (at < 0) return email ? '*'.repeat(email.length) : '';
  const local = email.slice(0, at);
  return `${'*'.repeat(Math.max(3, local.length))}@${email.slice(at + 1)}`;
};

export const sendBookingEmail = async (req: Request, res: Response) => {
  try {
    if (!await canViewBookingContacts(req)) {
      return res.status(403).json({ success: false, message: 'The View Booking Contact Details permission is required to email the saved customer address' });
    }
    const booking = await BookingModel.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const to = String(booking.email || '').trim();
    const template = await EmailTemplate.findOne({ _id: req.body.template_id, status: 'Enabled', delete_status: false });
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return res.status(400).json({ success: false, message: 'Enter a valid recipient email' });
    if (!template) return res.status(400).json({ success: false, message: 'Select an enabled email template' });

    let cancellationCharge: string | undefined;
    if (template.Template_Type === 'Cancellation') {
      cancellationCharge = String(req.body.cancellation_charge ?? '').trim();
      const amount = Number(cancellationCharge);
      if (!cancellationCharge || !Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({ success: false, message: 'Enter a valid cancellation charge' });
      }
    }

    const html = populateTemplate(template.email_body, booking, cancellationCharge);

    const sent = await sendEmail({ to, subject: template.email_sub, html });
    if (!sent) return res.status(502).json({ success: false, message: 'Email could not be sent' });

    const record = await BookingEmail.create({
      booking_id: String(booking._id), pnr: booking.pnr, subject: template.email_sub,
      to, template_name: template.tamplate_name, sent_by: getSender(req), sent_at: new Date(),
    });
    return res.json({ success: true, data: record });
  } catch (error) {
    console.error('Failed to send booking email:', error);
    return res.status(500).json({ success: false, message: 'Failed to send email' });
  }
};

export const listBookingEmails = async (req: Request, res: Response) => {
  try {
    const records = await BookingEmail.find({ booking_id: req.params.id }).sort({ sent_at: -1 }).lean();
    const canViewContacts = await canViewBookingContacts(req);
    return res.json({
      success: true,
      data: canViewContacts ? records : records.map(record => ({ ...record, to: maskEmail(record.to) })),
    });
  } catch (error) {
    console.error('Failed to load booking email history:', error);
    return res.status(500).json({ success: false, message: 'Failed to load email history' });
  }
};
