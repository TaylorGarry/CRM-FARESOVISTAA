import crypto from 'node:crypto';
import { Request, Response } from 'express';
import BookingModel from '../../models/Bookings/bookings.model';
import CcaModel from '../../models/Bookings/cca.model';
import { Role } from '../../models/Auth/Role.model';
// CHANGED: back to original CRM CustomerLink model
import CustomerLinkModel from '../../models/Bookings/customerLink.model';
import { RolePermission } from '../../models/Auth/RolePermission.model';
import { User } from '../../models/Auth/User.model';
import cloudinary from '../../config/cloudinary';
import { sendEmail } from '../../services/email.service';
import { validateCardNumber } from '../../services/cardValidation.service';

const FORM_TEXT = {
  billing: 'As per our agreement, we will be processing, There will be a total charge of $ Tickets are NonRefundable / Non-Transferable, Name changes are not permitted, date and routing changes will be subject to Airline Penalty and Fare Difference if applicable . Fares are not guaranteed until ticketed, for any modification or changes please contact our Travel Consultant on our toll-free number 888-406-2871 Ext No  ( Consolidator Desk )',
  supporting: 'As part of the verification process, you may be required to submit supporting documentation as proof of purchase. Such documentation may include, but is not limited to: (i) a copy of the credit card used for the transaction, clearly displaying only the last four (4) digits of the card number along with the cardholder’s name; and (ii) a valid government-issued photo identification document. All documents must be legible, current, and unaltered. Failure to provide the requested documentation may result in denial of verification and/or services',
};

const terms = [
  'Tickets are Non-Refundable/Non-Transferable and name changes are not permitted.',
  'Date and routing changes will be subject to Airline Penalty and Fare Difference if any',
  'Fares are not guaranteed until ticketed.',
  'For any modification or changes please contact our Travel Consultant on 888-406-2871.',
  'All customers are advised to verify travel documents (transit visa/entry visa) for the country through which they are transiting and/or entering. We will not be responsible if proper travel documents are not available and you are denied entry or transit into a Country. We request you to consult the embassy of the country(s) you are visiting or transiting through.',
  'We value your business and look forward to serving your travel needs in near future.',
  'For any modification or any other query please contact our Travel Consultant on 888-406-2871.',
  'These terms and conditions (“terms of use”) apply to you right the moment you access and use Consolidator Desk: its services, products, and contents. This is a legal agreement between you and Consolidator Desk. You must read all the information carefully as you agree to these terms and conditions while accessing or using any services or products or contents of Consolidator Desk.',
];

const travelerTerms = 'Traveler First name and Last name must be entered during the time of reservation exactly as it appears on your Government issued identification, be it your passport, Driving License or other acceptable forms of identification depending on your type of journey (Domestic/International). Name once entered will not be changed. Some ‘Typo Error’ (Name Correction) however, is allowed, depending on Airline Terms of Use, & charges would be applicable according as per airline policy.';
const farePolicy = 'All Tickets are not guaranteed until ticketed. The fare may alter as revised by the Airline company or dealer anytime even after the confirmation of a reservation. Consolidator Desk will inform you about the fare changes if made without assuming any responsibility –financial or otherwise for any such fare alters made by the supplier.\n\nConsolidator Desk will inform you about the new fares. At that point of time you may- depending on your requirement – either purchase or cancel the product or service at the new cost. You also can cancel the booking at no cost in case there is increase in fare before ticketing and your card being charged. You’ll be charged nothing if you cancel such a booking.';
const paymentPolicy = [
  'Consolidator Desk accepts Debit Cards and Credit Cards',
  'Consolidator Desk may divide your total charge into two parts: Taxes and Airline Base. But, the combined total amount will be the same as authorized and quoted by you at the time of booking.',
  'Ticket fares doesn’t includes baggage fees of airline',
  'Tickets are guaranteed only after the ticketing is completed. The tickets will not be guaranteed upon submission of payment. In case, your credit card payment fails to proceed due to any reason, we will notify you about this within 24 hours.',
  'Third Party and International Credit & Debit Cards Payment',
  'In case you are using an International Debit Card or Credit while purchasing Plane Tickets for personal journey, or for somebody else, you need to have some specific documents for processing passenger ETickets. Documents required for the same have been mentioned below.',
  'A complete ‘Credit Card Authorization Form’',
  'A copy of identity proof issued by Government with front and back side which has photograph and signatures And copy of your card from which you are paying for the booking',
  'Airline Ticket price are not guaranteed until ticketed.',
];
const creditDeclines = 'On Credit Card being declined while processing your transaction, we will alert you about this by emailing you at your valid email id within 24 to 48 hours. In this case, neither the transaction will be processed nor the fare and any other booking details will be guaranteed.';
const cancellations = 'For all cancellation and exchanges, you agree to request at least 24 hours before scheduled departure. All flight tickets bought from us are 100% non-refundable. You, however, reserve the right to entertain refund or exchange if allowed by the airline fare rules associated with the ticket(s) issued to you. Your ticket (s) may be refunded or exchanged for the original purchase price after the deduction of applicable airline penalties, and any fare difference between the original fares paid and the fare associated with the new ticket(s).\n\nFurthermore, Consolidator Desk has the right to charge a Change/Refund fees. Consolidator Desk has no control over airline penalties associated with refunds or exchanges.\n\nIf you travel internationally, you may often be offered to travel in more than one airline. Each airline has formed its own set of fare rules. If more than one set of fare rules are applied to the total fare, the most restrictive rules will be applicable to the entire fare.';

