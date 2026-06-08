import { useState, useEffect } from 'react';
import useAuthStore from '../store/authStore';
import Products  from './Products';
import POS       from './POS';
import Alerts    from './Alerts';
import Reports   from './Reports';
import Users     from './Users';
import Invoices  from './Invoices';
import Udhar     from './Udhar';
import api       from '../api/axios';
import logo      from '../assets/Logo.jpeg';

export default function Dashboard() {
  const { user, logout }    = useAuthStore();
  const [active, setActive] = useState('pos');
  const [alertCount, setAlertCount] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
    { key: 'pos',      label: 'Point of Sale', roles: ['admin','pharmacist','cashier'], icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path></svg> },
    { key: 'invoices', label: 'Invoices',      roles: ['admin','pharmacist','cashier'], icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg> },
    { key: 'udhar',    label: 'Udhar',         roles: ['admin','pharmacist','cashier'], icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg> },
    { key: 'products', label: 'Products',      roles: ['admin','pharmacist'],           icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg> },
    { key: 'alerts',   label: 'Alerts',        roles: ['admin','pharmacist'],           icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>, badge: alertCount },
    { key: 'reports',  label: 'Reports',       roles: ['admin','pharmacist'],           icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg> },
    { key: 'users',    label: 'Users',         roles: ['admin'],                        icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg> },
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
    if (active === 'invoices') return <Invoices />;
    if (active === 'udhar')    return <Udhar />;
    return null;
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Professional Left Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-64 bg-slate-900 text-gray-300 flex flex-col shadow-2xl z-30 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shrink-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 bg-slate-950/50 border-b border-slate-800">
          <span className="text-2xl mr-3">
            <img src={logo} alt="Logo" className="w-8 h-8 rounded-full object-cover" />
          </span>
          <h1 className="text-l font-bold text-white tracking-wide">ZAIN MEDICAL STORE</h1>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          {NAV.map(n => (
            <button 
              key={n.key} 
              onClick={() => {
                setActive(n.key);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                active === n.key
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-900/20'
                  : 'hover:bg-slate-800 hover:text-white'
              }`}
            >
              {n.icon}
              {n.label}
              {n.badge > 0 && (
                <span className="absolute right-3 bg-rose-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-bold shadow-sm">
                  {n.badge > 9 ? '9+' : n.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 bg-slate-950/30 border-t border-slate-800">
          <div className="flex items-center justify-between bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
            <div className="flex flex-col text-left overflow-hidden">
              <span className="text-sm font-bold text-white truncate">{user?.name}</span>
              <span className="text-xs text-teal-400 capitalize font-medium">{user?.role}</span>
            </div>
            <button 
              onClick={logout}
              title="Logout"
              className="p-2 rounded-lg text-slate-400 hover:bg-rose-500 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
        {/* Mobile Header (Hidden on Desktop) */}
        <div className="md:hidden bg-white h-14 border-b border-gray-200 flex items-center px-4 justify-between shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <span className="text-l">
              <img src={logo} alt="Logo" className="w-8 h-8 rounded-full object-cover" />
              </span> ZAIN MEDICAL STORE
          </div>
          <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
        </div>

        {renderPage()}
      </div>
    </div>
  );
}