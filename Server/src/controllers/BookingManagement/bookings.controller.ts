import { Request, Response } from 'express';
import BookingModel, { IBooking } from '../../models/Bookings/bookings.model';
import BookingHistoryModel from "../../models/Bookings/bookingHistory.model"
import AssignmentHistoryModel from "../../models/Bookings/assignmentHistory.model"
import CcaModel from '../../models/Bookings/cca.model';
import { Role } from '../../models/Auth/Role.model';
import { RolePermission } from '../../models/Auth/RolePermission.model';
import { User } from '../../models/Auth/User.model';
import { verifyToken } from '../../services/token.service';
import { formatAddedBy } from '../../services/addByDisplay.service';
import { getTemporaryCardAccessExpiry } from './cardAccess.controller';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface AuthUser {
  user_id: number | string;
  user_login: string;
  user_name: string;
  user_role?: string;
  isAdmin?: boolean;
}

const getUser = (req: Request): AuthUser => {
  const anyReq = req as any;
  const token = req.headers.authorization?.replace('Bearer ', '');
  const u = anyReq.user || (token ? verifyToken(token) : null) || {};

  return {
    user_id: u.userId ?? u.id ?? u._id ?? u.user_id ?? '0',
    user_login: u.user_login ?? u.login ?? 'unknown',
    user_name: u.user_name ?? u.name ?? u.user_login ?? u.login ?? 'unknown',
    user_role: u.user_role,
    isAdmin: u.isAdmin ?? false,
  };
};

const getUserId = (req: Request): string => String(getUser(req).user_id);

const isAdminUser = (req: Request): boolean => {
  const user = getUser(req);
  return Boolean(user.isAdmin || user.user_role?.trim().toLowerCase() === 'admin');
};

const departureTimestamp = (value: unknown): number => {
  const raw = String(value ?? '').trim();
  const usDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  const parsed = usDate
    ? new Date(Number(usDate[3]), Number(usDate[1]) - 1, Number(usDate[2])).getTime()
    : Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
};

const getUserDepartments = async (req: Request): Promise<string[]> => {
  const user = getUser(req);
  if (!user.user_role) return [];

  const roleId = Number(user.user_role);
  const roleQuery = Number.isInteger(roleId)
    ? { $or: [{ role_id: roleId }, { role_name: user.user_role }] }
    : { role_name: user.user_role };
  const role = await Role.findOne(roleQuery).select('role_name department_role').lean();

  return Array.from(new Set(
    [role?.role_name, role?.department_role]
      .map(value => value?.trim())
      .filter((value): value is string => Boolean(value))
  ));
};

const getBookingVisibilityFilter = async (req: Request, allowShowAll = true): Promise<Record<string, any> | null> => {
  const user = getUser(req);

  if (user.isAdmin || user.user_role?.trim().toLowerCase() === 'admin') {
    return null;
  }
  if (allowShowAll && await hasBookingFeaturePermission(req, 'showAllBookings')) return null;

  const userId = String(user.user_id);
  const departments = await getUserDepartments(req);
  if (departments.some(department => department.trim().toLowerCase() === 'agent')) {
    const escapedLogin = user.user_login.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return {
      $or: [
        { add_by: userId },
        { add_by: user.user_login },
        ...(escapedLogin ? [{ add_by: { $regex: `^${escapedLogin}$`, $options: 'i' } }] : []),
      ],
    };
  }
  const latestAssignments = await AssignmentHistoryModel.aggregate([
    { $sort: { assign_date: -1, _id: -1 } },
    {
      $group: {
        _id: '$booking_id',
        department: { $first: '$department' },
        assign_to: { $first: '$assign_to' },
        assign_to_login: { $first: '$assign_to_login' },
      },
    },
  ]);
  const assignedBookingIds = latestAssignments
    .filter(assignment =>
      departments.includes(String(assignment.department || '').trim()) ||
      String(assignment.assign_to || '') === String(user.user_id) ||
      String(assignment.assign_to_login || '') === user.user_login
    )
    .map(assignment => String(assignment._id));

  return {
    $or: [
      { add_by: userId },
      { add_by: user.user_login },
      { add_by: getUserDisplayName(user) },
      { _id: { $in: assignedBookingIds } },
    ],
  };
};

/**
 * Write a row into Booking_history.
 * `isSystem=true` → auto-generated (lock acquire, tab save, force-unlock, etc.)
 * `isSystem=false` → typed by a human (Add Remarks)
 */
const writeBookingHistory = async (opts: {
  bookingId: string;
  pnr: string;
  bookingStatus: string;
  remarks: string;
  user: AuthUser;
  isSystem: boolean;
}) => {
  try {
    const role = await getRoleForUser(opts.user.user_role);
    await BookingHistoryModel.create({
      booking_id: String(opts.bookingId),
      pnr: opts.pnr,
      booking_status: opts.bookingStatus,
      remarks: opts.remarks,
      update_by: String(opts.user.user_id),
      update_by_login: opts.user.user_login,
      update_by_name: opts.user.user_name,
      department: role?.department_role || role?.role_name || '',
      is_system: opts.isSystem,
    });
  } catch (err) {
    console.error('writeBookingHistory error:', err);
  }
};

const getUserDisplayName = (user: AuthUser) =>
  user.user_name && user.user_name !== 'unknown' ? user.user_name : user.user_login;

const getRoleForUser = async (userRole?: string) => {
  const roleValue = String(userRole || '').trim();
  if (!roleValue) return null;
  const numericRoleId = Number(roleValue);
  return Role.findOne({
    $or: [
      ...(Number.isInteger(numericRoleId) ? [{ role_id: numericRoleId }] : []),
      { role_name: roleValue },
    ],
  }).select('role_id role_name department_role').lean();
};

type BookingFeaturePermission = 'downloadBookings' | 'changeBookingFares' | 'viewBookingContacts' | 'viewBookingWorkLog' | 'showAllBookings';

const hasBookingFeaturePermission = async (req: Request, permissionName: BookingFeaturePermission): Promise<boolean> => {
  if (isAdminUser(req)) return true;
  const roleId = String(getUser(req).user_role || '').trim();
  if (!roleId) return false;
  const permission = await RolePermission.findOne({
    roleper_roleid: roleId,
    roleper_status: 'Enabled',
    delete_status: 'False',
  }).select(permissionName).lean();
  return Boolean((permission as any)?.[permissionName]);
};

const FARE_FIELDS = [
  'total_amount', 'ticket_cost', 'airline_fee', 'mco', 'quoted_fare', 'issuance_fee',
  'net_mco', 'arc', 'merchant_charge_percentage', 'charged_on', 'currency',
] as const;
const NUMERIC_FARE_FIELDS = new Set<string>([
  'total_amount', 'ticket_cost', 'airline_fee', 'mco', 'quoted_fare', 'issuance_fee',
  'net_mco', 'merchant_charge_percentage',
]);

const hasFareChanges = (updates: Record<string, any>, current: Record<string, any>) => FARE_FIELDS.some(field => {
  if (updates[field] === undefined) return false;
  if (NUMERIC_FARE_FIELDS.has(field)) return (Number(updates[field]) || 0) !== (Number(current[field]) || 0);
  return String(updates[field] ?? '') !== String(current[field] ?? '');
});

const bookingForViewer = async (req: Request, value: any) => {
  const booking = typeof value?.toObject === 'function' ? value.toObject() : { ...value };
  const cardAccessExpiry = !isAdminUser(req) ? await getTemporaryCardAccessExpiry(getUserId(req), String(booking._id)) : null;
  const withCardVisibility = isAdminUser(req) || cardAccessExpiry ? { ...booking, cardAccessExpiresAt: cardAccessExpiry } : withoutBookingCardDetails(booking);
  return await hasBookingFeaturePermission(req, 'viewBookingContacts')
    ? withCardVisibility
    : withoutBookingContacts(withCardVisibility);
};

const withoutBookingCardDetails = (booking: Record<string, any>) => ({
  ...booking,
  card_number: '',
  cvv: '',
  card_holder_name: '',
  card_type: '',
  card_expiry_month: '',
  card_expiry_year: '',
});

const withoutBookingContacts = (booking: Record<string, any>) => ({
  ...booking,
  email: maskEmail(booking.email),
  billing_phone: maskPhone(booking.billing_phone),
  alternate_phone: maskPhone(booking.alternate_phone),
});

const maskPhone = (value: unknown) => {
  return String(value || '').replace(/\d/g, '*');
};

const maskEmail = (value: unknown) => {
  const email = String(value || '');
  const at = email.indexOf('@');
  if (at < 0) return email ? '*'.repeat(email.length) : '';
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  return `${'*'.repeat(Math.max(3, local.length))}@${domain}`;
};

