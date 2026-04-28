const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const InventoryTransaction = require('../models/InventoryTransaction');
const { protect } = require('../middleware/auth');

// @POST /api/sales — create new sale
router.post('/', protect, async (req, res) => {
  try {
    const { items, subtotal, discountAmount, tax, total,
            amountPaid, change, paymentMethod, patientName, patientPhone, prescription, note } = req.body;

    if (!items || items.length === 0)
      return res.status(400).json({ message: 'No items in sale' });

    // Validate and deduct stock for each item
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) return res.status(404).json({ message: `Product not found: ${item.name}` });
      if (product.stock < item.quantity)
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });

      product.stock -= item.quantity;
      await product.save();

      await InventoryTransaction.create({
        product: product._id,
        type: 'sale',
        quantity: -item.quantity,
        previousStock: product.stock + item.quantity,
        newStock: product.stock,
        createdBy: req.user._id
      });
    }

    const sale = await Sale.create({
      items, subtotal, discountAmount, tax, total,
      amountPaid, change, paymentMethod, patientName, patientPhone,
      prescription, note, cashier: req.user._id
    });

    await sale.populate('cashier', 'name');
    res.status(201).json(sale);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/sales — list sales
router.get('/', protect, async (req, res) => {
  try {
    const { from, to, cashier } = req.query;
    let query = {};
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59);
        query.createdAt.$lte = end;
      }
    }
    if (cashier) query.cashier = cashier;

    const sales = await Sale.find(query)
      .populate('cashier', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(sales);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/sales/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id).populate('cashier', 'name');
    if (!sale) return res.status(404).json({ message: 'Sale not found' });
    res.json(sale);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;