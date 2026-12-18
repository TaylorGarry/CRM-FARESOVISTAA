import { Request, Response } from 'express';
import { randomInt } from 'crypto';
import BookingModel from '../../models/Bookings/bookings.model';
import CardAccessRequest from '../../models/Bookings/cardAccessRequest.model';
import { RolePermission } from '../../models/Auth/RolePermission.model';
import { Role } from '../../models/Auth/Role.model';
import { User } from '../../models/Auth/User.model';
import AssignmentHistoryModel from '../../models/Bookings/assignmentHistory.model';

const identity = (req: Request) => (req as any).user || {};
const admin = (req: Request) => Boolean(identity(req).isAdmin || String(identity(req).user_role).toLowerCase() === 'admin');
const canRequest = async (req: Request) => admin(req) || Boolean(await RolePermission.exists({ roleper_roleid: String(identity(req).user_role), roleper_status: 'Enabled', delete_status: 'False', requestCardOtp: true }));
const canShowAllBookings = async (req: Request) => admin(req) || Boolean(await RolePermission.exists({ roleper_roleid: String(identity(req).user_role), roleper_status: 'Enabled', delete_status: 'False', showAllBookings: true }));
const roleLookup = (role: unknown) => {
  const value = String(role || '').trim();
  const numeric = Number(value);
  return { $or: [...(value && Number.isInteger(numeric) ? [{ role_id: numeric }] : []), { role_name: value }] };
};

export const listCardAccessOptions = async (req: Request, res: Response) => {
  if (!(await canRequest(req))) return res.status(403).json({ success: false, message: 'Card access request permission required' });
  // Use the roles collection as the department catalog. Include disabled roles
  // so active users attached to them still map to their department.
  const roles = await Role.find({ delete_status: { $ne: 'True' } }).select('_id role_id role_name department_role').lean();
  const users = await User.find({ user_status: 'Enabled', delete_status: 'False' }).select('user_id user_login user_name user_role').lean();
  const deptByRole = new Map<string, string>();
  roles.forEach(r => { deptByRole.set(r.role_name, r.department_role); deptByRole.set(String(r.role_id), r.department_role); });
  const departmentValues = Array.from(new Set(roles.map(r => String(r.department_role || '').trim()).filter(Boolean)));
  const departments = departmentValues.map(value => {
    const exactName = roles.find(role => role.role_name.trim().toLowerCase() === value.toLowerCase());
    const namesInDepartment = Array.from(new Set(
      roles.filter(role => String(role.department_role || '').trim() === value).map(role => role.role_name.trim()).filter(Boolean)
    )).sort((a, b) => a.localeCompare(b));
    const fallbackRole = roles.find(role => String(role.role_id) === value || String(role._id) === value);
    return { value, label: exactName?.role_name || namesInDepartment.join(' / ') || fallbackRole?.role_name || value };
  });
  return res.json({ success: true, departments, users: users.map(u => ({ ...u, department: deptByRole.get(u.user_role) || '' })) });
};

export const listRequestableCardRecords = async (req: Request, res: Response) => {
  if (!(await canRequest(req))) return res.status(403).json({ success: false, message: 'Card access request permission required' });
  const u = identity(req);
  const filter: Record<string, any> = { delete_status: false, card_number: { $nin: ['', null] } };
  if (!(await canShowAllBookings(req))) {
    const role = await Role.findOne(roleLookup(u.user_role)).select('role_name department_role').lean();
    const department = String(role?.department_role || '').trim();
    const userId = String(u.user_id);
    if (department.toLowerCase() === 'agent') {
      filter.$or = [{ add_by: userId }, { add_by: u.user_login }, { add_by: u.user_name }];
    } else {
      const assignments = await AssignmentHistoryModel.aggregate([
        { $sort: { assign_date: -1, _id: -1 } },
        { $group: { _id: '$booking_id', department: { $first: '$department' }, assign_to: { $first: '$assign_to' }, assign_to_login: { $first: '$assign_to_login' } } },
      ]);
      const ids = assignments.filter(a => String(a.department || '').trim() === department || String(a.assign_to || '') === userId || a.assign_to_login === u.user_login).map(a => a._id);
      filter.$or = [{ add_by: userId }, { add_by: u.user_login }, { add_by: u.user_name }, { _id: { $in: ids } }];
    }
  }
  const search = String(req.query.search || '').trim();
  if (search) filter.$and = [{ $or: [{ pnr: { $regex: search, $options: 'i' } }, { customer_name: { $regex: search, $options: 'i' } }] }];
  const bookings = await BookingModel.find(filter).sort({ createdAt: -1 }).limit(100).select('pnr customer_name total_amount card_number card_expiry_month card_expiry_year cvv billing_phone billing_address').lean();
  return res.json({ success: true, data: bookings.map(b => ({
    _id: b._id, pnr: b.pnr, passengerName: b.customer_name || '', amount: b.total_amount || 0,
    maskedCardNumber: `•••• •••• •••• ${String(b.card_number || '').replace(/\D/g, '').slice(-4)}`,
    expiration: b.card_expiry_month && b.card_expiry_year ? '**/**' : '—', cvv: b.cvv ? '***' : '—',
    billingPhone: b.billing_phone ? `******${String(b.billing_phone).slice(-4)}` : '—', address: b.billing_address ? '****' : '—', access: 'Masked',
  })) });
};