const enrichAssignmentNames = async (rows: any[]) => {
  const userIds = Array.from(new Set(
    rows
      .map(row => String(row.assign_by || '').trim())
      .filter(value => /^\d+$/.test(value))
  )).map(Number);
  const users = userIds.length
    ? await User.find({ user_id: { $in: userIds } }).select('user_id user_login user_name user_role').lean()
    : [];
  const usersById = new Map(users.map(user => [String(user.user_id), user]));
  const userRoleValues = Array.from(new Set(users.map(user => String(user.user_role || '').trim()).filter(Boolean)));
  const numericRoleIds = userRoleValues.filter(value => /^\d+$/.test(value)).map(Number);
  const roles = userRoleValues.length
    ? await Role.find({
        $or: [
          ...(numericRoleIds.length ? [{ role_id: { $in: numericRoleIds } }] : []),
          { role_name: { $in: userRoleValues } },
        ],
      }).select('role_id role_name department_role').lean()
    : [];
  const rolesById = new Map(roles.map(role => [String(role.role_id), role]));
  const rolesByName = new Map(roles.map(role => [role.role_name.toLowerCase(), role]));

  return rows.map(row => {
    const assigner = usersById.get(String(row.assign_by || ''));
    const assignerRoleValue = String(assigner?.user_role || '').trim();
    const assignerRole = rolesById.get(assignerRoleValue) || rolesByName.get(assignerRoleValue.toLowerCase());
    return {
      ...row,
      assign_by_name: row.assign_by_login || assigner?.user_login || row.assign_by_name || row.assign_by || '',
      assign_by_department: assignerRole?.role_name || '',
      assign_to_name: row.assign_to_login || row.assign_to_name || row.assign_to || '',
    };
  });
};

/**
 * Normalize + sanitize incoming booking payload (create/update).
 */
const normalizeBookingPersonName = (value: unknown): string =>
  String(value || '').trim().toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_match, separator: string, letter: string) =>
    `${separator}${letter.toUpperCase()}`,
  );

const buildBookingPayload = (body: any) => {
  const paxInput = Array.isArray(body.pax) ? body.pax : [];

  const pax = paxInput
    .filter((p: any) => p && String(p.first_name || '').trim())
    .map((p: any) => ({
      type: p.type || 'Adult',
      gender: p.gender || 'Male',
      first_name: normalizeBookingPersonName(p.first_name),
      middle_name: normalizeBookingPersonName(p.middle_name),
      last_name: normalizeBookingPersonName(p.last_name),
      dob: String(p.dob || '').trim(),
      passport_number: String(p.passport_number || '').trim(),
      pid: String(p.pid || '').trim(),
      ped: String(p.ped || '').trim(),
    }));

  return {
    pnr: String(body.pnr || '').trim().toUpperCase(),
    airline_pnr: String(body.airline_pnr || '').trim().toUpperCase(),
    customer_name: normalizeBookingPersonName(body.customer_name),
    email: String(body.email || '').trim().toLowerCase(),
    billing_phone: String(body.billing_phone || '').trim(),
    alternate_phone: String(body.alternate_phone || '').trim(),

    pax,

    trip_type: (body.trip_type === 'Roundtrip' ? 'Roundtrip' : 'Oneway') as 'Oneway' | 'Roundtrip',
    from: String(body.from || '').trim(),
    destination: String(body.destination || '').trim(),
    departure_date: String(body.departure_date || '').trim(),
    return_date: String(body.return_date || '').trim(),
    reason_of_sale: String(body.reason_of_sale || '').trim(),
    itinerary_html: String(body.itinerary_html || ''),

    total_amount: Number(body.total_amount) || 0,
    ticket_cost: Number(body.ticket_cost) || 0,
    airline_fee: Number(body.airline_fee) || 0,
    mco: Number(body.mco) || 0,
    currency: (body.currency === 'CAD' ? 'CAD' : 'USD') as 'USD' | 'CAD',
    payment_entry_option: body.payment_entry_option === 'CUSTOMER_FILL' ? 'CUSTOMER_FILL' : 'SELF_FILL',

    card_number: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.card_number || '').trim(),
    cvv: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.cvv || '').trim(),
    card_holder_name: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.card_holder_name || '').trim(),
    card_type: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.card_type || '').trim(),
    card_expiry_month: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.card_expiry_month || '').trim(),
    card_expiry_year: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.card_expiry_year || '').trim(),

    billing_address: body.payment_entry_option === 'CUSTOMER_FILL' ? '' : String(body.billing_address || '').trim(),

    address: String(body.address || '').trim(),
    address1: String(body.address1 || '').trim(),
    country_code: String(body.country_code || '').trim(),
    state: String(body.state || '').trim(),
    city: String(body.city || '').trim(),
    pincode: String(body.pincode || '').trim(),

    booking_ip: String(body.booking_ip || '').trim(),
    booking_date: body.booking_date ? new Date(body.booking_date) : null,
    gk_pnr: String(body.gk_pnr || '').trim(),
    hk_pnr: String(body.hk_pnr || '').trim(),
    airline_name: String(body.airline_name || '').trim(),
    quoted_fare: Number(body.quoted_fare) || 0,
    issuance_fee: Number(body.issuance_fee) || 0,
    arc: String(body.arc || '').trim(),
    net_mco: Number(body.net_mco) || 0,

    booking_status: String(body.booking_status || 'New Booking').trim(),
    remarks: String(body.remarks || ''),
  };
};

const getMissingRequiredBookingFields = (body: any): string[] => {
  const missing: string[] = [];
  const hasText = (value: unknown) => String(value ?? '').trim().length > 0;
  const hasNumber = (value: unknown) =>
    hasText(value) && Number.isFinite(Number(value));

  if (!hasText(body.pnr)) missing.push('PNR');
  if (!hasText(body.customer_name)) missing.push('Customer Name');
  if (!hasText(body.email)) missing.push('Email');
  if (!hasText(body.billing_phone)) missing.push('Billing Phone Number');

  const passengers = Array.isArray(body.pax) ? body.pax : [];
  if (passengers.length === 0) missing.push('Passenger details');
  passengers.forEach((passenger: any, index: number) => {
    const label = `Passenger ${index + 1}`;
    if (!hasText(passenger?.type)) missing.push(`${label} Type`);
    if (!hasText(passenger?.gender)) missing.push(`${label} Gender`);
    if (!hasText(passenger?.first_name)) missing.push(`${label} First Name`);
    if (!hasText(passenger?.dob)) missing.push(`${label} DOB`);
  });

  if (!['Oneway', 'Roundtrip'].includes(body.trip_type)) missing.push('Trip Type');
  if (!hasText(body.from)) missing.push('From');
  if (!hasText(body.destination)) missing.push('Destination');
  if (!hasText(body.departure_date)) missing.push('Departure Date');
  if (body.trip_type === 'Roundtrip' && !hasText(body.return_date)) missing.push('Return Date');

  if (!hasNumber(body.total_amount)) missing.push('Total Amount');
  if (!hasNumber(body.ticket_cost)) missing.push('Ticket Cost');
  if (!hasNumber(body.mco)) missing.push('MCO');
  if (!hasNumber(body.airline_fee)) missing.push('Airline Fee');
  if (!hasText(body.currency)) missing.push('Currency');
  if (!hasText(body.booking_status)) missing.push('Booking Status');

  return missing;
};

/* ------------------------------------------------------------------ */
/* Create                                                              */
/* ------------------------------------------------------------------ */

