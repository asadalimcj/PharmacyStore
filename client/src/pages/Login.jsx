import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import logo from '../assets/Logo.jpeg';

export default function Login() {
  const [form, setForm]           = useState({ email: '', password: '' });
  const [loading, setLoading]     = useState(false);
  const [serverOk, setServerOk]   = useState(null);
  const { setAuth }               = useAuthStore();
  const navigate                  = useNavigate();

  // Check server connectivity on mount
  useEffect(() => {
    const check = async () => {
      try {
        await api.get('/auth/me');
        setServerOk(true);
      } catch (err) {
        // 401 means server is running (just not authenticated)
        if (err.response?.status === 401) {
          setServerOk(true);
        } else {
          setServerOk(false);
        }
      }
    };
    check();
    const interval = setInterval(check, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!serverOk) return toast.error('Server not running. Please wait...');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      setAuth(data.user, data.token);
      toast.success(`Welcome, ${data.user.name}`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-sm">

        {/* Server status badge */}
        <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full mb-4 w-fit mx-auto ${
          serverOk === null ? 'bg-gray-100 text-gray-500' :
          serverOk          ? 'bg-green-100 text-green-700' :
                              'bg-red-100 text-red-600'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            serverOk === null ? 'bg-gray-400' :
            serverOk          ? 'bg-green-500 animate-pulse' :
                                'bg-red-500'
          }`}/>
          {serverOk === null ? 'Connecting to server...' :
           serverOk          ? 'Server connected' :
                               'Server not responding'}
        </div>

        <h1 className="text-2xl font-semibold text-center mb-6 text-gray-800 flex items-center justify-center gap-3">
  <img src={logo} alt="Logo" className="w-8 h-8 rounded-full object-cover" />
  <span>ZAIN MEDICAL STORE</span>
</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email" placeholder="Email" required
            className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
          />
          <input
            type="password" placeholder="Password" required
            className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
          />
          <button
            type="submit" disabled={loading || !serverOk}
            className="w-full bg-teal-600 text-white py-2 rounded-lg hover:bg-teal-700 transition disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Debug info in production */}
        {serverOk === false && (
          <div className="mt-4 p-3 bg-red-50 rounded-lg text-xs text-red-600 space-y-1">
            <p className="font-semibold">Server connection failed</p>
            <p>The backend server failed to start.</p>
            <p>Press F12 → Console to see the error.</p>
          </div>
        )}

        {/* <p className="text-center text-xs text-gray-300 mt-4">
          admin@pharmacy.com / admin123
        </p> */}
      </div>
    </div>
  );
}