const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  quantity: { type: Number, required: true },
  costPrice: Number,
  salePrice: Number,
  discount: { type: Number, default: 0 },
  total: Number
});

const saleSchema = new mongoose.Schema({
  invoiceNo: { type: String, unique: true },
  items: [saleItemSchema],
  subtotal: Number,
  discountAmount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: Number,
  amountPaid: Number,
  change: Number,
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'insurance', 'mixed'],
    default: 'cash'
  },
  insuranceAmount: { type: Number, default: 0 },
  insuranceProvider: String,
  patientName: String,
  patientPhone: String,
  prescription: String,
  note: String,
  cashier: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['completed', 'refunded'], default: 'completed' }
}, { timestamps: true });

// Auto-generate invoice number before save
saleSchema.pre('save', async function (next) {
  if (!this.invoiceNo) {
    const count = await mongoose.model('Sale').countDocuments();
    const date = new Date();
    const prefix = `INV${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}`;
    this.invoiceNo = `${prefix}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Sale', saleSchema);