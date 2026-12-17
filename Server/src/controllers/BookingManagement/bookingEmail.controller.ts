import { Request, Response } from 'express';
import BookingModel from '../../models/Bookings/bookings.model';
import BookingEmail from '../../models/Bookings/bookingEmail.model';
import { EmailTemplate } from '../../models/ManageMasters/EmailTemplate.model';
import { RolePermission } from '../../models/Auth/RolePermission.model';
import { sendEmail } from '../../services/email.service';
import { verifyToken } from '../../services/token.service';

// Escape HTML values before inserting them into email templates
const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Parse monetary values safely
const parseAmount = (value: unknown): number | null => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return null;
  }

  const amount = Number(value);

  return Number.isFinite(amount) ? amount : null;
};

// Convert two-decimal currency amounts into integer minor units
const toMinorUnits = (amount: number): number =>
  Math.round(amount * 100);

// Format monetary amounts
const formatAmount = (amount: number | null): string =>
  amount === null ? '' : (amount / 100).toFixed(2);

// Sanitize itinerary HTML
const safeItineraryHtml = (value: string): string =>
  value
    .replace(
      /<\s*(script|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
      ''
    )
    .replace(
      /\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,
      ''
    )
    .replace(
      /(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi,
      '$1="#"'
    );

// Generate itinerary HTML
const buildItineraryHtml = (booking: any): string => {
  if (booking.itinerary_html?.trim()) {
    return safeItineraryHtml(booking.itinerary_html);
  }

  const passengers = (booking.pax || [])
    .map((passenger: any) =>
      [
        passenger.first_name,
        passenger.middle_name,
        passenger.last_name,
      ]
        .filter(Boolean)
        .map(escapeHtml)
        .join(' ')
    )
    .filter(Boolean)
    .join(', ');

  return `
    <table role="presentation" cellspacing="0" cellpadding="6"
      style="border-collapse:collapse;border:1px solid #ddd">
      <tr>
        <td><strong>Confirmation</strong></td>
        <td>${escapeHtml(booking.pnr)}</td>
      </tr>
      <tr>
        <td><strong>Trip</strong></td>
        <td>${escapeHtml(booking.from)} to ${escapeHtml(booking.destination)}</td>
      </tr>
      <tr>
        <td><strong>Departure</strong></td>
        <td>${escapeHtml(booking.departure_date)}</td>
      </tr>
      ${
        booking.return_date
          ? `
            <tr>
              <td><strong>Return</strong></td>
              <td>${escapeHtml(booking.return_date)}</td>
            </tr>
          `
          : ''
      }
      ${
        passengers
          ? `
            <tr>
              <td><strong>Travelers</strong></td>
              <td>${passengers}</td>
            </tr>
          `
          : ''
      }
    </table>
  `;
};

// Populate email template placeholders
const populateTemplate = (
  templateBody: string,
  booking: any,
  cancellationCharge?: string,
  freeFlowText: Record<string, string> = {}
): string => {
  const bodyLooksLikeHtml = /<\/?[a-z][\s\S]*?>/i.test(templateBody);

  let html = bodyLooksLikeHtml
    ? templateBody
    : `<div style="font-family:Arial,sans-serif;line-height:1.5;white-space:normal">${escapeHtml(templateBody).replace(/\r?\n/g, '<br>')}</div>`;

  const cardDigits = String(booking.card_number || '').replace(/\D/g, '');

  const address =
    booking.billing_address ||
    [
      booking.address,
      booking.address1,
      booking.city,
      booking.state,
      booking.pincode,
      booking.country_code,
    ]
      .filter(Boolean)
      .join(', ');

  // ORIGINAL BOOKING FARE
  // This value must never be replaced by the cancellation charge.
  const originalFareAmount = parseAmount(booking.total_amount);

  const originalFareMinor =
    originalFareAmount !== null
      ? toMinorUnits(originalFareAmount)
      : null;

  // CANCELLATION CHARGE
  // Only available for cancellation email templates.
  const cancellationChargeValue =
    cancellationCharge !== undefined
      ? parseAmount(cancellationCharge)
      : null;

  const cancellationChargeMinor =
    cancellationChargeValue !== null
      ? toMinorUnits(cancellationChargeValue)
      : null;

  // REFUND AMOUNT
  // Original Fare - Cancellation Charge
  const refundMinor =
    originalFareMinor !== null &&
    cancellationChargeMinor !== null
      ? originalFareMinor - cancellationChargeMinor
      : null;

  const passengers = (booking.pax || []).map((passenger: any) => ({
    name: [
      passenger.first_name,
      passenger.middle_name,
      passenger.last_name,
    ]
      .filter(Boolean)
      .join(' '),

    dob: passenger.dob || '',
    gender: passenger.gender || '',
  }));

  const passengerName = passengers
    .map((p: any) => p.name)
    .filter(Boolean)
    .join(', ');

  const passengerDOB = passengers
    .map((p: any) => p.dob)
    .filter(Boolean)
    .join(', ');

  const passengerGender = passengers
    .map((p: any) => p.gender)
    .filter(Boolean)
    .join(', ');

  const departureCity = booking.from || '';
  const arrivalCity = booking.destination || '';
  const travelDate = booking.departure_date || '';

  const bookingRef = String(booking.airline_pnr || '').trim() || String(booking.gk_pnr || '').trim();

  const replacements: Record<string, string> = {
    pnr_number: escapeHtml(booking.pnr),
    airline_pnr: escapeHtml(booking.airline_pnr),
    customer_name: escapeHtml(booking.customer_name),
    airline_name: escapeHtml(booking.airline_name),
    gk_pnr: escapeHtml(booking.gk_pnr),
    bookingref: escapeHtml(bookingRef),

    passenger_name: escapeHtml(passengerName),
    passenger_dob: escapeHtml(passengerDOB),
    passenger_gender: escapeHtml(passengerGender),

    departure_city: escapeHtml(departureCity),
    arrival_city: escapeHtml(arrivalCity),
    travel_date: escapeHtml(travelDate),

    // Original booking fare
    total_Fare: escapeHtml(formatAmount(originalFareMinor)),

    // Cancellation charge entered by the agent
    cancellation_charge: escapeHtml(
      formatAmount(cancellationChargeMinor)
    ),

    // Actual refundable amount
    refund_amount: escapeHtml(formatAmount(refundMinor)),

    fare_currency: escapeHtml(booking.currency),

    // Card details: never expose the complete card number
    cardholder_name: escapeHtml(booking.card_holder_name),

    credit_card_first_twelve:
      cardDigits.length >= 4 ? '************' : '',

    credit_card_last_four_digit: cardDigits.slice(-4),

    card_expiry_month: escapeHtml(booking.card_expiry_month),
    card_expiry_year: escapeHtml(booking.card_expiry_year),
    card_type: escapeHtml(booking.card_type),

    itin_details: buildItineraryHtml(booking),
    booking_creation_itinerary: safeItineraryHtml( booking.booking_creation_itinerary_html || '' ),

    billing_address: escapeHtml(address),

    customer_phone_number: escapeHtml(
      booking.billing_phone || booking.alternate_phone
    ),

    merchant_type: escapeHtml(booking.merchant),
    add_by_agent: escapeHtml(booking.add_by),

    charged_time: booking.charged_time
      ? escapeHtml(
          new Date(booking.charged_time).toLocaleDateString('en-US')
        )
      : '',

    created_at_date: booking.createdAt
      ? escapeHtml(
          new Date(booking.createdAt).toLocaleDateString('en-US')
        )
      : '',
  };

  for (const [key, value] of Object.entries(freeFlowText)) {
    replacements[`free_flow_text_${key}`] = escapeHtml(value);
  }

  // Replace all supported placeholders, including absent free-flow values.
  for (const [placeholder, value] of Object.entries(replacements)) {
    html = html.replace(
      new RegExp(`\\[${placeholder}\\]`, 'gi'),
      value
    );
  }

  html = html.replace(/\[free_flow_text_\d+\]/gi, '');

  return html;
};


// Get authenticated request user
const getRequestUser = (req: Request) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  return (req as any).user || (token ? verifyToken(token) : {}) || {};
};

// Get email sender
const getSender = (req: Request) => {
  const user = getRequestUser(req);

  return String(
    user.user_name ||
    user.name ||
    user.user_login ||
    user.login ||
    ''
  );
};

// Check booking contact permission
const canViewBookingContacts = async (
  req: Request
): Promise<boolean> => {
  const user = getRequestUser(req);

  if (
    user.isAdmin ||
    String(user.user_role || '').trim().toLowerCase() === 'admin'
  ) {
    return true;
  }

  const roleId = String(user.user_role || '').trim();

  if (!roleId) return false;

  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  })
    .select('viewBookingContacts')
    .lean();

  return Boolean(permission?.viewBookingContacts);
};

