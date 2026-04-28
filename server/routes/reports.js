const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const { protect, authorize } = require('../middleware/auth');

// ── helper: date range ──
const dateRange = (from, to) => {
  const q = {};
  if (from) q.$gte = new Date(from);
  if (to) { const e = new Date(to); e.setHours(23,59,59); q.$lte = e; }
  return Object.keys(q).length ? q : null;
};

// @GET /api/reports/summary?from=&to=
router.get('/summary', protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const createdAt = dateRange(from, to) || {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30))
    };

    const [salesData, topProducts, totalProducts,
           lowStock] = await Promise.all([
      Sale.aggregate([
        { $match: { createdAt, status: 'completed' } },
        { $group: {
          _id: null,
          totalRevenue:      { $sum: '$total' },
          totalCost:         { $sum: { $reduce: { input: '$items', initialValue: 0,
            in: { $add: ['$$value', { $multiply: ['$$this.costPrice', '$$this.quantity'] }] }
          }}},
          totalDiscount:     { $sum: '$discountAmount' },
          totalTransactions: { $sum: 1 },
          totalItems:        { $sum: { $size: '$items' } },
        }}
      ]),
      Sale.aggregate([
        { $match: { createdAt, status: 'completed' } },
        { $unwind: '$items' },
        { $group: { _id: '$items.product', name: { $first: '$items.name' },
            qty: { $sum: '$items.quantity' }, revenue: { $sum: '$items.total' } }},
        { $sort: { revenue: -1 } },
        { $limit: 5 }
      ]),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true,
        $expr: { $lte: ['$stock', '$reorderLevel'] } }),
    ]);

    const s = salesData[0] || {};
    res.json({
      totalRevenue:      s.totalRevenue      || 0,
      totalCost:         s.totalCost         || 0,
      grossProfit:       (s.totalRevenue||0) - (s.totalCost||0),
      totalDiscount:     s.totalDiscount     || 0,
      totalTransactions: s.totalTransactions || 0,
      totalItems:        s.totalItems        || 0,
      totalProducts,
      lowStock,
      topProducts,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/reports/sales-trend?from=&to=&group=day|week|month
router.get('/sales-trend', protect, async (req, res) => {
  try {
    const { from, to, group = 'day' } = req.query;
    const createdAt = dateRange(from, to) || {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30))
    };

    const groupId = {
      day:   { y: { $year:'$createdAt' }, m: { $month:'$createdAt' }, d: { $dayOfMonth:'$createdAt' } },
      week:  { y: { $year:'$createdAt' }, w: { $week:'$createdAt' } },
      month: { y: { $year:'$createdAt' }, m: { $month:'$createdAt' } },
    }[group];

    const data = await Sale.aggregate([
      { $match: { createdAt, status: 'completed' } },
      { $group: {
        _id: groupId,
        revenue:      { $sum: '$total' },
        transactions: { $sum: 1 },
        discount:     { $sum: '$discountAmount' },
      }},
      { $sort: { '_id.y': 1, '_id.m': 1, '_id.d': 1, '_id.w': 1 } }
    ]);

    const formatted = data.map(d => ({
      label: group === 'day'
        ? `${d._id.d}/${d._id.m}`
        : group === 'week'
        ? `W${d._id.w}`
        : `${d._id.m}/${d._id.y}`,
      revenue:      Math.round(d.revenue * 100) / 100,
      transactions: d.transactions,
      discount:     Math.round(d.discount * 100) / 100,
    }));

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/reports/category-sales?from=&to=
router.get('/category-sales', protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const createdAt = dateRange(from, to) || {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30))
    };

    const data = await Sale.aggregate([
      { $match: { createdAt, status: 'completed' } },
      { $unwind: '$items' },
      { $lookup: {
        from: 'products', localField: 'items.product',
        foreignField: '_id', as: 'product'
      }},
      { $unwind: '$product' },
      { $group: {
        _id: '$product.category',
        revenue: { $sum: '$items.total' },
        qty:     { $sum: '$items.quantity' },
      }},
      { $sort: { revenue: -1 } }
    ]);

    res.json(data.map(d => ({
      category: d._id || 'other',
      revenue:  Math.round(d.revenue * 100) / 100,
      qty:      d.qty,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/reports/payment-methods?from=&to=
router.get('/payment-methods', protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const createdAt = dateRange(from, to) || {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30))
    };

    const data = await Sale.aggregate([
      { $match: { createdAt, status: 'completed' } },
      { $group: {
        _id:   '$paymentMethod',
        total: { $sum: '$total' },
        count: { $sum: 1 },
      }},
      { $sort: { total: -1 } }
    ]);

    res.json(data.map(d => ({
      method: d._id,
      total:  Math.round(d.total * 100) / 100,
      count:  d.count,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/reports/top-products?from=&to=&limit=10
router.get('/top-products', protect, async (req, res) => {
  try {
    const { from, to, limit = 10 } = req.query;
    const createdAt = dateRange(from, to) || {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30))
    };

    const data = await Sale.aggregate([
      { $match: { createdAt, status: 'completed' } },
      { $unwind: '$items' },
      { $group: {
        _id:     '$items.product',
        name:    { $first: '$items.name' },
        qty:     { $sum: '$items.quantity' },
        revenue: { $sum: '$items.total' },
        cost:    { $sum: { $multiply: ['$items.costPrice','$items.quantity'] } },
      }},
      { $addFields: { profit: { $subtract: ['$revenue','$cost'] } } },
      { $sort: { revenue: -1 } },
      { $limit: Number(limit) }
    ]);

    res.json(data.map(d => ({
      name:    d.name,
      qty:     d.qty,
      revenue: Math.round(d.revenue * 100) / 100,
      cost:    Math.round(d.cost    * 100) / 100,
      profit:  Math.round(d.profit  * 100) / 100,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/reports/inventory-valuation
router.get('/inventory-valuation', protect, async (req, res) => {
  try {
    const data = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: {
        _id:          '$category',
        totalItems:   { $sum: 1 },
        totalStock:   { $sum: '$stock' },
        costValue:    { $sum: { $multiply: ['$stock','$costPrice'] } },
        retailValue:  { $sum: { $multiply: ['$stock','$salePrice'] } },
      }},
      { $sort: { retailValue: -1 } }
    ]);

    const totals = data.reduce((acc, d) => ({
      totalItems:  acc.totalItems  + d.totalItems,
      totalStock:  acc.totalStock  + d.totalStock,
      costValue:   acc.costValue   + d.costValue,
      retailValue: acc.retailValue + d.retailValue,
    }), { totalItems: 0, totalStock: 0, costValue: 0, retailValue: 0 });

    res.json({ categories: data, totals });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;