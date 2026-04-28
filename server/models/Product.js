const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  genericName: { type: String, trim: true },
  barcode: { type: String, unique: true, sparse: true },
  category: {
    type: String,
    enum: ['tablet', 'capsule', 'syrup', 'injection', 'cream', 'drops', 'inhaler', 'other'],
    default: 'other'
  },
  manufacturer: { type: String, trim: true },
  description: { type: String },

  // Pricing
  costPrice: { type: Number, required: true, min: 0 },
  salePrice: { type: Number, required: true, min: 0 },

  // Stock
  stock: { type: Number, default: 0, min: 0 },
  reorderLevel: { type: Number, default: 10 },
  unit: { type: String, default: 'pcs' },

  // Expiry
  expiryDate: { type: Date },
  batchNumber: { type: String },

  // Prescription
  requiresPrescription: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Virtual: low stock check
productSchema.virtual('isLowStock').get(function () {
  return this.stock <= this.reorderLevel;
});

// Virtual: expiry status
productSchema.virtual('expiryStatus').get(function () {
  if (!this.expiryDate) return 'none';
  const days = Math.ceil((new Date(this.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'expired';
  if (days <= 30) return 'critical';
  if (days <= 90) return 'warning';
  return 'ok';
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);