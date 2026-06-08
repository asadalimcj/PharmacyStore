import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchInvoices = async (searchQuery = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/sales', { 
        params: { search: searchQuery } 
      });
      setInvoices(data);
    } catch (err) {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    const timeoutId = setTimeout(() => {
      fetchInvoices(searchTerm);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  return (
    <div className="p-6 h-[calc(100vh-56px)] overflow-y-auto bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Daily Invoices</h1>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
            <input
              type="text"
              placeholder="Search patient or invoice..."
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 w-72 shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading Invoices...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 font-semibold">Invoice No</th>
                  <th className="px-6 py-4 font-semibold">Date & Time</th>
                  <th className="px-6 py-4 font-semibold">Patient</th>
                  <th className="px-6 py-4 font-semibold text-center">Items</th>
                  <th className="px-6 py-4 font-semibold text-right">Total</th>
                  <th className="px-6 py-4 font-semibold text-center">Method</th>
                  <th className="px-6 py-4 font-semibold">Cashier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {invoices.map(inv => (
                  <tr key={inv._id} className="hover:bg-teal-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-teal-600">{inv.invoiceNo}</td>
                    <td className="px-6 py-4 text-gray-600">{new Date(inv.createdAt).toLocaleString()}</td>
                    <td className="px-6 py-4 font-medium text-gray-800">{inv.patientName || '-'}</td>
                    <td className="px-6 py-4 text-center font-medium text-gray-600">{inv.items.length}</td>
                    <td className="px-6 py-4 font-bold text-gray-900 text-right">Rs. {inv.total.toFixed(2)}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${inv.paymentMethod === 'udhar' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>{inv.paymentMethod}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{inv.cashier?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}