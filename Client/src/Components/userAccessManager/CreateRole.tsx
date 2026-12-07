import React, { useState, useEffect } from 'react';
import ActionModal from './ActionModal';
import { apiService } from '../../services/api';

interface Role {
  role_id?: string;
  role_name: string;
  department_role: string;
  role_status: string;
  add_date?: string;
  add_by?: string;
  delete_by?: string;
  delete_date?: string;
}

const inputCls =
  'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
  'hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors';

const CreateRole: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Role>({
    role_name: '',
    department_role: '',
    role_status: 'Enabled'
  });
  const [roles, setRoles] = useState<Role[]>([]);
  const [deletedRoles, setDeletedRoles] = useState<Role[]>([]);
  const [showDeletedRoles, setShowDeletedRoles] = useState(false);
  const [viewDeletedRole, setViewDeletedRole] = useState<Role | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState('');
  const [message, setMessage] = useState<{ text: string; type: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string; success?: boolean } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalRoles, setTotalRoles] = useState(0);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async (page = currentPage, limit = itemsPerPage, search = searchTerm) => {
    try {
      setLoading(true);
      const response = await apiService.listRolesPage({ page, limit, search });
      setTotalRoles(response.total);
      setRoles(response.data.map(role => ({
        ...role,
        role_id: String(role.role_id),
        role_status: role.status,
        add_date: role.created_at
      })));
    } catch (error) {
      console.error('Error fetching roles:', error);
      setMessage({ text: 'Error fetching roles!', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedRoles = async () => {
    try {
      const roleData = await apiService.listDeletedRoles();
      setDeletedRoles(roleData
        .filter(role => role.delete_status === 'True')
        .map(role => ({
          ...role,
          role_id: String(role.role_id),
          role_status: role.status,
          add_date: role.created_at
        })));
    } catch (error: any) {
      console.error('Error fetching deleted roles:', error);
      const messageText = error.response?.data?.message || (error.response?.status ? `HTTP ${error.response.status}` : 'No response from the server');
      setMessage({ text: `Error fetching deleted roles: ${messageText}`, type: 'error' });
    }
  };

  const handleRestore = async (role: Role) => {
    if (!role.role_id) return;
    try {
      setLoading(true);
      await apiService.restoreRole(Number(role.role_id));
      setMessage({ text: `Role "${role.role_name}" was restored successfully.`, type: 'success' });
      await Promise.all([fetchRoles(), fetchDeletedRoles()]);
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ text: error.response?.data?.message || 'Error restoring role!', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'role_name' ? value.toUpperCase() : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      const roleData = {
        role_name: formData.role_name,
        department_role: formData.department_role,
        status: formData.role_status
      };
      if (isEdit) {
        await apiService.updateRole(Number(editId), roleData);
        setMessage({ text: 'Role updated successfully!', type: 'success' });
        setModal({ title: 'Role Updated', message: 'The role was updated successfully.', success: true });
      } else {
        await apiService.createRole(roleData);
        setMessage({ text: 'Role created successfully!', type: 'success' });
      }
      fetchRoles();
      resetForm();
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({
        text: error.response?.data?.message || 'Error saving role!',
        type: 'error'
      });
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (role: Role) => {
    setFormData(role);
    setIsEdit(true);
    setEditId(role.role_id || '');
    setShowForm(true);
  };

  const handleDelete = async (roleId: string) => {
    setDeleteId(roleId);
    setModal({ title: 'Delete Role', message: 'Are you sure you want to delete this role?' });
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setModal(null);
    try {
      setLoading(true);
      await apiService.deleteRole(Number(deleteId));
      setMessage({ text: 'Role deleted successfully!', type: 'success' });
      fetchRoles();
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ text: 'Error deleting role!', type: 'error' });
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setDeleteId(null);
    }
  };

  const handleStatusToggle = async (roleId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Enabled' ? 'Disabled' : 'Enabled';
    try {
      setLoading(true);
      await apiService.setRoleStatus(Number(roleId), newStatus);
      setMessage({ text: 'Status updated successfully!', type: 'success' });
      fetchRoles();
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ text: 'Error updating status!', type: 'error' });
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      role_name: '',
      department_role: '',
      role_status: 'Enabled'
    });
    setIsEdit(false);
    setEditId('');
    setShowForm(false);
  };

  const resetFormFields = () => {
    setFormData({
      role_name: '',
      department_role: '',
      role_status: 'Enabled'
    });
    setIsEdit(false);
    setEditId('');
  };

  const filteredRoles = roles;
  const indexOfLastItem = Math.min(currentPage * itemsPerPage, totalRoles);
  const indexOfFirstItem = (currentPage - 1) * itemsPerPage;
  const currentRoles = filteredRoles;
  const totalPages = Math.ceil(totalRoles / itemsPerPage);

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    fetchRoles(pageNumber);
  };

  return (
  <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
    <div className="max-w-7xl mx-auto">

      {/* ---------- Page header ---------- */}
      <div className="rounded-lg bg-white border border-gray-200 p-4 sm:p-6 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-black/60">
                <span>User Access Manager</span>
                <span className="text-black/40">›</span>
                <span className="text-[rgb(97,118,101)]">Create Role</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-semibold text-black leading-tight mt-0.5">Create Role</h1>
              <p className="text-[12px] sm:text-sm text-black/60 mt-0.5">
                Manage roles and department assignments
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 px-3 py-1 text-[11px] font-medium text-black">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[rgb(97,118,101)]" />
              {roles.length} {roles.length === 1 ? 'role' : 'roles'}
            </span>

            <button
              onClick={() => {
                const nextOpen = !showDeletedRoles;
                setShowDeletedRoles(nextOpen);
                if (nextOpen) fetchDeletedRoles();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                         bg-white border border-gray-200 text-black
                         hover:bg-gray-50 active:scale-[0.98] transition"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 7h5l2 2h11v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7zm9 4v6m-3-3h6" />
              </svg>
              {showDeletedRoles ? 'Hide Deleted Roles' : 'Deleted Roles'}
            </button>

            <button
              onClick={() => {
                setShowForm(true);
                setIsEdit(false);
                setEditId('');
                setFormData({ role_name: '', department_role: '', role_status: 'Enabled' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-lg
                         bg-[rgb(97,118,101)] text-white
                         hover:bg-[rgb(80,100,85)] active:scale-[0.98] transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Add New Role
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Message toast ---------- */}
      {message && (
        <div
          className={`fixed left-1/2 top-20 z-50 w-[min(92vw,48rem)] -translate-x-1/2 rounded-lg p-3 shadow-lg flex items-center justify-between gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-black'
              : 'bg-red-50 border border-red-200 text-black'
          }`}
        >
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

      {/* ---------- Deleted roles panel ---------- */}
      {showDeletedRoles && (
        <section className="mb-5 overflow-hidden rounded-lg border border-amber-200 bg-white">
          <div className="h-0.5 w-full bg-amber-400" />

          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50 px-4 py-3">
            <div className="flex items-start gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-amber-100 text-amber-700 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">
                  Deleted Roles
                </h3>
                <p className="text-[11px] sm:text-[12px] text-black/60 mt-0.5">
                  View who deleted each role or retrieve it to restore access.
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
              {deletedRoles.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Role Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Department Role</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Deleted On</th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-black">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {deletedRoles.length ? deletedRoles.map(role => (
                  <tr key={role.role_id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-black">{role.role_name}</td>
                    <td className="px-4 py-3 text-black">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {role.department_role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-black whitespace-nowrap">
                      {role.delete_date ? new Date(role.delete_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setViewDeletedRole(role)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium rounded-lg
                                     border border-gray-200 bg-white text-black hover:bg-gray-50 transition"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleRestore(role)}
                          disabled={loading}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium rounded-lg
                                     bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]
                                     disabled:cursor-not-allowed disabled:opacity-50 transition"
                        >
                          Retrieve
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-black/60">
                      No deleted roles found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ---------- View Deleted Role Modal ---------- */}
      {viewDeletedRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          onClick={() => setViewDeletedRole(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="deleted-role-details-title"
            className="w-full max-w-md rounded-lg bg-white border border-gray-200 shadow-xl overflow-hidden"
            onClick={event => event.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-gray-200 bg-amber-50">
              <div className="flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-amber-100 text-amber-700 shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <h3 id="deleted-role-details-title" className="text-base sm:text-lg font-semibold text-black leading-tight">
                    Deleted Role Details
                  </h3>
                  <p className="text-[12px] text-black/60 mt-0.5">Deletion information for this role.</p>
                </div>
                <button
                  onClick={() => setViewDeletedRole(null)}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition shrink-0"
                  aria-label="Close details"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <dl className="p-4 sm:p-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4 rounded-lg bg-gray-50 border border-gray-100 p-3">
                <dt className="text-[10px] uppercase tracking-wider font-medium text-black self-center">Role</dt>
                <dd className="text-right font-semibold text-black break-words">{viewDeletedRole.role_name}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-lg bg-gray-50 border border-gray-100 p-3">
                <dt className="text-[10px] uppercase tracking-wider font-medium text-black self-center">Department role</dt>
                <dd className="text-right font-semibold text-black break-words">{viewDeletedRole.department_role}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-lg bg-gray-50 border border-gray-100 p-3">
                <dt className="text-[10px] uppercase tracking-wider font-medium text-black self-center">Deleted by</dt>
                <dd className="text-right font-semibold text-black break-words">{viewDeletedRole.delete_by || 'Unknown'}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-lg bg-gray-50 border border-gray-100 p-3">
                <dt className="text-[10px] uppercase tracking-wider font-medium text-black self-center">Deleted on</dt>
                <dd className="text-right font-semibold text-black break-words">
                  {viewDeletedRole.delete_date ? new Date(viewDeletedRole.delete_date).toLocaleString() : '-'}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setViewDeletedRole(null)}
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg
                           bg-white border border-gray-200 text-black text-sm font-medium
                           hover:bg-gray-50 active:scale-[0.98] transition"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ---------- Roles Table ---------- */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">

        {/* Table header with search */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-start gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="text-[12px] sm:text-[13px] font-semibold text-black uppercase tracking-wide">Roles List</h3>
              <p className="text-[11px] sm:text-[12px] text-black/60 mt-0.5">Manage roles and department assignments</p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
            <input
              type="text"
              placeholder="Search roles..."
              value={searchTerm}
              onChange={(e) => {
                const value = e.target.value;
                setSearchTerm(value);
                setCurrentPage(1);
                fetchRoles(1, itemsPerPage, value);
              }}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-lg
                         text-black placeholder:text-gray-400 hover:border-gray-300
                         focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] transition"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">#</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Role Name</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black hidden md:table-cell">Department Role</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black hidden lg:table-cell">Add Date</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black hidden lg:table-cell">Add By</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-black">Status</th>
                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide text-black">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && currentRoles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <svg className="animate-spin h-7 w-7 text-[rgb(97,118,101)]" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span className="text-sm text-black/60">Loading roles...</span>
                    </div>
                  </td>
                </tr>
              ) : currentRoles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 text-gray-400">
                        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                      </span>
                      <span className="text-sm text-black font-medium">No roles found</span>
                      <span className="text-xs text-black/60">Click "Add New Role" to create one</span>
                    </div>
                  </td>
                </tr>
              ) : (
                currentRoles.map((role, index) => (
                  <tr key={role.role_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs text-black/60 font-medium">
                      {indexOfFirstItem + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] text-[11px] font-semibold shrink-0">
                          {role.role_name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="font-semibold text-black text-sm">{role.role_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {role.department_role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-black hidden lg:table-cell whitespace-nowrap">
                      {role.add_date ? new Date(role.add_date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      }) : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-black hidden lg:table-cell">
                      {role.add_by === '0' ? 'Admin' : role.add_by || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleStatusToggle(role.role_id!, role.role_status)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                          role.role_status === 'Enabled'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-gray-50 text-black border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          role.role_status === 'Enabled' ? 'bg-emerald-500' : 'bg-gray-400'
                        }`} />
                        {role.role_status}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleEdit(role)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[rgb(97,118,101)] hover:bg-gray-100 active:scale-95 transition"
                          title="Edit"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDelete(role.role_id!)}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 active:scale-95 transition"
                          title="Delete"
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
        {totalRoles > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-gray-200 bg-gray-50">
            <div className="text-[12px] sm:text-[13px] text-black">
              Showing <span className="font-semibold text-black">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
              <span className="font-semibold text-black">{indexOfLastItem}</span> of{' '}
              <span className="font-semibold text-black">{totalRoles}</span> roles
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
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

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
                    const nextLimit = Number(event.target.value);
                    setItemsPerPage(nextLimit);
                    setCurrentPage(1);
                    fetchRoles(1, nextLimit);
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

      {/* ---------- Create/Edit Role Modal ---------- */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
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
                      {isEdit ? 'Edit Role' : 'Add New Role'}
                    </h2>
                    <p className="text-[12px] text-black/60 mt-0.5">
                      {isEdit ? 'Update role details' : 'Fill in the details below to create a new role'}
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
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Role Name */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
                    Role Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      name="role_name"
                      value={formData.role_name}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter role name"
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>

                {/* Department Role */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
                    Department Role <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      name="department_role"
                      value={formData.department_role}
                      onChange={handleInputChange}
                      required
                      placeholder="Enter department role"
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-[12px] sm:text-[13px] font-medium text-black mb-1.5">
                    Status
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <select
                      name="role_status"
                      value={formData.role_status}
                      onChange={handleInputChange}
                      className={`${inputCls} pl-9 pr-9 appearance-none cursor-pointer`}
                    >
                      <option value="Enabled">Enabled</option>
                      <option value="Disabled">Disabled</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                        {isEdit ? 'Update Role' : 'Create Role'}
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
      .animate-fadeIn {
        animation: fadeIn 0.2s ease-out;
      }
    `}</style>
  </div>
);
};

export default CreateRole;