const signedDocumentUrl = (document: { url: string; public_id?: string; resource_type?: string }) => {
  let publicId = document.public_id;
  let resourceType = document.resource_type || 'raw';

  if (!publicId) {
    const match = document.url.match(/\/((?:image|raw|video))\/upload\/(?:v\d+\/)?(.+)$/);
    if (match) {
      resourceType = match[1];
      publicId = decodeURIComponent(match[2]);
    }
  }

  if (!publicId) return document.url;
  return cloudinary.url(publicId, { secure: true, sign_url: true, type: 'upload', resource_type: resourceType });
};
const finalText = 'Thanks for spending your valuable time and using Consolidator Desk. For using the website, you are authorized to agree with the aforementioned ‘Terms of Use’. If you are reluctant or don’t agree with any of the conditions.';

const escapeEmailHtml = (value: unknown): string => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const safeCcaItineraryHtml = (value: unknown): string => String(value || '')
  .replace(/<\s*(script|iframe|object|embed|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
  .replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1="#"');

const buildCcaAuthorizationEmail = (booking: any, link: string): string => {
  const passengers = (booking.pax || []).map((passenger: any) => `<li><strong>Full Name:</strong> ${escapeEmailHtml([passenger.first_name, passenger.middle_name, passenger.last_name].filter(Boolean).join(' '))}<br><strong>Date of Birth:</strong> ${escapeEmailHtml(passenger.dob || 'Not provided')}<br><strong>Gender:</strong> ${escapeEmailHtml(passenger.gender || 'Not provided')}</li>`).join('');
  const itinerary = String(booking.booking_creation_itinerary_html || '').trim()
    ? safeCcaItineraryHtml(booking.booking_creation_itinerary_html)
    : `<p>${escapeEmailHtml(booking.from || 'Not provided')} to ${escapeEmailHtml(booking.destination || 'Not provided')}<br>Departure: ${escapeEmailHtml(booking.departure_date || 'Not provided')}<br>Return: ${escapeEmailHtml(booking.return_date || 'Not applicable')}</p>`;
  const currency = escapeEmailHtml(booking.currency || '');
  const rawFare = Number(booking.total_amount);
  const fare = Number.isFinite(rawFare) ? rawFare.toFixed(2) : escapeEmailHtml(booking.total_amount || '');
  const amount = `${currency} ${fare}`.trim();
  const cardType = escapeEmailHtml(booking.card_type || 'card');
  const cardDigits = String(booking.card_number || '').replace(/\D/g, '');
  const lastFour = escapeEmailHtml(cardDigits.slice(-4) || 'Not provided');
  const merchant = escapeEmailHtml(booking.merchant || 'merchant');
  const agent = escapeEmailHtml(booking.add_by || 'Reservation Desk');

  return `<div style="font-family:Arial,sans-serif;line-height:1.55;color:#222">
    <p>Dear ${escapeEmailHtml(booking.customer_name || 'Customer')},</p>
    <p>As per your request, we are proceeding with the preparation of new air/package/car/hotel reservation/ change in existing reservation/ cancellation with credit/refund on existing reservation.</p>
    <p>Before we proceed with processing, kindly review all the details mentioned below carefully. Please reply to this email with your explicit confirmation and authorization to proceed.</p>
    <h3>1. Traveler's Details</h3><ol>${passengers || '<li>Traveler details not provided.</li>'}</ol>
    <h3>2. Flight Details</h3>${itinerary}
    <h3>3. Ticket Conditions &amp; Baggage Allowance</h3><ol>
    <li><strong>Changes:</strong> Permitted subject to applicable fee and fare differences may apply / Non-Changeable</li>
    <li><strong>Cancellation:</strong> Non-Refundable. Cancellation permitted for credit only.</li>
    <li><strong>Personal Item:</strong> 1 per passenger / Not Included.</li>
    <li><strong>Carry-on Baggage:</strong> 1 free carry-on per passenger / Not Included.</li>
    <li><strong>Checked Baggage:</strong> 2 checked bags per passenger / Not Included.</li></ol>
    <h3>4. Payment Details</h3><ul><li><strong>Total Authorized Amount:</strong> ${amount} (inclusive of all applicable taxes).</li>
    <li><strong>Payment Method:</strong> ${cardType}</li><li><strong>Card Ending In:</strong> ${lastFour}</li>
    <li><strong>Billing Descriptor:</strong> AirlineTicket / AirFare</li></ul>
    <p>The above amount may be processed as a single transaction or multiple transactions. However, the combined amount charged will not exceed the total authorized amount of ${amount}.</p>
    <h3>5. Important Terms &amp; Conditions</h3><ol>
    <li>All flight details, including passenger names, travel dates, routing and timings, must be reviewed carefully before confirming.</li>
    <li>Date of birth and gender must match the traveler's government-issued identification document and applicable TSA Secure Flight requirements.</li>
    <li>All fares and reservations are subject to availability and are not guaranteed until tickets are issued.</li>
    <li>Date, routing and permitted name corrections/changes will be governed by the airline's fare rules and applicable policies. Additional penalties, fare differences and service fees may apply where applicable.</li>
    <li>Cancellation and refund eligibility will be determined by the applicable airline fare rules. Non-refundable fares may not qualify for a refund to the original payment method.</li>
    <li>In case of a no-show, refunds or credits, if any, will be subject to the airline's applicable policy.</li>
    <li>Eligible refunds will be processed to the original method of payment, subject to the applicable airline and payment-processing procedures.</li></ol>
    <h3>6. Customer Authorization &amp; Confirmation</h3><p>By replying to this email with the confirmation statement below, you acknowledge and confirm that:</p><ul>
    <li>You have reviewed and verified all passenger and flight details.</li><li>You understand and accept the applicable ticket conditions, baggage allowance and cancellation/change policies.</li>
    <li>You agree to the total booking amount of ${amount}.</li><li>You expressly authorize ${merchant} to charge your ${cardType} card ending in ${lastFour} for the above amount, in accordance with the payment arrangement disclosed in this email.</li>
    <li>You authorize us to proceed with the reservation and ticket issuance.</li></ul>
    <p><strong>Please reply with the authorization to process the transaction:</strong></p>
    <blockquote>"I have reviewed and verified all the reservation details, accept the applicable terms and conditions, and expressly authorize the charge of ${amount} to my ${cardType} card ending in ${lastFour} for this booking. I authorize you to proceed with my reservation and ticket issuance."</blockquote>
    <p>Should you have any questions or require clarification, please contact our customer service team at 1-888-481-3980.</p>
    <p>Regards,<br>${agent}<br>Reservation Desk</p>
    <p>To complete the Credit Card Authorization Form, use this link: <a href="${escapeEmailHtml(link)}">Complete the CCA form</a>.</p></div>`;
};

const isAdminRequest = (req: Request) => {
  const user = (req as any).user;
  return Boolean(user?.isAdmin || user?.user_role?.trim().toLowerCase() === 'admin');
};

const canAgentAccessBooking = async (req: Request, booking: any) => {
  if (isAdminRequest(req)) return true;
  const user = (req as any).user || {};
  const roleValue = String(user.user_role || '').trim();
  const numericRoleId = Number(roleValue);
  const role = await Role.findOne({
    $or: [
      ...(Number.isInteger(numericRoleId) ? [{ role_id: numericRoleId }] : []),
      { role_name: roleValue },
    ],
  }).select('role_name department_role').lean();
  const isAgent = [role?.role_name, role?.department_role]
    .some(value => String(value || '').trim().toLowerCase() === 'agent');
  if (!isAgent) return true;
  const creator = String(booking?.add_by || '').trim().toLowerCase();
  return creator === String(user.user_login || '').trim().toLowerCase() || creator === String(user.user_id || '').trim();
};

const canDownloadCcaReport = async (req: Request) => {
  if (isAdminRequest(req)) return true;
  const roleId = String((req as any).user?.user_role || '').trim();
  if (!roleId) return false;
  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  }).select('downloadCcaReport').lean();
  return Boolean(permission?.downloadCcaReport);
};