export const createBooking = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const missingFields = getMissingRequiredBookingFields(req.body || {});
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Please enter the following required details: ${missingFields.join(', ')}`,
      });
    }

    const payload = buildBookingPayload(req.body);
    const user = getUser(req);

    if (!payload.pnr || !payload.customer_name || !payload.from || !payload.destination) {
      return res.status(400).json({
        success: false,
        message: 'PNR, Customer Name, From and Destination are required',
      });
    }

    if (!payload.pax.length) {
      return res.status(400).json({
        success: false,
        message: 'At least one passenger is required',
      });
    }

    const booking = await BookingModel.create({
      ...payload,
      booking_creation_itinerary_html: payload.itinerary_html,
      add_by: user.user_login,
      add_date: new Date(),
      update_by: null,
      update_date: null,
      delete_by: null,
      delete_date: null,
      delete_status: false,
      locked_by: null,
      locked_by_login: null,
      locked_by_name: null,
      locked_at: null,
      lock_session_id: null,
    } as any);

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Booking created by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: await bookingForViewer(req, booking),
    });
  } catch (error: any) {
    console.error('Create booking error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Failed to create booking',
    });
  }
};

export const downloadBookings = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    if (!(await hasBookingFeaturePermission(req, 'downloadBookings'))) {
      return res.status(403).json({ success: false, message: 'Booking download permission is required' });
    }
    const startValue = String(req.query.start || '');
    const endValue = String(req.query.end || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startValue) || !/^\d{4}-\d{2}-\d{2}$/.test(endValue)) {
      return res.status(400).json({ success: false, message: 'A valid start and end date are required' });
    }
    const start = new Date(`${startValue}T00:00:00.000Z`);
    const end = new Date(`${endValue}T23:59:59.999Z`);
    if (
      !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start ||
      start.toISOString().slice(0, 10) !== startValue || end.toISOString().slice(0, 10) !== endValue
    ) {
      return res.status(400).json({ success: false, message: 'The date range is invalid' });
    }

    const downloadFilter: Record<string, any> = {
      delete_status: false,
      $or: [
        { add_date: { $gte: start, $lte: end } },
        { add_date: null, createdAt: { $gte: start, $lte: end } },
      ],
    };
    const downloadVisibility = await getBookingVisibilityFilter(req);
    if (downloadVisibility) {
      const dateFilter = { $or: downloadFilter.$or };
      delete downloadFilter.$or;
      downloadFilter.$and = [dateFilter, downloadVisibility];
    }
    const bookings = await BookingModel.find(downloadFilter).sort({ add_date: 1, createdAt: 1 }).lean();

    const canViewContacts = await hasBookingFeaturePermission(req, 'viewBookingContacts');
    const excluded = new Set(['itinerary_html', 'booking_creation_itinerary_html', 'assignment_history', 'remarks_history', 'cvv', 'cca_customer_ip_address', '__v']);
    const columns = Array.from(new Set([
      ...Object.keys(BookingModel.schema.paths),
      ...bookings.flatMap(booking => Object.keys(booking)),
    ]))
      .filter(field => !excluded.has(field));
    const csvCell = (value: unknown, field: string) => {
      let text = value == null ? '' : Array.isArray(value) || typeof value === 'object'
        ? JSON.stringify(value)
        : String(value);
      if (!isAdminUser(req) && ['card_number', 'cvv', 'card_holder_name', 'card_type', 'card_expiry_month', 'card_expiry_year'].includes(field)) text = '';
      if (!canViewContacts && field === 'email') text = maskEmail(text);
      if (!canViewContacts && ['billing_phone', 'alternate_phone'].includes(field)) text = maskPhone(text);
      if (/^[=+@-]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const rows = [
      columns,
      ...bookings.map(booking => columns.map(field => csvCell((booking as any)[field], field))),
    ];
    const csv = `\uFEFF${rows.map(row => row.map(value => typeof value === 'string' && value.startsWith('"') ? value : csvCell(value, '')).join(',')).join('\r\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bookings-${startValue}-to-${endValue}.csv"`);
    return res.status(200).send(csv);
  } catch (error) {
    console.error('Download bookings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to download bookings' });
  }
};

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

export const getBookings = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 10));
    const search = String(req.query.search || '').trim();

    const filter: any = { delete_status: false };

    if (search) {
      filter.$or = [
        { pnr: { $regex: search, $options: 'i' } },
        { airline_pnr: { $regex: search, $options: 'i' } },
        { customer_name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (req.query.pnr) {
      filter.pnr = { $regex: String(req.query.pnr).trim(), $options: 'i' };
    }

    if (req.query.airline_pnr) {
      filter.airline_pnr = { $regex: String(req.query.airline_pnr).trim(), $options: 'i' };
    }

    if (req.query.customer_name) {
      filter.customer_name = { $regex: String(req.query.customer_name).trim(), $options: 'i' };
    }

    if (req.query.email) {
      filter.email = { $regex: String(req.query.email).trim(), $options: 'i' };
    }

    if (req.query.booking_status) {
      filter.booking_status = String(req.query.booking_status).trim();
    }

    if (req.query.trip_type) {
      filter.trip_type = String(req.query.trip_type).trim();
    }

    if (req.query.from) {
      filter.from = { $regex: String(req.query.from).trim(), $options: 'i' };
    }

    if (req.query.destination) {
      filter.destination = { $regex: String(req.query.destination).trim(), $options: 'i' };
    }

    if (req.query.reason_of_sale) {
      filter.reason_of_sale = String(req.query.reason_of_sale).trim();
    }

    if (req.query.currency) {
      filter.currency = String(req.query.currency).trim();
    }

    if (req.query.departure_from || req.query.departure_to) {
      filter.departure_date = {};
      if (req.query.departure_from) {
        filter.departure_date.$gte = new Date(`${String(req.query.departure_from)}T00:00:00.000Z`);
      }
      if (req.query.departure_to) {
        filter.departure_date.$lte = new Date(`${String(req.query.departure_to)}T23:59:59.999Z`);
      }
    }

    const upcomingFrom = String(req.query.upcoming_from || '');
    const validUpcomingFrom = /^\d{4}-\d{2}-\d{2}$/.test(upcomingFrom);
    if (validUpcomingFrom) {
      const upcomingStart = new Date(`${upcomingFrom}T00:00:00.000Z`);
      filter.$expr = {
        $gte: [
          {
            $ifNull: [
              {
                $dateFromString: {
                  dateString: { $convert: { input: '$departure_date', to: 'string', onError: '', onNull: '' } },
                  format: '%m/%d/%Y',
                  onError: null,
                  onNull: null,
                },
              },
              { $convert: { input: '$departure_date', to: 'date', onError: null, onNull: null } },
            ],
          },
          upcomingStart,
        ],
      };
    }

    const visibilityFilter = await getBookingVisibilityFilter(req);
    if (visibilityFilter) {
      const searchFilter = filter.$or;
      delete filter.$or;
      filter.$and = [
        ...(searchFilter ? [{ $or: searchFilter }] : []),
        visibilityFilter,
      ];
    }

    let records: any[];
    let total: number;
    if (validUpcomingFrom) {
      const futureBookings = await BookingModel.find(filter).lean();
      futureBookings.sort((left, right) => departureTimestamp(left.departure_date) - departureTimestamp(right.departure_date));
      total = futureBookings.length;
      records = futureBookings.slice((page - 1) * limit, page * limit);
    } else {
      [records, total] = await Promise.all([
        BookingModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit),
        BookingModel.countDocuments(filter),
      ]);
    }

    const assignmentRows = await AssignmentHistoryModel.find({
      booking_id: { $in: records.map(record => String(record._id)) },
    })
      .sort({ assign_date: -1 })
      .lean();
    const ccaRows = await CcaModel.find({
      booking_id: { $in: records.map(record => String(record._id)) },
    }).select('booking_id status').lean();
    const ccaStatusByBooking = new Map(ccaRows.map((cca) => [String(cca.booking_id), cca.status]));
    const enrichedAssignments = await enrichAssignmentNames(assignmentRows);
    const latestAssignmentByBooking = new Map<string, any>();
    for (const assignment of enrichedAssignments) {
      if (!latestAssignmentByBooking.has(String(assignment.booking_id))) {
        latestAssignmentByBooking.set(String(assignment.booking_id), assignment);
      }
    }
    const data = records.map(record => {
      const assignment = latestAssignmentByBooking.get(String(record._id));
      return {
        ...(typeof record.toObject === 'function' ? record.toObject() : record),
        assign_by: assignment?.assign_by_name || 'N/A',
        assign_to: assignment?.assign_to_name || 'N/A',
        assign_by_department: assignment?.assign_by_department || '',
        assign_department: assignment?.department || '',
        cca_status: ccaStatusByBooking.get(String(record._id)) || 'NOT SENT',
      };
    });
    const formattedData = await formatAddedBy(data);
    const canViewContacts = await hasBookingFeaturePermission(req, 'viewBookingContacts');
    const responseRows = formattedData.map(row => {
      const visibleRow = canViewContacts ? row : withoutBookingContacts(row);
      return isAdminUser(req) ? visibleRow : withoutBookingCardDetails(visibleRow);
    });

    return res.status(200).json({
      success: true,
      count: records.length,
      total,
      page,
      limit,
      data: responseRows,
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings',
    });
  }
};

/* ------------------------------------------------------------------ */
/* Get by id                                                           */
/* ------------------------------------------------------------------ */

export const getBookingById = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const visibilityFilter = await getBookingVisibilityFilter(req);
    const booking = await BookingModel.findOne({
      _id: id,
      delete_status: false,
      ...(visibilityFilter || {}),
    }).select('+add_by');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const [cca, latestAssignment] = await Promise.all([
      CcaModel.findOne({ booking_id: String(booking._id) }).select('status').lean(),
      AssignmentHistoryModel.findOne({ booking_id: String(booking._id) })
        .sort({ assign_date: -1, _id: -1 })
        .select('itinerary_html assign_date')
        .lean(),
    ]);

    const bookingData = booking.toObject();
    const assignmentDate = latestAssignment?.assign_date
      ? new Date(latestAssignment.assign_date).getTime()
      : 0;
    const bookingUpdatedAt = bookingData.updatedAt
      ? new Date(bookingData.updatedAt).getTime()
      : 0;

    // Older assignments may already contain uploaded images even though the
    // booking record was not updated at that time. Use that latest assignment
    // content until the booking itinerary has a newer explicit update.
    if (
      latestAssignment?.itinerary_html &&
      (!bookingData.itinerary_html || assignmentDate > bookingUpdatedAt)
    ) {
      bookingData.itinerary_html = latestAssignment.itinerary_html;
    }

    return res.status(200).json({
      success: true,
      data: { ...(await bookingForViewer(req, bookingData)), cca_status: cca?.status || 'NOT SENT' },
    });
  } catch (error) {
    console.error('Get booking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch booking' });
  }
};

