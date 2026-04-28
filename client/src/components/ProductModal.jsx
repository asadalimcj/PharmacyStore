import { useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

const CATEGORIES = ['tablet','capsule','syrup','injection','cream','drops','inhaler','other'];

const empty = {
  name: '', genericName: '', barcode: '', category: 'tablet',
  manufacturer: '', costPrice: '', salePrice: '', stock: '',
  reorderLevel: 10, unit: 'pcs', expiryDate: '', batchNumber: '',
  requiresPrescription: false, description: ''
};

export default function ProductModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState(product ? {
    ...product,
    expiryDate: product.expiryDate ? new Date(product.expiryDate).toISOString().split('T')[0] : ''
  } : empty);
  const [loading, setLoading] = useState(false);

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const handleSubmit = async () => {
    if (!form.name || !form.costPrice || !form.salePrice) {
      return toast.error('Name, cost price and sale price are required');
    }
    setLoading(true);
    try {
      if (product) {
        await api.put(`/products/${product._id}`, form);
        toast.success('Product updated');
      } else {
        await api.post('/products', form);
        toast.success('Product added');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-lg font-semibold">{product ? 'Edit Product' : 'Add Product'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="p-6 grid grid-cols-2 gap-4">
          {/* Name */}
          <div className="col-span-2">
            <label className="text-sm text-gray-600 mb-1 block">Product Name *</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.name} onChange={e => set('name', e.target.value)} />
          </div>
          {/* Generic Name */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Generic Name</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.genericName} onChange={e => set('genericName', e.target.value)} />
          </div>
          {/* Category */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Category</label>
            <select className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
            </select>
          </div>
          {/* Barcode */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Barcode</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.barcode} onChange={e => set('barcode', e.target.value)} />
          </div>
          {/* Manufacturer */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Manufacturer</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.manufacturer} onChange={e => set('manufacturer', e.target.value)} />
          </div>
          {/* Cost Price */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Cost Price (Rs.) *</label>
            <input type="number" min="0" className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.costPrice} onChange={e => set('costPrice', e.target.value)} />
          </div>
          {/* Sale Price */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Sale Price (Rs.) *</label>
            <input type="number" min="0" className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.salePrice} onChange={e => set('salePrice', e.target.value)} />
          </div>
          {/* Stock */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Opening Stock</label>
            <input type="number" min="0" className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.stock} onChange={e => set('stock', e.target.value)} />
          </div>
          {/* Reorder Level */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Reorder Level</label>
            <input type="number" min="0" className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.reorderLevel} onChange={e => set('reorderLevel', e.target.value)} />
          </div>
          {/* Unit */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Unit</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.unit} onChange={e => set('unit', e.target.value)} />
          </div>
          {/* Batch Number */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Batch Number</label>
            <input className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.batchNumber} onChange={e => set('batchNumber', e.target.value)} />
          </div>
          {/* Expiry Date */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Expiry Date</label>
            <input type="date" className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.expiryDate} onChange={e => set('expiryDate', e.target.value)} />
          </div>
          {/* Requires Prescription */}
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="rx" checked={form.requiresPrescription}
              onChange={e => set('requiresPrescription', e.target.checked)}
              className="w-4 h-4 accent-teal-600" />
            <label htmlFor="rx" className="text-sm text-gray-600">Requires Prescription (Rx)</label>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <button onClick={onClose}
            className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Saving...' : product ? 'Update' : 'Add Product'}
          </button>
        </div>
      </div>
    </div>
  );
}