const canViewContactDetails = async (req: Request) => {
  if (isAdminRequest(req)) return true;
  const roleId = String((req as any).user?.user_role || '').trim();
  if (!roleId) return false;
  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  }).select('viewBookingContacts').lean();
  return Boolean(permission?.viewBookingContacts);
};

const canSendCca = async (req: Request) => {
  if (isAdminRequest(req)) return true;
  const roleId = String((req as any).user?.user_role || '').trim();
  if (!roleId) return false;
  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  }).select('sendCca').lean();
  return Boolean(permission?.sendCca);
};

const CCA_CHANGE_LABELS: Record<string, string> = {
  customer_email: 'Customer Email',
  passenger_names: 'Passenger Names',
  airline_pnr: 'Airline PNR',
  payment_option: 'Payment Option',
  contact_no: 'Contact Number',
  billing_address: 'Billing Address',
  remarks: 'Remarks',
  signature_data: 'Customer Signature',
  customer_ip_address: 'Customer IP Address',
  supporting_documents: 'Supporting Documents',
};

const changeValue = (field: string, value: unknown): string => {
  if (field === 'signature_data') return value ? 'Provided' : 'Not provided';
  if (field === 'supporting_documents') {
    return Array.isArray(value) ? value.map((document: any) => document.name).filter(Boolean).join(', ') : '';
  }
  if (Array.isArray(value)) return value.map(item => String(item)).join(', ');
  return value == null ? '' : String(value);
};