/* ------------------------------------------------------------------ */
/* Update (legacy full update from /bookings/edit)                     */
/* ------------------------------------------------------------------ */

export const updateBooking = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const user = getUser(req);

    const existing = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (!(await ensureAssignmentOwner(String(existing._id), req, res))) return res;

    // The edit form only sends fields it exposes. Build against the existing
    // record so fields maintained in other booking tabs are not reset to
    // empty/default values when they are omitted from this request.
    const payload = buildBookingPayload({ ...existing.toObject(), ...req.body });
    if (hasFareChanges(req.body, existing.toObject()) && !(await hasBookingFeaturePermission(req, 'changeBookingFares'))) {
      return res.status(403).json({ success: false, message: 'Your role does not have permission to change booking fares after creation' });
    }
    if (!(await hasBookingFeaturePermission(req, 'viewBookingContacts'))) {
      payload.email = String(existing.email || '');
      payload.billing_phone = String(existing.billing_phone || '');
      payload.alternate_phone = String(existing.alternate_phone || '');
    }

    Object.assign(existing, payload, {
      update_by: getUserDisplayName(user),
      update_date: new Date(),
    });

    await existing.save();

    return res.status(200).json({
      success: true,
      message: 'Booking updated successfully',
      data: await bookingForViewer(req, existing),
    });
  } catch (error: any) {
    console.error('Update booking error:', error);
    return res.status(500).json({
      success: false,
      message: error?.message || 'Failed to update booking',
    });
  }
};

/* ------------------------------------------------------------------ */
/* Status change (legacy quick status)                                 */
/* ------------------------------------------------------------------ */

export const updateBookingStatus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { booking_status } = req.body;
    const user = getUser(req);

    if (!booking_status) {
      return res.status(400).json({ success: false, message: 'booking_status is required' });
    }

    const existing = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (!(await ensureAssignmentOwner(String(existing._id), req, res))) return res;

    existing.booking_status = String(booking_status).trim();
    existing.update_by = getUserDisplayName(user);
    existing.update_date = new Date();
    await existing.save();

    await writeBookingHistory({
      bookingId: String(existing._id),
      pnr: existing.pnr,
      bookingStatus: existing.booking_status,
      remarks: `System Remarks: Status changed to "${existing.booking_status}" by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: await bookingForViewer(req, existing),
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update status' });
  }
};

/* ------------------------------------------------------------------ */
/* Soft delete                                                         */
/* ------------------------------------------------------------------ */

export const deleteBooking = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const user = getUser(req);

    const existing = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (!(await ensureAssignmentOwner(String(existing._id), req, res))) return res;

    existing.delete_status = true;
    existing.delete_by = String(user.user_id);
    existing.delete_date = new Date();
    await existing.save();

    return res.status(200).json({ success: true, message: 'Booking deleted successfully' });
  } catch (error) {
    console.error('Delete booking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete booking' });
  }
};

/* ------------------------------------------------------------------ */
/* LOCK                                                                */
/* ------------------------------------------------------------------ */

/**
 * POST /bookings/:id/lock
 * Acquire lock. Behavior:
 *  - unlocked                → lock for caller + history + return { locked: true, session_id }
 *  - locked by same user     → refresh lock + return { locked: true, session_id }
 *  - locked by another user  → return { locked: false, locked_by, locked_by_name, locked_at }
 */
const claimDepartmentAssignment = async (bookingId: string, user: AuthUser) => {
  const latest = await AssignmentHistoryModel.findOne({ booking_id: bookingId })
    .sort({ assign_date: -1, _id: -1 });
  if (!latest) return { allowed: true as const };

  const ownerId = String(latest.assign_to || '').trim();
  const departmentName = String(latest.department || '').trim();
  if (departmentName.toLowerCase() === 'agent') {
    return ownerId === String(user.user_id)
      ? { allowed: true as const }
      : { allowed: false as const, ownerId, ownerLogin: latest.assign_to_login, ownerName: latest.assign_to_name };
  }
  const resolvedRole = await getRoleForUser(user.user_role);
  const departmentValues = [resolvedRole?.role_name, resolvedRole?.department_role]
    .map(value => String(value || '').trim().toLowerCase()).filter(Boolean);
  if (!departmentValues.includes(departmentName.toLowerCase())) {
    return { allowed: false as const, ownerId, ownerLogin: latest.assign_to_login, ownerName: latest.assign_to_name || 'a member of the assigned department' };
  }
  if (ownerId && ownerId !== String(user.user_id)) {
    return { allowed: false as const, ownerId, ownerLogin: latest.assign_to_login, ownerName: latest.assign_to_name };
  }
  if (ownerId === String(user.user_id)) return { allowed: true as const };

  const claimed = await AssignmentHistoryModel.findOneAndUpdate(
    { _id: latest._id, $or: [{ assign_to: '' }, { assign_to: { $exists: false } }, { assign_to: null }] },
    { $set: { assign_to: String(user.user_id), assign_to_login: user.user_login, assign_to_name: user.user_login } },
    { new: true },
  );
  if (claimed) return { allowed: true as const };

  const assigned = await AssignmentHistoryModel.findById(latest._id).lean();
  const assignedId = String(assigned?.assign_to || '').trim();
  return assignedId === String(user.user_id)
    ? { allowed: true as const }
    : { allowed: false as const, ownerId: assignedId, ownerLogin: assigned?.assign_to_login, ownerName: assigned?.assign_to_name };
};

const ensureAssignmentOwner = async (bookingId: string, req: Request, res: Response) => {
  if (isAdminUser(req)) return true;
  const assignment = await AssignmentHistoryModel.findOne({ booking_id: bookingId }).sort({ assign_date: -1, _id: -1 }).lean();
  if (!assignment || String(assignment.assign_to || '') === String(getUser(req).user_id)) return true;
  res.status(403).json({ success: false, message: 'This booking is assigned to another department member. Reassign it before another person can work on it.' });
  return false;
};

export const lockBooking = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const user = getUser(req);
    const userIdStr = String(user.user_id);

    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Caller already holds a lock on a *different* booking?
    if (!booking.locked_by || booking.locked_by !== userIdStr) {
      const otherLock = await BookingModel.findOne({
        locked_by: userIdStr,
        delete_status: false,
        _id: { $ne: booking._id },
      });

      if (otherLock) {
        return res.status(409).json({
          success: false,
          code: 'OTHER_LOCK_ACTIVE',
          message: `You have an open booking (${otherLock.pnr}). Add a remark to release it first.`,
          other_lock: {
            booking_id: String(otherLock._id),
            pnr: otherLock.pnr,
          },
        });
      }
    }

    // Held by someone else
    if (booking.locked_by && booking.locked_by !== userIdStr) {
      return res.status(200).json({
        success: true,
        locked: false,
        locked_by: booking.locked_by,
        locked_by_login: booking.locked_by_login,
        locked_by_name: booking.locked_by_name,
        locked_at: booking.locked_at,
      });
    }

    const claim = await claimDepartmentAssignment(String(booking._id), user);
    if (!claim.allowed) {
      return res.status(200).json({
        success: true,
        locked: false,
        locked_by: claim.ownerId,
        locked_by_login: claim.ownerLogin,
        locked_by_name: claim.ownerName || claim.ownerLogin || 'another department member',
        lock_reason: 'ASSIGNED_TO_DEPARTMENT_MEMBER',
      });
    }

    // Acquire / refresh
    const isFreshAcquire = !booking.locked_by;
    const sessionId =
      booking.lock_session_id || `${userIdStr}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    booking.locked_by = userIdStr;
    booking.locked_by_login = user.user_login;
    booking.locked_by_name = getUserDisplayName(user);
    booking.locked_at = new Date();
    booking.lock_session_id = sessionId;
    await booking.save();

    if (isFreshAcquire) {
      await writeBookingHistory({
        bookingId: String(booking._id),
        pnr: booking.pnr,
        bookingStatus: booking.booking_status,
        remarks: `System Remarks: Booking opened by ${user.user_login}`,
        user,
        isSystem: true,
      });
    }

    return res.status(200).json({
      success: true,
      locked: true,
      session_id: sessionId,
      locked_at: booking.locked_at,
    });
  } catch (error) {
    console.error('Lock booking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to lock booking' });
  }
};

/**
 * GET /bookings/my-lock
 * Returns the booking this user currently has locked, if any.
 */
