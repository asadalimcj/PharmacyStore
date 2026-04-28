const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/products — get all products
router.get('/', protect, async (req, res) => {
  try {
    const { search, category, lowStock, expiring } = req.query;
    let query = { isActive: true };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) query.category = category;
    if (lowStock === 'true') query.$expr = { $lte: ['$stock', '$reorderLevel'] };
    if (expiring === 'true') {
      const ninetyDays = new Date();
      ninetyDays.setDate(ninetyDays.getDate() + 90);
      query.expiryDate = { $lte: ninetyDays, $gte: new Date() };
    }

    const products = await Product.find(query).sort({ name: 1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/products/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/products — admin/pharmacist only
router.post('/', protect, authorize('admin', 'pharmacist'), async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/products/:id
router.put('/:id', protect, authorize('admin', 'pharmacist'), async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @DELETE /api/products/:id — soft delete
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await Product.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/products/:id/stock — add stock (purchase)
router.post('/:id/stock', protect, authorize('admin', 'pharmacist'), async (req, res) => {
  try {
    const { quantity, supplier, reference, note } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const previousStock = product.stock;
    product.stock += Number(quantity);
    await product.save();

    await InventoryTransaction.create({
      product: product._id,
      type: 'purchase',
      quantity,
      previousStock,
      newStock: product.stock,
      supplier,
      reference,
      note,
      createdBy: req.user._id
    });

    res.json({ message: 'Stock updated', stock: product.stock });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/products/:id/transactions
router.get('/:id/transactions', protect, async (req, res) => {
  try {
    const transactions = await InventoryTransaction.find({ product: req.params.id })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;