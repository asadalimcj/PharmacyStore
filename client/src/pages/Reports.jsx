import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import api from '../api/axios';
import { generateReportPDF } from '../utils/generateReportPDF';

const PHARMACY = {
  name: 'PharmaPOS Pharmacy',
  address: '123 Main Street, Lahore, Pakistan',
  phone: '+92-300-0000000',
};

const PIE_COLORS = ['#0d9488','#7c3aed','#f59e0b','#ef4444','#3b82f6','#ec4899','#10b981','#f97316'];

const PERIODS = [
  { label: 'Today',      days: 0  },
  { label: 'Last 7d',    days: 7  },
  { label: 'Last 30d',   days: 30 },
  { label: 'Last 90d',   days: 90 },
  { label: 'Custom',     days: -1 },
];

export default function Reports() {
  const [period, setPeriod]         = useState(30);
  const [group, setGroup]           = useState('day');
  const [from, setFrom]             = useState('');
  const [to, setTo]                 = useState('');
  const [loading, setLoading]       = useState(true);
  const [summary, setSummary]       = useState(null);
  const [trend, setTrend]           = useState([]);
  const [categoryData, setCategory] = useState([]);
  const [paymentData, setPayment]   = useState([]);
  const [topProducts, setTopProds]  = useState([]);
  const [inventory, setInventory]   = useState(null);
  const [activeTab, setActiveTab]   = useState('overview');

  const getDateParams = useCallback(() => {
    if (period === -1) return { from, to };
    if (period === 0) {
      const today = new Date().toISOString().split('T')[0];
      return { from: today, to: today };
    }
    const f = new Date();
    f.setDate(f.getDate() - period);
    return { from: f.toISOString().split('T')[0], to: new Date().toISOString().split('T')[0] };
  }, [period, from, to]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const params = getDateParams();
    try {
      const [s, t, c, p, tp, inv] = await Promise.all([
        api.get('/reports/summary',            { params }),
        api.get('/reports/sales-trend',        { params: { ...params, group } }),
        api.get('/reports/category-sales',     { params }),
        api.get('/reports/payment-methods',    { params }),
        api.get('/reports/top-products',       { params: { ...params, limit: 10 } }),
        api.get('/reports/inventory-valuation'),
      ]);
      setSummary(s.data);
      setTrend(t.data);
      setCategory(c.data);
      setPayment(p.data);
      setTopProds(tp.data);
      setInventory(inv.data);
    } catch {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [getDateParams, group]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const dateLabel = period === -1
    ? `${from} to ${to}`
    : period === 0 ? 'Today'
    : `Last ${period} days`;

  const handleDownloadPDF = () => {
    if (!summary) return toast.error('No data to export');
    generateReportPDF(summary, trend, topProducts, categoryData, dateLabel, PHARMACY);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400">
      <div className="text-center">
        <div className="text-4xl mb-3 animate-spin">📊</div>
        <p>Loading reports...</p>
      </div>
    </div>
  );

  return (
    <div className="p-6">
      {/* ── Header ── */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <h2 className="text-2xl font-semibold text-gray-800">Reports & Analytics</h2>
        <button
          onClick={handleDownloadPDF}
          className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition flex items-center gap-2"
        >
          📄 Export PDF
        </button>
      </div>

      {/* ── Period Filters ── */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        {PERIODS.map(p => (
          <button key={p.days} onClick={() => setPeriod(p.days)}
            className={`px-3 py-1.5 rounded-lg text-sm transition border ${
              period === p.days
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-teal-400'
            }`}>
            {p.label}
          </button>
        ))}
        {period === -1 && (
          <div className="flex gap-2 items-center">
            <input type="date" value={from} onChange={e => setFrom(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            <span className="text-gray-400">to</span>
            <input type="date" value={to} onChange={e => setTo(e.target.value)}
              className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
        )}
        <div className="ml-auto flex gap-2">
          {['day','week','month'].map(g => (
            <button key={g} onClick={() => setGroup(g)}
              className={`px-3 py-1.5 rounded-lg text-xs capitalize transition border ${
                group === g
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-purple-300'
              }`}>{g}</button>
          ))}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 mb-6 border-b">
        {[
          { key: 'overview',   label: '📋 Overview'   },
          { key: 'sales',      label: '📈 Sales'      },
          { key: 'products',   label: '💊 Products'   },
          { key: 'inventory',  label: '🏪 Inventory'  },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
              activeTab === t.key
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════
          TAB: OVERVIEW
      ════════════════════════════════ */}
      {activeTab === 'overview' && summary && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KPI label="Total Revenue"    value={`Rs.${summary.totalRevenue?.toLocaleString()}`}    color="text-teal-600"   bg="bg-teal-50 border-teal-200"   icon="💰" />
            <KPI label="Gross Profit"     value={`Rs.${summary.grossProfit?.toLocaleString()}`}     color="text-green-600"  bg="bg-green-50 border-green-200"  icon="📈" />
            <KPI label="Transactions"     value={summary.totalTransactions}                          color="text-blue-600"   bg="bg-blue-50 border-blue-200"    icon="🧾" />
            <KPI label="Total Discount"   value={`Rs.${summary.totalDiscount?.toLocaleString()}`}   color="text-orange-600" bg="bg-orange-50 border-orange-200" icon="🏷️" />
            <KPI label="Items Sold"       value={summary.totalItems}                                 color="text-purple-600" bg="bg-purple-50 border-purple-200" icon="💊" />
            <KPI label="Total Products"   value={summary.totalProducts}                              color="text-gray-700"   bg="bg-gray-50 border-gray-200"    icon="📦" />
            <KPI label="Low Stock Items"  value={summary.lowStock}                                   color="text-red-600"    bg="bg-red-50 border-red-200"      icon="⚠️" />
            <KPI label="Pending Claims"   value={summary.pendingClaims}                              color="text-yellow-600" bg="bg-yellow-50 border-yellow-200" icon="🏥" />
          </div>

          {/* Revenue + Transactions trend */}
          <div className="bg-white rounded-xl shadow p-5">
            <h3 className="font-semibold text-gray-700 mb-4">Revenue Trend — {dateLabel}</h3>
            {trend.length === 0 ? (
              <div className="text-center py-8 text-gray-300">No sales data for this period</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#0d9488" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n) => [`Rs.${v?.toLocaleString()}`, n]} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" stroke="#0d9488"
                    fill="url(#rev)" strokeWidth={2} name="Revenue" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Category + Payment side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow p-5">
              <h3 className="font-semibold text-gray-700 mb-4">Sales by Category</h3>
              {categoryData.length === 0 ? (
                <div className="text-center py-8 text-gray-300">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="revenue" nameKey="category"
                      cx="50%" cy="50%" outerRadius={80} label={({ category, percent }) =>
                        `${category} ${(percent*100).toFixed(0)}%`
                      }>
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => [`Rs.${v?.toLocaleString()}`, 'Revenue']} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="bg-white rounded-xl shadow p-5">
              <h3 className="font-semibold text-gray-700 mb-4">Payment Methods</h3>
              {paymentData.length === 0 ? (
                <div className="text-center py-8 text-gray-300">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={paymentData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="method" type="category" tick={{ fontSize: 11 }} width={70} />
                    <Tooltip formatter={v => [`Rs.${v?.toLocaleString()}`, 'Revenue']} />
                    <Bar dataKey="total" fill="#7c3aed" radius={[0,4,4,0]} name="Revenue" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════
          TAB: SALES
      ════════════════════════════════ */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          {/* Transactions chart */}
          <div className="bg-white rounded-xl shadow p-5">
            <h3 className="font-semibold text-gray-700 mb-4">Transactions per Period</h3>
            {trend.length === 0 ? (
              <div className="text-center py-8 text-gray-300">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="transactions" fill="#3b82f6" radius={[4,4,0,0]} name="Transactions" />
                  <Bar dataKey="discount" fill="#f59e0b" radius={[4,4,0,0]} name="Discount (Rs.)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Sales data table */}
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <div className="px-5 py-4 border-b">
              <h3 className="font-semibold text-gray-700">Detailed Sales Trend</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  {['Period','Revenue','Transactions','Avg Sale','Discount'].map(h => (
                    <th key={h} className="px-4 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trend.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-300">No data</td></tr>
                ) : trend.map((t, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{t.label}</td>
                    <td className="px-4 py-3 text-teal-600 font-semibold">Rs.{t.revenue?.toLocaleString()}</td>
                    <td className="px-4 py-3">{t.transactions}</td>
                    <td className="px-4 py-3 text-gray-600">
                      Rs.{t.transactions ? (t.revenue / t.transactions).toFixed(2) : '0'}
                    </td>
                    <td className="px-4 py-3 text-orange-500">Rs.{t.discount?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ════════════════════════════════
          TAB: PRODUCTS
      ════════════════════════════════ */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Top products bar chart */}
          <div className="bg-white rounded-xl shadow p-5">
            <h3 className="font-semibold text-gray-700 mb-4">Top 10 Products by Revenue</h3>
            {topProducts.length === 0 ? (
              <div className="text-center py-8 text-gray-300">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={v => [`Rs.${v?.toLocaleString()}`]} />
                  <Legend />
                  <Bar dataKey="revenue" fill="#0d9488" radius={[0,4,4,0]} name="Revenue" />
                  <Bar dataKey="profit"  fill="#7c3aed" radius={[0,4,4,0]} name="Profit"  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Top products table */}
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <div className="px-5 py-4 border-b">
              <h3 className="font-semibold text-gray-700">Product Performance</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  {['#','Product','Qty Sold','Revenue','Cost','Profit','Margin'].map(h => (
                    <th key={h} className="px-4 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topProducts.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-300">No data</td></tr>
                ) : topProducts.map((p, i) => {
                  const margin = p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : 0;
                  return (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                      <td className="px-4 py-3">{p.qty}</td>
                      <td className="px-4 py-3 text-teal-600 font-semibold">Rs.{p.revenue?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-gray-500">Rs.{p.cost?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-green-600 font-semibold">Rs.{p.profit?.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-2 w-16">
                            <div className="bg-teal-500 h-2 rounded-full"
                              style={{ width: `${Math.min(100, margin)}%` }} />
                          </div>
                          <span className="text-xs text-gray-600">{margin}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ════════════════════════════════
          TAB: INVENTORY VALUATION
      ════════════════════════════════ */}
      {activeTab === 'inventory' && inventory && (
        <div className="space-y-6">
          {/* Totals */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KPI label="Total Products"  value={inventory.totals.totalItems}                                      color="text-gray-700"   bg="bg-gray-50 border-gray-200"    icon="📦" />
            <KPI label="Total Stock"     value={`${inventory.totals.totalStock?.toLocaleString()} units`}         color="text-blue-600"   bg="bg-blue-50 border-blue-200"    icon="🏪" />
            <KPI label="Cost Value"      value={`Rs.${inventory.totals.costValue?.toLocaleString()}`}             color="text-orange-600" bg="bg-orange-50 border-orange-200" icon="💸" />
            <KPI label="Retail Value"    value={`Rs.${inventory.totals.retailValue?.toLocaleString()}`}           color="text-teal-600"   bg="bg-teal-50 border-teal-200"    icon="💰" />
          </div>

          {/* Inventory chart */}
          <div className="bg-white rounded-xl shadow p-5">
            <h3 className="font-semibold text-gray-700 mb-4">Inventory Value by Category</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={inventory.categories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => [`Rs.${v?.toLocaleString()}`]} />
                <Legend />
                <Bar dataKey="costValue"   fill="#f59e0b" radius={[4,4,0,0]} name="Cost Value"   />
                <Bar dataKey="retailValue" fill="#0d9488" radius={[4,4,0,0]} name="Retail Value" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Inventory table */}
          <div className="bg-white rounded-xl shadow overflow-x-auto">
            <div className="px-5 py-4 border-b">
              <h3 className="font-semibold text-gray-700">Valuation by Category</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  {['Category','Products','Total Stock','Cost Value','Retail Value','Potential Profit'].map(h => (
                    <th key={h} className="px-4 py-3 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inventory.categories.map((c, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium capitalize">{c._id}</td>
                    <td className="px-4 py-3">{c.totalItems}</td>
                    <td className="px-4 py-3">{c.totalStock?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-orange-600">Rs.{c.costValue?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-teal-600 font-semibold">Rs.{c.retailValue?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-green-600 font-semibold">
                      Rs.{(c.retailValue - c.costValue)?.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold border-t-2 border-gray-200">
                <tr>
                  <td className="px-4 py-3">TOTAL</td>
                  <td className="px-4 py-3">{inventory.totals.totalItems}</td>
                  <td className="px-4 py-3">{inventory.totals.totalStock?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-orange-600">Rs.{inventory.totals.costValue?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-teal-600">Rs.{inventory.totals.retailValue?.toLocaleString()}</td>
                  <td className="px-4 py-3 text-green-600">
                    Rs.{(inventory.totals.retailValue - inventory.totals.costValue)?.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── KPI Card ──
function KPI({ label, value, color, bg, icon }) {
  return (
    <div className={`border rounded-xl p-4 flex items-center gap-3 ${bg}`}>
      <span className="text-2xl">{icon}</span>
      <div>
        <div className={`text-xl font-bold ${color}`}>{value}</div>
        <div className="text-xs text-gray-500 mt-0.5">{label}</div>
      </div>
    </div>
  );
}