const express = require('express');
const router  = express.Router();
const db      = require('../database/db');
const { protect } = require('../middleware/auth');

const defaultFrom = () => {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split('T')[0];
};

router.get('/summary', protect, (req, res) => {
  try {
    const from = req.query.from || defaultFrom();
    const to   = req.query.to   || new Date().toISOString().split('T')[0];

    const sales = db.prepare(`
      SELECT
        SUM(total)           as totalRevenue,
        SUM(discount_amount) as totalDiscount,
        COUNT(*)             as totalTransactions
      FROM sales WHERE status = 'completed' AND payment_method != 'udhar'
      AND date(created_at) >= ? AND date(created_at) <= ?
    `).get(from, to);

    const costData = db.prepare(`
      SELECT SUM(si.cost_price * si.quantity) as totalCost
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      WHERE s.status = 'completed' AND s.payment_method != 'udhar'
      AND date(s.created_at) >= ? AND date(s.created_at) <= ?
    `).get(from, to);

    const itemsSold = db.prepare(`
      SELECT SUM(si.quantity) as totalItems
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      WHERE s.status = 'completed' AND s.payment_method != 'udhar'
      AND date(s.created_at) >= ? AND date(s.created_at) <= ?
    `).get(from, to);

    const topProducts = db.prepare(`
      SELECT si.name, si.product_id,
        SUM(si.quantity)                    as qty,
        SUM(si.total)                       as revenue,
        SUM(si.cost_price * si.quantity)    as cost
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      WHERE s.status = 'completed' AND s.payment_method != 'udhar'
      AND date(s.created_at) >= ? AND date(s.created_at) <= ?
      GROUP BY si.product_id
      ORDER BY revenue DESC LIMIT 5
    `).all(from, to);

    const totalRevenue = sales.totalRevenue || 0;
    const totalCost    = costData.totalCost || 0;

    res.json({
      totalRevenue,
      totalCost,
      grossProfit:       totalRevenue - totalCost,
      totalDiscount:     sales.totalDiscount     || 0,
      totalTransactions: sales.totalTransactions || 0,
      totalItems:        itemsSold.totalItems    || 0,
      totalProducts:     db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1").get().c,
      lowStock:          db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND stock <= reorder_level AND stock > 0").get().c,
      pendingClaims:     0,
      topProducts: topProducts.map(p => ({
        name:    p.name,
        qty:     p.qty,
        revenue: Math.round(p.revenue * 100) / 100,
        cost:    Math.round(p.cost    * 100) / 100,
        profit:  Math.round((p.revenue - p.cost) * 100) / 100,
      }))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/sales-trend', protect, (req, res) => {
  try {
    const from  = req.query.from  || defaultFrom();
    const to    = req.query.to    || new Date().toISOString().split('T')[0];
    const group = req.query.group || 'day';

    const groupExpr = {
      day:   "strftime('%d/%m', created_at)",
      week:  "strftime('W%W', created_at)",
      month: "strftime('%m/%Y', created_at)",
    }[group] || "strftime('%d/%m', created_at)";

    const data = db.prepare(`
      SELECT
        ${groupExpr}        as label,
        SUM(total)          as revenue,
        COUNT(*)            as transactions,
        SUM(discount_amount) as discount
      FROM sales
      WHERE status = 'completed' AND payment_method != 'udhar'
      AND date(created_at) >= ? AND date(created_at) <= ?
      GROUP BY ${groupExpr}
      ORDER BY created_at ASC
    `).all(from, to);

    res.json(data.map(d => ({
      label:        d.label,
      revenue:      Math.round((d.revenue   || 0) * 100) / 100,
      transactions: d.transactions,
      discount:     Math.round((d.discount  || 0) * 100) / 100,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/category-sales', protect, (req, res) => {
  try {
    const from = req.query.from || defaultFrom();
    const to   = req.query.to   || new Date().toISOString().split('T')[0];

    const data = db.prepare(`
      SELECT p.category,
        SUM(si.total)    as revenue,
        SUM(si.quantity) as qty
      FROM sale_items si
      JOIN sales   s ON si.sale_id    = s.id
      JOIN products p ON si.product_id = p.id
      WHERE s.status = 'completed' AND s.payment_method != 'udhar'
      AND date(s.created_at) >= ? AND date(s.created_at) <= ?
      GROUP BY p.category ORDER BY revenue DESC
    `).all(from, to);

    res.json(data.map(d => ({
      category: d.category || 'other',
      revenue:  Math.round(d.revenue * 100) / 100,
      qty:      d.qty,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/payment-methods', protect, (req, res) => {
  try {
    const from = req.query.from || defaultFrom();
    const to   = req.query.to   || new Date().toISOString().split('T')[0];

    const data = db.prepare(`
      SELECT payment_method as method,
        SUM(total) as total, COUNT(*) as count
      FROM sales WHERE status = 'completed' AND payment_method != 'udhar'
      AND date(created_at) >= ? AND date(created_at) <= ?
      GROUP BY payment_method ORDER BY total DESC
    `).all(from, to);

    res.json(data.map(d => ({
      method: d.method,
      total:  Math.round(d.total * 100) / 100,
      count:  d.count,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/top-products', protect, (req, res) => {
  try {
    const from  = req.query.from  || defaultFrom();
    const to    = req.query.to    || new Date().toISOString().split('T')[0];
    const limit = parseInt(req.query.limit) || 10;

    const data = db.prepare(`
      SELECT si.name,
        SUM(si.quantity)                 as qty,
        SUM(si.total)                    as revenue,
        SUM(si.cost_price * si.quantity) as cost
      FROM sale_items si JOIN sales s ON si.sale_id = s.id
      WHERE s.status = 'completed' AND s.payment_method != 'udhar'
      AND date(s.created_at) >= ? AND date(s.created_at) <= ?
      GROUP BY si.product_id
      ORDER BY revenue DESC LIMIT ?
    `).all(from, to, limit);

    res.json(data.map(d => ({
      name:    d.name,
      qty:     d.qty,
      revenue: Math.round(d.revenue * 100) / 100,
      cost:    Math.round(d.cost    * 100) / 100,
      profit:  Math.round((d.revenue - d.cost) * 100) / 100,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/inventory-valuation', protect, (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT category     as _id,
        COUNT(*)          as totalItems,
        SUM(stock)        as totalStock,
        SUM(stock * cost_price)  as costValue,
        SUM(stock * sale_price)  as retailValue
      FROM products WHERE is_active=1
      GROUP BY category ORDER BY retailValue DESC
    `).all();

    const totals = categories.reduce((acc, c) => ({
      totalItems:  acc.totalItems  + c.totalItems,
      totalStock:  acc.totalStock  + c.totalStock,
      costValue:   acc.costValue   + c.costValue,
      retailValue: acc.retailValue + c.retailValue,
    }), { totalItems: 0, totalStock: 0, costValue: 0, retailValue: 0 });

    res.json({ categories, totals });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;