export const getMyLock = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = getUser(req);
    const userIdStr = String(user.user_id);

    const booking = await BookingModel.findOne({
      locked_by: userIdStr,
      delete_status: false,
    }).select('_id pnr locked_at lock_session_id');

    return res.status(200).json({
      success: true,
      has_lock: !!booking,
      lock: booking
        ? {
            booking_id: String(booking._id),
            pnr: booking.pnr,
            locked_at: booking.locked_at,
            session_id: booking.lock_session_id,
          }
        : null,
    });
  } catch (error) {
    console.error('Get my lock error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch lock' });
  }
};

/**
 * POST /bookings/:id/remarks
 * Body: { remarks: string, booking_status?: string }
 *
 * Only the holder of the lock can add a remark and release the lock.
 */
export const addRemark = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { remarks, booking_status } = req.body || {};
    const user = getUser(req);
    const userIdStr = String(user.user_id);

    if (!remarks || !String(remarks).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Remark is required',
      });
    }

    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (!(await ensureAssignmentOwner(String(booking._id), req, res))) return res;

    if (booking.locked_by && booking.locked_by !== userIdStr) {
      return res.status(403).json({
        success: false,
        message: `This booking is locked by ${booking.locked_by_login || 'another user'}.`,
      });
    }

    // Optionally update booking_status along with the remark
    if (booking_status && String(booking_status).trim()) {
      booking.booking_status = String(booking_status).trim();
    }
    booking.remarks = String(remarks).trim();
    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();

    // Release lock
    booking.locked_by = null;
    booking.locked_by_login = null;
    booking.locked_by_name = null;
    booking.locked_at = null;
    booking.lock_session_id = null;

    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: String(remarks).trim(),
      user,
      isSystem: false,
    });

    return res.status(200).json({
      success: true,
      message: 'Remark added and lock released',
      data: await bookingForViewer(req, booking),
    });
  } catch (error) {
    console.error('Add remark error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add remark' });
  }
};

/**
 * POST /bookings/:id/force-unlock  (admin only – enforce in route or middleware)
 */
