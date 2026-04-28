const mongoose = require('mongoose');

const insuranceClaimSchema = new mongoose.Schema({
  sale: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', required: true },
  patient: {
    name: { type: String, required: true },
    phone: String,
    policyNumber: String,
    memberId: String
  },
  provider: {
    name: { type: String, required: true },
    contactNumber: String,
    email: String
  },
  claimAmount:    { type: Number, required: true },
  approvedAmount: { type: Number, default: 0 },
  paidAmount:     { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'submitted', 'approved', 'partially_approved', 'rejected', 'paid'],
    default: 'pending'
  },
  submittedAt:  Date,
  approvedAt:   Date,
  paidAt:       Date,
  rejectionReason: String,
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('InsuranceClaim', insuranceClaimSchema);