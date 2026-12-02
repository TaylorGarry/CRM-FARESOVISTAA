import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';
import ActionModal from './ActionModal';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import '@mui/x-date-pickers/themeAugmentation';
import dayjs, { Dayjs } from 'dayjs';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Box } from '@mui/material';

interface User {
  user_id?: string;
  delete_by?: string;
  delete_date?: string;
  user_name: string;
  user_role: string;
  user_gender: string;
  user_dob: string;
  user_email: string;
  emailp: string;
  user_mobile: string;
  user_address: string;
  user_login: string;
  user_password: string;
  cnf_password: string;
  user_status: string;
  add_date?: string;
  add_by?: string;
}

const formatPersonName = (value: string) =>
  value.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_match, separator: string, letter: string) => `${separator}${letter.toUpperCase()}`);

interface Role {
  role_id: string;
  role_name: string;
}

const whiteTheme = createTheme({
  palette: {
    background: { default: '#ffffff', paper: '#ffffff' },
    primary: { main: '#0284c7' },
  },
  components: {
    MuiPickerDay: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: '#e0f2fe' },
          '&.Mui-selected': {
            backgroundColor: '#0284c7',
            color: '#ffffff',
            '&:hover': { backgroundColor: '#0369a1' },
          },
          '&.Mui-disabled': { color: '#bdbdbd' },
        },
      },
    },
    MuiDayCalendar: {
      styleOverrides: { weekContainer: { justifyContent: 'center' } },
    },
    MuiPickersCalendarHeader: {
      styleOverrides: {
        root: { padding: '8px 12px' },
        switchViewButton: { '&:hover': { backgroundColor: '#f5f5f5' } },
      },
    },
    MuiPickersArrowSwitcher: {
      styleOverrides: { button: { '&:hover': { backgroundColor: '#f5f5f5' } } },
    },
  },
  typography: { fontFamily: 'inherit' },
});

const inputCls =
  'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
  'hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors';
const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

const IconInput: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
      {icon}
    </div>
    {children}
  </div>
);

