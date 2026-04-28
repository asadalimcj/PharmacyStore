import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import Products from './Products';
import POS from './POS';
import Alerts from './Alerts';
import api from '../api/axios';
import Insurance from './Insurance';
import Reports from './Reports';
import Barcodes        from './Barcodes';
import PrinterSettings from './PrinterSettings';
import Users from './Users';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const [active, setActive] = useState('products');
  const [alertCount, setAlertCount] = useState(0);

  // fetch alert count for badge
  useEffect(() => {
    const fetchAlerts = () => {
      api.get('/alerts/summary')
        .then(r => {
          const { lowStock, outOfStock, expiredCount, critical30 } = r.data;
          setAlertCount(lowStock + outOfStock + expiredCount + critical30);
        })
        .catch(() => {});
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 60000); // refresh every minute
    return () => clearInterval(interval);
  }, []);

  const NAV = [
  { key: 'pos',       label: '🛒 POS',       roles: ['admin','pharmacist','cashier'] },
  { key: 'products',  label: '📦 Products',   roles: ['admin','pharmacist'] },
  { key: 'alerts',    label: '🔔 Alerts',     roles: ['admin','pharmacist'], badge: alertCount },
  { key: 'insurance', label: '🏥 Insurance',  roles: ['admin','pharmacist'] },
  { key: 'reports',   label: '📊 Reports',    roles: ['admin','pharmacist'] },
  { key: 'barcodes',  label: '🏷️ Barcodes',   roles: ['admin','pharmacist'] },
  { key: 'printer',   label: '🖨️ Printer',    roles: ['admin'] },
  { key: 'users',     label: '👥 Users',      roles: ['admin'] },
].filter(n => n.roles.includes(user?.role));

  const renderPage = () => {
    if (active === 'products') return <Products />;
    if (active === 'pos')      return <POS />;
    if (active === 'alerts')   return <Alerts />;
    if (active === 'insurance') return <Insurance />;
    if (active === 'reports') return <Reports />;
    if (active === 'barcodes') return <Barcodes />;
if (active === 'printer')  return <PrinterSettings />;
if (active === 'users') return <Users />;
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <p>Reports — coming in Module 6</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Topbar */}
      <div className="bg-teal-600 text-white px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold">💊 PharmaPOS</h1>
          <nav className="flex gap-2">
            {NAV.map(n => (
              <button key={n.key} onClick={() => setActive(n.key)}
                className={`relative px-3 py-1 rounded-lg text-sm transition ${
                  active === n.key
                    ? 'bg-white text-teal-600 font-medium'
                    : 'hover:bg-teal-700'
                }`}>
                {n.label}
                {n.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {n.badge > 9 ? '9+' : n.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span>{user?.name} · <span className="capitalize">{user?.role}</span></span>
          <button onClick={logout}
            className="bg-white text-teal-600 px-3 py-1 rounded-lg hover:bg-gray-100 transition">
            Logout
          </button>
        </div>
      </div>

      <div className="flex-1">{renderPage()}</div>
    </div>
  );
}