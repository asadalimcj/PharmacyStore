import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import ProductModal from '../components/ProductModal';
import StockModal from '../components/StockModal';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const fileInputRef = useRef(null);

  const fetchProducts = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (category) params.category = category;
      const { data } = await api.get('/products', { params });
      setProducts(data);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, [search, category]);

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deactivated');
      fetchProducts();
    } catch {
      toast.error('Failed to deactivate');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    const toastId = toast.loading('Importing products...');
    try {
      const { data } = await api.post('/products/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message, { id: toastId });
      if (data.errors && data.errors.length > 0) {
        console.warn("Import Errors:", data.errors);
        toast.error(`${data.errors.length} rows were skipped. Check console for details.`);
      }
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed', { id: toastId });
    }
    
    e.target.value = null; 
  };

  const expiryBadge = (status) => {
    const map = {
      expired: 'bg-red-100 text-red-700',
      critical: 'bg-orange-100 text-orange-700',
      warning: 'bg-yellow-100 text-yellow-700',
      ok: 'bg-green-100 text-green-700',
      none: 'bg-gray-100 text-gray-500'
    };
    return map[status] || map.none;
  };

  return (
    <div className="w-full h-full p-6 md:p-8 overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">Products</h2>
        <div className="flex items-center gap-3">
          <input
            type="file"
            accept=".xlsx, .xls"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition shadow-sm font-medium flex items-center gap-2"
          >
            📤 Import Excel
          </button>
          <button
            onClick={() => { setSelected(null); setShowModal(true); }}
            className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition shadow-sm font-medium"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <input
          type="text" placeholder="Search by name, generic, barcode..."
          className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {['tablet','capsule','syrup','injection','cream','drops','inhaler','other'].map(c => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 bg-white rounded-2xl border border-gray-200 shadow-sm">
          <span className="font-medium">Loading products...</span>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[11px] font-bold tracking-wider">
              <tr>
                {['Name','Category','Barcode','Stock','Reorder','Sale Price','Expiry','Actions'].map(h => (
                  <th key={h} className="px-6 py-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400 font-medium">No products found</td></tr>
              ) : products.map(p => (
                <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">{p.name}</div>
                    <div className="text-gray-500 text-xs mt-0.5">{p.genericName || '—'}</div>
                    {p.requiresPrescription && (
                      <span className="inline-block mt-1 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded">Rx Required</span>
                    )}
                  </td>
                  <td className="px-6 py-4 capitalize font-medium text-gray-700">{p.category}</td>
                  <td className="px-6 py-4 font-mono text-xs text-gray-500">{p.barcode || '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`font-bold ${p.isLowStock ? 'text-red-600 bg-red-50 px-2.5 py-1 rounded-md border border-red-100' : 'text-gray-800'}`}>
                      {p.stock} {p.unit}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500 font-medium">{p.reorderLevel}</td>
                  <td className="px-6 py-4 font-bold text-gray-900">Rs. {p.salePrice?.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    {p.expiryDate ? (
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${expiryBadge(p.expiryStatus)}`}>
                        {new Date(p.expiryDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setSelected(p); setShowStockModal(true); }}
                        className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        + Stock
                      </button>
                      <button
                        onClick={() => { setSelected(p); setShowModal(true); }}
                        className="text-xs font-bold bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p._id)}
                        className="text-xs font-bold bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-xs font-medium text-gray-500">
            Showing {products.length} product{products.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {showModal && (
        <ProductModal
          product={selected}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchProducts(); }}
        />
      )}
      {showStockModal && (
        <StockModal
          product={selected}
          onClose={() => setShowStockModal(false)}
          onSaved={() => { setShowStockModal(false); fetchProducts(); }}
        />
      )}
    </div>
  );
}