const ccaChanges = (previous: any, updates: Record<string, unknown>) => Object.entries(updates)
  .filter(([field]) => CCA_CHANGE_LABELS[field])
  .flatMap(([field, nextValue]) => {
    const previousValue = previous?.[field];
    if (JSON.stringify(previousValue ?? '') === JSON.stringify(nextValue ?? '')) return [];
    return [{
      field,
      label: CCA_CHANGE_LABELS[field],
      old_value: changeValue(field, previousValue),
      new_value: changeValue(field, nextValue),
      changed_at: new Date(),
    }];
  });

const maskPhone = (value: unknown) => {
  return String(value || '').replace(/\d/g, '*');
};

const maskEmail = (value: unknown) => {
  const email = String(value || '');
  const at = email.indexOf('@');
  if (at < 0) return email ? '*'.repeat(email.length) : '';
  const local = email.slice(0, at);
  return `${'*'.repeat(Math.max(3, local.length))}@${email.slice(at + 1)}`;
};

const customerCreationImage = (html: string, creatorLogin: string) => {
  const images = String(html || '').match(/<img\b[^>]*>/gi) || [];
  if (!images.length) return '';
  const creator = String(creatorLogin || '').trim().toLowerCase();
  if (!creator) return images[0];
  return images.find(image => {
    const match = image.match(/data-uploader-login\s*=\s*(["'])(.*?)\1/i);
    return match?.[2]?.trim().toLowerCase() === creator;
  }) || images[0];
};

// CHANGED: mask card number for SELF_FILL read-only view (first 4 + last 4 visible)
const maskCardNumber = (value: unknown) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length <= 8) return digits ? `${digits.slice(0, 2)}${'*'.repeat(Math.max(1, digits.length - 4))}${digits.slice(-2)}` : '';
  const grouped = digits.match(/.{1,4}/g) || [];
  return grouped.map((chunk, index) => {
    const isFirst = index === 0;
    const isLast = index === grouped.length - 1;
    return (isFirst || isLast) ? chunk : '*'.repeat(chunk.length);
  }).join(' ');
};
const maskCvv = (value: unknown) => {
  const length = String(value || '').length;
  return length ? '*'.repeat(Math.min(4, Math.max(3, length))) : '';
};

const safeBooking = (booking: any, includeContactDetails = true, customerView = false, includeCardDetails = false, includeCustomerPaymentInfo = false) => ({
  _id: booking._id,
  pnr: booking.pnr,
  airline_pnr: booking.airline_pnr,
  customer_name: booking.customer_name,
  email: includeContactDetails ? booking.email : maskEmail(booking.email),
  billing_phone: includeContactDetails ? booking.billing_phone : maskPhone(booking.billing_phone),
  alternate_phone: includeContactDetails ? booking.alternate_phone : maskPhone(booking.alternate_phone),
  customer_email: includeContactDetails ? booking.email : maskEmail(booking.email),
  pax: booking.pax,
  trip_type: booking.trip_type,
  from: booking.from,
  destination: booking.destination,
  departure_date: booking.departure_date,
  return_date: booking.return_date,
  itinerary_html: customerView ? customerCreationImage(booking.booking_creation_itinerary_html, booking.add_by) : booking.itinerary_html,
  total_amount: booking.total_amount,
  currency: booking.currency,
  billing_address: customerView
    ? (includeCustomerPaymentInfo && (booking.payment_entry_option || 'SELF_FILL') === 'SELF_FILL'
      ? booking.billing_address || booking.address || ''
      : '')
    : booking.billing_address || booking.address,
  // CHANGED: expose masked card data (SELF_FILL) or empty (CUSTOMER_FILL) to the customer view
  payment_entry_option: booking.payment_entry_option || 'SELF_FILL',
  card_number: customerView
    ? (booking.payment_entry_option === 'SELF_FILL' ? maskCardNumber(booking.card_number) : '')
    : includeCardDetails ? booking.card_number || '' : '',
  card_holder_name: customerView
    ? (booking.payment_entry_option === 'SELF_FILL' ? booking.card_holder_name || '' : '')
    : includeCardDetails ? booking.card_holder_name || '' : '',
  card_type: includeCardDetails ? booking.card_type || '' : '',
  card_expiry_month: includeCardDetails || (customerView && includeCustomerPaymentInfo && (booking.payment_entry_option || 'SELF_FILL') === 'SELF_FILL')
    ? booking.card_expiry_month || ''
    : '',
  card_expiry_year: includeCardDetails || (customerView && includeCustomerPaymentInfo && (booking.payment_entry_option || 'SELF_FILL') === 'SELF_FILL')
    ? booking.card_expiry_year || ''
    : '',
  cvv: customerView
    ? (booking.payment_entry_option === 'SELF_FILL' ? maskCvv(booking.cvv) : '')
    : includeCardDetails ? booking.cvv || '' : '',
});

const responseData = (booking: any, cca: any, includePrivate = false, includeSupportingDocuments = includePrivate, includeContactDetails = true, customerView = false, includeCardDetails = false, includeCustomerPaymentInfo = false) => ({
  booking: safeBooking(booking, includeContactDetails, customerView, includeCardDetails, includeCustomerPaymentInfo),
  cca: {
    _id: cca?._id,
    status: cca?.status || 'DRAFT',
    customer_email: includeContactDetails ? cca?.customer_email || booking.email || '' : maskEmail(cca?.customer_email || booking.email || ''),
    passenger_names: cca?.passenger_names?.length ? cca.passenger_names : (booking.pax || []).map((pax: any) => `${pax.first_name || ''} ${pax.middle_name || ''} ${pax.last_name || ''}`.replace(/\s+/g, ' ').trim()),
    airline_pnr: cca?.airline_pnr || booking.airline_pnr || booking.pnr || '',
    payment_option: cca?.payment_option || 'SELF_PAYMENT',
    contact_no: includeContactDetails ? cca?.contact_no || booking.billing_phone || '' : maskPhone(cca?.contact_no || booking.billing_phone || ''),
    billing_address: customerView ? '' : cca?.billing_address || booking.billing_address || booking.address || '',
    remarks: cca?.remarks || '',
    signature_data: includePrivate ? cca?.signature_data || '' : undefined,
    customer_ip_address: includePrivate ? cca?.customer_ip_address || '' : '',
    supporting_documents: includeSupportingDocuments
      ? (cca?.supporting_documents || []).map((document: any) => ({ ...document, url: signedDocumentUrl(document) }))
      : [],
    sent_at: cca?.sent_at,
    completed_at: cca?.completed_at,
  },
  content: { billing: FORM_TEXT.billing, supporting: FORM_TEXT.supporting, terms, travelerTerms, farePolicy, paymentPolicy, creditDeclines, cancellations, finalText },
});

export const getCca = async (req: Request, res: Response) => {
  try {
    const booking = await BookingModel.findById(req.params.id).lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!await canAgentAccessBooking(req, booking)) return res.status(404).json({ success: false, message: 'Booking not found' });
    const cca = await CcaModel.findOne({ booking_id: String(booking._id) }).lean();
    const canDownload = await canDownloadCcaReport(req);
    const canViewContacts = await canViewContactDetails(req);
    return res.json({ success: true, data: responseData(booking, cca, canDownload, canDownload, canViewContacts, false, isAdminRequest(req)) });
  } catch { return res.status(500).json({ success: false, message: 'Failed to load CCA' }); }
};

