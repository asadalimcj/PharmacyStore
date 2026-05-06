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

    const r = {
      totalProducts: db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1").get().c,
      lowStock:      db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND stock <= reorder_level").get().c,
      outOfStock:    db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND stock=0").get().c,
      expiredCount:  db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND expiry_date IS NOT NULL AND expiry_date < ?").get(today).c,
      critical30:    db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND expiry_date IS NOT NULL AND expiry_date >= ? AND expiry_date <= ?").get(today, d30.toISOString().split('T')[0]).c,
      warning60:     db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND expiry_date IS NOT NULL AND expiry_date > ? AND expiry_date <= ?").get(d30.toISOString().split('T')[0], d60.toISOString().split('T')[0]).c,
      warning90:     db.prepare("SELECT COUNT(*) c FROM products WHERE is_active=1 AND expiry_date IS NOT NULL AND expiry_date > ? AND expiry_date <= ?").get(d60.toISOString().split('T')[0], d90.toISOString().split('T')[0]).c,
    };
    res.json(r);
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