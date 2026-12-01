import { Router } from 'express';
import {
  createUser,
  getUsers,
  getDeletedUsers,
  getUserById,
  updateUser,
  deleteUser,
  restoreUser,
  toggleUserStatus
} from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { sessionMiddleware } from '../middleware/session.middleware';
import { activityMiddleware } from '../middleware/activity.middleware';
import { createRole, listRoles, listDeletedRoles, updateRole, deleteRole, restoreRole, toggleRoleStatus, listModules, listSubmodules, listPermissions, savePermission, togglePermissionStatus, revokeRolePermissions } from '../controllers/access.controller';

const router = Router();

router.use(authMiddleware, sessionMiddleware);

router.post('/users', createUser);

router.get('/users', getUsers);
router.get('/users/deleted/list', getDeletedUsers);
router.patch('/users/:id/restore', restoreUser);
router.get('/users/:id', getUserById);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/status', toggleUserStatus);

router.get('/roles', listRoles);
router.get('/roles/deleted/list', listDeletedRoles);
router.patch('/roles/:id/restore', restoreRole);
router.post('/roles', createRole);
router.put('/roles/:id', updateRole);
router.delete('/roles/:id', deleteRole);
router.patch('/roles/:id/status', toggleRoleStatus);
router.get('/modules', listModules);
router.get('/submodules', listSubmodules);
router.get('/role-permissions', listPermissions);
router.post('/role-permissions', savePermission);
router.delete('/role-permissions/:id', revokeRolePermissions);
router.patch('/role-permissions/:id/status', togglePermissionStatus);

export default router;
