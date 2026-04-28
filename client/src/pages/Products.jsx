import { useState, useEffect } from 'react';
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
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">Products</h2>
        <button
          onClick={() => { setSelected(null); setShowModal(true); }}
          className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition"
        >
          + Add Product
        </button>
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
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                {['Name','Category','Barcode','Stock','Reorder','Sale Price','Expiry','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">No products found</td></tr>
              ) : products.map(p => (
                <tr key={p._id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{p.name}</div>
                    <div className="text-gray-400 text-xs">{p.genericName}</div>
                    {p.requiresPrescription && (
                      <span className="text-xs bg-purple-100 text-purple-700 px-1 rounded">Rx</span>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize">{p.category}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.barcode || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${p.isLowStock ? 'text-red-600' : 'text-gray-800'}`}>
                      {p.stock} {p.unit}
                    </span>
                    {p.isLowStock && <div className="text-xs text-red-500">Low stock</div>}
                  </td>
                  <td className="px-4 py-3">{p.reorderLevel}</td>
                  <td className="px-4 py-3">Rs. {p.salePrice?.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    {p.expiryDate ? (
                      <span className={`text-xs px-2 py-1 rounded-full ${expiryBadge(p.expiryStatus)}`}>
                        {new Date(p.expiryDate).toLocaleDateString()}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => { setSelected(p); setShowStockModal(true); }}
                        className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100"
                      >
                        + Stock
                      </button>
                      <button
                        onClick={() => { setSelected(p); setShowModal(true); }}
                        className="text-xs bg-gray-50 text-gray-600 px-2 py-1 rounded hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p._id)}
                        className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded hover:bg-red-100"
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