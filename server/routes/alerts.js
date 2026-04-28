const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// @GET /api/alerts/summary — dashboard summary cards
router.get('/summary', protect, async (req, res) => {
  try {
    const today = new Date();
    const in30 = new Date(); in30.setDate(today.getDate() + 30);
    const in60 = new Date(); in60.setDate(today.getDate() + 60);
    const in90 = new Date(); in90.setDate(today.getDate() + 90);

    const [
      totalProducts,
      lowStock,
      outOfStock,
      expiredCount,
      critical30,
      warning60,
      warning90
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, $expr: { $lte: ['$stock', '$reorderLevel'] } }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      Product.countDocuments({ isActive: true, expiryDate: { $lt: today } }),
      Product.countDocuments({ isActive: true, expiryDate: { $gte: today, $lte: in30 } }),
      Product.countDocuments({ isActive: true, expiryDate: { $gt: in30, $lte: in60 } }),
      Product.countDocuments({ isActive: true, expiryDate: { $gt: in60, $lte: in90 } }),
    ]);

    res.json({
      totalProducts,
      lowStock,
      outOfStock,
      expiredCount,
      critical30,
      warning60,
      warning90
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/alerts/low-stock
router.get('/low-stock', protect, async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$reorderLevel'] }
    }).sort({ stock: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/alerts/out-of-stock
router.get('/out-of-stock', protect, async (req, res) => {
  try {
    const products = await Product.find({ isActive: true, stock: 0 }).sort({ name: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/alerts/expiring?days=90
router.get('/expiring', protect, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 90;
    const today = new Date();
    const future = new Date();
    future.setDate(today.getDate() + days);

    const products = await Product.find({
      isActive: true,
      expiryDate: { $lte: future }
    }).sort({ expiryDate: 1 });

    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;