import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

export default function Udhar() {
  const [udharList, setUdharList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUdhar = async () => {
    try {
      const { data } = await api.get('/sales?paymentMethod=udhar');
      setUdharList(data);
    } catch (err) {
      toast.error('Failed to load Udhar records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUdhar(); }, []);

  const clearUdhar = async (id) => {
    if (!window.confirm('Are you sure you want to clear the dues for this person?')) return;
    try {
      await api.put(`/sales/${id}/clear-udhar`);
      toast.success('Udhar cleared successfully!');
      fetchUdhar(); // Refresh the list
    } catch (err) {
      toast.error('Failed to clear Udhar');
    }
  };

  return (
    <div className="p-6 h-[calc(100vh-56px)] overflow-y-auto bg-gray-50">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Pending Udhar (Credit)</h1>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Patient Name</th>
                <th className="px-6 py-4 font-semibold">Phone</th>
                <th className="px-6 py-4 font-semibold">Invoice No</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold text-right">Due Amount</th>
                <th className="px-6 py-4 font-semibold text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {udharList.map(inv => (
                <tr key={inv._id} className="hover:bg-orange-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-800">{inv.patientName}</td>
                  <td className="px-6 py-4 text-gray-600">{inv.patientPhone || '-'}</td>
                  <td className="px-6 py-4 text-orange-600 font-medium">{inv.invoiceNo}</td>
                  <td className="px-6 py-4 text-gray-500">{new Date(inv.createdAt).toLocaleString()}</td>
                  <td className="px-6 py-4 font-bold text-red-500 text-right">Rs. {inv.total.toFixed(2)}</td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => clearUdhar(inv._id)}
                      className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition shadow-sm"
                    >
                      Clear Udhar
                    </button>
                  </td>
                </tr>
              ))}
              {udharList.length === 0 && !loading && (
                <tr><td colSpan="6" className="p-12 text-center text-gray-500 font-medium">No pending Udhar records! 🎉</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}