export const forceUnlock = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;
    const user = getUser(req);

    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const previousHolder = booking.locked_by_login || 'nobody';

    booking.locked_by = null;
    booking.locked_by_login = null;
    booking.locked_by_name = null;
    booking.locked_at = null;
    booking.lock_session_id = null;
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Lock force-released by ${user.user_login} (was held by ${previousHolder})`,
      user,
      isSystem: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Lock released',
    });
  } catch (error) {
    console.error('Force unlock error:', error);
    return res.status(500).json({ success: false, message: 'Failed to force unlock' });
  }
};

/* ------------------------------------------------------------------ */
/* History & Assignments                                               */
/* ------------------------------------------------------------------ */

export const getBookingHistory = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;

    const rows = await BookingHistoryModel.find({ booking_id: String(id) })
      .sort({ created_at: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error('Get booking history error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch history' });
  }
};

export const getBookingWorkLog = async (req: Request, res: Response): Promise<Response> => {
  try {
    if (!(await hasBookingFeaturePermission(req, 'viewBookingWorkLog'))) {
      return res.status(403).json({ success: false, message: 'Booking work-log permission is required' });
    }
    const user = getUser(req);
    const ownRole = await getRoleForUser(user.user_role);
    const ownDepartment = String(ownRole?.department_role || ownRole?.role_name || '').trim();
    if (!ownDepartment) return res.status(403).json({ success: false, message: 'Your role has no department assigned' });

    const currentUserId = String(user.user_id);
    const currentUserLogin = String(user.user_login || '').toLowerCase();
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '25'), 10) || 25));
    const windowSize = page * limit;
    const escapedLogin = currentUserLogin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const actorMatch = [{ update_by: currentUserId }, ...(currentUserLogin ? [{ update_by_login: new RegExp(`^${escapedLogin}$`, 'i') }] : [])];
    const assignmentActorMatch = [
      { assign_by: currentUserId }, { done_by: currentUserId },
      ...(currentUserLogin ? [{ assign_by_login: new RegExp(`^${escapedLogin}$`, 'i') }, { done_by_login: new RegExp(`^${escapedLogin}$`, 'i') }] : []),
    ];
    const [historyRows, assignmentRows, historyTotal, assignmentTotal] = await Promise.all([
      BookingHistoryModel.find({ $or: actorMatch }).sort({ created_at: -1 }).limit(windowSize).lean(),
      AssignmentHistoryModel.find({ $or: assignmentActorMatch }).sort({ assign_date: -1 }).limit(windowSize).lean(),
      BookingHistoryModel.countDocuments({ $or: actorMatch }),
      AssignmentHistoryModel.countDocuments({ $or: assignmentActorMatch }),
    ]);
    const actorIds = Array.from(new Set([
      ...historyRows.map(row => String(row.update_by || '').trim()),
      ...assignmentRows.flatMap(row => [String(row.assign_by || '').trim(), String(row.done_by || '').trim()]),
    ].filter(value => /^\d+$/.test(value))));
    const actors = actorIds.length
      ? await User.find({ user_id: { $in: actorIds.map(Number) } }).select('user_id user_login user_name user_role').lean()
      : [];
    const actorsById = new Map(actors.map(actor => [String(actor.user_id), actor]));
    const roleIds = Array.from(new Set(actors.map(actor => String(actor.user_role || '').trim()).filter(value => /^\d+$/.test(value)))).map(Number);
    const roleNames = Array.from(new Set(actors.map(actor => String(actor.user_role || '').trim()).filter(value => value && !/^\d+$/.test(value))));
    const roles = actors.length ? await Role.find({
      $or: [
        ...(roleIds.length ? [{ role_id: { $in: roleIds } }] : []),
        ...(roleNames.length ? [{ role_name: { $in: roleNames } }] : []),
      ],
    }).select('role_id role_name department_role').lean() : [];
    const rolesById = new Map(roles.map(role => [String(role.role_id), role]));
    const rolesByName = new Map(roles.map(role => [role.role_name.toLowerCase(), role]));
    const resolveActor = (id: string, login: string, name: string, savedDepartment = '') => {
      const actor = actorsById.get(String(id || '')) || actors.find(candidate => candidate.user_login.toLowerCase() === String(login || id).toLowerCase());
      const roleValue = String(actor?.user_role || '').trim();
      const role = rolesById.get(roleValue) || rolesByName.get(roleValue.toLowerCase());
      return {
        userId: String(actor?.user_id ?? id ?? ''),
        userLogin: String(actor?.user_login ?? login ?? ''),
        department: savedDepartment || role?.department_role || role?.role_name || '',
        person: name || actor?.user_name || login || actor?.user_login || id || 'Unknown',
      };
    };

    const departmentKey = ownDepartment.toLowerCase();
    const isCurrentUser = (actor: { userId: string; userLogin: string }) =>
      actor.userId === currentUserId || actor.userLogin.trim().toLowerCase() === currentUserLogin;
    const entries: any[] = [];
    for (const row of historyRows) {
      const actor = resolveActor(row.update_by, row.update_by_login, row.update_by_name, row.department || '');
      if (actor.department.trim().toLowerCase() !== departmentKey || !isCurrentUser(actor)) continue;
      entries.push({
        booking_id: row.booking_id,
        pnr: row.pnr,
        booking_status: row.booking_status,
        activity: row.is_system ? 'Booking update' : 'Remark added',
        department: actor.department,
        person: actor.person,
        details: row.remarks,
        happened_at: row.created_at,
      });
    }
    for (const row of assignmentRows) {
      const assigner = resolveActor(row.assign_by, row.assign_by_login, row.assign_by_name);
      if (assigner.department.trim().toLowerCase() === departmentKey && isCurrentUser(assigner)) {
        entries.push({
          booking_id: row.booking_id,
          pnr: row.pnr,
          booking_status: row.booking_status,
          activity: 'Booking assigned',
          department: assigner.department,
          person: assigner.person,
          details: `Assigned to ${row.assign_to_name || row.assign_to_login || '-'} (${row.department || 'no department'})${row.remarks ? ` — ${row.remarks}` : ''}`,
          happened_at: row.assign_date,
        });
      }
      if (row.done_by || row.done_by_login) {
        const handler = resolveActor(String(row.done_by || ''), String(row.done_by_login || ''), String(row.done_by_name || ''));
        if (handler.department.trim().toLowerCase() === departmentKey && isCurrentUser(handler)) {
          entries.push({
            booking_id: row.booking_id,
            pnr: row.pnr,
            booking_status: row.booking_status,
            activity: 'Assignment handled',
            department: handler.department,
            person: handler.person,
            details: row.remarks || 'Assignment marked as handled',
            happened_at: row.handled_at || row.assign_date,
          });
        }
      }
    }
    entries.sort((left, right) => new Date(right.happened_at || 0).getTime() - new Date(left.happened_at || 0).getTime());
    const total = historyTotal + assignmentTotal * 2;
    const start = (page - 1) * limit;
    return res.json({ success: true, department: ownDepartment, count: Math.min(entries.length, limit), total, page, limit, totalPages: Math.ceil(total / limit), data: entries.slice(start, start + limit) });
  } catch (error) {
    console.error('Get booking work log error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch booking work log' });
  }
};

export const getBookingMetrics = async (req: Request, res: Response): Promise<Response> => {
  try {
    const period = String(req.query.period || '').toLowerCase();
    const value = String(req.query.date || '');
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!['day', 'month', 'year'].includes(period) || !match) {
      return res.status(400).json({ success: false, message: 'Use period=day|month|year and date=YYYY-MM-DD' });
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const validatedDate = new Date(Date.UTC(year, month - 1, day));
    if (!year || month < 1 || month > 12 || day < 1 || day > 31 || validatedDate.getUTCFullYear() !== year || validatedDate.getUTCMonth() !== month - 1 || validatedDate.getUTCDate() !== day) {
      return res.status(400).json({ success: false, message: 'Invalid date' });
    }
    const pacificMidnight = (y: number, m: number, d: number) => {
      const wanted = Date.UTC(y, m - 1, d);
      let instant = wanted;
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      });
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(part => [part.type, part.value]));
        const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
        instant += wanted - represented;
      }
      return new Date(instant);
    };
    const start = period === 'year' ? pacificMidnight(year, 1, 1)
      : period === 'month' ? pacificMidnight(year, month, 1)
        : pacificMidnight(year, month, day);
    const end = period === 'year' ? pacificMidnight(year + 1, 1, 1)
      : period === 'month' ? pacificMidnight(year, month + 1, 1)
        : pacificMidnight(year, month, day + 1);
    const visibilityFilter = await getBookingVisibilityFilter(req);
    const matchFilter: Record<string, any> = {
      delete_status: false,
      $and: [
        { $or: [
        { add_date: { $gte: start, $lt: end } },
        { add_date: null, createdAt: { $gte: start, $lt: end } },
        ] },
        ...(visibilityFilter ? [visibilityFilter] : []),
      ],
    };
    const [summary] = await BookingModel.aggregate([
      { $match: matchFilter },
      { $group: { _id: null, count: { $sum: 1 }, totalAmount: { $sum: { $ifNull: ['$total_amount', 0] } }, mco: { $sum: { $ifNull: ['$mco', 0] } } } },
    ]);
    return res.json({ success: true, period, date: value, count: summary?.count || 0, totalAmount: summary?.totalAmount || 0, mco: summary?.mco || 0 });
  } catch (error) {
    console.error('Get booking metrics error:', error);
    return res.status(500).json({ success: false, message: 'Failed to calculate booking metrics' });
  }
};

export const getDashboardData = async (req: Request, res: Response): Promise<Response> => {
  try {
    const period = String(req.query.period || 'day').toLowerCase();
    if (!['day', 'month', 'year'].includes(period)) {
      return res.status(400).json({ success: false, message: 'period must be day, month, or year' });
    }
    const date = String(req.query.date || '');
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) return res.status(400).json({ success: false, message: 'date must use YYYY-MM-DD' });
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const validDate = new Date(Date.UTC(year, month - 1, day));
    if (month < 1 || month > 12 || day < 1 || validDate.getUTCFullYear() !== year || validDate.getUTCMonth() !== month - 1 || validDate.getUTCDate() !== day) {
      return res.status(400).json({ success: false, message: 'Invalid date' });
    }

    const page = (value: unknown) => Math.max(1, Number.parseInt(String(value || '1'), 10) || 1);
    const createdPage = page(req.query.createdPage);
    const departurePage = page(req.query.departurePage);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '25'), 10) || 25));
    const visibilityFilter = await getBookingVisibilityFilter(req);
    const bookingMatch = { $and: [{ delete_status: false }, ...(visibilityFilter ? [visibilityFilter] : [])] };
    const createdDate = {
      $dateToString: {
        format: '%Y-%m-%d',
        date: { $convert: { input: { $ifNull: ['$add_date', '$createdAt'] }, to: 'date', onError: null, onNull: null } },
        timezone: 'America/Los_Angeles',
      },
    };
    const departureText = { $convert: { input: '$departure_date', to: 'string', onError: '', onNull: '' } };
    const isUsDate = { $regexMatch: { input: departureText, regex: /^\d{1,2}\/\d{1,2}\/\d{4}$/ } };
    const isIsoDate = { $regexMatch: { input: departureText, regex: /^\d{4}-\d{2}-\d{2}$/ } };
    const departureInstant = {
      $switch: {
        branches: [
          { case: isUsDate, then: { $dateFromString: { dateString: departureText, format: '%m/%d/%Y', timezone: 'America/Los_Angeles', onError: null, onNull: null } } },
          { case: isIsoDate, then: { $dateFromString: { dateString: departureText, format: '%Y-%m-%d', timezone: 'America/Los_Angeles', onError: null, onNull: null } } },
        ],
        default: { $convert: { input: '$departure_date', to: 'date', onError: null, onNull: null } },
      },
    };
    const departureDate = { $dateToString: { format: '%Y-%m-%d', date: departureInstant, timezone: 'America/Los_Angeles' } };
    const projection = {
      pnr: 1, customer_name: 1, from: 1, destination: 1, departure_date: 1,
      booking_status: 1, total_amount: 1, mco: 1, add_date: 1, createdAt: 1,
    };
    const bucketMonth = `${yearText}-${monthText}`;
    const periodKey = period === 'year' ? yearText : period === 'month' ? bucketMonth : date;
    const selectedPeriodDate = period === 'day' ? date : { $regex: `^${periodKey}` };
    const includeAggregates = String(req.query.includeAggregates || 'true') !== 'false';
    const facets: Record<string, any[]> = {
      created: [
        { $match: { dashboard_created_date: selectedPeriodDate } },
        { $sort: { add_date: -1, createdAt: -1 } },
        { $skip: (createdPage - 1) * limit }, { $limit: limit }, { $project: projection },
      ],
      departures: [
        { $match: { dashboard_departure_date: selectedPeriodDate } },
        { $sort: { add_date: -1, createdAt: -1 } },
        { $skip: (departurePage - 1) * limit }, { $limit: limit }, { $project: projection },
      ],
      createdTotal: [{ $match: { dashboard_created_date: selectedPeriodDate } }, { $count: 'value' }],
      departureTotal: [{ $match: { dashboard_departure_date: selectedPeriodDate } }, { $count: 'value' }],
    };
    if (includeAggregates) {
      facets.createdCalendar = [
        { $match: { dashboard_created_date: { $regex: `^${bucketMonth}-` } } },
        { $group: { _id: '$dashboard_created_date', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ];
      facets.departureCalendar = [
        { $match: { dashboard_departure_date: { $regex: `^${bucketMonth}-` } } },
        { $group: { _id: '$dashboard_departure_date', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ];
      facets.createdByMonth = [
        { $match: { dashboard_created_date: { $regex: `^${yearText}-` } } },
        { $group: { _id: { $substrCP: ['$dashboard_created_date', 0, 7] }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ];
    }
    const aggregate = await BookingModel.aggregate([
      { $match: bookingMatch },
      { $addFields: { dashboard_created_date: createdDate, dashboard_departure_date: departureDate } },
      { $facet: facets },
    ]);
    const result = aggregate[0] || {};
    const createdTotal = result.createdTotal?.[0]?.value || 0;
    const departureTotal = result.departureTotal?.[0]?.value || 0;
    return res.json({
      success: true,
      date,
      period,
      limit,
      created: { data: result.created || [], total: createdTotal, page: createdPage, totalPages: Math.ceil(createdTotal / limit) },
      departures: { data: result.departures || [], total: departureTotal, page: departurePage, totalPages: Math.ceil(departureTotal / limit) },
      calendar: includeAggregates ? {
        created: (result.createdCalendar || []).map((bucket: any) => ({ date: bucket._id, count: bucket.count })),
        departures: (result.departureCalendar || []).map((bucket: any) => ({ date: bucket._id, count: bucket.count })),
      } : undefined,
      createdByMonth: includeAggregates ? (result.createdByMonth || []).map((bucket: any) => ({ month: bucket._id, count: bucket.count })) : undefined,
    });
  } catch (error) {
    console.error('Get dashboard data error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard data' });
  }
};

export const getBookingAssignments = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { id } = req.params;

    const visibilityFilter = await getBookingVisibilityFilter(req);
    const booking = await BookingModel.findOne({
      _id: id,
      delete_status: false,
      ...(visibilityFilter || {}),
    }).select('pnr itinerary_html add_by');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const user = getUser(req);
    const isAdmin = Boolean(user.isAdmin || user.user_role?.trim().toLowerCase() === 'admin');
    const departments = isAdmin ? [] : await getUserDepartments(req);
    const rows = await AssignmentHistoryModel.find({ booking_id: String(id) })
      .sort({ assign_date: -1 })
      .lean();
    const visibleRows = isAdmin
      ? rows
      : rows.filter(row => departments.includes(String(row.department || '').trim()));
    const enrichedRows = await enrichAssignmentNames(visibleRows);

    return res.status(200).json({
      success: true,
      count: visibleRows.length,
      data: enrichedRows,
    });
  } catch (error) {
    console.error('Get assignments error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch assignments' });
  }
};

export const createBookingAssignment = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { booking_id, department, booking_status, remarks = '', itinerary_html = '' } = req.body;
    const departmentValue = String(department || '').trim();
    const status = String(booking_status || '').trim();
    const user = getUser(req);

    if (!booking_id || !departmentValue || !status) {
      return res.status(400).json({
        success: false,
        message: 'Booking, department and booking status are required',
      });
    }

    const visibilityFilter = await getBookingVisibilityFilter(req, false);
    const booking = await BookingModel.findOne({
      _id: booking_id,
      delete_status: false,
      ...(visibilityFilter || {}),
    }).select('pnr itinerary_html add_by booking_creation_itinerary_html');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const departmentConditions: Record<string, unknown>[] = [
      { role_name: departmentValue },
      { department_role: departmentValue },
    ];
    const numericDepartment = Number(departmentValue);
    if (Number.isInteger(numericDepartment)) departmentConditions.push({ role_id: numericDepartment });
    if (/^[a-fA-F0-9]{24}$/.test(departmentValue)) departmentConditions.push({ _id: departmentValue });

    const departmentRole = await Role.findOne({
      $or: departmentConditions,
      status: 'Enabled',
      delete_status: { $ne: 'True' },
    }).select('_id role_id role_name department_role').lean();

    if (!departmentRole) {
      return res.status(400).json({ success: false, message: 'Invalid department' });
    }

    const departmentName = departmentRole.role_name || departmentRole.department_role;
    const requestedAssignee = String(req.body.assign_to || '').trim();
    let assignee: any;
    if (departmentName.trim().toLowerCase() === 'agent') {
      const creator = String(booking.add_by || '').trim();
      const escapedCreator = creator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const creatorConditions: Record<string, unknown>[] = [
        { user_login: creator },
        { user_name: creator },
      ];
      if (creator) {
        creatorConditions.push({ user_login: { $regex: `^${escapedCreator}$`, $options: 'i' } });
        creatorConditions.push({ user_name: { $regex: `^${escapedCreator}$`, $options: 'i' } });
      }
      if (/^\d+$/.test(creator)) creatorConditions.push({ user_id: Number(creator) });
      const creatorUploaderId = String(booking.booking_creation_itinerary_html || '')
        .match(/<img\b[^>]*data-uploader-id\s*=\s*(["'])(\d+)\1/i)?.[2];
      if (creatorUploaderId) creatorConditions.push({ user_id: Number(creatorUploaderId) });
      assignee = await User.findOne({
        $and: [
          { $or: creatorConditions },
          { $or: [{ delete_status: 'False' }, { delete_status: { $exists: false } }, { delete_status: null }] },
        ],
      }).select('user_id user_login user_name user_role').lean();
      if (!assignee) {
        return res.status(400).json({ success: false, message: 'Booking creator could not be found for Agent assignment' });
      }
      if (requestedAssignee && requestedAssignee !== String(assignee.user_id)) {
        return res.status(400).json({ success: false, message: 'Agent assignments can only be assigned to the booking creator' });
      }
    }
    const assignmentItineraryHtml = String(itinerary_html || booking.itinerary_html || '');

    // The assignment editor can add or update itinerary images. Keep the main
    // booking itinerary in sync so the image is also visible from Booking
    // Detail, which reads itinerary_html from the booking record.
    const assignment = await AssignmentHistoryModel.create({
      booking_id: String(booking._id),
      pnr: booking.pnr,
      assign_by: String(user.user_id),
      assign_by_login: user.user_login,
      assign_by_name: user.user_login,
      department_id: String(departmentRole._id),
      department: departmentName,
      assign_to: assignee ? String(assignee.user_id) : '',
      assign_to_login: assignee?.user_login || '',
      assign_to_name: assignee?.user_login || '',
      booking_status: status,
      remarks: String(remarks).trim(),
      handled: false,
      itinerary_html: assignmentItineraryHtml,
    });

    await BookingModel.updateOne(
      { _id: booking._id },
      {
        $set: {
          itinerary_html: assignmentItineraryHtml,
          update_by: getUserDisplayName(user),
          update_date: new Date(),
          locked_by: '',
          locked_by_login: '',
          locked_by_name: '',
          locked_at: null,
          lock_session_id: '',
        },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Booking assigned successfully',
      data: assignment,
    });
  } catch (error) {
    console.error('Create booking assignment error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create assignment' });
  }
};

export const listBookingAssignments = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
    const visibilityFilter = await getBookingVisibilityFilter(req);
    const bookingFilter = {
      delete_status: false,
      ...(visibilityFilter || {}),
    };
    const visibleBookingIds = await BookingModel.find(bookingFilter).distinct('_id');
    const user = getUser(req);
    const isAdmin = Boolean(user.isAdmin || user.user_role?.trim().toLowerCase() === 'admin');
    const departments = isAdmin ? [] : await getUserDepartments(req);
    const assignmentFilter: Record<string, any> = {
      booking_id: { $in: visibleBookingIds.map(String) },
    };
    if (!isAdmin) {
      assignmentFilter.department = { $in: departments };
    }

    const [rows, total] = await Promise.all([
      AssignmentHistoryModel.find(assignmentFilter)
        .sort({ assign_date: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AssignmentHistoryModel.countDocuments(assignmentFilter),
    ]);

    const bookings = await BookingModel.find({
      _id: { $in: rows.map(row => row.booking_id) },
    }).select('pnr itinerary_html').lean();
    const bookingById = new Map(bookings.map(booking => [String(booking._id), booking]));

    return res.status(200).json({
      success: true,
      count: rows.length,
      total,
      page,
      limit,
      data: (await enrichAssignmentNames(rows)).map(row => ({
        ...row,
        booking: bookingById.get(String(row.booking_id)) || null,
      })),
    });
  } catch (error) {
    console.error('List booking assignments error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch assignments' });
  }
};

export const handleBookingAssignment = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const user = getUser(req);
    const assignment = await AssignmentHistoryModel.findById(req.params.assignmentId);

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    const visibilityFilter = await getBookingVisibilityFilter(req, false);
    const booking = await BookingModel.findOne({
      _id: assignment.booking_id,
      delete_status: false,
      ...(visibilityFilter || {}),
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (req.body.booking_status !== undefined) {
      assignment.booking_status = String(req.body.booking_status).trim();
    }
    if (req.body.remarks !== undefined) {
      assignment.remarks = String(req.body.remarks).trim();
    }
    assignment.handled = req.body.handled === undefined ? true : Boolean(req.body.handled);
    assignment.done_by = String(user.user_id);
    assignment.done_by_login = user.user_login;
    assignment.done_by_name = getUserDisplayName(user);
    assignment.handled_at = assignment.handled ? new Date() : null;
    await assignment.save();

    return res.status(200).json({
      success: true,
      message: assignment.handled ? 'Assignment marked as handled' : 'Assignment reopened',
      data: assignment,
    });
  } catch (error) {
    console.error('Handle booking assignment error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update assignment' });
  }
};

/* ------------------------------------------------------------------ */
/* Per-tab partial updates                                             */
/* ------------------------------------------------------------------ */

/**
 * Guard used by all per-tab PATCH handlers.
 * Only the lock holder can edit.
 */
const ensureLockHolder = async (
  booking: IBooking,
  req: Request,
  res: Response
): Promise<boolean> => {
  const user = getUser(req);
  const userIdStr = String(user.user_id);

  if (user.isAdmin || user.user_role?.trim().toLowerCase() === 'admin') return true;

  if (!(await ensureAssignmentOwner(String(booking._id), req, res))) return false;

  if (booking.locked_by && booking.locked_by !== userIdStr) {
    res.status(403).json({
      success: false,
      message: `This booking is locked by ${booking.locked_by_login || 'another user'}.`,
    });
    return false;
  }
  return true;
};

/* --- User Search tab --- */
export const updateSearchInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);
    booking.trip_type = req.body.trip_type === 'Roundtrip' ? 'Roundtrip' : 'Oneway';
    booking.from = String(req.body.from || '').trim();
    booking.destination = String(req.body.destination || '').trim();
    booking.departure_date = String(req.body.departure_date || '').trim();
    booking.return_date = String(req.body.return_date || '').trim();
    booking.reason_of_sale = String(req.body.reason_of_sale || '').trim();
    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Search info updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Search info updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updateSearchInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update search info' });
  }
};

/* --- Booking Info tab --- */
export const updateBookingInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);
    if (hasFareChanges(req.body || {}, booking.toObject()) && !(await hasBookingFeaturePermission(req, 'changeBookingFares'))) {
      return res.status(403).json({ success: false, message: 'Your role does not have permission to change booking fares after creation' });
    }

    if (req.body.booking_status !== undefined) {
      booking.booking_status = String(req.body.booking_status).trim();
    }
    if (req.body.reason_of_sale !== undefined) {
      booking.reason_of_sale = String(req.body.reason_of_sale).trim();
    }
    if (req.body.pnr !== undefined) {
      booking.pnr = String(req.body.pnr).trim().toUpperCase();
    }
    if (req.body.gk_pnr !== undefined) booking.gk_pnr = String(req.body.gk_pnr).trim();
    if (req.body.hk_pnr !== undefined) booking.hk_pnr = String(req.body.hk_pnr).trim();
    if (req.body.airline_pnr !== undefined) {
      booking.airline_pnr = String(req.body.airline_pnr).trim().toUpperCase();
    }
    if (req.body.airline_name !== undefined) booking.airline_name = String(req.body.airline_name).trim();

    if (req.body.currency !== undefined) {
      booking.currency = req.body.currency === 'CAD' ? 'CAD' : 'USD';
    }
    if (req.body.ticket_cost !== undefined) booking.ticket_cost = Number(req.body.ticket_cost) || 0;
    if (req.body.mco !== undefined) booking.mco = Number(req.body.mco) || 0;
    if (req.body.quoted_fare !== undefined) booking.quoted_fare = Number(req.body.quoted_fare) || 0;
    if (req.body.issuance_fee !== undefined) booking.issuance_fee = Number(req.body.issuance_fee) || 0;
    if (req.body.arc !== undefined) booking.arc = String(req.body.arc).trim();
    if (req.body.net_mco !== undefined) booking.net_mco = Number(req.body.net_mco) || 0;

    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Booking info updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Booking info updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updateBookingInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update booking info' });
  }
};

/* --- Ticketing page --- */
export const updateTicketingInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const booking = await BookingModel.findOne({ _id: req.params.id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const body = req.body || {};
    const user = getUser(req);
    if (hasFareChanges(body, booking.toObject()) && !(await hasBookingFeaturePermission(req, 'changeBookingFares'))) {
      return res.status(403).json({ success: false, message: 'Your role does not have permission to change booking fares after creation' });
    }
    if (body.booking_status !== undefined) booking.booking_status = String(body.booking_status).trim();
    if (body.doi_doc !== undefined) booking.doi_doc = String(body.doi_doc).trim();
    if (body.airline_name !== undefined) booking.airline_name = String(body.airline_name).trim();
    if (body.merchant !== undefined) booking.merchant = String(body.merchant).trim();
    if (body.merchant_charge_percentage !== undefined) {
      const percentage = Number(body.merchant_charge_percentage);
      booking.merchant_charge_percentage = Number.isFinite(percentage) ? Math.min(100, Math.max(0, percentage)) : 0;
    }
    if (body.charged_on !== undefined) {
      booking.charged_on = body.charged_on === 'Total Charged' ? 'Total Charged' : 'Total Amount';
    }
    if (body.ticket_cost !== undefined) booking.ticket_cost = Number(body.ticket_cost) || 0;
    if (body.mco !== undefined) booking.mco = Number(body.mco) || 0;
    if (body.issuance_fee !== undefined) booking.issuance_fee = Number(body.issuance_fee) || 0;
    if (body.company_card !== undefined) booking.company_card = String(body.company_card).trim();
    if (body.transaction_id !== undefined) booking.transaction_id = String(body.transaction_id).trim();
    if (body.charged_time !== undefined) booking.charged_time = String(body.charged_time).trim();
    if (body.decline_time !== undefined) booking.decline_time = String(body.decline_time).trim();
    if (body.charged_merchant !== undefined) booking.charged_merchant = String(body.charged_merchant).trim();
    if (body.no_of_attempts !== undefined) booking.no_of_attempts = Math.max(0, Number(body.no_of_attempts) || 0);
    if (body.ticketing_pax_count !== undefined) booking.ticketing_pax_count = Math.max(0, Number(body.ticketing_pax_count) || 0);
    if (body.net_mco !== undefined) booking.net_mco = Number(body.net_mco) || 0;
    if (body.arc !== undefined) booking.arc = String(body.arc).trim();
    if (body.remarks !== undefined) booking.remarks = String(body.remarks);

    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();
    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Ticketing details updated by ${user.user_login}`,
      user,
      isSystem: true,
    });
    return res.status(200).json({ success: true, message: 'Ticketing details updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updateTicketingInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update ticketing details' });
  }
};

