import React, { useState } from 'react';
import api from '../api/axios';

const ReturnModal = ({ sale, onClose, onSuccess }) => {
  const [returnItems, setReturnItems] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!sale) return null;

  const handleQtyChange = (productId, val, max) => {
    let qty = parseInt(val, 10);
    if (isNaN(qty) || qty < 0) qty = 0;
    if (qty > max) qty = max;
    
    setReturnItems(prev => ({
      ...prev,
      [productId]: qty
    }));
  };

  const handleReturn = async () => {
    const items = Object.entries(returnItems)
      .filter(([_, qty]) => qty > 0)
      .map(([product, quantity]) => ({
        product: parseInt(product, 10),
        quantity
      }));

    if (items.length === 0) {
      setError('Please specify at least one item quantity to return.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data } = await api.post(`/sales/${sale._id}/return`, { items });
      if (onSuccess) onSuccess(data);
      if (onClose) onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error processing return');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Process Return - {sale.invoiceNo}</h2>
        
        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm font-medium mb-4">
            {error}
          </div>
        )}
        
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500 uppercase text-xs border-b border-gray-100">
            <tr>
                <th className="pb-2">Product</th>
                <th className="pb-2">Purchased</th>
                <th className="pb-2">Return Qty</th>
            </tr>
          </thead>
            <tbody className="divide-y divide-gray-50">
            {sale.items.map(item => (
              <tr key={item.product}>
                  <td className="py-3 font-medium text-gray-800">{item.name}</td>
                  <td className="py-3 text-gray-600">{item.quantity}</td>
                  <td className="py-3">
                  <input
                    type="number"
                    min="0"
                    max={item.quantity}
                    value={returnItems[item.product] || ''}
                    onChange={(e) => handleQtyChange(item.product, e.target.value, item.quantity)}
                      className="w-20 border-2 rounded-lg px-2 py-1 text-center focus:outline-none focus:ring-2 focus:ring-teal-500"
                    disabled={item.quantity === 0 || sale.status === 'refunded'}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        <div className="flex justify-end gap-3">
          <button 
            onClick={onClose} 
            disabled={loading}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition"
          >
            Cancel
          </button>
          <button 
            onClick={handleReturn} 
            disabled={loading || sale.status === 'refunded'}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50 transition shadow-sm"
          >
            {loading ? 'Processing...' : 'Confirm Return'}
          </button>
        </div>
      </div>
    </div>
  );
};
export default ReturnModal;