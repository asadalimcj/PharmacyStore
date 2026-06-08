import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

const ICONS = {
  box: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
  warning: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  ban: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>,
  clock: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  xcircle: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  check: <svg className="w-10 h-10 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
};

const TABS = [
  { key: 'low',     label: 'Low Stock', icon: ICONS.warning },
  { key: 'out',     label: 'Out of Stock', icon: ICONS.ban },
  { key: 'expiring',label: 'Expiring', icon: ICONS.clock },
  { key: 'expired', label: 'Expired', icon: ICONS.xcircle },
];

const EXPIRY_FILTERS = [
  { label: '30 days', days: 30 },
  { label: '60 days', days: 60 },
  { label: '90 days', days: 90 },
];

export default function Alerts() {
  const [tab, setTab]         = useState('low');
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [expiryDays, setExpiryDays] = useState(90);

  // ── fetch summary cards ──
  useEffect(() => {
    api.get('/alerts/summary')
      .then(r => setSummary(r.data))
      .catch(() => toast.error('Failed to load summary'));
  }, []);

  // ── fetch tab data ──
  useEffect(() => {
    setLoading(true);
    let endpoint = '';
    if (tab === 'low')      endpoint = '/alerts/low-stock';
    if (tab === 'out')      endpoint = '/alerts/out-of-stock';
    if (tab === 'expiring') endpoint = `/alerts/expiring?days=${expiryDays}`;
    if (tab === 'expired')  endpoint = '/alerts/expiring?days=0';

    api.get(endpoint)
      .then(r => {
        let rawData = r.data || [];
        
        // Normalize properties to support both camelCase and database snake_case securely
        let data = rawData.map(p => ({
          ...p,
          stock: Number(p.stock) || 0,
          reorderLevel: Number(p.reorderLevel !== undefined ? p.reorderLevel : p.reorder_level) || 0,
          expiryDate: p.expiryDate || p.expiry_date || null,
          genericName: p.genericName || p.generic_name || '',
          salePrice: Number(p.salePrice !== undefined ? p.salePrice : p.sale_price) || 0,
          batchNumber: p.batchNumber || p.batch_number || '',
          requiresPrescription: p.requiresPrescription || p.requires_prescription || false,
        }));

        if (tab === 'low') {
          data = data.filter(p => p.stock > 0 && p.stock <= p.reorderLevel);
        } else if (tab === 'out') {
          data = data.filter(p => p.stock <= 0);
        } else if (tab === 'expired') {
          data = data.filter(p => p.expiryDate && daysUntilExpiry(p.expiryDate) < 0);
        } else if (tab === 'expiring') {
          data = data.filter(p => p.expiryDate && daysUntilExpiry(p.expiryDate) >= 0 && daysUntilExpiry(p.expiryDate) <= expiryDays);
        }
        setProducts(data);
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  }, [tab, expiryDays]);

  const daysUntilExpiry = (date) => {
    if (!date) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(date);
    exp.setHours(0, 0, 0, 0);
    return Math.round((exp - today) / (1000 * 60 * 60 * 24));
  };

  const expiryColor = (days) => {
    if (days < 0)   return 'text-red-700 bg-red-50 border border-red-200';
    if (days <= 30) return 'text-orange-700 bg-orange-50 border border-orange-200';
    if (days <= 60) return 'text-amber-700 bg-amber-50 border border-amber-200';
    return 'text-emerald-700 bg-emerald-50 border border-emerald-200';
  };

  const stockColor = (stock, reorder) => {
    if (stock <= 0)         return 'text-red-700 bg-red-50 border border-red-200';
    if (stock <= reorder)   return 'text-orange-700 bg-orange-50 border border-orange-200';
    return 'text-gray-700 bg-gray-50 border border-gray-200';
  };

  return (
    <div className="w-full h-full p-6 md:p-8 overflow-y-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">System Alerts</h2>
        <p className="text-sm text-gray-500 mt-1">Monitor and manage inventory levels and expirations.</p>
      </div>

      {/* ── Summary Cards ── */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          <SummaryCard
            label="Total Products"
            value={summary.totalProducts}
            colorClass="bg-blue-50 text-blue-600"
            icon={ICONS.box}
          />
          <SummaryCard
            label="Low Stock"
            value={summary.lowStock}
            colorClass="bg-orange-50 text-orange-600"
            icon={ICONS.warning}
            onClick={() => setTab('low')}
            active={tab === 'low'}
          />
          <SummaryCard
            label="Out of Stock"
            value={summary.outOfStock}
            colorClass="bg-red-50 text-red-600"
            icon={ICONS.ban}
            onClick={() => setTab('out')}
            active={tab === 'out'}
          />
          <SummaryCard
            label="Expired"
            value={summary.expiredCount}
            colorClass="bg-gray-100 text-gray-600"
            icon={ICONS.xcircle}
            onClick={() => setTab('expired')}
            active={tab === 'expired'}
          />
          <SummaryCard
            label="Expiring in 30d"
            value={summary.critical30}
            colorClass="bg-red-50 text-red-600"
            icon={ICONS.clock}
            onClick={() => { setTab('expiring'); setExpiryDays(30); }}
            active={tab === 'expiring' && expiryDays === 30}
          />
          <SummaryCard
            label="Expiring in 60d"
            value={summary.warning60}
            colorClass="bg-amber-50 text-amber-600"
            icon={ICONS.clock}
            onClick={() => { setTab('expiring'); setExpiryDays(60); }}
            active={tab === 'expiring' && expiryDays === 60}
          />
          <SummaryCard
            label="Expiring in 90d"
            value={summary.warning90}
            colorClass="bg-emerald-50 text-emerald-600"
            icon={ICONS.clock}
            onClick={() => { setTab('expiring'); setExpiryDays(90); }}
            active={tab === 'expiring' && expiryDays === 90}
          />
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex flex-col lg:flex-row gap-4 mb-6 justify-between items-start lg:items-center w-full">
        <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center justify-center min-w-max gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                tab === t.key
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
              }`}>
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Expiry filter pills */}
        {(tab === 'expiring') && (
          <div className="flex flex-wrap items-center gap-2 bg-white border border-gray-200 p-1 rounded-lg shadow-sm w-full sm:w-auto">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide px-2">Filter</span>
            {EXPIRY_FILTERS.map(f => (
              <button key={f.days} onClick={() => setExpiryDays(f.days)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                  expiryDays === f.days
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Table ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 bg-white rounded-xl border border-gray-200">
          <svg className="w-8 h-8 animate-spin text-teal-500 mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
          <span className="font-medium">Loading alerts...</span>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
          <div className="mb-4">{ICONS.check}</div>
          <p className="text-lg font-bold text-gray-800">You're all caught up!</p>
          <p className="text-sm mt-1 text-gray-400">No alerts found in this category.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
              <tr>
                <th className="px-6 py-4">Product Details</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Manufacturer</th>
                <th className="px-6 py-4 text-center">Stock</th>
                <th className="px-6 py-4 text-center">Reorder At</th>
                {(tab === 'expiring' || tab === 'expired') && (
                  <>
                    <th className="px-6 py-4 text-center">Batch</th>
                    <th className="px-6 py-4 text-center">Expiry Date</th>
                    <th className="px-6 py-4 text-center">Status</th>
                  </>
                )}
                <th className="px-6 py-4 text-right">Sale Price</th>
              </tr>
            </thead>
              <tbody className="divide-y divide-gray-100">
              {products.map(p => {
                const days = p.expiryDate ? daysUntilExpiry(p.expiryDate) : null;
                return (
                    <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900">{p.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{p.genericName || '—'}</div>
                      {p.requiresPrescription && (
                          <span className="inline-block mt-1 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded">Rx Required</span>
                      )}
                    </td>
                      <td className="px-6 py-4 capitalize text-gray-600">{p.category}</td>
                      <td className="px-6 py-4 text-gray-600">{p.manufacturer || '—'}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-md ${stockColor(p.stock, p.reorderLevel)}`}>
                          {p.stock} <span className="ml-1 text-[10px] uppercase opacity-75">{p.unit}</span>
                      </span>
                    </td>
                      <td className="px-6 py-4 text-center text-gray-500 font-medium">
                        {p.reorderLevel} <span className="text-[10px] uppercase opacity-75">{p.unit}</span>
                      </td>
                    {(tab === 'expiring' || tab === 'expired') && (
                      <>
                          <td className="px-6 py-4 text-center text-gray-500 font-mono text-xs">
                          {p.batchNumber || '—'}
                        </td>
                          <td className="px-6 py-4 text-center text-gray-700 font-medium">
                            {new Date(p.expiryDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full ${expiryColor(days)}`}>
                            {days < 0
                              ? `Expired ${Math.abs(days)}d ago`
                              : days === 0
                              ? 'Expires today'
                              : `${days}d left`
                            }
                          </span>
                        </td>
                      </>
                    )}
                      <td className="px-6 py-4 text-right font-bold text-gray-900">
                        Rs.{p.salePrice?.toFixed(2)}
                      </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>

          {/* Table footer count */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-xs font-medium text-gray-500">
            Showing {products.length} product{products.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Summary Card Component ──
function SummaryCard({ label, value, icon, colorClass, onClick, active }) {
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-4 p-5 bg-white border rounded-xl transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : 'shadow-sm'
      } ${active ? 'border-teal-500 ring-1 ring-teal-500 shadow-md' : 'border-gray-200 hover:border-teal-300'}`}
    >
      <div className={`p-3 rounded-lg flex-shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900 leading-none">{value}</div>
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mt-1.5">{label}</div>
      </div>
    </div>
  );
}