import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

const TABS = [
  { key: 'low',     label: '⚠️ Low Stock' },
  { key: 'out',     label: '🚫 Out of Stock' },
  { key: 'expiring',label: '📅 Expiring' },
  { key: 'expired', label: '💀 Expired' },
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
        if (tab === 'expired') {
          // filter only already expired
          setProducts(r.data.filter(p => new Date(p.expiryDate) < new Date()));
        } else {
          setProducts(r.data);
        }
      })
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
  }, [tab, expiryDays]);

  const daysUntilExpiry = (date) => {
    const diff = Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const expiryColor = (days) => {
    if (days < 0)   return 'text-red-700 bg-red-100';
    if (days <= 30) return 'text-orange-700 bg-orange-100';
    if (days <= 60) return 'text-yellow-700 bg-yellow-100';
    return 'text-green-700 bg-green-100';
  };

  const stockColor = (stock, reorder) => {
    if (stock === 0)        return 'text-red-600 font-bold';
    if (stock <= reorder)   return 'text-orange-500 font-semibold';
    return 'text-gray-800';
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Stock & Expiry Alerts</h2>

      {/* ── Summary Cards ── */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 mb-8 md:grid-cols-4">
          <SummaryCard
            label="Total Products"
            value={summary.totalProducts}
            color="bg-teal-50 border-teal-200"
            textColor="text-teal-700"
            icon="📦"
          />
          <SummaryCard
            label="Low Stock"
            value={summary.lowStock}
            color="bg-orange-50 border-orange-200"
            textColor="text-orange-600"
            icon="⚠️"
            onClick={() => setTab('low')}
          />
          <SummaryCard
            label="Out of Stock"
            value={summary.outOfStock}
            color="bg-red-50 border-red-200"
            textColor="text-red-600"
            icon="🚫"
            onClick={() => setTab('out')}
          />
          <SummaryCard
            label="Expired"
            value={summary.expiredCount}
            color="bg-gray-50 border-gray-200"
            textColor="text-gray-600"
            icon="💀"
            onClick={() => setTab('expired')}
          />
          <SummaryCard
            label="Expiring in 30d"
            value={summary.critical30}
            color="bg-red-50 border-red-200"
            textColor="text-red-600"
            icon="🔴"
            onClick={() => { setTab('expiring'); setExpiryDays(30); }}
          />
          <SummaryCard
            label="Expiring in 60d"
            value={summary.warning60}
            color="bg-orange-50 border-orange-200"
            textColor="text-orange-500"
            icon="🟠"
            onClick={() => { setTab('expiring'); setExpiryDays(60); }}
          />
          <SummaryCard
            label="Expiring in 90d"
            value={summary.warning90}
            color="bg-yellow-50 border-yellow-200"
            textColor="text-yellow-600"
            icon="🟡"
            onClick={() => { setTab('expiring'); setExpiryDays(90); }}
          />
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition border ${
              tab === t.key
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-teal-400'
            }`}>
            {t.label}
          </button>
        ))}

        {/* Expiry filter pills */}
        {(tab === 'expiring') && (
          <div className="flex gap-2 ml-auto">
            {EXPIRY_FILTERS.map(f => (
              <button key={f.days} onClick={() => setExpiryDays(f.days)}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition border ${
                  expiryDays === f.days
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-orange-300'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Table ── */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-300">
          <div className="text-5xl mb-3">✅</div>
          <p className="text-lg text-gray-400">No alerts in this category</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Manufacturer</th>
                <th className="px-4 py-3 text-left">Stock</th>
                <th className="px-4 py-3 text-left">Reorder At</th>
                {(tab === 'expiring' || tab === 'expired') && (
                  <>
                    <th className="px-4 py-3 text-left">Batch</th>
                    <th className="px-4 py-3 text-left">Expiry Date</th>
                    <th className="px-4 py-3 text-left">Status</th>
                  </>
                )}
                <th className="px-4 py-3 text-left">Sale Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map(p => {
                const days = p.expiryDate ? daysUntilExpiry(p.expiryDate) : null;
                return (
                  <tr key={p._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-800">{p.name}</div>
                      <div className="text-xs text-gray-400">{p.genericName}</div>
                      {p.requiresPrescription && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-1 rounded">Rx</span>
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize text-gray-600">{p.category}</td>
                    <td className="px-4 py-3 text-gray-600">{p.manufacturer || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={stockColor(p.stock, p.reorderLevel)}>
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{p.reorderLevel} {p.unit}</td>
                    {(tab === 'expiring' || tab === 'expired') && (
                      <>
                        <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                          {p.batchNumber || '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {new Date(p.expiryDate).toLocaleDateString('en-PK')}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${expiryColor(days)}`}>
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
                    <td className="px-4 py-3 text-gray-700">Rs.{p.salePrice?.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Table footer count */}
          <div className="px-4 py-3 bg-gray-50 border-t text-xs text-gray-400">
            Showing {products.length} product{products.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Summary Card Component ──
function SummaryCard({ label, value, color, textColor, icon, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`border rounded-xl p-4 flex items-center gap-4 ${color} ${onClick ? 'cursor-pointer hover:shadow-md transition' : ''}`}
    >
      <span className="text-3xl">{icon}</span>
      <div>
        <div className={`text-2xl font-bold ${textColor}`}>{value}</div>
        <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      </div>
    </div>
  );
}