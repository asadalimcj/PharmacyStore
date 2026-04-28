import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

export default function ClaimModal({ onClose, onSaved }) {
  const [sales, setSales]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    sale: '',
    patient: { name: '', phone: '', policyNumber: '', memberId: '' },
    provider: { name: '', contactNumber: '', email: '' },
    claimAmount: '',
    notes: ''
  });

  // load recent sales that have insurance payment
  useEffect(() => {
    api.get('/sales', { params: { limit: 50 } })
      .then(r => setSales(r.data.filter(s =>
        s.paymentMethod === 'insurance' || s.paymentMethod === 'mixed'
      )))
      .catch(() => {});
  }, []);

  // auto-fill amount when sale selected
  const handleSaleSelect = (saleId) => {
    const sale = sales.find(s => s._id === saleId);
    if (sale) {
      setForm(f => ({
        ...f,
        sale: saleId,
        claimAmount: sale.insuranceAmount || sale.total,
        patient: {
          ...f.patient,
          name: sale.patientName || '',
          phone: sale.patientPhone || ''
        }
      }));
    }
  };

  const set = (path, value) => {
    const keys = path.split('.');
    setForm(f => {
      const updated = { ...f };
      if (keys.length === 2) updated[keys[0]] = { ...updated[keys[0]], [keys[1]]: value };
      else updated[keys[0]] = value;
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (!form.sale)               return toast.error('Select a sale');
    if (!form.patient.name)       return toast.error('Patient name required');
    if (!form.provider.name)      return toast.error('Insurance provider required');
    if (!form.claimAmount)        return toast.error('Claim amount required');
    setLoading(true);
    try {
      await api.post('/insurance', form);
      toast.success('Claim created');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create claim');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-lg font-semibold">New Insurance Claim</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="p-6 space-y-5">
          {/* Sale selection */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block font-medium">Select Invoice *</label>
            <select
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={form.sale}
              onChange={e => handleSaleSelect(e.target.value)}
            >
              <option value="">-- Select a sale with insurance --</option>
              {sales.map(s => (
                <option key={s._id} value={s._id}>
                  {s.invoiceNo} — Rs.{s.total?.toFixed(2)} — {new Date(s.createdAt).toLocaleDateString('en-PK')}
                </option>
              ))}
            </select>
            {sales.length === 0 && (
              <p className="text-xs text-orange-500 mt-1">
                No insurance sales found. Create a POS sale with payment method "insurance" first.
              </p>
            )}
          </div>

          {/* Patient info */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Patient Information</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['patient.name',        'Patient Name *',  'text'],
                ['patient.phone',       'Phone',           'text'],
                ['patient.policyNumber','Policy Number',   'text'],
                ['patient.memberId',    'Member ID',       'text'],
              ].map(([path, label, type]) => (
                <div key={path}>
                  <label className="text-xs text-gray-500 mb-1 block">{label}</label>
                  <input type={type}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    value={path.split('.').reduce((o, k) => o?.[k], form)}
                    onChange={e => set(path, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Provider info */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Insurance Provider</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['provider.name',          'Provider Name *', 'text'],
                ['provider.contactNumber', 'Contact Number',  'text'],
                ['provider.email',         'Email',           'email'],
              ].map(([path, label, type]) => (
                <div key={path}>
                  <label className="text-xs text-gray-500 mb-1 block">{label}</label>
                  <input type={type}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    value={path.split('.').reduce((o, k) => o?.[k], form)}
                    onChange={e => set(path, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Claim amount + notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Claim Amount (Rs.) *</label>
              <input type="number" min="0"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={form.claimAmount}
                onChange={e => set('claimAmount', e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Notes</label>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <button onClick={onClose}
            className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Claim'}
          </button>
        </div>
      </div>
    </div>
  );
}