export const getCcaChanges = async (req: Request, res: Response) => {
  try {
    if (!await canDownloadCcaReport(req)) return res.status(403).json({ success: false, message: 'CCA report download permission is required' });
    const booking = await BookingModel.findById(req.params.id).select('_id add_by').lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!await canAgentAccessBooking(req, booking)) return res.status(404).json({ success: false, message: 'Booking not found' });
    const cca = await CcaModel.findOne({ booking_id: String(booking._id) }).select('change_log').lean();
    const canViewContacts = await canViewContactDetails(req);
    const data = canViewContacts ? cca?.change_log || [] : (cca?.change_log || []).map(change => {
      if (change.field === 'customer_email') return { ...change, old_value: maskEmail(change.old_value), new_value: maskEmail(change.new_value) };
      if (change.field === 'contact_no') return { ...change, old_value: maskPhone(change.old_value), new_value: maskPhone(change.new_value) };
      return change;
    });
    return res.json({ success: true, data });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load CCA changes' });
  }
};

export const getCcaReport = async (req: Request, res: Response) => {
  try {
    if (!await canDownloadCcaReport(req)) {
      return res.status(403).json({ success: false, message: 'CCA report download permission is required' });
    }
    const booking = await BookingModel.findById(req.params.id).lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!await canAgentAccessBooking(req, booking)) return res.status(404).json({ success: false, message: 'Booking not found' });
    const cca = await CcaModel.findOne({ booking_id: String(booking._id) }).lean();
    const canViewContacts = await canViewContactDetails(req);
    return res.json({ success: true, data: responseData(booking, cca, true, true, canViewContacts, false, isAdminRequest(req)) });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load CCA report' });
  }
};

