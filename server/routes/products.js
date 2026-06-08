const express = require('express');
const router  = express.Router();
const db      = require('../database/db');
const { protect, authorize } = require('../middleware/auth');
const multer  = require('multer');
const xlsx    = require('xlsx');

const upload = multer({ storage: multer.memoryStorage() });

const toProduct = (p) => p ? ({
  _id:                  p.id,
  name:                 p.name,
  genericName:          p.generic_name,
  barcode:              p.barcode,
  category:             p.category,
  manufacturer:         p.manufacturer,
  description:          p.description,
  costPrice:            p.cost_price,
  salePrice:            p.sale_price,
  stock:                p.stock,
  reorderLevel:         p.reorder_level,
  unit:                 p.unit,
  expiryDate:           p.expiry_date,
  batchNumber:          p.batch_number,
  requiresPrescription: p.requires_prescription === 1,
  isActive:             p.is_active === 1,
  createdAt:            p.created_at,
  isLowStock:           p.stock <= p.reorder_level && p.stock > 0,
  expiryStatus: (() => {
    if (!p.expiry_date) return 'none';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(p.expiry_date);
    exp.setHours(0, 0, 0, 0);
    const days = Math.round((exp - today) / 86400000);
    if (days < 0)   return 'expired';
    if (days <= 30) return 'critical';
    if (days <= 90) return 'warning';
    return 'ok';
  })()
}) : null;