const CreateUser: React.FC = () => {
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showWebmailPassword, setShowWebmailPassword] = useState(false);
  const [formData, setFormData] = useState<User>({
    user_name: '', user_role: '', user_gender: 'Male', user_dob: '',
    user_email: '', emailp: '', user_mobile: '', user_address: '',
    user_login: '', user_password: '', cnf_password: '', user_status: 'Enabled'
  });
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [deletedUsers, setDeletedUsers] = useState<User[]>([]);
  const [showDeletedUsers, setShowDeletedUsers] = useState(false);
  const [viewDeletedUser, setViewDeletedUser] = useState<User | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState('');
  const [message, setMessage] = useState<{ text: string; type: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string; success?: boolean } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);

  useEffect(() => {
    fetchRoles();
    fetchUsers();
  }, []);

  const fetchRoles = async () => {
    try {
      const roleData = await apiService.listRoles();
      setRoles(roleData.map(role => ({ role_id: String(role.role_id), role_name: role.role_name })));
    } catch (error) { console.error('Error fetching roles:', error); }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const userData = await apiService.listUsers();
      setUsers(userData.map(user => ({
        ...user,
        user_id: String(user.user_id),
        user_gender: user.gender || (user as unknown as { user_gender?: string }).user_gender || '',
        user_dob: String(user.dob || (user as unknown as { user_dob?: string }).user_dob || '').slice(0, 10),
        user_mobile: user.mobile || '',
        user_address: user.address || '',
        user_email: user.user_email || '',
        user_name: user.user_name || '',
        user_status: user.user_status || 'Enabled',
        user_password: user.user_password || '',
        add_date: user.created_at || '',
        cnf_password: '',
        emailp: ''
      })));
    } catch (error) {
      console.error('Error fetching users:', error);
      setMessage({ text: 'Error fetching users!', type: 'error' });
    } finally { setLoading(false); }
  };

  const fetchDeletedUsers = async () => {
    try {
      const userData = await apiService.listDeletedUsers();
      setDeletedUsers(userData.filter(user => user.delete_status === 'True').map(user => ({
        ...user,
        user_id: String(user.user_id),
        user_gender: user.gender || (user as unknown as { user_gender?: string }).user_gender || '',
        user_dob: String(user.dob || (user as unknown as { user_dob?: string }).user_dob || '').slice(0, 10),
        user_mobile: user.mobile || '',
        user_address: user.address || '',
        user_email: user.user_email || '',
        user_name: user.user_name || '',
        user_status: user.user_status || 'Enabled',
        user_password: '',
        add_date: user.created_at || '',
        cnf_password: '',
        emailp: ''
      })));
    } catch (error) {
      console.error('Error fetching deleted users:', error);
      const requestError = error as { response?: { status?: number; data?: { message?: string } } };
      const responseMessage = requestError.response?.data?.message
        || (requestError.response?.status ? `HTTP ${requestError.response.status}` : 'No response from the server');
      setMessage({ text: `Error fetching deleted users: ${responseMessage}`, type: 'error' });
    }
  };

  const handleRestore = async (user: User) => {
    if (!user.user_id) return;
    try {
      setLoading(true);
      await apiService.restoreUser(Number(user.user_id));
      setMessage({ text: `${user.user_name || user.user_login} was restored successfully.`, type: 'success' });
      await Promise.all([fetchUsers(), fetchDeletedUsers()]);
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ text: error.response?.data?.message || 'Error restoring user!', type: 'error' });
    } finally { setLoading(false); }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'user_name') {
      setFormData(prev => ({ ...prev, user_name: formatPersonName(value) }));
      return;
    }
    if (name === 'user_mobile') {
      const mobileNumber = value.replace(/\D/g, '').slice(0, 10);
      setFormData(prev => ({ ...prev, user_mobile: mobileNumber }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (date: Dayjs | null) => {
    if (date) {
      setSelectedDate(date);
      setFormData(prev => ({ ...prev, user_dob: date.format('YYYY-MM-DD') }));
    }
    setShowCalendar(false);
  };

  const handleCalendarOpen = () => {
    if (formData.user_dob) setSelectedDate(dayjs(formData.user_dob));
    else setSelectedDate(dayjs());
    setShowCalendar(true);
  };

  const handleCalendarClose = () => setShowCalendar(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{10}$/.test(formData.user_mobile)) {
      setMessage({ text: 'Mobile number must contain exactly 10 digits!', type: 'error' });
      return;
    }
    if (formData.user_password !== formData.cnf_password) {
      setMessage({ text: 'Passwords do not match!', type: 'error' });
      return;
    }
    if (isEdit && Boolean(formData.user_password) !== Boolean(formData.cnf_password)) {
      setMessage({ text: 'Enter and confirm the new password, or leave both password fields empty.', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const userData = {
        user_name: formData.user_name, user_role: formData.user_role,
        gender: formData.user_gender, user_gender: formData.user_gender,
        dob: formData.user_dob, user_dob: formData.user_dob,
        user_email: formData.user_email, webmail_password: formData.emailp,
        mobile: formData.user_mobile, address: formData.user_address,
        user_login: formData.user_login, user_password: formData.user_password,
        user_status: formData.user_status
      };
      if (isEdit) {
        await apiService.updateUser(Number(editId), userData);
        setMessage({ text: 'User updated successfully!', type: 'success' });
        setModal({ title: 'User Updated', message: 'The user was updated successfully.', success: true });
      } else {
        await apiService.createUser(userData);
        setMessage({ text: 'User created successfully!', type: 'success' });
      }
      fetchUsers();
      resetForm();
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ text: error.response?.data?.message || 'Error saving user!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); }
  };

  const handleEdit = (user: User) => {
    setFormData({ ...user, user_password: '', cnf_password: '' });
    if (user.user_dob) setSelectedDate(dayjs(user.user_dob));
    setIsEdit(true);
    setEditId(user.user_id || '');
    setShowForm(true);
  };

  const handleDelete = async (userId: string) => {
    setDeleteId(userId);
    setModal({ title: 'Delete User', message: 'Are you sure you want to delete this user?' });
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    setModal(null);
    try {
      setLoading(true);
      await apiService.deleteUser(Number(deleteId));
      setMessage({ text: 'User deleted successfully!', type: 'success' });
      fetchUsers();
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ text: 'Error deleting user!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); setDeleteId(null); }
  };

  const handleStatusToggle = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'Enabled' ? 'Disabled' : 'Enabled';
    try {
      setLoading(true);
      await apiService.setUserStatus(Number(userId), newStatus);
      setMessage({ text: 'Status updated successfully!', type: 'success' });
      fetchUsers();
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ text: 'Error updating status!', type: 'error' });
      console.error('Error:', error);
    } finally { setLoading(false); }
  };

  const resetForm = () => {
    setFormData({
      user_name: '', user_role: '', user_gender: 'Male', user_dob: '',
      user_email: '', emailp: '', user_mobile: '', user_address: '',
      user_login: '', user_password: '', cnf_password: '', user_status: 'Enabled'
    });
    setSelectedDate(null);
    setIsEdit(false);
    setEditId('');
    setShowForm(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowWebmailPassword(false);
    setShowCalendar(false);
  };

  const resetFormFields = () => {
    setFormData({
      user_name: '', user_role: '', user_gender: 'Male', user_dob: '',
      user_email: '', emailp: '', user_mobile: '', user_address: '',
      user_login: '', user_password: '', cnf_password: '', user_status: 'Enabled'
    });
    setSelectedDate(null);
    setIsEdit(false);
    setEditId('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowWebmailPassword(false);
    setShowCalendar(false);
  };

  const getRoleName = (roleId: string) => {
    const role = roles.find(r => r.role_id === roleId);
    return role ? role.role_name : roleId;
  };

  const filteredUsers = users.filter(user =>
    user.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.user_mobile.includes(searchTerm) ||
    getRoleName(user.user_role).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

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
                    d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-white/80">
                  <span>User Access Manager</span>
                  <span className="text-white/50">›</span>
                  <span className="text-amber-200">Create User</span>
                </div>
                <h1 className="text-lg sm:text-2xl font-bold leading-tight mt-0.5">Create User</h1>
                <p className="text-[12px] sm:text-sm text-white/80 mt-0.5">
                  Manage and view all registered users
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-300" />
                {users.length} {users.length === 1 ? 'user' : 'users'}
              </span>

              <button
                onClick={() => {
                  const nextOpen = !showDeletedUsers;
                  setShowDeletedUsers(nextOpen);
                  if (nextOpen) fetchDeletedUsers();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                           bg-white/15 border border-white/25 text-white
                           hover:bg-white/25 active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 7h5l2 2h11v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7zm9 4v6m-3-3h6" />
                </svg>
                {showDeletedUsers ? 'Hide Deleted Users' : 'Deleted Users'}
              </button>

              <button
                onClick={() => {
                  setShowForm(true);
                  setIsEdit(false);
                  setEditId('');
                  setFormData({
                    user_name: '', user_role: '', user_gender: 'Male', user_dob: '',
                    user_email: '', emailp: '', user_mobile: '', user_address: '',
                    user_login: '', user_password: '', cnf_password: '', user_status: 'Enabled'
                  });
                  setSelectedDate(null);
                  setShowPassword(false);
                  setShowConfirmPassword(false);
                  setShowWebmailPassword(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold rounded-lg
                           bg-white text-sky-700 shadow-sm hover:bg-white/95 hover:shadow-md
                           active:scale-[0.98] transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                Create User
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

        {/* ---------- Deleted users panel ---------- */}
        {showDeletedUsers && (
          <section className="mb-5 overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm">
            <div className="h-1 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500" />
            <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/70 px-4 py-3">
              <div className="flex items-start gap-2 min-w-0">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-amber-100 text-amber-700 shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 className="text-[12px] sm:text-[13px] font-bold text-slate-800 uppercase tracking-wide">Deleted Users</h3>
                  <p className="text-[11px] sm:text-[12px] text-slate-500 mt-0.5">Restore a user to return them to the active user list.</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                {deletedUsers.length}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
                  <tr>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Name</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Username</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden sm:table-cell">Email</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden md:table-cell">Deleted On</th>
                    <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {deletedUsers.length ? deletedUsers.map(user => (
                    <tr key={user.user_id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-800">{user.user_name || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{user.user_login || '-'}</td>
                      <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{user.user_email || '-'}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap hidden md:table-cell">
                        {user.delete_date ? new Date(user.delete_date).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setViewDeletedUser(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg
                                       border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleRestore(user)}
                            disabled={loading}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg
                                       bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]
                                       disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                          >
                            Retrieve
                          </button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">No deleted users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ---------- View deleted user modal ---------- */}
        {viewDeletedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4" onClick={() => setViewDeletedUser(null)}>
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="deleted-user-details-title"
              className="w-full max-w-md rounded-xl bg-white shadow-xl overflow-hidden"
              onClick={event => event.stopPropagation()}
            >
              <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-amber-600 to-orange-600 text-white p-4 sm:p-5">
                <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
                <div className="relative flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 border border-white/25 shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 id="deleted-user-details-title" className="text-base sm:text-lg font-bold leading-tight">
                      Deleted User Details
                    </h3>
                    <p className="text-[12px] text-white/80 mt-0.5">Deletion information for this user.</p>
                  </div>
                  <button
                    onClick={() => setViewDeletedUser(null)}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/15 border border-white/25 text-white hover:bg-white/25 transition-colors shrink-0"
                    aria-label="Close details"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <dl className="p-4 sm:p-5 space-y-3 text-sm">
                {[
                  { l: 'Name', v: viewDeletedUser.user_name || '-' },
                  { l: 'Username', v: viewDeletedUser.user_login || '-' },
                  { l: 'Deleted by', v: viewDeletedUser.delete_by || 'Unknown' },
                  { l: 'Deleted on', v: viewDeletedUser.delete_date ? new Date(viewDeletedUser.delete_date).toLocaleString() : '-' },
                ].map(({ l, v }) => (
                  <div key={l} className="flex justify-between gap-4 rounded-lg bg-slate-50 border border-slate-100 p-3">
                    <dt className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 self-center">{l}</dt>
                    <dd className="text-right font-semibold text-slate-800 break-words">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex justify-end px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70">
                <button
                  onClick={() => setViewDeletedUser(null)}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg
                             bg-white border border-slate-300 text-slate-700 text-sm font-semibold
                             hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ---------- Users table ---------- */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/60">
            <div className="flex items-start gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 className="text-[12px] sm:text-[13px] font-bold text-slate-800 uppercase tracking-wide">User List</h3>
                <p className="text-[11px] sm:text-[12px] text-slate-500 mt-0.5">Manage and view all registered users</p>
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
                placeholder="Search users..."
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
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Name</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Role</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden md:table-cell">Gender</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden lg:table-cell">Mobile</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden xl:table-cell">Email</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden xl:table-cell">Username</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide hidden lg:table-cell">Add Date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide">Status</th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading && currentUsers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <svg className="animate-spin h-7 w-7 text-sky-600" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span className="text-sm text-slate-500">Loading users...</span>
                      </div>
                    </td>
                  </tr>
                ) : currentUsers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500">
                          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </span>
                        <span className="text-sm text-slate-600 font-medium">No users found</span>
                        <span className="text-xs text-slate-400">Click "Create User" to add one</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentUsers.map((user, index) => (
                    <tr key={user.user_id} className="hover:bg-sky-50/50 transition-colors">
                      <td className="px-4 py-3 text-xs text-slate-500 font-semibold">
                        {indexOfFirstItem + index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-700 text-[11px] font-bold shrink-0">
                            {(user.user_name || '?').slice(0, 2).toUpperCase()}
                          </span>
                          <span className="font-semibold text-slate-800 text-sm">{user.user_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                          {getRoleName(user.user_role)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs hidden md:table-cell">{user.user_gender}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs hidden lg:table-cell">{user.user_mobile}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs hidden xl:table-cell">{user.user_email}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs hidden xl:table-cell">{user.user_login}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs hidden lg:table-cell whitespace-nowrap">
                        {user.add_date ? new Date(user.add_date).toLocaleDateString('en-US', {
                          year: 'numeric', month: 'short', day: 'numeric'
                        }) : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleStatusToggle(user.user_id!, user.user_status)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                            user.user_status === 'Enabled'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
                              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            user.user_status === 'Enabled' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`} />
                          {user.user_status}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEdit(user)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sky-600 hover:bg-sky-50 hover:text-sky-700 active:scale-95 transition-all"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(user.user_id!)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 active:scale-95 transition-all"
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
          {filteredUsers.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/40">
              <div className="text-[12px] sm:text-[13px] text-slate-600">
                Showing <span className="font-semibold text-slate-700">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-semibold text-slate-700">{Math.min(indexOfLastItem, filteredUsers.length)}</span> of{' '}
                <span className="font-semibold text-slate-700">{filteredUsers.length}</span> users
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
                    onChange={() => { }}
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

        {/* ---------- Create/Edit User Modal ---------- */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="w-full max-w-5xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[95vh]">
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
                            : 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z'} />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-bold leading-tight">
                        {isEdit ? 'Edit User' : 'Create User'}
                      </h2>
                      <p className="text-[12px] text-white/80 mt-0.5">
                        {isEdit ? 'Update user details' : 'Fill in the details below to create a new user'}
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
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Name */}
                    <div>
                      <label className={labelCls}>Name <span className="text-red-500">*</span></label>
                      <IconInput icon={
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      }>
                        <input
                          type="text"
                          name="user_name"
                          value={formData.user_name}
                          onChange={handleInputChange}
                          required
                          placeholder="Enter full name"
                          className={`${inputCls} pl-9`}
                        />
                      </IconInput>
                    </div>

                    {/* Mobile */}
                    <div>
                      <label className={labelCls}>Mobile <span className="text-red-500">*</span></label>
                      <IconInput icon={
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                      }>
                        <input
                          type="tel"
                          name="user_mobile"
                          value={formData.user_mobile}
                          onChange={handleInputChange}
                          required
                          maxLength={10}
                          inputMode="numeric"
                          pattern="[0-9]{10}"
                          placeholder="Enter 10 digit mobile number"
                          title="Please enter exactly 10 digits"
                          className={`${inputCls} pl-9`}
                        />
                      </IconInput>
                    </div>

                    {/* Password */}
                    <div>
                      <label className={labelCls}>Password <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                        </div>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="user_password"
                          value={formData.user_password}
                          onChange={handleInputChange}
                          required={!isEdit}
                          placeholder="Enter password"
                          className={`${inputCls} pl-9 pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors"
                        >
                          {showPassword ? (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label className={labelCls}>Confirm Password <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                        </div>
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="cnf_password"
                          value={formData.cnf_password}
                          onChange={handleInputChange}
                          required={!isEdit}
                          placeholder="Confirm password"
                          className={`${inputCls} pl-9 pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors"
                        >
                          {showConfirmPassword ? (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Role */}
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
                          name="user_role"
                          value={formData.user_role}
                          onChange={handleInputChange}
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

                    {/* Email */}
                    <div>
                      <label className={labelCls}>User Email <span className="text-red-500">*</span></label>
                      <IconInput icon={
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      }>
                        <input
                          type="email"
                          name="user_email"
                          value={formData.user_email}
                          onChange={handleInputChange}
                          required
                          placeholder="Enter email address"
                          className={`${inputCls} pl-9`}
                        />
                      </IconInput>
                    </div>

                    {/* Webmail Password */}
                    <div>
                      <label className={labelCls}>Webmail Login Password</label>
                      <div className="relative">
                        <input
                          type={showWebmailPassword ? 'text' : 'password'}
                          name="emailp"
                          value={formData.emailp}
                          onChange={handleInputChange}
                          placeholder="Enter webmail password"
                          className={`${inputCls} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowWebmailPassword(!showWebmailPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors"
                        >
                          {showWebmailPassword ? (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Address */}
                    <div>
                      <label className={labelCls}>Address</label>
                      <IconInput icon={
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      }>
                        <input
                          type="text"
                          name="user_address"
                          value={formData.user_address}
                          onChange={handleInputChange}
                          placeholder="Enter address"
                          className={`${inputCls} pl-9`}
                        />
                      </IconInput>
                    </div>

                    {/* Gender */}
                    <div>
                      <label className={labelCls}>Gender <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M16 3a1 1 0 011 1v14a1 1 0 01-1 1M4 7a1 1 0 011-1h10a1 1 0 011 1v10a1 1 0 01-1 1H5a1 1 0 01-1-1V7z" />
                          </svg>
                        </div>
                        <select
                          name="user_gender"
                          value={formData.user_gender}
                          onChange={handleInputChange}
                          required
                          className={`${inputCls} pl-9 pr-9 appearance-none cursor-pointer`}
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* DOB */}
                    <div>
                      <label className={labelCls}>DOB <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <input
                          type="text"
                          name="user_dob"
                          value={formData.user_dob ? dayjs(formData.user_dob).format('MM/DD/YYYY') : ''}
                          placeholder="MM/DD/YYYY"
                          onClick={handleCalendarOpen}
                          readOnly
                          required
                          className={`${inputCls} pl-9 pr-10 cursor-pointer`}
                        />
                        <button
                          type="button"
                          onClick={handleCalendarOpen}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition-colors z-10"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Status */}
                    <div>
                      <label className={labelCls}>Status <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10 text-slate-400">
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <select
                          name="user_status"
                          value={formData.user_status}
                          onChange={handleInputChange}
                          required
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

                    {/* User Login */}
                    <div>
                      <label className={labelCls}>User Name <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        name="user_login"
                        value={formData.user_login}
                        onChange={handleInputChange}
                        required
                        placeholder="Enter login username"
                        className={inputCls}
                      />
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
                          {isEdit ? 'Update User' : 'Create User'}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ---------- Calendar modal ---------- */}
        {showCalendar && (
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm animate-fadeIn p-4"
            onClick={handleCalendarClose}
          >
            <div
              className="bg-white rounded-xl shadow-xl overflow-hidden w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-3.5">
                <div className="relative flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 border border-white/25 shrink-0">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <h3 className="text-[13px] sm:text-sm font-bold">Select Date</h3>
                  </div>
                  <button
                    onClick={handleCalendarClose}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/15 border border-white/25 text-white hover:bg-white/25 transition-colors shrink-0"
                    aria-label="Close"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="p-3">
                <ThemeProvider theme={whiteTheme}>
                  <LocalizationProvider dateAdapter={AdapterDayjs}>
                    <Box sx={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      padding: '0',
                      display: 'flex',
                      justifyContent: 'center',
                    }}>
                      <DateCalendar
                        value={selectedDate}
                        onChange={handleDateChange}
                        views={['year', 'month', 'day']}
                        openTo="day"
                        disableFuture={false}
                        sx={{
                          width: '320px',
                          maxWidth: '100%',
                          height: 'auto',
                          '.MuiPickersCalendarHeader-root': {
                            paddingTop: '8px',
                            paddingBottom: '6px',
                            paddingLeft: '12px',
                            paddingRight: '12px',
                          },
                          '.MuiDayCalendar-weekDayLabel': {
                            fontWeight: 500,
                            color: '#64748b',
                            fontSize: '0.75rem',
                          },
                          '.MuiPickersDay-root': {
                            fontSize: '0.875rem',
                            '&:hover': { backgroundColor: '#e0f2fe' },
                            '&.Mui-selected': {
                              backgroundColor: '#0284c7 !important',
                              color: '#ffffff',
                              '&:hover': { backgroundColor: '#0369a1 !important' },
                            },
                          },
                          '.MuiPickersDay-root.Mui-selected:focus': {
                            backgroundColor: '#0284c7 !important',
                          },
                          '.MuiPickersDay-today': {
                            border: '1px solid #0284c7',
                            fontWeight: 600,
                          },
                          '.MuiPickersArrowSwitcher-button': {
                            color: '#555555',
                            '&:hover': { backgroundColor: '#f0f0f0' },
                          },
                          '.MuiPickersCalendarHeader-label': {
                            fontSize: '0.9rem',
                            fontWeight: 600,
                            color: '#0f172a',
                          },
                          '.MuiTypography-caption': { color: '#94a3b8' },
                        }}
                      />
                    </Box>
                  </LocalizationProvider>
                </ThemeProvider>
              </div>

              <div className="flex justify-end gap-2 px-3 pb-3">
                <button
                  onClick={handleCalendarClose}
                  className="px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 rounded-lg
                             bg-white border border-slate-300 hover:bg-slate-50 active:scale-[0.98] transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCalendarClose}
                  className="px-3.5 py-1.5 text-[13px] font-semibold text-white rounded-lg
                             bg-gradient-to-r from-sky-600 to-blue-600 shadow-sm
                             hover:from-sky-700 hover:to-blue-700 active:scale-[0.98] transition-all"
                >
                  Done
                </button>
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
        .MuiPickersDay-root { color: #222222 !important; }
      `}</style>
    </div>
  );
};

export default CreateUser;
