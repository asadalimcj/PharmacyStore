import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import api from '../api/axios';
import { generateReportPDF } from '../utils/generateReportPDF';

const PHARMACY = {
  name: 'ZAIN MEDICAL STORE',
  address: 'ADA BATI BANGLA | Kabirwala KWL',
  phone: 'hajishahidsahu@gmail.com',
};

const PIE_COLORS = ['#0d9488','#7c3aed','#f59e0b','#ef4444','#3b82f6','#ec4899','#10b981','#f97316'];

const PERIODS = [
  { label: 'Today',      days: 0  },
  { label: 'Last 7d',    days: 7  },
  { label: 'Last 30d',   days: 30 },
  { label: 'Last 90d',   days: 90 },
  { label: 'Custom',     days: -1 },
];

const ICONS = {
  pdf: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  overview: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  sales: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
  products: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>,
  inventory: <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
  money: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  chart: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
  receipt: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  tag: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>,
  pill: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>,
  box: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
  warning: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  hospital: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
};

const TABS = [
  { key: 'overview',   label: 'Overview',   icon: ICONS.overview },
  { key: 'sales',      label: 'Sales',      icon: ICONS.sales },
  { key: 'products',   label: 'Products',   icon: ICONS.products },
  { key: 'inventory',  label: 'Inventory',  icon: ICONS.inventory },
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
    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gray-50">
      <div className="flex flex-col items-center justify-center py-20 px-10 bg-white rounded-2xl border border-gray-200 shadow-sm">
        <svg className="w-10 h-10 animate-spin text-teal-500 mb-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path></svg>
        <span className="font-semibold text-gray-500 tracking-wide">Generating reports...</span>
      </div>
    </div>
  );

  return (
    <div className="w-full h-full p-6 md:p-8 overflow-y-auto">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Reports & Analytics</h2>
          <p className="text-sm text-gray-500 mt-1">Comprehensive view of pharmacy performance.</p>
        </div>
        <button
          onClick={handleDownloadPDF}
          className="bg-teal-600 text-white px-5 py-2.5 rounded-xl hover:bg-teal-700 hover:shadow-md transition-all font-semibold flex items-center gap-2"
        >
          {ICONS.pdf} Export PDF
        </button>
      </div>

      {/* ── Tabs & Period Filters ── */}
      <div className="flex flex-col xl:flex-row gap-4 mb-6 justify-between items-start xl:items-center w-full">
        {/* Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`flex items-center justify-center min-w-max gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                activeTab === t.key
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
              }`}>
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
          <div className="flex bg-gray-100 p-1 rounded-lg overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
            {PERIODS.map(p => (
              <button key={p.days} onClick={() => setPeriod(p.days)}
                className={`min-w-max px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  period === p.days
                    ? 'bg-white text-teal-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
                }`}>
                {p.label}
              </button>
            ))}
          </div>
          {period === -1 && (
            <div className="flex gap-2 items-center bg-white border border-gray-200 rounded-lg px-2 shadow-sm shrink-0">
              <input type="date" value={from} onChange={e => setFrom(e.target.value)}
                className="px-2 py-1.5 text-xs focus:outline-none text-gray-700 bg-transparent" />
              <span className="text-gray-400 text-xs">to</span>
              <input type="date" value={to} onChange={e => setTo(e.target.value)}
                className="px-2 py-1.5 text-xs focus:outline-none text-gray-700 bg-transparent" />
            </div>
          )}
          <div className="flex bg-gray-100 p-1 rounded-lg overflow-x-auto shrink-0" style={{ scrollbarWidth: 'none' }}>
            {['day','week','month'].map(g => (
              <button key={g} onClick={() => setGroup(g)}
                className={`min-w-max px-3 py-1.5 rounded-md text-xs capitalize font-bold transition-all ${
                  group === g
                    ? 'bg-purple-100 text-purple-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'
                }`}>{g}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ════════════════════════════════
          TAB: OVERVIEW
      ════════════════════════════════ */}
      {activeTab === 'overview' && summary && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Total Revenue"    value={`Rs.${summary.totalRevenue?.toLocaleString()}`}    colorClass={{text: 'text-teal-600', bg: 'bg-teal-50'}}   icon={ICONS.money} />
            <KPI label="Gross Profit"     value={`Rs.${summary.grossProfit?.toLocaleString()}`}     colorClass={{text: 'text-green-600', bg: 'bg-green-50'}}  icon={ICONS.chart} />
            <KPI label="Transactions"     value={summary.totalTransactions}                          colorClass={{text: 'text-blue-600', bg: 'bg-blue-50'}}    icon={ICONS.receipt} />
            <KPI label="Total Discount"   value={`Rs.${summary.totalDiscount?.toLocaleString()}`}   colorClass={{text: 'text-orange-600', bg: 'bg-orange-50'}} icon={ICONS.tag} />
            <KPI label="Items Sold"       value={summary.totalItems}                                 colorClass={{text: 'text-purple-600', bg: 'bg-purple-50'}} icon={ICONS.pill} />
            <KPI label="Total Products"   value={summary.totalProducts}                              colorClass={{text: 'text-gray-700', bg: 'bg-gray-100'}}    icon={ICONS.box} />
            <KPI label="Low Stock Items"  value={summary.lowStock}                                   colorClass={{text: 'text-red-600', bg: 'bg-red-50'}}      icon={ICONS.warning} />
            <KPI label="Pending Claims"   value={summary.pendingClaims}                              colorClass={{text: 'text-yellow-600', bg: 'bg-yellow-50'}} icon={ICONS.hospital} />
          </div>

          {/* Revenue + Transactions trend */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Revenue Trend — {dateLabel}</h3>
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
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-bold text-gray-800 mb-4">Sales by Category</h3>
              {categoryData.length === 0 ? (
                <div className="text-center py-8 text-gray-300">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="revenue" nameKey="category"
                      cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={({ category, percent }) =>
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

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-bold text-gray-800 mb-4">Payment Methods</h3>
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
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Transactions per Period</h3>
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
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">Detailed Sales Trend</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
                <tr>
                  {['Period','Revenue','Transactions','Avg Sale','Discount'].map(h => (
                      <th key={h} className="px-6 py-4 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trend.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-10 text-gray-400">No data available for this period</td></tr>
                ) : trend.map((t, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-gray-800 whitespace-nowrap">{t.label}</td>
                      <td className="px-6 py-4 text-teal-600 font-bold whitespace-nowrap">Rs.{t.revenue?.toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{t.transactions}</td>
                      <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                      Rs.{t.transactions ? (t.revenue / t.transactions).toFixed(2) : '0'}
                    </td>
                      <td className="px-6 py-4 text-orange-500 font-medium whitespace-nowrap">Rs.{t.discount?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════
          TAB: PRODUCTS
      ════════════════════════════════ */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          {/* Top products bar chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Top 10 Products by Revenue</h3>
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
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">Product Performance</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
                <tr>
                  {['#','Product','Qty Sold','Revenue','Cost','Profit','Margin'].map(h => (
                      <th key={h} className="px-6 py-4 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topProducts.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-10 text-gray-400">No products sold in this period</td></tr>
                ) : topProducts.map((p, i) => {
                  const margin = p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : 0;
                  return (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-gray-400 font-medium">{i + 1}</td>
                        <td className="px-6 py-4 font-semibold text-gray-800 whitespace-nowrap">{p.name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{p.qty}</td>
                        <td className="px-6 py-4 text-teal-600 font-bold whitespace-nowrap">Rs.{p.revenue?.toLocaleString()}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-nowrap">Rs.{p.cost?.toLocaleString()}</td>
                        <td className="px-6 py-4 text-green-600 font-bold whitespace-nowrap">Rs.{p.profit?.toLocaleString()}</td>
                        <td className="px-6 py-4 min-w-[120px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-2 w-16">
                              <div className="bg-gradient-to-r from-teal-400 to-teal-500 h-2 rounded-full"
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
        </div>
      )}

      {/* ════════════════════════════════
          TAB: INVENTORY VALUATION
      ════════════════════════════════ */}
      {activeTab === 'inventory' && inventory && (
        <div className="space-y-6">
          {/* Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPI label="Total Products"  value={inventory.totals.totalItems}                                      colorClass={{text: 'text-gray-700', bg: 'bg-gray-100'}}    icon={ICONS.box} />
            <KPI label="Total Stock"     value={`${inventory.totals.totalStock?.toLocaleString()} units`}         colorClass={{text: 'text-blue-600', bg: 'bg-blue-50'}}    icon={ICONS.inventory} />
            <KPI label="Cost Value"      value={`Rs.${inventory.totals.costValue?.toLocaleString()}`}             colorClass={{text: 'text-orange-600', bg: 'bg-orange-50'}} icon={ICONS.money} />
            <KPI label="Retail Value"    value={`Rs.${inventory.totals.retailValue?.toLocaleString()}`}           colorClass={{text: 'text-teal-600', bg: 'bg-teal-50'}}    icon={ICONS.money} />
          </div>

          {/* Inventory chart */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Inventory Value by Category</h3>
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
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">Valuation by Category</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
                <tr>
                  {['Category','Products','Total Stock','Cost Value','Retail Value','Potential Profit'].map(h => (
                      <th key={h} className="px-6 py-4 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inventory.categories.map((c, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-gray-800 capitalize whitespace-nowrap">{c._id}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{c.totalItems}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{c.totalStock?.toLocaleString()}</td>
                      <td className="px-6 py-4 text-orange-600 font-medium whitespace-nowrap">Rs.{c.costValue?.toLocaleString()}</td>
                      <td className="px-6 py-4 text-teal-600 font-bold whitespace-nowrap">Rs.{c.retailValue?.toLocaleString()}</td>
                      <td className="px-6 py-4 text-green-600 font-bold whitespace-nowrap">
                      Rs.{(c.retailValue - c.costValue)?.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
                <tfoot className="bg-slate-50 font-bold border-t-2 border-gray-200 text-gray-800">
                <tr>
                    <td className="px-6 py-4">TOTAL</td>
                    <td className="px-6 py-4">{inventory.totals.totalItems}</td>
                    <td className="px-6 py-4">{inventory.totals.totalStock?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-orange-600">Rs.{inventory.totals.costValue?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-teal-600">Rs.{inventory.totals.retailValue?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-green-600">
                    Rs.{(inventory.totals.retailValue - inventory.totals.costValue)?.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── KPI Card ──
function KPI({ label, value, colorClass, icon }) {
  return (
    <div className="flex items-center gap-4 p-5 bg-white border border-gray-200 rounded-xl hover:shadow-md hover:border-teal-300 transition-all duration-200 shadow-sm">
      <div className={`p-3 rounded-lg flex-shrink-0 ${colorClass.bg} ${colorClass.text}`}>
        {icon}
      </div>
      <div className="overflow-hidden">
        <div className="text-2xl font-bold text-gray-900 leading-none truncate">{value}</div>
        <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mt-1.5 truncate">{label}</div>
      </div>
    </div>
  );
}