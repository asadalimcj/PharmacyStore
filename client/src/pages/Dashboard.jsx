import { useState, useEffect } from 'react';
import useAuthStore from '../store/authStore';
import Products  from './Products';
import POS       from './POS';
import Alerts    from './Alerts';
import Reports   from './Reports';
import Users     from './Users';
import api       from '../api/axios';

export default function Dashboard() {
  const { user, logout }    = useAuthStore();
  const [active, setActive] = useState('pos');
  const [alertCount, setAlertCount] = useState(0);

  // Live alert badge
  useEffect(() => {
    const fetch = () => {
      api.get('/alerts/summary')
        .then(r => {
          const { lowStock, outOfStock, expiredCount, critical30 } = r.data;
          setAlertCount(lowStock + outOfStock + expiredCount + critical30);
        })
        .catch(() => {});
    };
    fetch();
    const interval = setInterval(fetch, 60000);
    return () => clearInterval(interval);
  }, []);

  // Role-based nav
  const NAV = [
    { key: 'pos',      label: '🛒 POS',      roles: ['admin','pharmacist','cashier'] },
    { key: 'products', label: '📦 Products',  roles: ['admin','pharmacist'] },
    { key: 'alerts',   label: '🔔 Alerts',    roles: ['admin','pharmacist'], badge: alertCount },
    { key: 'reports',  label: '📊 Reports',   roles: ['admin','pharmacist'] },
    { key: 'users',    label: '👥 Users',     roles: ['admin'] },
  ].filter(n => n.roles.includes(user?.role));

  // Default active tab based on role
  useEffect(() => {
    if (user?.role === 'cashier') setActive('pos');
  }, [user]);

  const renderPage = () => {
    if (active === 'pos')      return <POS />;
    if (active === 'products') return <Products />;
    if (active === 'alerts')   return <Alerts />;
    if (active === 'reports')  return <Reports />;
    if (active === 'users')    return <Users />;
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Topbar */}
      <div className="bg-teal-600 text-white px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold">💊 PharmaPOS</h1>
          <nav className="flex gap-1">
            {NAV.map(n => (
              <button key={n.key} onClick={() => setActive(n.key)}
                className={`relative px-3 py-1.5 rounded-lg text-sm transition ${
                  active === n.key
                    ? 'bg-white text-teal-600 font-semibold'
                    : 'hover:bg-teal-700'
                }`}>
                {n.label}
                {n.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white
                    text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {n.badge > 9 ? '9+' : n.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="text-right">
            <div className="font-medium">{user?.name}</div>
            <div className="text-xs opacity-70 capitalize">{user?.role}</div>
          </div>
          <button onClick={logout}
            className="bg-white text-teal-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition text-sm font-medium">
            Logout
          </button>
        </div>
      </div>

      {/* Page */}
      <div className="flex-1 overflow-hidden">
        {renderPage()}
      </div>
    </div>
  );
}