/* --- Itinerary tab --- */
export const updateItinerary = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);
    booking.itinerary_html = String(req.body.itinerary_html || '');
    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Itinerary updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Itinerary updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updateItinerary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update itinerary' });
  }
};

/* --- Contact Info tab --- */
export const updateContactInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);

    if (req.body.customer_name !== undefined) booking.customer_name = normalizeBookingPersonName(req.body.customer_name);
    if (await hasBookingFeaturePermission(req, 'viewBookingContacts')) {
      if (req.body.email !== undefined) booking.email = String(req.body.email).trim().toLowerCase();
      if (req.body.billing_phone !== undefined) booking.billing_phone = String(req.body.billing_phone).trim();
      if (req.body.alternate_phone !== undefined) booking.alternate_phone = String(req.body.alternate_phone).trim();
    }

    if (req.body.address !== undefined) booking.address = String(req.body.address).trim();
    if (req.body.address1 !== undefined) booking.address1 = String(req.body.address1).trim();
    if (req.body.country_code !== undefined) booking.country_code = String(req.body.country_code).trim();
    if (req.body.state !== undefined) booking.state = String(req.body.state).trim();
    if (req.body.city !== undefined) booking.city = String(req.body.city).trim();
    if (req.body.pincode !== undefined) booking.pincode = String(req.body.pincode).trim();

    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Contact info updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Contact info updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updateContactInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update contact info' });
  }
};