export const sendCca = async (req: Request, res: Response) => {
  try {
    if (!await canSendCca(req)) {
      return res.status(403).json({ success: false, message: 'Your role does not have permission to send CCA forms' });
    }
    const booking = await BookingModel.findById(req.params.id).lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!await canAgentAccessBooking(req, booking)) return res.status(404).json({ success: false, message: 'Booking not found' });
    const bookingId = String(booking._id);
    const previousCca = await CcaModel.findOne({ booking_id: bookingId }).lean();
    const canViewContacts = await canViewContactDetails(req);
    // The UI may intentionally mask contact data for roles without contact-view
    // permission. Never use that display value as an email recipient.
    const recipientEmail = String(booking.email || previousCca?.customer_email || '').trim().toLowerCase();
    if (!/^[^\s@*]+@[^\s@*]+\.[^\s@*]+$/.test(recipientEmail)) {
      return res.status(400).json({ success: false, message: 'A valid customer email is required on the booking before sending the CCA' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const changedFields = {
      customer_email: recipientEmail,
      ...(Array.isArray(req.body.passenger_names) ? { passenger_names: req.body.passenger_names.map((name: unknown) => String(name)) } : {}),
      ...(req.body.airline_pnr !== undefined ? { airline_pnr: String(req.body.airline_pnr) } : {}),
      ...(canViewContacts && req.body.contact_no !== undefined ? { contact_no: String(req.body.contact_no) } : {}),
      ...(req.body.billing_address !== undefined ? { billing_address: String(req.body.billing_address) } : {}),
      ...(req.body.remarks !== undefined ? { remarks: String(req.body.remarks) } : {}),
    };
    const changes = ccaChanges(previousCca, changedFields);
    const cca = await CcaModel.findOneAndUpdate(
      { booking_id: bookingId },
      {
        $set: {
          status: 'SENT',
          created_by: Number((req as any).user?.user_id),
          token_hash: tokenHash,
          token_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          sent_at: new Date(),
          ...changedFields,
        },
        ...(changes.length ? { $push: { change_log: { $each: changes } } } : {}),
      },
      { upsert: true, new: true }
    );
    const baseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const link = `${baseUrl}/cca/${token}`;
    const sent = await sendEmail({ to: recipientEmail, subject: 'Booking Details and Authorization Request', html: buildCcaAuthorizationEmail(booking, link) });
    if (!sent) return res.status(502).json({ success: false, message: 'CCA was created but the email could not be sent' });
    const isAdmin = isAdminRequest(req);
    return res.json({ success: true, message: 'CCA link sent', data: responseData(booking, cca, isAdmin, isAdmin, canViewContacts, false, isAdmin) });
  } catch { return res.status(500).json({ success: false, message: 'Failed to send CCA' }); }
};

const loadPublicCca = async (token: string) => {
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const cca = await CcaModel.findOne({ token_hash: hash, token_expires_at: { $gt: new Date() } }).lean();
  if (!cca) return null;
  const booking = await BookingModel.findById(cca.booking_id).lean();
  return booking ? { booking, cca } : null;
};

export const getPublicCca = async (req: Request, res: Response) => {
  try {
    const result = await loadPublicCca(String(req.params.token));
    if (!result) return res.status(404).json({ success: false, message: 'This CCA link is invalid or expired' });
    const includeCustomerPaymentInfo = result.cca.status !== 'DONE';
    return res.json({
      success: true,
      data: responseData(result.booking, result.cca, false, false, true, true, false, includeCustomerPaymentInfo),
    });
  } catch { return res.status(500).json({ success: false, message: 'Failed to load CCA' }); }
};

// CHANGED: fold payment capture into submitPublicCca (no redirect, no paymentUrl)
export const submitPublicCca = async (req: Request, res: Response) => {
  try {
    const result = await loadPublicCca(String(req.params.token));
    if (!result) return res.status(404).json({ success: false, message: 'This CCA link is invalid or expired' });
    if (result.cca.status === 'DONE') return res.status(409).json({ success: false, message: 'This CCA has already been submitted' });
    if (!req.body.signature_data) return res.status(400).json({ success: false, message: 'Signature is required' });
    const paymentOption = req.body.payment_option === 'GIVE_CARD_DETAILS' ? 'GIVE_CARD_DETAILS' : 'SELF_PAYMENT';
    const amount = Number(req.body.amount ?? result.booking.total_amount ?? 0);
    const pnr = String(req.body.pnr || result.booking.pnr || '').trim();
    if (!pnr || !Number.isFinite(amount) || amount <= 0) return res.status(400).json({ success: false, message: 'A valid PNR and amount are required' });
    const user = await User.findOne({ user_id: Number((result.cca as any).created_by) }).select('_id').lean();
    if (!user) return res.status(400).json({ success: false, message: 'CCA creator could not be resolved' });

    const paymentEntry = (result.booking as any).payment_entry_option === 'CUSTOMER_FILL' ? 'CUSTOMER_FILL' : 'SELF_FILL';

    // CHANGED: for CUSTOMER_FILL, validate + capture card fields from the form
    let cardNumber = '';
    let cardHolderName = '';
    let cvv = '';
    let cardExpiryMonth = '';
    let cardExpiryYear = '';
    let billingAddress = '';
    if (paymentEntry === 'CUSTOMER_FILL') {
      cardNumber = String(req.body.card_number || '').replace(/\D/g, '');
      cardHolderName = String(req.body.card_holder_name || '').trim();
      cvv = String(req.body.cvv || '').replace(/\D/g, '');
      const expiration = String(req.body.expiration || '').trim();
      billingAddress = String(req.body.billing_address || '').trim();
      if (cardNumber.length < 13 || cardNumber.length > 19) return res.status(400).json({ success: false, message: 'Enter a valid card number' });
      if (!cardHolderName) return res.status(400).json({ success: false, message: 'Card holder name is required' });
      if (cvv.length < 3 || cvv.length > 4) return res.status(400).json({ success: false, message: 'Enter a valid CVV' });
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiration)) return res.status(400).json({ success: false, message: 'Enter expiration as MM/YY' });
      cardExpiryMonth = expiration.slice(0, 2);
      cardExpiryYear = `20${expiration.slice(3)}`;
      if (!billingAddress) return res.status(400).json({ success: false, message: 'Billing address is required' });
    }

    const documents: { name: string; url: string; public_id?: string; resource_type?: string }[] = [];
    for (const file of ((req.files as Express.Multer.File[]) || [])) {
      const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
      const upload = await cloudinary.uploader.upload(dataUri, { folder: 'faresovista/cca', resource_type: resourceType, type: 'upload' });
      documents.push({ name: file.originalname, url: upload.secure_url, public_id: upload.public_id, resource_type: upload.resource_type });
    }
    const token = crypto.randomBytes(32).toString('hex');
    let submittedPassengerNames: unknown[] = [];
    try {
      submittedPassengerNames = Array.isArray(req.body.passenger_names)
        ? req.body.passenger_names
        : JSON.parse(String(req.body.passenger_names || '[]'));
    } catch { submittedPassengerNames = []; }
    const paxNames = submittedPassengerNames.length
      ? submittedPassengerNames.map((name) => String(name).trim()).filter(Boolean)
      : (result.booking.pax || []).map((pax: any) => `${pax.first_name || ''} ${pax.middle_name || ''} ${pax.last_name || ''}`.replace(/\s+/g, ' ').trim());
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
    const returnUrl = `${clientUrl}/cca/${req.params.token}`;

    const changedFields = {
      payment_option: paymentOption,
      passenger_names: paxNames,
      contact_no: String(req.body.contact_no || ''),
      remarks: String(req.body.remarks || ''),
      signature_data: String(req.body.signature_data),
      customer_ip_address: String(req.ip || req.socket.remoteAddress || '').trim(),
      supporting_documents: documents,
    };
    const changes = ccaChanges(result.cca, changedFields);

    // CHANGED: write CUSTOMER_FILL card data onto the Booking
    if (paymentEntry === 'CUSTOMER_FILL') {
      await BookingModel.updateOne(
        { _id: result.booking._id },
        {
          $set: {
            card_number: cardNumber,
            card_holder_name: cardHolderName,
            cvv,
            card_expiry_month: cardExpiryMonth,
            card_expiry_year: cardExpiryYear,
            billing_address: billingAddress,
          },
        }
      );
    }

    // CHANGED: create CustomerLink back in CRM_FARESOVISTA.customerlinks
    await CustomerLinkModel.create({
      token,
      pnr,
      amount,
      customerEmail: result.cca.customer_email || result.booking.email || '',
      passengerName: paxNames.join(', '),
      billingPhone: String(req.body.contact_no || ''),
      billingAddress: String(req.body.billing_address || ''),
      paymentOption,
      createdBy: user._id,
      status: 'COMPLETED',
      recordId: result.booking._id,
      emailSent: false,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      returnUrl,
    });

    await CcaModel.updateOne(
      { _id: result.cca._id },
      {
        $set: { status: 'DONE', completed_at: new Date(), ...changedFields },
        ...(changes.length ? { $push: { change_log: { $each: changes } } } : {}),
        $unset: { token_hash: 1, token_expires_at: 1 },
      }
    );

    await BookingModel.updateOne(
      { _id: result.booking._id },
      { $set: { cca_customer_ip_address: changedFields.customer_ip_address } }
    );

    const completedHtml = `<p>Your CCA for booking <strong>${pnr}</strong> has been sent.</p>`;
    await sendEmail({ to: result.cca.customer_email || result.booking.email || '', cc: process.env.CCA_CC_EMAIL || 'taylorgarry798@gmail.com', subject: 'Completed Credit Card Authorization Form', html: completedHtml });

    return res.json({ success: true, message: 'CCA sent successfully' });
  } catch { return res.status(500).json({ success: false, message: 'Failed to submit CCA' }); }
};

