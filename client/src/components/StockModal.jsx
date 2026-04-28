import { useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

export default function StockModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState({ quantity: '', supplier: '', reference: '', note: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.quantity || form.quantity <= 0) return toast.error('Enter a valid quantity');
    setLoading(true);
    try {
      await api.post(`/products/${product._id}/stock`, form);
      toast.success(`Stock updated for ${product.name}`);
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update stock');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-lg font-semibold">Add Stock — {product.name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
            Current stock: <span className="font-semibold text-gray-800">{product.stock} {product.unit}</span>
          </div>
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Quantity to Add *</label>
            <input type="number" min="1"
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Supplier</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} />
          </div>
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Reference / PO Number</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} />
          </div>
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Note</label>
            <textarea rows={2}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-6 border-t">
          <button onClick={onClose}
            className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Updating...' : 'Add Stock'}
          </button>
        </div>
      </div>
    </div>
  );
}