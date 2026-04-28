import { useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

const STATUSES = [
  { value: 'pending',            label: '⏳ Pending' },
  { value: 'submitted',          label: '📤 Submitted' },
  { value: 'approved',           label: '✅ Approved' },
  { value: 'partially_approved', label: '🔶 Partially Approved' },
  { value: 'rejected',           label: '❌ Rejected' },
  { value: 'paid',               label: '💰 Paid' },
];

export default function ClaimStatusModal({ claim, onClose, onSaved }) {
  const [status, setStatus]           = useState(claim.status);
  const [approvedAmount, setApproved] = useState(claim.approvedAmount || '');
  const [paidAmount, setPaid]         = useState(claim.paidAmount || '');
  const [rejectionReason, setReason]  = useState(claim.rejectionReason || '');
  const [notes, setNotes]             = useState(claim.notes || '');
  const [loading, setLoading]         = useState(false);

  const showApproved = ['approved', 'partially_approved', 'paid'].includes(status);
  const showPaid     = status === 'paid';
  const showReason   = status === 'rejected';

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await api.put(`/insurance/${claim._id}/status`, {
        status,
        approvedAmount: showApproved ? Number(approvedAmount) : undefined,
        paidAmount:     showPaid     ? Number(paidAmount)     : undefined,
        rejectionReason: showReason ? rejectionReason        : undefined,
        notes
      });
      toast.success('Claim status updated');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h3 className="text-lg font-semibold">Update Claim Status</h3>
            <p className="text-xs text-gray-400 mt-0.5">{claim.sale?.invoiceNo} — {claim.patient?.name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <div className="p-6 space-y-4">
          {/* Claim summary */}
          <div className="bg-gray-50 rounded-xl p-3 text-sm grid grid-cols-2 gap-2">
            <div><span className="text-gray-500">Claimed:</span>
              <span className="font-semibold ml-2">Rs.{claim.claimAmount?.toFixed(2)}</span></div>
            <div><span className="text-gray-500">Provider:</span>
              <span className="font-semibold ml-2">{claim.provider?.name}</span></div>
          </div>

          {/* Status selector */}
          <div>
            <label className="text-sm text-gray-600 mb-2 block font-medium">New Status</label>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map(s => (
                <button key={s.value} onClick={() => setStatus(s.value)}
                  className={`py-2 px-3 rounded-lg text-sm text-left transition border ${
                    status === s.value
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'border-gray-200 text-gray-600 hover:border-teal-400'
                  }`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Approved amount */}
          {showApproved && (
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Approved Amount (Rs.)</label>
              <input type="number" min="0"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={approvedAmount}
                onChange={e => setApproved(e.target.value)}
              />
            </div>
          )}

          {/* Paid amount */}
          {showPaid && (
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Paid Amount (Rs.)</label>
              <input type="number" min="0"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={paidAmount}
                onChange={e => setPaid(e.target.value)}
              />
            </div>
          )}

          {/* Rejection reason */}
          {showReason && (
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Rejection Reason</label>
              <textarea rows={2}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={rejectionReason}
                onChange={e => setReason(e.target.value)}
              />
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="text-sm text-gray-600 mb-1 block">Notes</label>
            <textarea rows={2}
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <button onClick={onClose}
            className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={loading}
            className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition disabled:opacity-50">
            {loading ? 'Updating...' : 'Update Status'}
          </button>
        </div>
      </div>
    </div>
  );
}