export const validatePublicCcaCard = async (req: Request, res: Response) => {
  try {
    const result = await loadPublicCca(String(req.params.token));
    if (!result) return res.status(404).json({ success: false, message: 'This CCA link is invalid or expired' });
    if (result.cca.status === 'DONE') return res.status(409).json({ success: false, message: 'This CCA has already been submitted' });
    if ((result.booking as any).payment_entry_option !== 'CUSTOMER_FILL') {
      return res.status(403).json({ success: false, message: 'Card entry is not enabled for this CCA' });
    }
    const data = await validateCardNumber(req.body?.cardNumber);
    return res.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Card verification is temporarily unavailable. Please try again.';
    return res.status(503).json({ success: false, message });
  }
};

// CHANGED: kept as dead code (frontend no longer calls these), pointed back at CRM CustomerLink
const loadCustomerLink = (token: string) => CustomerLinkModel.findOne({ token, expiresAt: { $gt: new Date() } });

export const getCustomerPayment = async (req: Request, res: Response) => {
  try {
    const link = await loadCustomerLink(String(req.params.token));
    if (!link) return res.status(404).json({ success: false, message: 'This payment link is invalid or expired' });
    return res.json({ success: true, data: {
      pnr: link.pnr,
      amount: link.amount,
      customerEmail: link.customerEmail,
      passengerName: link.passengerName,
      billingPhone: link.billingPhone,
      billingAddress: link.billingAddress,
      paymentOption: link.paymentOption,
      status: link.status,
      expiresAt: link.expiresAt,
      returnUrl: link.returnUrl,
    } });
  } catch { return res.status(500).json({ success: false, message: 'Failed to load payment link' }); }
};