// @GET /api/products
router.get('/', protect, (req, res) => {
  try {
    const { search, category, lowStock, expiring } = req.query;
    let query  = 'SELECT * FROM products WHERE is_active = 1';
    const params = [];

    if (search) {
      query += ` AND (name LIKE ? OR generic_name LIKE ? OR barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) { query += ' AND category = ?'; params.push(category); }
    if (lowStock === 'true') query += ' AND stock <= reorder_level';
    if (expiring === 'true') {
      const d90 = new Date();
      d90.setDate(d90.getDate() + 90);
      query += ` AND expiry_date IS NOT NULL AND expiry_date <= ? AND expiry_date >= date('now')`;
      params.push(d90.toISOString().split('T')[0]);
    }
    query += ' ORDER BY name ASC';

    const products = db.prepare(query).all(...params);
    res.json(products.map(toProduct));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/products/barcode/:barcode
router.get('/barcode/:barcode', protect, (req, res) => {
  try {
    const product = db.prepare(
      'SELECT * FROM products WHERE barcode = ? AND is_active = 1'
    ).get(req.params.barcode);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(toProduct(product));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/products/:id
router.get('/:id', protect, (req, res) => {
  try {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(toProduct(product));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/products/import
router.post('/import', protect, authorize('admin', 'pharmacist'), upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No Excel file uploaded' });

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (rows.length === 0) return res.status(400).json({ message: 'The Excel sheet is empty' });

    let imported = 0;
    const errors = [];

    // Prepare statements outside the loop for massive performance gains
    const checkProductStmt = db.prepare(`
      SELECT id FROM products 
      WHERE LOWER(name) = LOWER(?) 
      AND (LOWER(manufacturer) = LOWER(?) OR (manufacturer IS NULL AND ? IS NULL))
      AND is_active = 1
    `);
    
    const checkBarcodeStmt = db.prepare('SELECT id FROM products WHERE barcode = ?');
    
    const insertProductStmt = db.prepare(`
      INSERT INTO products
        (name, generic_name, barcode, category, manufacturer, description,
         cost_price, sale_price, stock, reorder_level, unit,
         expiry_date, batch_number, requires_prescription)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `);

    const importProducts = db.transaction(() => {
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const name = row.Name || row.name;
        const manufacturer = row.Manufacturer || row.manufacturer || null;
        const barcode = row.Barcode || row.barcode ? String(row.Barcode || row.barcode) : null;

        if (!name) {
          errors.push(`Row ${i + 2}: Missing Product Name`);
          continue;
        }

        // Check if product exists for this manufacturer
        const existingProduct = checkProductStmt.get(name, manufacturer, manufacturer);

        if (existingProduct) {
          errors.push(`Row ${i + 2}: '${name}' already exists for this manufacturer`);
          continue;
        }

        if (barcode) {
          const existingBarcode = checkBarcodeStmt.get(barcode);
          if (existingBarcode) {
            errors.push(`Row ${i + 2}: Barcode '${barcode}' is already in use`);
            continue;
          }
        }

        insertProductStmt.run(
          name, row.GenericName || row.generic_name || null, barcode,
          row.Category || row.category || 'other', manufacturer, row.Description || row.description || null,
          Math.max(0, Number(row.CostPrice || row.cost_price) || 0), Math.max(0, Number(row.SalePrice || row.sale_price) || 0),
          Math.max(0, Number(row.Stock || row.stock) || 0), Math.max(0, Number(row.ReorderLevel || row.reorder_level) || 10),
          row.Unit || row.unit || 'pcs', row.ExpiryDate || row.expiry_date || null, row.BatchNumber || row.batch_number || null,
          (row.RequiresPrescription || row.requires_prescription) ? 1 : 0
        );
        imported++;
      }
    });

    importProducts();
    res.json({ message: `Successfully imported ${imported} products`, errors });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/products
router.post('/', protect, authorize('admin', 'pharmacist'), (req, res) => {
  try {
    const {
      name, genericName, barcode, category, manufacturer,
      description, costPrice, salePrice, stock, reorderLevel,
      unit, expiryDate, batchNumber, requiresPrescription
    } = req.body;

    const mfg = manufacturer || null;
    const existingProduct = db.prepare(`
      SELECT id FROM products 
      WHERE LOWER(name) = LOWER(?) 
      AND (LOWER(manufacturer) = LOWER(?) OR (manufacturer IS NULL AND ? IS NULL))
      AND is_active = 1
    `).get(name, mfg, mfg);

    if (existingProduct) {
      return res.status(400).json({ message: 'Product name already exists for this manufacturer' });
    }

    const result = db.prepare(`
      INSERT INTO products
        (name, generic_name, barcode, category, manufacturer, description,
         cost_price, sale_price, stock, reorder_level, unit,
         expiry_date, batch_number, requires_prescription)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      name, genericName || null, barcode || null,
      category || 'other', mfg, description || null,
      Math.max(0, Number(costPrice) || 0),
      Math.max(0, Number(salePrice) || 0),
      Math.max(0, Number(stock) || 0),
      Math.max(0, Number(reorderLevel) || 10),
      unit || 'pcs',
      expiryDate || null, batchNumber || null,
      requiresPrescription ? 1 : 0
    );

    const product = db.prepare('SELECT * FROM products WHERE id = ?')
      .get(result.lastInsertRowid);
    res.status(201).json(toProduct(product));
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ message: 'Barcode already exists' });
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/products/:id
router.put('/:id', protect, authorize('admin', 'pharmacist'), (req, res) => {
  try {
    const {
      name, genericName, barcode, category, manufacturer,
      description, costPrice, salePrice, stock, reorderLevel,
      unit, expiryDate, batchNumber, requiresPrescription
    } = req.body;

    const mfg = manufacturer || null;
    const existingProduct = db.prepare(`
      SELECT id FROM products 
      WHERE LOWER(name) = LOWER(?) 
      AND (LOWER(manufacturer) = LOWER(?) OR (manufacturer IS NULL AND ? IS NULL))
      AND is_active = 1
      AND id != ?
    `).get(name, mfg, mfg, req.params.id);

    if (existingProduct) {
      return res.status(400).json({ message: 'Product name already exists for this manufacturer' });
    }

    db.prepare(`
      UPDATE products SET
        name=?, generic_name=?, barcode=?, category=?, manufacturer=?,
        description=?, cost_price=?, sale_price=?, stock=?, reorder_level=?,
        unit=?, expiry_date=?, batch_number=?, requires_prescription=?,
        updated_at=datetime('now')
      WHERE id=?
    `).run(
      name, genericName || null, barcode || null,
      category || 'other', mfg, description || null,
      Math.max(0, Number(costPrice) || 0),
      Math.max(0, Number(salePrice) || 0),
      Math.max(0, Number(stock) || 0),
      Math.max(0, Number(reorderLevel) || 10),
      unit || 'pcs',
      expiryDate || null, batchNumber || null,
      requiresPrescription ? 1 : 0,
      req.params.id
    );

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    res.json(toProduct(product));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @DELETE /api/products/:id
router.delete('/:id', protect, authorize('admin'), (req, res) => {
  try {
    db.prepare(`
      UPDATE products 
      SET is_active = 0, 
          barcode = CASE WHEN barcode IS NULL THEN NULL ELSE barcode || '-del-' || id END,
          updated_at = datetime('now') 
      WHERE id = ?
    `).run(req.params.id);
    res.json({ message: 'Product deactivated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @POST /api/products/:id/stock
router.post('/:id/stock', protect, authorize('admin', 'pharmacist'), (req, res) => {
  try {
    const { quantity, supplier, reference, note } = req.body;
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const prevStock = product.stock;
    const newStock  = prevStock + Number(quantity);

    db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?")
      .run(newStock, req.params.id);

    db.prepare(`
      INSERT INTO inventory_transactions
        (product_id, type, quantity, previous_stock, new_stock, supplier, reference, note, created_by)
      VALUES (?, 'purchase', ?, ?, ?, ?, ?, ?, ?)
    `).run(req.params.id, quantity, prevStock, newStock, supplier || null, reference || null, note || null, req.user.id);

    res.json({ message: 'Stock updated', stock: newStock });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @GET /api/products/:id/transactions
router.get('/:id/transactions', protect, (req, res) => {
  try {
    const txns = db.prepare(`
      SELECT it.*, u.name as cashier_name
      FROM inventory_transactions it
      LEFT JOIN users u ON it.created_by = u.id
      WHERE it.product_id = ?
      ORDER BY it.created_at DESC LIMIT 50
    `).all(req.params.id);
    res.json(txns);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;