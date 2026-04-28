import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import { generateClaimPDF } from '../utils/generateClaimPDF';
import ClaimModal from '../components/ClaimModal';
import ClaimStatusModal from '../components/ClaimStatusModal';

const PHARMACY = {
  name: 'PharmaPOS Pharmacy',
  address: '123 Main Street, Lahore, Pakistan',
  phone: '+92-300-0000000',
  email: 'pharmacy@email.com',
  license: 'LIC-0000000'
};

const STATUS_COLORS = {
  pending:            'bg-yellow-100 text-yellow-700',
  submitted:          'bg-blue-100 text-blue-700',
  approved:           'bg-green-100 text-green-700',
  partially_approved: 'bg-orange-100 text-orange-700',
  rejected:           'bg-red-100 text-red-700',
  paid:               'bg-teal-100 text-teal-700',
};

export default function Insurance() {
  const [claims, setClaims]         = useState([]);
  const [summary, setSummary]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal]   = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selected, setSelected]     = useState(null);

  const fetchSummary = () =>
    api.get('/insurance/summary').then(r => setSummary(r.data)).catch(() => {});

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search)       params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/insurance', { params });
      setClaims(data);
    } catch {
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSummary(); }, []);
  useEffect(() => { fetchClaims(); }, [search, statusFilter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this claim?')) return;
    try {
      await api.delete(`/insurance/${id}`);
      toast.success('Claim deleted');
      fetchClaims();
      fetchSummary();
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-800">Insurance & Billing</h2>
        <button
          onClick={() => { setSelected(null); setShowModal(true); }}
          className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition"
        >
          + New Claim
        </button>
      </div>

      {/* ── Summary Cards ── */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <SCard label="Pending"   value={summary.pending}   color="bg-yellow-50 border-yellow-200" text="text-yellow-600" icon="⏳" />
          <SCard label="Submitted" value={summary.submitted} color="bg-blue-50 border-blue-200"     text="text-blue-600"   icon="📤" />
          <SCard label="Approved"  value={summary.approved}  color="bg-green-50 border-green-200"   text="text-green-600" icon="✅" />
          <SCard label="Paid"      value={summary.paid}      color="bg-teal-50 border-teal-200"     text="text-teal-600"  icon="💰" />
          <SCard label="Total Claimed"  value={`Rs.${(summary.totalClaimed||0).toLocaleString()}`}  color="bg-gray-50 border-gray-200"   text="text-gray-700"   icon="📋" />
          <SCard label="Total Approved" value={`Rs.${(summary.totalApproved||0).toLocaleString()}`} color="bg-green-50 border-green-200" text="text-green-700"  icon="✔️" />
          <SCard label="Total Paid"     value={`Rs.${(summary.totalPaid||0).toLocaleString()}`}     color="bg-teal-50 border-teal-200"   text="text-teal-700"   icon="💵" />
          <SCard label="Rejected"  value={summary.rejected}  color="bg-red-50 border-red-200"       text="text-red-600"   icon="❌" />
        </div>
      )}

      {/* ── Filters ── */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <input
          type="text"
          placeholder="Search patient, policy, member ID..."
          className="flex-1 min-w-48 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          {['pending','submitted','approved','partially_approved','rejected','paid'].map(s => (
            <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      {/* ── Claims Table ── */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading...</div>
      ) : claims.length === 0 ? (
        <div className="text-center py-16 text-gray-300">
          <div className="text-5xl mb-3">📋</div>
          <p className="text-gray-400">No claims found</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
              <tr>
                {['Invoice','Patient','Policy No','Provider','Claimed','Approved','Paid','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {claims.map(c => (
                <tr key={c._id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {c.sale?.invoiceNo || '—'}
                    <div className="text-gray-400 text-xs font-sans">
                      {new Date(c.createdAt).toLocaleDateString('en-PK')}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{c.patient?.name}</div>
                    <div className="text-xs text-gray-400">{c.patient?.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">
                    {c.patient?.policyNumber || '—'}
                    <div className="text-gray-400 font-sans">ID: {c.patient?.memberId || '—'}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{c.provider?.name}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800">
                    Rs.{c.claimAmount?.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-green-600 font-semibold">
                    Rs.{(c.approvedAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-teal-600 font-semibold">
                    Rs.{(c.paidAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${STATUS_COLORS[c.status]}`}>
                      {c.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      <button
                        onClick={() => { setSelected(c); setShowStatusModal(true); }}
                        className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100"
                      >
                        Update
                      </button>
                      <button
                        onClick={() => generateClaimPDF(c, PHARMACY)}
                        className="text-xs bg-teal-50 text-teal-600 px-2 py-1 rounded hover:bg-teal-100"
                      >
                        PDF
                      </button>
                      <button
                        onClick={() => handleDelete(c._id)}
                        className="text-xs bg-red-50 text-red-500 px-2 py-1 rounded hover:bg-red-100"
                      >
                        Del
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 bg-gray-50 border-t text-xs text-gray-400">
            {claims.length} claim{claims.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}

      {showModal && (
        <ClaimModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchClaims(); fetchSummary(); }}
        />
      )}
      {showStatusModal && selected && (
        <ClaimStatusModal
          claim={selected}
          onClose={() => setShowStatusModal(false)}
          onSaved={() => { setShowStatusModal(false); fetchClaims(); fetchSummary(); }}
        />
      )}
    </div>
  );
}

function SCard({ label, value, color, text, icon }) {
  return (
    <div className={`border rounded-xl p-4 flex items-center gap-3 ${color}`}>
      <span className="text-2xl">{icon}</span>
      <div>
        <div className={`text-xl font-bold ${text}`}>{value}</div>
        <div className="text-xs text-gray-500">{label}</div>
      </div>
    </div>
  );
}