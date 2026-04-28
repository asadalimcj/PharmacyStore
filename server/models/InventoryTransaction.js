const mongoose = require('mongoose');

const inventoryTransactionSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  type: {
    type: String,
    enum: ['purchase', 'sale', 'return', 'adjustment', 'expired'],
    required: true
  },
  quantity: { type: Number, required: true },
  previousStock: { type: Number },
  newStock: { type: Number },
  reference: { type: String },       // invoice no, PO number etc
  supplier: { type: String },
  note: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);