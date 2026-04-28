const express = require('express');
const router = express.Router();
const InsuranceClaim = require('../models/InsuranceClaim');
const Sale = require('../models/Sale');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/insurance — list all claims
router.get('/', protect, async (req, res) => {
  try {
    const { status, provider, from, to, search } = req.query;
    let query = {};

    if (status)   query.status = status;
    if (provider) query['provider.name'] = { $regex: provider, $options: 'i' };
    if (search) {
      query.$or = [
        { 'patient.name':        { $regex: search, $options: 'i' } },
        { 'patient.policyNumber':{ $regex: search, $options: 'i' } },
        { 'patient.memberId':    { $regex: search, $options: 'i' } },
      ];
    }
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59);
        query.createdAt.$lte = end;
      }
    }

    const claims = await InsuranceClaim.find(query)
      .populate('sale', 'invoiceNo total createdAt')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json(claims);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/insurance/summary
router.get('/summary', protect, async (req, res) => {
  try {
    const [pending, submitted, approved, rejected, paid, totalClaimed, totalApproved, totalPaid] =
      await Promise.all([
        InsuranceClaim.countDocuments({ status: 'pending' }),
        InsuranceClaim.countDocuments({ status: 'submitted' }),
        InsuranceClaim.countDocuments({ status: { $in: ['approved', 'partially_approved'] } }),
        InsuranceClaim.countDocuments({ status: 'rejected' }),
        InsuranceClaim.countDocuments({ status: 'paid' }),
        InsuranceClaim.aggregate([{ $group: { _id: null, total: { $sum: '$claimAmount' } } }]),
        InsuranceClaim.aggregate([{ $group: { _id: null, total: { $sum: '$approvedAmount' } } }]),
        InsuranceClaim.aggregate([{ $group: { _id: null, total: { $sum: '$paidAmount' } } }]),
      ]);

    res.json({
      pending, submitted, approved, rejected, paid,
      totalClaimed:  totalClaimed[0]?.total  || 0,
      totalApproved: totalApproved[0]?.total || 0,
      totalPaid:     totalPaid[0]?.total     || 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/insurance/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const claim = await InsuranceClaim.findById(req.params.id)
      .populate('sale')
      .populate('createdBy', 'name');
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    res.json(claim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/insurance — create claim
router.post('/', protect, async (req, res) => {
  try {
    const claim = await InsuranceClaim.create({
      ...req.body,
      createdBy: req.user._id
    });
    res.status(201).json(claim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/insurance/:id/status — update claim status
router.put('/:id/status', protect, authorize('admin', 'pharmacist'), async (req, res) => {
  try {
    const { status, approvedAmount, paidAmount, rejectionReason, notes } = req.body;
    const claim = await InsuranceClaim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    claim.status = status;
    if (notes)           claim.notes = notes;
    if (rejectionReason) claim.rejectionReason = rejectionReason;

    if (status === 'submitted')  claim.submittedAt = new Date();
    if (status === 'approved' || status === 'partially_approved') {
      claim.approvedAmount = approvedAmount || claim.claimAmount;
      claim.approvedAt = new Date();
    }
    if (status === 'paid') {
      claim.paidAmount = paidAmount || claim.approvedAmount;
      claim.paidAt = new Date();
    }

    await claim.save();
    res.json(claim);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @DELETE /api/insurance/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await InsuranceClaim.findByIdAndDelete(req.params.id);
    res.json({ message: 'Claim deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;