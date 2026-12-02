import React, { useState, useEffect } from 'react';
import ActionModal from './ActionModal';
import { apiService } from '../../services/api';

interface RolePermission {
  roleper_id?: string;
  roleper_roleid: string;
  roleper_mainmenu: string[] | string;
  roleper_submenu: string[] | string;
  cardVerPer: number;
  PayVerPer: number;
  ticketVerPer: number;
  dashboardPer: number;
  mcoReport: number;
  roleper_status: string;
  additional_permissions?: string[];
}

interface Role { role_id: string; role_name: string; }
interface Module { id: string; name: string; status: string; }
interface SubModule { sub_id: string; sub_name: string; sub_mainid: string; sub_page: string; sub_status: string; }

const inputCls =
  'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
  'hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors';
const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

const RolePermission: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<RolePermission>({
    roleper_roleid: '',
    roleper_mainmenu: [],
    roleper_submenu: [],
    cardVerPer: 0,
    PayVerPer: 0,
    ticketVerPer: 0,
    dashboardPer: 0,
    mcoReport: 0,
    roleper_status: 'Enabled',
    additional_permissions: []
  });
  const [roles, setRoles] = useState<Role[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [subModules, setSubModules] = useState<SubModule[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [isEdit, setIsEdit] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<{ title: string; message: string; success?: boolean } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    fetchRoles();
    fetchModules();
    fetchRolePermissions();
  }, []);

  const fetchRoles = async () => {
    try {
      const roleData = await apiService.listRoles();
      setRoles(roleData.map(role => ({ role_id: String(role.role_id), role_name: role.role_name })));
    } catch (error) { console.error('Error fetching roles:', error); }
  };

  const fetchModules = async () => {
    try {
      const moduleData = await apiService.listModules();
      setModules(moduleData.map(module => ({
        id: String(module.id), name: module.name, status: module.status
      })));
      const submoduleData = await apiService.listSubmodules();
      setSubModules(submoduleData.map(submodule => ({
        sub_id: String(submodule.sub_id),
        sub_name: submodule.sub_name,
        sub_mainid: String(submodule.sub_mainid),
        sub_page: submodule.sub_page,
        sub_status: submodule.sub_status
      })));
    } catch (error) { console.error('Error fetching modules:', error); }
  };

  const fetchRolePermissions = async () => {
    try {
      setLoading(true);
      const permissionData = await apiService.listPermissions();
      setRolePermissions(permissionData.map((permission: any) => ({
        ...permission,
        roleper_id: String(permission.roleper_id ?? permission._id),
        roleper_roleid: String(permission.roleper_roleid),
        roleper_mainmenu: permission.roleper_mainmenu || [],
        roleper_submenu: permission.roleper_submenu || [],
        roleper_status: permission.roleper_status || 'Enabled',
        cardVerPer: permission.cardVerPer || 0,
        PayVerPer: permission.PayVerPer || 0,
        ticketVerPer: permission.ticketVerPer || 0,
        dashboardPer: permission.dashboardPer || 0,
        mcoReport: permission.mcoReport || 0
      })));
    } catch (error) {
      console.error('Error fetching role permissions:', error);
      setMessage({ text: 'Error fetching role permissions!', type: 'error' });
    } finally { setLoading(false); }
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'roleper_roleid') {
      const savedPermission = rolePermissions.find(permission => permission.roleper_roleid === value);
      if (savedPermission) {
        setFormData({
          ...savedPermission,
          roleper_mainmenu: Array.isArray(savedPermission.roleper_mainmenu)
            ? savedPermission.roleper_mainmenu
            : savedPermission.roleper_mainmenu.split(',').filter(Boolean),
          roleper_submenu: Array.isArray(savedPermission.roleper_submenu)
            ? savedPermission.roleper_submenu
            : savedPermission.roleper_submenu.split(',').filter(Boolean)
        });
      } else {
        setFormData(prev => ({
          ...prev,
          roleper_mainmenu: [],
          roleper_submenu: [],
          dashboardPer: 0,
          mcoReport: 0,
          roleper_status: 'Enabled'
        }));
      }
    }
  };

  const getSubModules = (moduleId: string) => subModules.filter(sub => sub.sub_mainid === moduleId);

  const selectedMainMenus = Array.isArray(formData.roleper_mainmenu)
    ? formData.roleper_mainmenu
    : formData.roleper_mainmenu.split(',').filter(Boolean);
  const selectedSubMenus = Array.isArray(formData.roleper_submenu)
    ? formData.roleper_submenu
    : formData.roleper_submenu.split(',').filter(Boolean);

  const toggleModule = (moduleId: string) =>
    setExpandedModules(prev => ({ ...prev, [moduleId]: !prev[moduleId] }));

  const toggleModulePermission = (moduleId: string, checked: boolean) => {
    const childIds = getSubModules(moduleId).map(sub => sub.sub_id);
    setFormData(prev => ({
      ...prev,
      roleper_mainmenu: checked
        ? Array.from(new Set([...selectedMainMenus, moduleId]))
        : selectedMainMenus.filter(id => id !== moduleId),
      roleper_submenu: checked
        ? Array.from(new Set([...selectedSubMenus, ...childIds]))
        : selectedSubMenus.filter(id => !childIds.includes(id))
    }));
  };

  const toggleSubmodulePermission = (submodule: SubModule, checked: boolean) => {
    const nextSubMenus = checked
      ? Array.from(new Set([...selectedSubMenus, submodule.sub_id]))
      : selectedSubMenus.filter(id => id !== submodule.sub_id);
    const moduleChildren = getSubModules(submodule.sub_mainid).map(sub => sub.sub_id);
    const hasModulePermission = moduleChildren.length > 0 && moduleChildren.every(id => nextSubMenus.includes(id));

    setFormData(prev => ({
      ...prev,
      roleper_mainmenu: hasModulePermission
        ? Array.from(new Set([...selectedMainMenus, submodule.sub_mainid]))
        : selectedMainMenus.filter(id => id !== submodule.sub_mainid),
      roleper_submenu: nextSubMenus
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (isEdit) {
        await apiService.savePermission(formData as unknown as Record<string, unknown>);
        setMessage({ text: 'Role permission updated successfully!', type: 'success' });
        setModal({ title: 'Permission Updated', message: 'The role permission was updated successfully.', success: true });
      } else {
        await apiService.savePermission(formData as unknown as Record<string, unknown>);
        setMessage({ text: 'Role permission created successfully!', type: 'success' });
      }
      fetchRolePermissions();
      resetForm();
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ text: error.response?.data?.message || 'Error saving role permission!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); }
  };

  const handleEdit = (rolePerm: RolePermission) => {
    setFormData({
      ...rolePerm,
      roleper_mainmenu: typeof rolePerm.roleper_mainmenu === 'string'
        ? rolePerm.roleper_mainmenu.split(',')
        : rolePerm.roleper_mainmenu,
      roleper_submenu: typeof rolePerm.roleper_submenu === 'string'
        ? rolePerm.roleper_submenu.split(',')
        : rolePerm.roleper_submenu,
      additional_permissions: rolePerm.additional_permissions || []
    });
    setIsEdit(true);
    setShowForm(true);
  };

  const handleDelete = async (rolePermId: string) => {
    setDeleteId(rolePermId);
    const permission = rolePermissions.find(item => item.roleper_id === rolePermId);
    const roleName = roles.find(role => role.role_id === permission?.roleper_roleid)?.role_name || 'this role';
    setModal({ title: 'Revoke Role Permissions', message: `This will revoke all permissions assigned to ${roleName}. Continue?` });
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setModal(null);
    try {
      setLoading(true);
      await apiService.revokeRolePermissions(deleteId);
      setMessage({ text: 'All permissions were revoked from the role.', type: 'success' });
      fetchRolePermissions();
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ text: error.response?.data?.message || 'Error revoking role permissions!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); setDeleteId(null); }
  };

  const handleStatusToggle = async (rolePermId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Enabled' ? 'Disabled' : 'Enabled';
    try {
      setLoading(true);
      await apiService.setPermissionStatus(rolePermId, newStatus);
      setMessage({ text: 'Status updated successfully!', type: 'success' });
      fetchRolePermissions();
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ text: 'Error updating status!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); }
  };

  const resetForm = () => {
    setFormData({
      roleper_roleid: '', roleper_mainmenu: [], roleper_submenu: [],
      cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: 0, mcoReport: 0,
      roleper_status: 'Enabled', additional_permissions: []
    });
    setIsEdit(false);
    setShowForm(false);
  };

  const resetFormFields = () => {
    setFormData({
      roleper_roleid: '', roleper_mainmenu: [], roleper_submenu: [],
      cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: 0, mcoReport: 0,
      roleper_status: 'Enabled', additional_permissions: []
    });
    setIsEdit(false);
  };

  const getRoleName = (roleId: string) => roles.find(r => r.role_id === roleId)?.role_name || roleId;
  const getModuleName = (moduleId: string) => modules.find(m => m.id === moduleId)?.name || moduleId;
  const getSubModuleName = (subId: string) => subModules.find(s => s.sub_id === subId)?.sub_name || subId;

  const filteredPermissions = rolePermissions.filter(perm =>
    getRoleName(perm.roleper_roleid).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentPermissions = filteredPermissions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredPermissions.length / itemsPerPage);
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  /* Reusable toggle switch */
  const ToggleSwitch: React.FC<{ on: boolean; onClick: () => void }> = ({ on, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
        on ? 'bg-sky-600' : 'bg-slate-300'
      }`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
        on ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">

        {/* ---------- Page header ---------- */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-6 mb-5 shadow-md">
          <div className="pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute right-10 top-16 w-24 h-24 rounded-full bg-white/10" />

          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-white/80">
                  <span>User Access Manager</span>
                  <span className="text-white/50">›</span>
                  <span className="text-amber-200">Role & Permission</span>
                </div>
                <h1 className="text-lg sm:text-2xl font-bold leading-tight mt-0.5">Role & Permission</h1>
                <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                  Manage role permissions and access controls
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
                {rolePermissions.length} {rolePermissions.length === 1 ? 'role' : 'roles'}
              </span>

              <button
                onClick={() => {
                  setShowForm(true);
                  setIsEdit(false);
                  setFormData({
                    roleper_roleid: '', roleper_mainmenu: [], roleper_submenu: [],
                    cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: 0, mcoReport: 0,
                    roleper_status: 'Enabled', additional_permissions: []
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                           bg-white text-sky-700 shadow-sm hover:bg-white/95 hover:shadow-md
                           active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                Add New Permission
              </button>
            </div>
          </div>
        </div>

        {/* ---------- Message toast ---------- */}
        {message && (
          <div className={`mb-4 p-3 rounded-lg flex items-center justify-between gap-3 border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              {message.type === 'success' ? (
                <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <span className="text-[13px] font-medium truncate">{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-slate-700 shrink-0" aria-label="Dismiss">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* ---------- Permissions table ---------- */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/60">
            <div className="flex items-start gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 className="text-[12px] sm:text-[13px] font-bold text-slate-800 uppercase tracking-wide">Permissions List</h3>
                <p className="text-[11px] sm:text-[12px] text-slate-500 mt-0.5">Manage role permissions and access controls</p>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
              <input
                type="text"
                placeholder="Search permissions..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg
                           placeholder:text-slate-400 hover:border-sky-400
                           focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">#</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Role Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden md:table-cell">Main Menu</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden lg:table-cell">Sub Menu</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Status</th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading && currentPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="animate-spin h-7 w-7 text-sky-600" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span className="text-sm text-slate-500">Loading permissions...</span>
                      </div>
                    </td>
                  </tr>
                ) : currentPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500">
                          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </span>
                        <span className="text-sm text-slate-600 font-medium">No permissions found</span>
                        <span className="text-xs text-slate-400">Click "Add New Permission" to create one</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentPermissions.map((rolePerm, index) => (
                    <tr key={rolePerm.roleper_id} className="hover:bg-sky-50/50 transition-colors">
                      <td className="px-4 py-3 text-xs text-slate-500 font-semibold">
                        {indexOfFirstItem + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-700 shrink-0">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                          </span>
                          <span className="font-semibold text-slate-800 text-sm">{getRoleName(rolePerm.roleper_roleid)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="flex flex-wrap gap-1.5">
                          {(Array.isArray(rolePerm.roleper_mainmenu)
                            ? rolePerm.roleper_mainmenu
                            : rolePerm.roleper_mainmenu.split(',').filter(Boolean)
                          ).slice(0, 3).map((id, idx) => (
                            <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                              {getModuleName(id)}
                            </span>
                          ))}
                          {(Array.isArray(rolePerm.roleper_mainmenu)
                            ? rolePerm.roleper_mainmenu
                            : rolePerm.roleper_mainmenu.split(',').filter(Boolean)
                          ).length > 3 && (
                            <span className="text-[11px] text-slate-400 font-semibold self-center">
                              +{(Array.isArray(rolePerm.roleper_mainmenu) ? rolePerm.roleper_mainmenu : rolePerm.roleper_mainmenu.split(',').filter(Boolean)).length - 3} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1.5">
                          {(Array.isArray(rolePerm.roleper_submenu)
                            ? rolePerm.roleper_submenu
                            : rolePerm.roleper_submenu.split(',').filter(Boolean)
                          ).slice(0, 2).map((id, idx) => (
                            <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {getSubModuleName(id)}
                            </span>
                          ))}
                          {(Array.isArray(rolePerm.roleper_submenu)
                            ? rolePerm.roleper_submenu
                            : rolePerm.roleper_submenu.split(',').filter(Boolean)
                          ).length > 2 && (
                            <span className="text-[11px] text-slate-400 font-semibold self-center">
                              +{(Array.isArray(rolePerm.roleper_submenu) ? rolePerm.roleper_submenu : rolePerm.roleper_submenu.split(',').filter(Boolean)).length - 2} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleStatusToggle(rolePerm.roleper_id!, rolePerm.roleper_status)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                            rolePerm.roleper_status === 'Enabled'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            rolePerm.roleper_status === 'Enabled' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`} />
                          {rolePerm.roleper_status}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(rolePerm)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sky-600 hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(rolePerm.roleper_id!)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 active:scale-95 transition-all"
                            title="Revoke Permissions"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {filteredPermissions.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/40">
              <div className="text-[12px] sm:text-[13px] text-slate-600">
                Showing <span className="font-semibold text-slate-700">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-semibold text-slate-700">{Math.min(indexOfLastItem, filteredPermissions.length)}</span> of{' '}
                <span className="font-semibold text-slate-700">{filteredPermissions.length}</span> permissions
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => paginate(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-slate-600 rounded-lg border border-slate-200
                             bg-white hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                             disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-slate-600"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="hidden sm:inline">Previous</span>
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) pageNum = i + 1;
                    else if (currentPage <= 3) pageNum = i + 1;
                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                    else pageNum = currentPage - 2 + i;

                    if (pageNum > 0 && pageNum <= totalPages) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => paginate(pageNum)}
                          className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg text-[12px] font-bold transition-all ${
                            currentPage === pageNum
                              ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm'
                              : 'text-slate-600 bg-white border border-slate-200 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={() => paginate(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-slate-600 rounded-lg border border-slate-200
                             bg-white hover:bg-sky-50 hover:border-sky-300 hover:text-sky-700 transition-colors
                             disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-slate-600"
                >
                  <span className="hidden sm:inline">Next</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="ml-1 sm:ml-2 flex items-center gap-1.5 text-[12px] sm:text-[13px] text-slate-600">
                  <span>Rows:</span>
                  <select
                    value={itemsPerPage}
                    onChange={() => {}}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[13px] text-slate-700 cursor-pointer
                               hover:bg-sky-50 hover:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
                  >
                    <option value="10">10</option>
                    <option value="25">25</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ---------- Action Modal ---------- */}
        <ActionModal
          open={Boolean(modal)}
          title={modal?.title || ''}
          message={modal?.message || ''}
          success={modal?.success}
          onConfirm={modal?.success ? () => setModal(null) : confirmDelete}
          onCancel={() => { setModal(null); setDeleteId(null); }}
        />

        {/* ---------- Add/Edit Permission Modal ---------- */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="w-full max-w-4xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
              {/* Header */}
              <div className="relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 sm:p-5">
                <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 border border-white/25 shrink-0">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d={isEdit
                            ? 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
                            : 'M12 4v16m8-8H4'} />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold leading-tight">
                        {isEdit ? 'Edit Permission' : 'Add New Permission'}
                      </h2>
                      <p className="text-[12px] text-white/80 mt-0.5">
                        {isEdit ? 'Update role permission details' : 'Configure role access and permissions'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={resetForm}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/15 border border-white/25 text-white hover:bg-white/25 transition-colors shrink-0"
                    aria-label="Close"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="overflow-y-auto p-4 sm:p-6">
                <form onSubmit={handleSubmit} className="space-y-5">

                  {/* Role Name */}
                  <div>
                    <label className={labelCls}>Role Name <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </div>
                      <select
                        name="roleper_roleid"
                        value={formData.roleper_roleid}
                        onChange={handleSelectChange}
                        required
                        className={`${inputCls} pl-9 pr-9 appearance-none cursor-pointer`}
                      >
                        <option value="">Select active role</option>
                        {roles.map(role => (
                          <option key={role.role_id} value={role.role_id}>{role.role_name}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Permission toggles */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-semibold text-slate-700">Dashboard Permission</p>
                        <p className="text-[11px] text-slate-500">
                          {formData.dashboardPer ? 'Enabled' : 'Disabled'}
                        </p>
                      </div>
                      <ToggleSwitch
                        on={Boolean(formData.dashboardPer)}
                        onClick={() => setFormData(prev => ({ ...prev, dashboardPer: prev.dashboardPer ? 0 : 1 }))}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-semibold text-slate-700">Use this Role for MCO Report</p>
                        <p className="text-[11px] text-slate-500">
                          {formData.mcoReport === 1 ? 'Yes' : 'No'}
                        </p>
                      </div>
                      <ToggleSwitch
                        on={formData.mcoReport === 1}
                        onClick={() => setFormData(prev => ({ ...prev, mcoReport: prev.mcoReport === 1 ? 0 : 1 }))}
                      />
                    </div>
                  </div>

                  {/* Menu Permissions */}
                  <div>
                    <label className={labelCls}>Menu Permissions</label>
                    <div className="border border-slate-200 rounded-lg p-3 sm:p-4 bg-slate-50/40 max-h-[400px] overflow-y-auto">
                      {modules.map(module => (
                        <div key={module.id} className="mb-2 last:mb-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => toggleModule(module.id)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 bg-white border border-slate-200
                                         hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300 transition-colors shrink-0"
                              aria-label={`${expandedModules[module.id] ? 'Collapse' : 'Expand'} ${module.name}`}
                            >
                              {expandedModules[module.id] ? (
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" />
                                </svg>
                              ) : (
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                                </svg>
                              )}
                            </button>
                            <input
                              type="checkbox"
                              name="main_menu"
                              value={module.id}
                              checked={selectedMainMenus.includes(module.id)}
                              onChange={event => toggleModulePermission(module.id, event.target.checked)}
                              className="w-4 h-4 accent-sky-600 rounded border-slate-300 cursor-pointer"
                            />
                            <span className="font-semibold text-[13px] text-slate-800">{module.name}</span>
                            <span className="text-[11px] text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full font-medium">
                              {getSubModules(module.id).length} sub-menus
                            </span>
                          </div>
                          {expandedModules[module.id] && (
                            <div className="ml-9 mt-2 space-y-1.5 border-l-2 border-sky-100 pl-4">
                              {getSubModules(module.id).map(sub => (
                                <div key={sub.sub_id} className="flex items-center gap-2 flex-wrap">
                                  <input
                                    type="checkbox"
                                    name="sub_menu"
                                    value={sub.sub_id}
                                    checked={selectedSubMenus.includes(sub.sub_id)}
                                    onChange={event => toggleSubmodulePermission(sub, event.target.checked)}
                                    className="w-4 h-4 accent-sky-600 rounded border-slate-300 cursor-pointer"
                                  />
                                  <span className="text-[13px] text-slate-700">{sub.sub_name}</span>
                                  <span className="text-[11px] text-slate-400">{sub.sub_page}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <label className={labelCls}>Status</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <select
                        name="roleper_status"
                        value={formData.roleper_status}
                        onChange={handleSelectChange}
                        className={`${inputCls} pl-9 pr-9 appearance-none cursor-pointer`}
                      >
                        <option value="Enabled">Enabled</option>
                        <option value="Disabled">Disabled</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={resetFormFields}
                      className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg
                                 bg-white text-sm font-semibold hover:bg-slate-50 active:scale-[0.98] transition-all"
                    >
                      Reset
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                                 bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold rounded-lg
                                 shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                                 active:scale-[0.98] transition-all
                                 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
                    >
                      {loading ? (
                        <>
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Processing...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                          {isEdit ? 'Update Permission' : 'Create Permission'}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
      `}</style>
    </div>
  );
};

export default RolePermission;