// Mask customer email
const maskEmail = (value: unknown) => {
  const email = String(value || '');
  const at = email.indexOf('@');

  if (at < 0) {
    return email ? '*'.repeat(email.length) : '';
  }

  const local = email.slice(0, at);

  return `${'*'.repeat(Math.max(3, local.length))}@${email.slice(at + 1)}`;
};

// SEND BOOKING EMAIL
export const sendBookingEmail = async (
  req: Request,
  res: Response
) => {
  try {
    if (!(await canViewBookingContacts(req))) {
      return res.status(403).json({
        success: false,
        message:
          'The View Booking Contact Details permission is required to email the saved customer address',
      });
    }

    const booking = await BookingModel.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    const to = String(booking.email || '').trim();

    const template = await EmailTemplate.findOne({
      _id: req.body.template_id,
      status: 'Enabled',
      delete_status: false,
    });

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid recipient email',
      });
    }

    if (!template) {
      return res.status(400).json({
        success: false,
        message: 'Select an enabled email template',
      });
    }

    const rawFreeFlowText = req.body.free_flow_text;
    if (rawFreeFlowText !== undefined && (rawFreeFlowText === null || typeof rawFreeFlowText !== 'object' || Array.isArray(rawFreeFlowText))) {
      return res.status(400).json({ success: false, message: 'free_flow_text must be an object with numeric keys and string values' });
    }
    const freeFlowText: Record<string, string> = {};
    for (const [key, value] of Object.entries(rawFreeFlowText || {})) {
      const numericKey = Number(key);
      if (!/^\d+$/.test(key) || !Number.isSafeInteger(numericKey) || numericKey < 1 || typeof value !== 'string') {
        return res.status(400).json({ success: false, message: 'free_flow_text must contain positive numeric keys and string values' });
      }
      freeFlowText[String(numericKey)] = value;
    }

    let cancellationCharge: string | undefined;

    // Validate cancellation charge only for cancellation templates
    if (template.Template_Type === 'Cancellation') {
      cancellationCharge = String(
        req.body.cancellation_charge ?? ''
      ).trim();

      const amount = parseAmount(cancellationCharge);
      const originalFare = parseAmount(booking.total_amount);

      if (
        !cancellationCharge ||
        amount === null ||
        originalFare === null ||
        amount < 0 ||
        originalFare < 0 ||
        toMinorUnits(amount) > toMinorUnits(originalFare)
      ) {
        return res.status(400).json({
          success: false,
          message:
            'Enter a valid cancellation charge not exceeding the original booking fare',
        });
      }
    }

    // Generate email HTML
    const html = populateTemplate(
      template.email_body,
      booking,
      cancellationCharge,
      freeFlowText
    );

    // Send email
    const sent = await sendEmail({
      to,
      subject: template.email_sub,
      html,
    });

    if (!sent) {
      return res.status(502).json({
        success: false,
        message: 'Email could not be sent',
      });
    }

    // Save email history
    const record = await BookingEmail.create({
      booking_id: String(booking._id),
      pnr: booking.pnr,
      subject: template.email_sub,
      to,
      template_name: template.tamplate_name,
      sent_by: getSender(req),
      sent_at: new Date(),
    });

    return res.json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error('Failed to send booking email:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to send email',
    });
  }
};

// LIST BOOKING EMAIL HISTORY
export const listBookingEmails = async (
  req: Request,
  res: Response
) => {
  try {
    const records = await BookingEmail.find({
      booking_id: req.params.id,
    })
      .sort({ sent_at: -1 })
      .lean();

    const canViewContacts = await canViewBookingContacts(req);

    return res.json({
      success: true,
      data: canViewContacts
        ? records
        : records.map((record) => ({
            ...record,
            to: maskEmail(record.to),
          })),
    });
  } catch (error) {
    console.error('Failed to load booking email history:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to load email history',
    });
  }
};
