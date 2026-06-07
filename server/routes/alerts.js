const express = require('express');
const router  = express.Router();
const db      = require('../database/db');
const { protect } = require('../middleware/auth');

router.get('/summary', protect, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const d30   = new Date(); d30.setDate(d30.getDate() + 30);
    const d60   = new Date(); d60.setDate(d60.getDate() + 60);
    const d90   = new Date(); d90.setDate(d90.getDate() + 90);

    const d30Str = d30.toISOString().split('T')[0];
    const d60Str = d60.toISOString().split('T')[0];
    const d90Str = d90.toISOString().split('T')[0];

    const row = db.prepare(`
      SELECT 
        COUNT(*) as totalProducts,
        SUM(CASE WHEN stock <= reorder_level THEN 1 ELSE 0 END) as lowStock,
        SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) as outOfStock,
        SUM(CASE WHEN expiry_date IS NOT NULL AND expiry_date < ? THEN 1 ELSE 0 END) as expiredCount,
        SUM(CASE WHEN expiry_date IS NOT NULL AND expiry_date >= ? AND expiry_date <= ? THEN 1 ELSE 0 END) as critical30,
        SUM(CASE WHEN expiry_date IS NOT NULL AND expiry_date > ? AND expiry_date <= ? THEN 1 ELSE 0 END) as warning60,
        SUM(CASE WHEN expiry_date IS NOT NULL AND expiry_date > ? AND expiry_date <= ? THEN 1 ELSE 0 END) as warning90
      FROM products WHERE is_active=1
    `).get(today, today, d30Str, d30Str, d60Str, d60Str, d90Str);

    res.json({
      totalProducts: row.totalProducts || 0,
      lowStock:      row.lowStock || 0,
      outOfStock:    row.outOfStock || 0,
      expiredCount:  row.expiredCount || 0,
      critical30:    row.critical30 || 0,
      warning60:     row.warning60 || 0,
      warning90:     row.warning90 || 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/low-stock', protect, (req, res) => {
  try {
    const products = db.prepare(
      "SELECT * FROM products WHERE is_active=1 AND stock <= reorder_level ORDER BY stock ASC"
    ).all();
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/out-of-stock', protect, (req, res) => {
  try {
    const products = db.prepare(
      "SELECT * FROM products WHERE is_active=1 AND stock=0 ORDER BY name ASC"
    ).all();
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/expiring', protect, (req, res) => {
  try {
    const days   = parseInt(req.query.days) || 90;
    const today  = new Date().toISOString().split('T')[0];
    const future = new Date();
    future.setDate(future.getDate() + days);

    const products = db.prepare(`
      SELECT * FROM products
      WHERE is_active=1 AND expiry_date IS NOT NULL AND expiry_date <= ?
      ORDER BY expiry_date ASC
    `).all(future.toISOString().split('T')[0]);

    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;