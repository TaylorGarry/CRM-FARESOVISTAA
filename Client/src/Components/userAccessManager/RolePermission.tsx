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
  dashboardPer: boolean;
  mcoReport: boolean;
  downloadCcaReport: boolean;
  sendCca: boolean;
  downloadBookings: boolean;
  changeBookingFares: boolean;
  viewBookingContacts: boolean;
  viewBookingWorkLog: boolean;
  requestCardOtp: boolean;
  showAllBookings: boolean;
  roleper_status: string;
  additional_permissions?: string[];
}

interface Role { role_id: string; role_name: string; }
interface Module { id: string; name: string; status: string; }
interface SubModule { sub_id: string; sub_name: string; sub_mainid: string; sub_page: string; sub_status: string; }

const inputCls =
  'w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white text-black placeholder:text-gray-400 ' +
  'hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition';
const labelCls = 'block text-[12px] sm:text-[13px] font-medium text-black mb-1.5';

const ToggleSwitch: React.FC<{ on: boolean; onClick: () => void }> = ({ on, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
      on ? 'bg-[rgb(97,118,101)]' : 'bg-gray-300'
    }`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
      on ? 'translate-x-6' : 'translate-x-1'
    }`} />
  </button>
);

const RolePermission: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<RolePermission>({
    roleper_roleid: '',
    roleper_mainmenu: [],
    roleper_submenu: [],
    cardVerPer: 0,
    PayVerPer: 0,
    ticketVerPer: 0,
    dashboardPer: false,
    mcoReport: false,
    downloadCcaReport: false,
    sendCca: false,
    downloadBookings: false,
    changeBookingFares: false,
    viewBookingContacts: false,
    viewBookingWorkLog: false,
    requestCardOtp: false,
    showAllBookings: false,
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
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPermissions, setTotalPermissions] = useState(0);
  const [assignedRoleIds, setAssignedRoleIds] = useState<string[]>([]);

  useEffect(() => {
    fetchRoles();
    fetchModules();
  }, []);

  useEffect(() => { fetchRolePermissions(); }, [currentPage, itemsPerPage, searchTerm]);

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
      const response = await apiService.listPermissionsPage({ page: currentPage, limit: itemsPerPage, search: searchTerm });
      setTotalPermissions(response.total);
      setAssignedRoleIds((response.assignedRoleIds || []).map(String));
      setRolePermissions(response.data.map((permission: any) => ({
        ...permission,
        roleper_id: String(permission.roleper_id ?? permission._id),
        roleper_roleid: String(permission.roleper_roleid),
        roleper_mainmenu: permission.roleper_mainmenu || [],
        roleper_submenu: permission.roleper_submenu || [],
        roleper_status: permission.roleper_status || 'Enabled',
        cardVerPer: permission.cardVerPer || 0,
        PayVerPer: permission.PayVerPer || 0,
        ticketVerPer: permission.ticketVerPer || 0,
        dashboardPer: Boolean(permission.dashboardPer),
        mcoReport: Boolean(permission.mcoReport),
        downloadCcaReport: Boolean(permission.downloadCcaReport),
        sendCca: Boolean(permission.sendCca),
        downloadBookings: Boolean(permission.downloadBookings),
        changeBookingFares: Boolean(permission.changeBookingFares),
        viewBookingContacts: Boolean(permission.viewBookingContacts),
        viewBookingWorkLog: Boolean(permission.viewBookingWorkLog),
        requestCardOtp: Boolean(permission.requestCardOtp),
        showAllBookings: Boolean(permission.showAllBookings)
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
          dashboardPer: false,
          mcoReport: false,
          downloadCcaReport: false,
          sendCca: false,
          downloadBookings: false,
          changeBookingFares: false,
          viewBookingContacts: false,
          viewBookingWorkLog: false,
          requestCardOtp: false,
          showAllBookings: false,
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
      cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: false, mcoReport: false, downloadCcaReport: false, sendCca: false,
      downloadBookings: false, changeBookingFares: false, viewBookingContacts: false, viewBookingWorkLog: false, requestCardOtp: false, showAllBookings: false,
      roleper_status: 'Enabled', additional_permissions: []
    });
    setIsEdit(false);
    setShowForm(false);
  };

  const resetFormFields = () => {
    setFormData({
      roleper_roleid: '', roleper_mainmenu: [], roleper_submenu: [],
      cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: false, mcoReport: false, downloadCcaReport: false, sendCca: false,
      downloadBookings: false, changeBookingFares: false, viewBookingContacts: false, viewBookingWorkLog: false, requestCardOtp: false, showAllBookings: false,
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
  const rolesWithoutPermissions = roles.filter(role => !assignedRoleIds.includes(role.role_id));

  const indexOfFirstItem = (currentPage - 1) * itemsPerPage;
  const indexOfLastItem = Math.min(currentPage * itemsPerPage, totalPermissions);
  const currentPermissions = filteredPermissions;
  const totalPages = Math.ceil(totalPermissions / itemsPerPage);
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">

        {/* ---------- Message toast ---------- */}
        {message && (
          <div className={`mb-4 p-3 rounded-lg flex items-center justify-between gap-3 border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-black'
              : 'bg-red-50 border-red-200 text-black'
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
            <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-gray-700 shrink-0" aria-label="Dismiss">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* ---------- Permissions table ---------- */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">

          {/* Toolbar: title left, search center, action right */}
          <div className="flex flex-col gap-3 px-4 py-3 border-b border-gray-200 bg-gray-50 lg:flex-row lg:items-center lg:gap-4">

            {/* Left: title */}
            <div className="flex items-start gap-2 min-w-0 shrink-0">
              <div className="min-w-0">
                <h3 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">Permissions List</h3>
              </div>
            </div>

            {/* Center: search */}
            <div className="relative w-full lg:flex-1 lg:max-w-md lg:mx-auto">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
              <input
                type="text"
                placeholder="Search permissions..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-lg
                           text-black placeholder:text-gray-400 hover:border-gray-300
                           focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
              />
            </div>

            {/* Right: action */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 lg:ml-auto">
              <button
                onClick={() => {
                  setShowForm(true);
                  setIsEdit(false);
                  setFormData({
                    roleper_roleid: '', roleper_mainmenu: [], roleper_submenu: [],
                    cardVerPer: 0, PayVerPer: 0, ticketVerPer: 0, dashboardPer: false, mcoReport: false, downloadCcaReport: false, sendCca: false,
                    downloadBookings: false, changeBookingFares: false, viewBookingContacts: false, viewBookingWorkLog: false, requestCardOtp: false, showAllBookings: false,
                    roleper_status: 'Enabled', additional_permissions: []
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                           bg-[rgb(97,118,101)] text-white
                           hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                Add New Permission
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">#</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Role Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black hidden md:table-cell">Main Menu</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black hidden lg:table-cell">Sub Menu</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Status</th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-black">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && currentPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="animate-spin h-7 w-7 text-[rgb(97,118,101)]" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span className="text-sm text-black/60">Loading permissions...</span>
                      </div>
                    </td>
                  </tr>
                ) : currentPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 text-gray-400">
                          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </span>
                        <span className="text-sm text-black font-medium">No permissions found</span>
                        <span className="text-xs text-black/60">Click "Add New Permission" to create one</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentPermissions.map((rolePerm, index) => (
                    <tr key={rolePerm.roleper_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-xs text-black/60 font-medium">
                        {indexOfFirstItem + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-black text-sm">{getRoleName(rolePerm.roleper_roleid)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="flex flex-wrap gap-1.5">
                          {(Array.isArray(rolePerm.roleper_mainmenu)
                            ? rolePerm.roleper_mainmenu
                            : rolePerm.roleper_mainmenu.split(',').filter(Boolean)
                          ).slice(0, 3).map((id, idx) => (
                            <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
                              {getModuleName(id)}
                            </span>
                          ))}
                          {(Array.isArray(rolePerm.roleper_mainmenu)
                            ? rolePerm.roleper_mainmenu
                            : rolePerm.roleper_mainmenu.split(',').filter(Boolean)
                          ).length > 3 && (
                            <span className="text-[11px] text-black/60 font-medium self-center">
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
                            <span key={idx} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {getSubModuleName(id)}
                            </span>
                          ))}
                          {(Array.isArray(rolePerm.roleper_submenu)
                            ? rolePerm.roleper_submenu
                            : rolePerm.roleper_submenu.split(',').filter(Boolean)
                          ).length > 2 && (
                            <span className="text-[11px] text-black/60 font-medium self-center">
                              +{(Array.isArray(rolePerm.roleper_submenu) ? rolePerm.roleper_submenu : rolePerm.roleper_submenu.split(',').filter(Boolean)).length - 2} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleStatusToggle(rolePerm.roleper_id!, rolePerm.roleper_status)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                            rolePerm.roleper_status === 'Enabled'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-gray-50 text-black border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            rolePerm.roleper_status === 'Enabled' ? 'bg-emerald-500' : 'bg-gray-400'
                          }`} />
                          {rolePerm.roleper_status}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(rolePerm)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[rgb(97,118,101)] hover:bg-gray-100 active:scale-95 transition"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(rolePerm.roleper_id!)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 active:scale-95 transition"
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
          {totalPermissions > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-gray-200 bg-gray-50">
              <div className="text-[12px] sm:text-[13px] text-black">
                Showing <span className="font-semibold text-black">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-semibold text-black">{indexOfLastItem}</span> of{' '}
                <span className="font-semibold text-black">{totalPermissions}</span> permissions
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => paginate(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                             bg-white hover:bg-gray-50 hover:border-gray-300 transition
                             disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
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
                          className={`inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-lg text-[12px] font-semibold transition ${
                            currentPage === pageNum
                              ? 'bg-[rgb(97,118,101)] text-white'
                              : 'text-black bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300'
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-medium text-black rounded-lg border border-gray-200
                             bg-white hover:bg-gray-50 hover:border-gray-300 transition
                             disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
                >
                  <span className="hidden sm:inline">Next</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="ml-1 sm:ml-2 flex items-center gap-1.5 text-[12px] sm:text-[13px] text-black">
                  <span>Rows:</span>
                  <select
                    value={itemsPerPage}
                    onChange={(event) => {
                      setItemsPerPage(Number(event.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-[13px] text-black cursor-pointer
                               hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 transition"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50">
            <div className="w-full max-w-4xl bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-gray-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d={isEdit
                            ? 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
                            : 'M12 4v16m8-8H4'} />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-semibold text-black leading-tight">
                        {isEdit ? 'Edit Permission' : 'Add New Permission'}
                      </h2>
                      <p className="text-[12px] text-black/60 mt-0.5">
                        {isEdit ? 'Update role permission details' : 'Configure role access and permissions'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={resetForm}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition shrink-0"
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
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-gray-400">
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
                        <option value="">{!isEdit && rolesWithoutPermissions.length === 0 ? 'All roles already have permissions' : 'Select active role'}</option>
                        {(isEdit ? roles : rolesWithoutPermissions).map(role => (
                          <option key={role.role_id} value={role.role_id}>{role.role_name}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Permission toggles */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Dashboard Permission</p>
                        <p className="text-[11px] text-black/60">
                          {formData.dashboardPer ? 'Enabled' : 'Disabled'}
                        </p>
                      </div>
                      <ToggleSwitch
                        on={Boolean(formData.dashboardPer)}
                        onClick={() => setFormData(prev => ({ ...prev, dashboardPer: !prev.dashboardPer }))}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Use this Role for MCO Report</p>
                        <p className="text-[11px] text-black/60">
                          {formData.mcoReport ? 'Yes' : 'No'}
                        </p>
                      </div>
                      <ToggleSwitch
                        on={formData.mcoReport}
                        onClick={() => setFormData(prev => ({ ...prev, mcoReport: !prev.mcoReport }))}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Download CCA report</p>
                        <p className="text-[11px] text-black/60">
                          {formData.downloadCcaReport ? 'Enabled' : 'Disabled'}
                        </p>
                      </div>
                      <ToggleSwitch
                        on={formData.downloadCcaReport}
                        onClick={() => setFormData(prev => ({ ...prev, downloadCcaReport: !prev.downloadCcaReport }))}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Send CCA to customer</p>
                        <p className="text-[11px] text-black/60">{formData.sendCca ? 'Enabled' : 'Disabled'}</p>
                      </div>
                      <ToggleSwitch on={formData.sendCca} onClick={() => setFormData(prev => ({ ...prev, sendCca: !prev.sendCca }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Download Booking Details</p>
                        <p className="text-[11px] text-black/60">{formData.downloadBookings ? 'Enabled' : 'Disabled'}</p>
                      </div>
                      <ToggleSwitch on={formData.downloadBookings} onClick={() => setFormData(prev => ({ ...prev, downloadBookings: !prev.downloadBookings }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Change Booking Fares After Creation</p>
                        <p className="text-[11px] text-black/60">{formData.changeBookingFares ? 'Enabled' : 'Disabled'}</p>
                      </div>
                      <ToggleSwitch on={formData.changeBookingFares} onClick={() => setFormData(prev => ({ ...prev, changeBookingFares: !prev.changeBookingFares }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">View Booking Contact Details</p>
                        <p className="text-[11px] text-black/60">Email, phone and alternate phone: {formData.viewBookingContacts ? 'Visible' : 'Masked'}</p>
                      </div>
                      <ToggleSwitch on={formData.viewBookingContacts} onClick={() => setFormData(prev => ({ ...prev, viewBookingContacts: !prev.viewBookingContacts }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">View Booking Work Log</p>
                        <p className="text-[11px] text-black/60">{formData.viewBookingWorkLog ? 'Enabled' : 'Disabled'}</p>
                      </div>
                      <ToggleSwitch on={formData.viewBookingWorkLog} onClick={() => setFormData(prev => ({ ...prev, viewBookingWorkLog: !prev.viewBookingWorkLog }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Request OTP to View Card Records</p>
                        <p className="text-[11px] text-black/60">Allows temporary card access requests</p>
                      </div>
                      <ToggleSwitch on={formData.requestCardOtp} onClick={() => setFormData(prev => ({ ...prev, requestCardOtp: !prev.requestCardOtp }))} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] sm:text-[13px] font-medium text-black">Show All Bookings</p>
                        <p className="text-[11px] text-black/60">View bookings outside normal assignment visibility</p>
                      </div>
                      <ToggleSwitch on={formData.showAllBookings} onClick={() => setFormData(prev => ({ ...prev, showAllBookings: !prev.showAllBookings }))} />
                    </div>
                  </div>

                  {/* Menu Permissions */}
                  <div>
                    <label className={labelCls}>Menu Permissions</label>
                    <div className="border border-gray-200 rounded-lg p-3 sm:p-4 bg-gray-50 max-h-[400px] overflow-y-auto">
                      {modules.map(module => (
                        <div key={module.id} className="mb-2 last:mb-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => toggleModule(module.id)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-gray-500 bg-white border border-gray-200
                                         hover:bg-gray-100 hover:text-gray-800 transition shrink-0"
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
                              className="w-4 h-4 accent-[rgb(97,118,101)] rounded border-gray-300 cursor-pointer"
                            />
                            <span className="font-semibold text-[13px] text-black">{module.name}</span>
                            <span className="text-[11px] text-black/60 bg-white border border-gray-200 px-2 py-0.5 rounded-full font-medium">
                              {getSubModules(module.id).length} sub-menus
                            </span>
                          </div>
                          {expandedModules[module.id] && (
                            <div className="ml-9 mt-2 space-y-1.5 border-l-2 border-gray-200 pl-4">
                              {getSubModules(module.id).map(sub => (
                                <div key={sub.sub_id} className="flex items-center gap-2 flex-wrap">
                                  <input
                                    type="checkbox"
                                    name="sub_menu"
                                    value={sub.sub_id}
                                    checked={selectedSubMenus.includes(sub.sub_id)}
                                    onChange={event => toggleSubmodulePermission(sub, event.target.checked)}
                                    className="w-4 h-4 accent-[rgb(97,118,101)] rounded border-gray-300 cursor-pointer"
                                  />
                                  <span className="text-[13px] text-black">{sub.sub_name}</span>
                                  <span className="text-[11px] text-black/60">{sub.sub_page}</span>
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
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-gray-400">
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
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={resetFormFields}
                      className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 border border-gray-200 text-black rounded-lg
                                 bg-white text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition"
                    >
                      Reset
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                                 bg-[rgb(97,118,101)] text-white text-sm font-medium rounded-lg
                                 hover:bg-[rgb(80,100,85)]
                                 active:scale-[0.98] transition
                                 disabled:opacity-50 disabled:cursor-not-allowed"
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
