const express = require('express');
const router  = express.Router();
const db      = require('../database/db');
const { protect } = require('../middleware/auth');

// generate invoice number
const genInvoice = () => {
  const count = db.prepare('SELECT COUNT(*) as c FROM sales').get().c;
  const d     = new Date();
  const prefix = `INV${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}`;
  return `${prefix}-${String(count + 1).padStart(4,'0')}`;
};

const toSale = (sale) => {
  if (!sale) return null;
  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id);
  return {
    _id:              sale.id,
    invoiceNo:        sale.invoice_no,
    items:            items.map(i => ({
      product:   i.product_id,
      name:      i.name,
      barcode:   i.barcode,
      quantity:  i.quantity,
      costPrice: i.cost_price,
      salePrice: i.sale_price,
      discount:  i.discount,
      total:     i.total,
    })),
    subtotal:          sale.subtotal,
    discountAmount:    sale.discount_amount,
    tax:               sale.tax,
    total:             sale.total,
    amountPaid:        sale.amount_paid,
    change:            sale.change_amount,
    paymentMethod:     sale.payment_method,
    insuranceAmount:   sale.insurance_amount,
    insuranceProvider: sale.insurance_provider,
    patientName:       sale.patient_name,
    patientPhone:      sale.patient_phone,
    status:            sale.status,
    cashier:           { _id: sale.cashier_id, name: sale.cashier_name || 'N/A' },
    createdAt:         sale.created_at,
  };
};

// @POST /api/sales
router.post('/', protect, (req, res) => {
  try {
    const {
      items, subtotal, discountAmount, tax, total,
      amountPaid, change, paymentMethod, insuranceAmount,
      insuranceProvider, patientName, patientPhone
    } = req.body;

    if (!items || items.length === 0)
      return res.status(400).json({ message: 'No items in sale' });

    // Use transaction for atomicity
    const createSale = db.transaction(() => {
      // Validate stock
      for (const item of items) {
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product);
        if (!product) throw new Error(`Product not found: ${item.name}`);
        if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);
      }

      // Create sale
      const invoiceNo = genInvoice();
      const saleResult = db.prepare(`
        INSERT INTO sales
          (invoice_no, subtotal, discount_amount, tax, total,
           amount_paid, change_amount, payment_method, insurance_amount,
           insurance_provider, patient_name, patient_phone, cashier_id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        invoiceNo, subtotal, discountAmount || 0, tax || 0, total,
        amountPaid, change || 0, paymentMethod || 'cash',
        insuranceAmount || 0, insuranceProvider || null,
        patientName || null, patientPhone || null, req.user.id
      );

      const saleId = saleResult.lastInsertRowid;

      // Insert items + deduct stock
      for (const item of items) {
        db.prepare(`
          INSERT INTO sale_items
            (sale_id, product_id, name, barcode, quantity, cost_price, sale_price, discount, total)
          VALUES (?,?,?,?,?,?,?,?,?)
        `).run(
          saleId, item.product, item.name, item.barcode || null,
          item.quantity, item.costPrice || 0, item.salePrice,
          item.discount || 0, item.total
        );

        const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.product);
        const newStock = product.stock - item.quantity;

        db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?")
          .run(newStock, item.product);

        db.prepare(`
          INSERT INTO inventory_transactions
            (product_id, type, quantity, previous_stock, new_stock, created_by)
          VALUES (?, 'sale', ?, ?, ?, ?)
        `).run(item.product, -item.quantity, product.stock, newStock, req.user.id);
      }

      return saleId;
    });

    const saleId = createSale();
    const sale   = db.prepare(`
      SELECT s.*, u.name as cashier_name
      FROM sales s LEFT JOIN users u ON s.cashier_id = u.id
      WHERE s.id = ?
    `).get(saleId);

    res.status(201).json(toSale(sale));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/sales
router.get('/', protect, (req, res) => {
  try {
    const { from, to } = req.query;
    let query  = `SELECT s.*, u.name as cashier_name FROM sales s
                  LEFT JOIN users u ON s.cashier_id = u.id WHERE 1=1`;
    const params = [];

    if (from) { query += ' AND date(s.created_at) >= ?'; params.push(from); }
    if (to)   { query += ' AND date(s.created_at) <= ?'; params.push(to);   }
    query += ' ORDER BY s.created_at DESC LIMIT 100';

    const sales = db.prepare(query).all(...params);
    res.json(sales.map(toSale));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/sales/:id
router.get('/:id', protect, (req, res) => {
  try {
    const sale = db.prepare(`
      SELECT s.*, u.name as cashier_name FROM sales s
      LEFT JOIN users u ON s.cashier_id = u.id WHERE s.id = ?
    `).get(req.params.id);
    if (!sale) return res.status(404).json({ message: 'Sale not found' });
    res.json(toSale(sale));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;