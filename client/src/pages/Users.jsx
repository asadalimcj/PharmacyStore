import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

const ROLES = ['admin', 'pharmacist', 'cashier'];

const empty = { name: '', email: '', password: '', role: 'cashier' };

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

  const ROLE_COLORS = {
    admin:       'bg-purple-100 text-purple-700',
    pharmacist:  'bg-blue-100 text-blue-700',
    cashier:     'bg-teal-100 text-teal-700',
  };

  const ROLE_PERMISSIONS = {
    admin:      ['All modules', 'User management', 'Delete products', 'All reports'],
    pharmacist: ['Products', 'Inventory', 'POS', 'Alerts', 'Insurance', 'Reports', 'Barcodes'],
    cashier:    ['POS only', 'View products', 'View alerts'],
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">User Management</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition"
        >
          {showForm ? '✕ Cancel' : '+ Add User'}
        </button>
      </div>

      {/* ── Role permissions reference ── */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {ROLES.map(role => (
          <div key={role}
            className={`rounded-xl p-4 border ${
              role === 'admin'      ? 'bg-purple-50 border-purple-200' :
              role === 'pharmacist' ? 'bg-blue-50 border-blue-200' :
                                     'bg-teal-50 border-teal-200'
            }`}>
            <div className={`text-sm font-bold capitalize mb-2 ${
              role === 'admin'      ? 'text-purple-700' :
              role === 'pharmacist' ? 'text-blue-700' : 'text-teal-700'
            }`}>
              {role === 'admin' ? '👑' : role === 'pharmacist' ? '🔬' : '🛒'} {role}
            </div>
            <ul className="space-y-1">
              {ROLE_PERMISSIONS[role].map(p => (
                <li key={p} className="text-xs text-gray-600 flex items-center gap-1">
                  <span className="text-green-500">✓</span> {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* ── Create user form ── */}
      {showForm && (
        <div className="bg-white rounded-xl shadow p-5 mb-6 border border-teal-100">
          <h3 className="font-semibold text-gray-700 mb-4">Create New User</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-500 mb-1 block">Full Name</label>
              <input
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="e.g. Sara Ahmed"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm text-gray-500 mb-1 block">Email</label>
              <input
                type="email"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="sara@pharmacy.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm text-gray-500 mb-1 block">Password</label>
              <input
                type="password"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm text-gray-500 mb-1 block">Role</label>
              <select
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
              >
                {ROLES.map(r => (
                  <option key={r} value={r}>
                    {r === 'admin' ? '👑' : r === 'pharmacist' ? '🔬' : '🛒'} {r.charAt(0).toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button
              onClick={handleCreate}
              disabled={saving}
              className="bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </div>
      )}

      {/* ── Users table ── */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading...</div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                {['Name', 'Email', 'Role', 'Status', 'Created', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u._id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{u.name}</div>
                    {u._id === me?._id && (
                      <span className="text-xs text-teal-500">(you)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${ROLE_COLORS[u.role]}`}>
                      {u.role === 'admin' ? '👑' : u.role === 'pharmacist' ? '🔬' : '🛒'} {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      u.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-600'
                    }`}>
                      {u.isActive ? '● Active' : '● Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(u.createdAt).toLocaleDateString('en-PK')}
                  </td>
                  <td className="px-4 py-3">
                    {u._id !== me?._id && (
                      <button
                        onClick={() => toggleActive(u._id)}
                        className={`text-xs px-3 py-1 rounded-lg transition ${
                          u.isActive
                            ? 'bg-red-50 text-red-600 hover:bg-red-100'
                            : 'bg-green-50 text-green-600 hover:bg-green-100'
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
      )}
    </div>
  );
}