export const listMyCardAccessRequests = async (req: Request, res: Response) => {
  const u = identity(req);
  await CardAccessRequest.updateMany({ status: 'Approved', access_expires_at: { $lte: new Date() } }, { $set: { status: 'Expired' } });
  const filter = req.query.scope === 'target'
    ? { target_user_id: String(u.user_id) }
    : req.query.scope === 'supervisor'
      ? { supervisor_id: String(u.user_id) }
      : { request_by: String(u.user_id) };
  const data = await CardAccessRequest.find(filter).sort({ requested_at: -1 }).limit(50).lean();
  return res.json({ success: true, data });
};

export const requestCardAccess = async (req: Request, res: Response) => {
  if (!(await canRequest(req))) return res.status(403).json({ success: false, message: 'Card access request permission required' });
  const { bookingId, department, targetUserId, reason } = req.body || {};
  if (!bookingId || !department || !targetUserId || !String(reason || '').trim()) return res.status(400).json({ success: false, message: 'Booking, department, user and reason are required' });
  const booking = await BookingModel.findById(bookingId).select('pnr');
  const targetUser = await User.findOne({ user_id: Number(targetUserId), user_status: 'Enabled', delete_status: 'False' }).select('user_id user_name user_login user_role');
  if (!booking || !targetUser) return res.status(404).json({ success: false, message: 'Booking or selected user not found' });
  const u = identity(req);
  const roleForUser = await Role.findOne(roleLookup(u.user_role)).select('department_role').lean();
  const latestAssignment = await AssignmentHistoryModel.findOne({ booking_id: String(booking._id) }).sort({ assign_date: -1, _id: -1 }).select('department assign_to assign_to_login').lean();
  const bookingCreatedByRequester = await BookingModel.exists({ _id: booking._id, $or: [{ add_by: String(u.user_id) }, { add_by: u.user_login }, { add_by: u.user_name }] });
  const bookingAssignedToRequester = Boolean(latestAssignment && (latestAssignment.department === roleForUser?.department_role || String(latestAssignment.assign_to) === String(u.user_id) || latestAssignment.assign_to_login === u.user_login));
  if (!(await canShowAllBookings(req)) && !bookingCreatedByRequester && !bookingAssignedToRequester) return res.status(403).json({ success: false, message: 'You cannot request access for this booking' });
  const role = await Role.findOne({ ...roleLookup(targetUser.user_role), delete_status: { $ne: 'True' } }).select('department_role');
  if (!role || role.department_role !== department) return res.status(400).json({ success: false, message: 'Select a user from the chosen department' });
  const supervisorId = String(u.user_id);
  const supervisorName = u.user_name || u.user_login;
  const request = await CardAccessRequest.create({
    booking_id: String(booking._id), pnr: booking.pnr,
    request_by: supervisorId, request_by_login: u.user_login, request_by_name: supervisorName,
    department, supervisor_id: supervisorId, supervisor_name: supervisorName,
    target_user_id: String(targetUser.user_id), target_user_login: targetUser.user_login, target_user_name: targetUser.user_name,
    reason: String(reason).trim().slice(0, 1000), otp: String(randomInt(100000, 1000000)),
  });
  return res.status(201).json({ success: true, data: { id: request._id, status: request.status, requested_at: request.requested_at } });
};

export const listCardAccessRequests = async (req: Request, res: Response) => {
  if (!admin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '25'), 10) || 25));
  await CardAccessRequest.updateMany({ status: 'Approved', access_expires_at: { $lte: new Date() } }, { $set: { status: 'Expired' } });
  const [requests, total] = await Promise.all([
    CardAccessRequest.find().sort({ requested_at: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    CardAccessRequest.countDocuments(),
  ]);
  return res.json({ success: true, data: requests, total, page, limit, totalPages: Math.ceil(total / limit) });
};

export const revokeCardAccess = async (req: Request, res: Response) => {
  if (!admin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  const request = await CardAccessRequest.findOneAndUpdate(
    { _id: req.params.id, status: 'Approved', access_expires_at: { $gt: new Date() } },
    { $set: { status: 'Revoked', revoked_at: new Date(), revoked_by: String(identity(req).user_login || identity(req).user_id) } },
    { new: true }
  );
  if (!request) return res.status(404).json({ success: false, message: 'Active approved access was not found' });
  return res.json({ success: true, message: 'Card access revoked', data: { id: request._id, status: request.status } });
};

export const verifyCardAccessOtp = async (req: Request, res: Response) => {
  const u = identity(req);
  const otp = String(req.body?.otp || '').trim();
  const pending = await CardAccessRequest.findById(req.params.id).select('status supervisor_id');
  if (!pending || pending.status !== 'Pending' || pending.supervisor_id !== String(u.user_id)) return res.status(403).json({ success: false, message: 'This request is not awaiting your verification' });
  const now = new Date();
  const request = await CardAccessRequest.findOneAndUpdate(
    { _id: req.params.id, supervisor_id: String(u.user_id), status: 'Pending', otp },
    { $set: { status: 'Approved', otp: '', verified_at: now, access_expires_at: new Date(now.getTime() + 5 * 60 * 1000) } },
    { new: true }
  );
  if (!request) return res.status(400).json({ success: false, message: 'Incorrect OTP or the OTP has already been used' });
  return res.json({ success: true, message: 'Access granted for five minutes', data: { expiresAt: request.access_expires_at } });
};

export const getTemporaryCardAccessExpiry = async (userId: string, bookingId: string) => {
  const request = await CardAccessRequest.findOne({ target_user_id: userId, booking_id: bookingId, status: 'Approved', access_expires_at: { $gt: new Date() } }).sort({ access_expires_at: -1 }).select('access_expires_at').lean();
  return request?.access_expires_at || null;
};