/* --- Passenger Info tab --- */
export const updatePaxInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);
    const paxInput = Array.isArray(req.body.pax) ? req.body.pax : [];

    const pax = paxInput
      .filter((p: any) => p && String(p.first_name || '').trim())
      .map((p: any) => ({
        type: p.type || 'Adult',
        gender: p.gender || 'Male',
        first_name: normalizeBookingPersonName(p.first_name),
        middle_name: normalizeBookingPersonName(p.middle_name),
        last_name: normalizeBookingPersonName(p.last_name),
        dob: String(p.dob || '').trim(),
        passport_number: String(p.passport_number || '').trim(),
        pid: String(p.pid || '').trim(),
        ped: String(p.ped || '').trim(),
      }));

    if (!pax.length) {
      return res.status(400).json({ success: false, message: 'At least one passenger is required' });
    }

    booking.pax = pax;
    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Passenger info updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Passenger info updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updatePaxInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update pax info' });
  }
};

/* --- Payment Info tab --- */
export const updatePaymentInfo = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { id } = req.params;
    const booking = await BookingModel.findOne({ _id: id, delete_status: false });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!(await ensureLockHolder(booking, req, res))) return res;

    const user = getUser(req);

    const cardFields = ['card_number', 'cvv', 'card_holder_name', 'card_type', 'card_expiry_month', 'card_expiry_year'];
    if (booking.payment_entry_option === 'CUSTOMER_FILL' && cardFields.some(field => String(req.body?.[field] || '').trim())) {
      return res.status(403).json({ success: false, message: 'Payment details are to be entered by the customer for this booking' });
    }

    if (req.body.card_number !== undefined) booking.card_number = String(req.body.card_number).trim();
    if (req.body.cvv !== undefined) booking.cvv = String(req.body.cvv).trim();
    if (req.body.card_holder_name !== undefined) booking.card_holder_name = String(req.body.card_holder_name).trim();
    if (req.body.card_type !== undefined) booking.card_type = String(req.body.card_type).trim();
    if (req.body.card_expiry_month !== undefined) booking.card_expiry_month = String(req.body.card_expiry_month).trim();
    if (req.body.card_expiry_year !== undefined) booking.card_expiry_year = String(req.body.card_expiry_year).trim();

    booking.update_by = getUserDisplayName(user);
    booking.update_date = new Date();
    await booking.save();

    await writeBookingHistory({
      bookingId: String(booking._id),
      pnr: booking.pnr,
      bookingStatus: booking.booking_status,
      remarks: `System Remarks: Payment info updated by ${user.user_login}`,
      user,
      isSystem: true,
    });

    return res.status(200).json({ success: true, message: 'Payment info updated', data: await bookingForViewer(req, booking) });
  } catch (error) {
    console.error('updatePaymentInfo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update payment info' });
  }
};
