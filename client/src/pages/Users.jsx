import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

const ROLES = ['admin', 'cashier'];

const empty = { name: '', email: '', password: '', role: 'cashier' };

const ICONS = {
  plus: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  close: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  admin: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  pharmacist: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>,
  cashier: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  check: <svg className="w-4 h-4 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
  users: <svg className="w-8 h-8 animate-spin text-teal-500 mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
};

export default function Users() {
  const { user: me }          = useAuthStore();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm]       = useState(empty);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]   = useState(false);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      setUsers(data);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password)
      return toast.error('Name, email and password are required');
    setSaving(true);
    try {
      await api.post('/auth/register', form);
      toast.success(`${form.role} account created`);
      setForm(empty);
      setShowForm(false);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id) => {
    try {
      const { data } = await api.put(`/users/${id}/toggle`);
      toast.success(data.message);
      fetchUsers();
    } catch {
      toast.error('Failed to update user');
    }
  };

  // const ROLE_COLORS = {
  //   admin:       'bg-purple-100 text-purple-700',
  //   pharmacist:  'bg-blue-100 text-blue-700',
  //   cashier:     'bg-teal-100 text-teal-700',
  // };

  const ROLE_STYLES = {
    admin:       { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', iconBg: 'bg-purple-100', icon: ICONS.admin },
    pharmacist:  { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', iconBg: 'bg-blue-100', icon: ICONS.pharmacist },
    cashier:     { bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700', iconBg: 'bg-teal-100', icon: ICONS.cashier },
  };

  const ROLE_PERMISSIONS = {
    admin:      ['All modules', 'User management', 'Delete products', 'All reports'],
    pharmacist: ['Products', 'Inventory', 'POS', 'Alerts', 'Insurance', 'Reports'],
    cashier:    ['POS only', 'View products', 'View alerts'],
  };

  return (
    <div className="w-full h-full p-6 md:p-8 overflow-y-auto">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">User Management</h2>
          <p className="text-sm text-gray-500 mt-1">Manage staff accounts, roles, and system permissions.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-semibold shadow-sm ${
            showForm 
              ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              : 'bg-teal-600 text-white hover:bg-teal-700 hover:shadow-md'
          }`}
        >
          {showForm ? ICONS.close : ICONS.plus}
          {showForm ? 'Cancel' : 'Add User'}
        </button>
      </div>

      {/* ── Role permissions reference ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {ROLES.map(role => (
          <div key={role}
            className={`rounded-2xl p-5 border ${ROLE_STYLES[role].bg} ${ROLE_STYLES[role].border}`}>
            <div className={`flex items-center gap-3 text-sm font-bold capitalize mb-3 ${ROLE_STYLES[role].text}`}>
              <div className={`p-2 rounded-lg ${ROLE_STYLES[role].iconBg}`}>
                {ROLE_STYLES[role].icon}
              </div>
              {role}
            </div>
            <ul className="space-y-1">
              {ROLE_PERMISSIONS[role].map(p => (
                <li key={p} className="text-xs font-medium text-gray-600 flex items-start gap-2">
                  {ICONS.check} <span className="leading-relaxed">{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* ── Create user form ── */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
          <h3 className="font-bold text-gray-800 mb-5 text-lg">Create New User</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Full Name</label>
              <input
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
                placeholder="e.g. Sara Ahmed"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Email</label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
                placeholder="sara@pharmacy.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Password</label>
              <input
                type="password"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">Role</label>
              <select
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors capitalize"
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
              >
                {ROLES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end mt-6">
            <button
              onClick={handleCreate}
              disabled={saving}
              className="bg-teal-600 text-white px-8 py-2.5 rounded-xl hover:bg-teal-700 font-bold transition-all disabled:opacity-50 shadow-sm hover:shadow"
            >
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </div>
      )}

      {/* ── Users table ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 bg-white rounded-2xl border border-gray-200">
          {ICONS.users}
          <span className="font-medium">Loading users...</span>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
              <tr>
                {['Name', 'Email', 'Role', 'Status', 'Created', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-4 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                  <tr key={u._id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-bold text-gray-800 flex items-center gap-2">
                        {u.name}
                    {u._id === me?._id && (
                          <span className="text-[10px] bg-teal-100 text-teal-700 px-2 py-0.5 rounded-md uppercase tracking-wider">You</span>
                    )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{u.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize ${ROLE_STYLES[u.role].bg} ${ROLE_STYLES[u.role].text}`}>
                        <span className="w-3 h-3 opacity-70">{ROLE_STYLES[u.role].icon}</span>
                        {u.role}
                    </span>
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${u.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                        {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                    <td className="px-6 py-4 text-gray-500 font-medium whitespace-nowrap">
                    {new Date(u.createdAt).toLocaleDateString('en-PK')}
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                    {u._id !== me?._id && (
                      <button
                        onClick={() => toggleActive(u._id)}
                          className={`text-xs px-4 py-1.5 rounded-lg font-bold transition-all ${
                          u.isActive
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100'
                              : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-100'
                        }`}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}