export const saveCustomerPaymentDetails = async (req: Request, res: Response) => {
  try {
    const link = await loadCustomerLink(String(req.params.token));
    if (!link) return res.status(404).json({ success: false, message: 'This payment link is invalid or expired' });
    if (link.status !== 'PENDING') return res.status(409).json({ success: false, message: 'These details can no longer be changed' });
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ success: false, message: 'Enter a valid amount' });
    link.pnr = String(req.body.pnr || '').trim();
    link.amount = amount;
    link.passengerName = String(req.body.passengerName || '').trim();
    link.billingPhone = String(req.body.billingPhone || '').trim();
    link.billingAddress = String(req.body.billingAddress || '').trim();
    if (!link.pnr || !link.passengerName || !link.billingPhone || !link.billingAddress) {
      return res.status(400).json({ success: false, message: 'Complete all booking and billing fields' });
    }
    link.status = 'DETAILS_SAVED';
    link.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await link.save();
    return res.json({ success: true, message: 'Details saved', data: { returnUrl: link.returnUrl } });
  } catch { return res.status(500).json({ success: false, message: 'Failed to save payment details' }); }
};

export const finalizePublicCca = async (req: Request, res: Response) => {
  try {
    const result = await loadPublicCca(String(req.params.token));
    if (!result) return res.status(404).json({ success: false, message: 'This CCA link is invalid or expired' });
    if (result.cca.status === 'DONE') return res.status(409).json({ success: false, message: 'This CCA has already been sent' });
    const link = await loadCustomerLink(String(req.body.customer_link_token || ''));
    if (!link || link.status !== 'DETAILS_SAVED') {
      return res.status(400).json({ success: false, message: 'Save the payment details before sending the CCA' });
    }
    await CcaModel.updateOne(
      { _id: result.cca._id },
      { $set: { status: 'DONE', completed_at: new Date() }, $unset: { token_hash: 1, token_expires_at: 1 } }
    );
    const completedHtml = `<p>Your CCA for booking <strong>${link.pnr}</strong> has been sent.</p>`;
    const emailSent = await sendEmail({ to: result.cca.customer_email || result.booking.email || '', cc: process.env.CCA_CC_EMAIL || 'taylorgarry798@gmail.com', subject: 'Completed Credit Card Authorization Form', html: completedHtml });
    link.status = 'COMPLETED';
    link.emailSent = emailSent;
    await link.save();
    return res.json({ success: true, message: 'CCA sent successfully' });
  } catch { return res.status(500).json({ success: false, message: 'Failed to send CCA' }); }
};
