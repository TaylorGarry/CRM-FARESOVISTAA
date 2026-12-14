import { Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { AuthRequest } from '../types';
import { Role } from '../models/Auth/Role.model';
import { RolePermission } from '../models/Auth/RolePermission.model';
import { Module } from '../models/Auth/Module.model';
import { Submodule } from '../models/Auth/Submodule.model';
import { formatAddedBy } from '../services/addByDisplay.service';

const actor = (req: AuthRequest) => req.user?.user_login || 'system';
const id = (value: string) => Number.parseInt(value, 10);

export const listRoles = async (req: AuthRequest, res: Response) => {
  // Include older records that were inserted without the default delete_status field.
  const page = Number(req.query.page);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim();
  const filter: Record<string, any> = { delete_status: { $ne: 'True' } };
  if (search) filter.$or = [
    { role_name: { $regex: search, $options: 'i' } },
    { department_role: { $regex: search, $options: 'i' } },
  ];
  const rolesQuery = Role.find(filter).sort({ role_name: 1 }).select('-__v');
  const [roles, total] = await Promise.all([
    page > 0 ? rolesQuery.skip((page - 1) * limit).limit(limit) : rolesQuery,
    Role.countDocuments(filter),
  ]);
  const data = await formatAddedBy(roles.map(role => {
    const value = role.toObject() as unknown as Record<string, unknown>;
    return {
      ...value,
      status: value.status || value.role_status || 'Enabled',
      delete_status: value.delete_status || 'False'
    };
  }));
  res.json({ success: true, data, ...(page > 0 ? { total, page, limit } : {}) });
};

export const listDeletedRoles = async (_req: AuthRequest, res: Response) => {
  const roles = await formatAddedBy(await Role.find({ delete_status: 'True' })
    .sort({ delete_date: -1, role_id: 1 })
    .select('-__v'));
  res.setHeader('Cache-Control', 'no-store');
  res.json({ success: true, data: roles, count: roles.length });
};

export const createRole = async (req: AuthRequest, res: Response) => {
  try {
    const roleName = String(req.body.role_name || '').trim().toUpperCase();
    const departmentRole = String(req.body.department_role || '').trim();
    const status = req.body.status || 'Enabled';
    if (!roleName || !departmentRole) return res.status(400).json({ success: false, message: 'Role name and department role are required' });
    const duplicate = await Role.findOne({ delete_status: { $ne: 'True' }, role_name: roleName });
    if (duplicate) return res.status(400).json({ success: false, message: 'Role name already exists' });
    const role = await Role.create({ role_name: roleName, department_role: departmentRole, status, add_by: actor(req) });
    res.status(201).json({ success: true, message: 'Role created successfully', data: role });
  } catch (error) { res.status(500).json({ success: false, message: 'Failed to create role' }); }
};

export const updateRole = async (req: AuthRequest, res: Response) => {
  try {
    const roleId = id(String(req.params.id));
    if (!Number.isInteger(roleId)) return res.status(400).json({ success: false, message: 'Invalid role id' });

    const roleName = String(req.body.role_name || '').trim().toUpperCase();
    const departmentRole = String(req.body.department_role || '').trim();
    const status = req.body.status;
    if (!roleName || !departmentRole) return res.status(400).json({ success: false, message: 'Role name and department role are required' });

    const currentRole = await Role.findOne({ role_id: roleId, delete_status: 'False' }).select('role_name department_role');
    if (!currentRole) return res.status(404).json({ success: false, message: 'Role not found' });

    // Exclude the record being edited; unchanged values must not trigger a duplicate error.
    const duplicate = await Role.findOne({
      _id: { $ne: currentRole._id },
      delete_status: { $ne: 'True' },
      role_name: roleName
    });
    if (duplicate) return res.status(400).json({ success: false, message: 'Role name already exists' });
    const role = await Role.findOneAndUpdate({ role_id: roleId, delete_status: 'False' }, { role_name: roleName, department_role: departmentRole, status, update_by: actor(req) }, { new: true, runValidators: true });
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    res.json({ success: true, message: 'Role updated successfully', data: role });
  } catch { res.status(500).json({ success: false, message: 'Failed to update role' }); }
};

export const toggleRoleStatus = async (req: AuthRequest, res: Response) => {
  if (!['Enabled', 'Disabled'].includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid role status' });
  const role = await Role.findOneAndUpdate({ role_id: id(String(req.params.id)), delete_status: 'False' }, { status: req.body.status, update_by: actor(req) }, { new: true });
  if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
  res.json({ success: true, message: 'Role status updated', data: role });
};

export const deleteRole = async (req: AuthRequest, res: Response) => {
  const role = await Role.findOneAndUpdate({ role_id: id(String(req.params.id)), delete_status: 'False' }, { delete_status: 'True', delete_by: actor(req), delete_date: new Date() }, { new: true });
  if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
  res.json({ success: true, message: 'Role deleted successfully' });
};

export const restoreRole = async (req: AuthRequest, res: Response) => {
  const roleId = id(String(req.params.id));
  const deletedRole = await Role.findOne({ role_id: roleId, delete_status: 'True' });
  if (!deletedRole) return res.status(404).json({ success: false, message: 'Deleted role not found' });

  const duplicate = await Role.findOne({
    role_id: { $ne: roleId },
    role_name: deletedRole.role_name,
    delete_status: { $ne: 'True' }
  });
  if (duplicate) {
    return res.status(409).json({ success: false, message: 'An active role already uses this name. Rename that role before retrieving this one.' });
  }

  const role = await Role.findOneAndUpdate(
    { role_id: roleId, delete_status: 'True' },
    { delete_status: 'False', update_by: actor(req) },
    { new: true }
  ).select('-__v');
  if (!role) return res.status(404).json({ success: false, message: 'Deleted role not found' });
  res.json({ success: true, message: 'Role restored successfully', data: role });
};

export const listModules = async (_req: AuthRequest, res: Response) => {
  const modules = await Module.find({ status: 'Enabled' }).sort({ id: 1 }).select('-__v');
  res.json({ success: true, data: modules });
};

export const listSubmodules = async (req: AuthRequest, res: Response) => {
  const filter: Record<string, unknown> = { sub_status: 'Enabled' };
  if (req.query.moduleId) filter.sub_mainid = id(String(req.query.moduleId));
  const submodules = await Submodule.find(filter).sort({ sub_id: 1 }).select('-__v');
  res.json({ success: true, data: submodules });
};

export const listPermissions = async (req: AuthRequest, res: Response) => {
  const paged = req.query.page !== undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim();
  const filter: Record<string, any> = { delete_status: 'False' };
  if (search) {
    const matchingRoles = await Role.find({ role_name: { $regex: search, $options: 'i' } }).select('role_id').lean();
    filter.roleper_roleid = { $in: matchingRoles.map(role => String(role.role_id)) };
  }
  const [permissionQuery, total, assignedRoleIds] = await Promise.all([
    (paged
      ? RolePermission.find(filter).sort({ roleper_roleid: 1 }).skip((page - 1) * limit).limit(limit)
      : RolePermission.find(filter)).select('-__v'),
    RolePermission.countDocuments(filter),
    RolePermission.distinct('roleper_roleid', { delete_status: 'False' }),
  ]);
  const permissions = await formatAddedBy(permissionQuery);
  res.json({ success: true, data: permissions, ...(paged ? { total, page, limit } : {}), assignedRoleIds });
};

export const savePermission = async (req: AuthRequest, res: Response) => {
  try {
    const { roleper_roleid, roleper_mainmenu = [], roleper_submenu = [], roleper_status = 'Enabled', dashboardPer = false, mcoReport = false, downloadCcaReport = false, sendCca = false, downloadBookings = false, changeBookingFares = false, viewBookingContacts = false, viewBookingWorkLog = false, requestCardOtp = false, showAllBookings = false } = req.body;
    if (!roleper_roleid) return res.status(400).json({ success: false, message: 'Role is required' });
    const existing = await RolePermission.findOne({ roleper_roleid, delete_status: 'False' });
    const data = { roleper_mainmenu, roleper_submenu, roleper_status, dashboardPer, mcoReport, downloadCcaReport, sendCca, downloadBookings, changeBookingFares, viewBookingContacts, viewBookingWorkLog, requestCardOtp, showAllBookings, update_by: actor(req), ...(existing ? {} : { add_by: actor(req) }) };
    const permission = existing ? await RolePermission.findByIdAndUpdate(existing._id, data, { new: true }) : await RolePermission.create({ roleper_roleid, ...data });
    res.status(existing ? 200 : 201).json({ success: true, message: 'Permissions saved successfully', data: permission });
  } catch { res.status(500).json({ success: false, message: 'Failed to save permissions' }); }
};

export const togglePermissionStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (!['Enabled', 'Disabled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid permission status' });
    }
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid permission id' });
    }

    const permission = await RolePermission.findOneAndUpdate(
      { _id: req.params.id, delete_status: 'False' },
      { roleper_status: status, update_by: actor(req) },
      { new: true, runValidators: true }
    );
    if (!permission) return res.status(404).json({ success: false, message: 'Role permission not found' });
    return res.json({ success: true, message: 'Role permission status updated', data: permission });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update permission status' });
  }
};

export const revokeRolePermissions = async (req: AuthRequest, res: Response) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid role permission id' });
    }

    const permission = await RolePermission.findOne({ _id: req.params.id, delete_status: 'False' });
    if (!permission) return res.status(404).json({ success: false, message: 'Role permissions not found' });

    const result = await RolePermission.updateMany(
      { roleper_roleid: permission.roleper_roleid, delete_status: 'False' },
      {
        $set: {
          delete_status: 'True',
          delete_by: actor(req),
          delete_date: new Date(),
          update_by: actor(req)
        }
      }
    );

    return res.json({
      success: true,
      message: 'All permissions revoked from the role',
      data: { roleper_roleid: permission.roleper_roleid, revokedCount: result.modifiedCount }
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to revoke role permissions' });
  }
};
