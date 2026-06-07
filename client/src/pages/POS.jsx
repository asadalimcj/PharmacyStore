import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';
import { generateReceiptPDF } from '../utils/generateReceipt';
import ReturnModal from '../components/ReturnModal';

const PHARMACY = {
  name:    'PharmaPOS Pharmacy',
  address: '123 Main Street, Lahore, Pakistan',
  phone:   '+92-300-0000000',
  email:   'pharmacy@email.com'
};

const getPrinterConfig = () => {
  try { return JSON.parse(localStorage.getItem('printerConfig') || '{}'); }
  catch { return {}; }
};

export default function POS() {
  const [cart, setCart]                       = useState([]);
  const [search, setSearch]                   = useState('');
  const [results, setResults]                 = useState([]);
  const [searching, setSearching]             = useState(false);
  const [discount, setDiscount]               = useState(0);
  const [paymentMethod, setPaymentMethod]     = useState('cash');
  const [amountPaid, setAmountPaid]           = useState('');
  const [insuranceAmount, setInsuranceAmount] = useState(0);
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [patientName, setPatientName]         = useState('');
  const [patientPhone, setPatientPhone]       = useState('');
  const [loading, setLoading]                 = useState(false);
  const [lastSale, setLastSale]               = useState(null);
  const [showSuccess, setShowSuccess]         = useState(false);
  const [thermalPrinting, setThermalPrinting] = useState(false);
  const [returnInvoiceNo, setReturnInvoiceNo] = useState('');
  const [showReturnPrompt, setShowReturnPrompt] = useState(false);
  const [saleForReturn, setSaleForReturn] = useState(null);
  const barcodeRef   = useRef(null);
  const searchTimeout = useRef(null);
  const dropdownRef  = useRef(null);

  // ── Auto-focus barcode input on mount ──
  useEffect(() => {
    barcodeRef.current?.focus();
  }, []);

  // ── Close dropdown on outside click ──
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setResults([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ── Debounced product search ──
  useEffect(() => {
    if (!search.trim()) { setResults([]); return; }
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get('/products', { params: { search } });
        setResults(data.filter(p => p.stock > 0));
      } catch {
        toast.error('Search failed');
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(searchTimeout.current);
  }, [search]);

  // ── Barcode scan on Enter ──
  const handleBarcodeKeyDown = async (e) => {
    if (e.key !== 'Enter' || !search.trim()) return;
    try {
      const { data } = await api.get(`/products/barcode/${search.trim()}`);
      if (data.stock <= 0) {
        toast.error(`${data.name} is out of stock`);
        setSearch('');
        return;
      }
      addToCart(data);
    } catch {
      // not a barcode match — let search results show
    }
  };

  // ── Add product to cart ──
  const addToCart = (product) => {
    setCart(prev => {
      const exists = prev.find(i => i.product === product._id);
      if (exists) {
        if (exists.quantity >= product.stock) {
          toast.error(`Max stock reached for ${product.name}`);
          return prev;
        }
        return prev.map(i =>
          i.product === product._id
            ? {
                ...i,
                quantity: i.quantity + 1,
                total: parseFloat(
                  ((i.quantity + 1) * i.salePrice * (1 - i.discount / 100)).toFixed(2)
                )
              }
            : i
        );
      }
      return [...prev, {
        product:             product._id,
        name:                product.name,
        barcode:             product.barcode,
        quantity:            1,
        costPrice:           product.costPrice,
        salePrice:           product.salePrice,
        maxStock:            product.stock,
        discount:            0,
        total:               product.salePrice,
        requiresPrescription: product.requiresPrescription,
      }];
    });
    setSearch('');
    setResults([]);
    barcodeRef.current?.focus();
  };

  // ── Cart operations ──
  const updateQty = (productId, qty) => {
    if (qty < 1) { removeFromCart(productId); return; }
    setCart(prev => prev.map(i =>
      i.product === productId
        ? {
            ...i,
            // Enforce max stock constraint even for direct input typing
            quantity: Math.min(qty, i.maxStock),
            total: parseFloat((Math.min(qty, i.maxStock) * i.salePrice * (1 - i.discount / 100)).toFixed(2))
          }
        : i
    ));
  };

  const updateItemDiscount = (productId, disc) => {
    const d = Math.min(100, Math.max(0, Number(disc)));
    setCart(prev => prev.map(i =>
      i.product === productId
        ? {
            ...i,
            discount: d,
            total: parseFloat((i.quantity * i.salePrice * (1 - d / 100)).toFixed(2))
          }
        : i
    ));
  };

  const removeFromCart = (productId) =>
    setCart(prev => prev.filter(i => i.product !== productId));

  const clearCart = () => {
    if (!window.confirm('Clear all items from cart?')) return;
    setCart([]);
    setDiscount(0);
    setAmountPaid('');
    setInsuranceAmount(0);
    setInsuranceProvider('');
    setPatientName('');
    setPatientPhone('');
    setPaymentMethod('cash');
    barcodeRef.current?.focus();
  };

  // ── Calculations ──
  const subtotal        = parseFloat(cart.reduce((s, i) => s + i.total, 0).toFixed(2));
  const discountAmount  = parseFloat(((subtotal * discount) / 100).toFixed(2));
  const afterDiscount   = subtotal - discountAmount;
  // Only apply insurance if the payment method involves insurance
  const insAmt          = (paymentMethod === 'insurance' || paymentMethod === 'mixed') ? parseFloat(Number(insuranceAmount || 0).toFixed(2)) : 0;
  const total           = parseFloat(Math.max(0, afterDiscount - insAmt).toFixed(2));
  const change          = parseFloat((Number(amountPaid || 0) - total).toFixed(2));
  const hasPrescription = cart.some(i => i.requiresPrescription);

  // ── Checkout ──
  const handleCheckout = async () => {
    if (cart.length === 0)
      return toast.error('Cart is empty');
    if (hasPrescription && !patientName)
      return toast.error('Patient name is required for prescription items');
    if (paymentMethod === 'cash' && Number(amountPaid) < total)
      return toast.error('Amount paid is less than total');
    if ((paymentMethod === 'insurance' || paymentMethod === 'mixed') && !insuranceProvider)
      return toast.error('Insurance provider name is required');

    setLoading(true);
    try {
      const { data } = await api.post('/sales', {
        items: cart,
        subtotal,
        discountAmount,
        tax:             0,
        total,
        amountPaid:      Number(amountPaid) || total,
        change:          Math.max(0, change),
        paymentMethod,
        insuranceAmount: insAmt,
        insuranceProvider,
        patientName,
        patientPhone,
      });

      setLastSale(data);
      setShowSuccess(true);
      setCart([]);
      setDiscount(0);
      setAmountPaid('');
      setInsuranceAmount(0);
      setInsuranceProvider('');
      setPatientName('');
      setPatientPhone('');
      setPaymentMethod('cash');
      toast.success(`Sale complete — ${data.invoiceNo}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  // ── Thermal print ──
  const handleThermalPrint = async () => {
    if (!lastSale) return;
    setThermalPrinting(true);
    try {
      await api.post('/printer/receipt', {
        sale:         lastSale,
        printerConfig: getPrinterConfig(),
        pharmacyInfo:  PHARMACY,
      });
      toast.success('Printed to thermal printer');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Thermal print failed');
    } finally {
      setThermalPrinting(false);
    }
  };

  // ── Find Sale for Return ──
  const fetchSaleForReturn = async (e) => {
    e.preventDefault();
    if (!returnInvoiceNo.trim()) return;
    try {
      const { data } = await api.get(`/sales/${returnInvoiceNo.trim()}`);
      if (data.status === 'refunded') {
        toast.error('This sale is already fully returned.');
        return;
      }
      setSaleForReturn(data);
      setShowReturnPrompt(false);
      setReturnInvoiceNo('');
    } catch (err) {
      toast.error('Invoice not found');
    }
  };

  // ── Keyboard shortcut: F2 = focus barcode input ──
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'F2') { e.preventDefault(); barcodeRef.current?.focus(); }
      if (e.key === 'F4') { e.preventDefault(); handleCheckout(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, patientName, amountPaid, paymentMethod]);

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden bg-gray-50">

      {/* ════════════════════════════════
          LEFT — Search + Cart
      ════════════════════════════════ */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Search bar */}
        <div className="bg-white border-b shadow-sm p-3" ref={dropdownRef}>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-gray-400 text-lg">🔍</span>
            <input
              ref={barcodeRef}
              type="text"
              placeholder="Scan barcode or type product name...  (F2 to focus)"
              className="w-full border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleBarcodeKeyDown}
              autoComplete="off"
            />
            {searching && (
              <span className="absolute right-3 top-3 text-gray-300 text-sm animate-spin">⟳</span>
            )}

            {/* Dropdown results */}
            {results.length > 0 && (
              <div className="absolute z-30 top-full left-0 right-0 mt-1 bg-white border rounded-xl shadow-xl max-h-72 overflow-y-auto">
                {results.map(p => (
                  <div
                    key={p._id}
                    onClick={() => addToCart(p)}
                    className="flex justify-between items-center px-4 py-3 hover:bg-teal-50 cursor-pointer border-b last:border-0 transition"
                  >
                    <div>
                      <div className="font-medium text-sm text-gray-800">
                        {p.name}
                        {p.requiresPrescription && (
                          <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">Rx</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {p.genericName && `${p.genericName} · `}{p.category}
                        {p.manufacturer && ` · ${p.manufacturer}`}
                        {p.barcode && ` · ${p.barcode}`}
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="text-sm font-bold text-teal-600">Rs.{p.salePrice}</div>
                      <div className={`text-xs ${p.stock <= p.reorderLevel ? 'text-red-500' : 'text-gray-400'}`}>
                        Stock: {p.stock}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart stats bar */}
          {cart.length > 0 && (
            <div className="flex gap-4 mt-2 text-xs text-gray-500 px-1">
              <span>{cart.length} product{cart.length !== 1 ? 's' : ''}</span>
              <span>{cart.reduce((s, i) => s + i.quantity, 0)} items</span>
              <span className="text-teal-600 font-semibold">Rs.{subtotal.toFixed(2)} subtotal</span>
              {hasPrescription && (
                <span className="text-purple-600 font-medium">⚠️ Contains Rx items</span>
              )}
            </div>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-300 select-none">
              <div className="text-7xl mb-4">🛒</div>
              <p className="text-xl text-gray-400 font-medium">Cart is empty</p>
              <p className="text-sm mt-2 text-gray-300">Scan a barcode or search above</p>
              <p className="text-xs mt-4 text-gray-200">Press F2 to focus search · F4 to checkout</p>
            </div>
          ) : (
            <>
              {/* Column headers */}
              <div className="grid grid-cols-12 gap-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider px-4 py-2">
                <div className="col-span-4 text-left">Product</div>
                <div className="col-span-2 text-center">Price</div>
                <div className="col-span-1 text-center">Stock</div>
                <div className="col-span-2 text-center">Quantity</div>
                <div className="col-span-1 text-center">Disc %</div>
                <div className="col-span-2 text-right pr-8">Total</div>
              </div>

              {cart.map((item, idx) => (
                <div
                  key={item.product}
                  className="bg-white rounded-xl px-4 py-3 shadow-sm border border-gray-100 grid grid-cols-12 gap-2 items-center group relative hover:border-teal-300 transition-colors"
                >
                  {/* Product name */}
                  <div className="col-span-4 flex flex-col pr-2">
                    <div className="font-bold text-gray-800 text-sm leading-tight truncate">
                      {item.name}
                      {item.requiresPrescription && (
                        <span className="ml-1 text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-md uppercase font-bold border border-purple-200">Rx</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-1 font-medium">
                      {item.barcode || `#${idx + 1}`}
                    </div>
                  </div>
                  {/* Unit price */}
                  <div className="col-span-2 text-center">
                    <span className="text-sm font-bold text-gray-600">Rs.{item.salePrice}</span>
                  </div>
                  {/* Stock */}
                  <div className="col-span-1 text-center">
                    <span className="text-sm font-medium text-gray-500">{item.maxStock}</span>
                  </div>

                  {/* Quantity controls */}
                  <div className="col-span-2 flex items-center justify-center gap-1">
                    <button
                      onClick={() => updateQty(item.product, item.quantity - 1)}
                      className="w-6 h-6 rounded-md bg-gray-100 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center text-gray-600 font-bold text-sm transition-colors"
                    >−</button>
                    <input
                      type="number"
                      min="1"
                      max={item.maxStock}
                      value={item.quantity}
                      onChange={e => updateQty(item.product, parseInt(e.target.value) || 1)}
                      className="w-10 text-center border border-gray-200 rounded-md py-1 text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-gray-50"
                    />
                    <button
                      onClick={() => updateQty(item.product, item.quantity + 1)}
                      disabled={item.quantity >= item.maxStock}
                      className="w-6 h-6 rounded-md bg-gray-100 hover:bg-teal-100 hover:text-teal-600 flex items-center justify-center text-gray-600 font-bold text-sm transition-colors disabled:opacity-40"
                    >+</button>
                  </div>

                  {/* Item discount */}
                  <div className="col-span-1 flex items-center justify-center gap-0.5">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={item.discount}
                      onChange={e => updateItemDiscount(item.product, e.target.value)}
                      className="w-9 text-center border border-gray-200 rounded-md py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-gray-50"
                    />
                    <span className="text-[10px] font-bold text-gray-400">%</span>
                  </div>

                  {/* Row total + remove */}
                  <div className="col-span-2 flex items-center justify-end pr-8">
                    <span className="text-sm font-bold text-gray-900 whitespace-nowrap">
                      {item.discount > 0 ? (
                        <span className="text-teal-600">Rs.{item.total.toFixed(2)}</span>
                      ) : (
                        `Rs.${item.total.toFixed(2)}`
                      )}
                    </span>
                  </div>

                  {/* Remove button — appears on hover */}
                  <button
                    onClick={() => removeFromCart(item.product)}
                    className="absolute right-3 opacity-0 group-hover:opacity-100 text-rose-400 hover:text-white hover:bg-rose-500 bg-rose-50 text-xs transition-all rounded-lg w-7 h-7 flex items-center justify-center shadow-sm"
                  >✕</button>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      {/* ════════════════════════════════
          RIGHT — Billing Panel
      ════════════════════════════════ */}
      <div className="w-80 bg-white border-l flex flex-col shadow-lg">

        {/* Panel header */}
        <div className="bg-teal-600 text-white px-5 py-4">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-lg">Billing</h2>
            <div className="flex gap-3 items-center">
              <button 
                onClick={() => setShowReturnPrompt(true)}
                className="text-xs bg-teal-700 hover:bg-teal-800 text-white px-3 py-1.5 rounded-lg font-medium transition shadow-sm"
              >
                Refund Sale
              </button>
              <span className="text-xs bg-teal-500 px-2 py-1 rounded-full font-medium">
                {cart.length} item{cart.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable billing fields */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {/* Patient info */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Patient Info {hasPrescription && <span className="text-red-500">* Required for Rx</span>}
            </p>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder={hasPrescription ? 'Patient name *' : 'Patient name (optional)'}
              value={patientName}
              onChange={e => setPatientName(e.target.value)}
            />
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="Phone (optional)"
              value={patientPhone}
              onChange={e => setPatientPhone(e.target.value)}
            />
          </div>

          {/* Overall discount */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">
              Overall Discount
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="50"
                value={discount}
                onChange={e => setDiscount(Number(e.target.value))}
                className="flex-1 accent-teal-600"
              />
              <span className="text-sm font-semibold text-gray-700 w-10 text-right">{discount}%</span>
            </div>
            {discount > 0 && (
              <p className="text-xs text-orange-500 mt-0.5">
                -Rs.{discountAmount.toFixed(2)} off
              </p>
            )}
          </div>

          {/* Payment method */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['cash'].map(m => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2 rounded-xl text-sm capitalize font-medium transition border ${
                    paymentMethod === m
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'border-gray-200 text-gray-600 hover:border-teal-300 hover:bg-teal-50'
                  }`}
                >
                  {m === 'cash' && '💵 '}
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Insurance fields */}
          {/* {(paymentMethod === 'insurance' || paymentMethod === 'mixed') && (
            <div className="space-y-2 bg-blue-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-blue-700">Insurance Details</p>
              <input
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Provider name *"
                value={insuranceProvider}
                onChange={e => setInsuranceProvider(e.target.value)}
              />
              <input
                type="number"
                min="0"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Coverage amount (Rs.)"
                value={insuranceAmount || ''}
                onChange={e => setInsuranceAmount(e.target.value)}
              />
            </div>
          )} */}

          {/* Amount paid */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">
              Amount Paid (Rs.)
            </label>
            <input
              type="number"
              min="0"
              className="w-full border-2 rounded-xl px-3 py-2.5 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              placeholder={`Min: ${total.toFixed(2)}`}
              value={amountPaid}
              onChange={e => setAmountPaid(e.target.value)}
            />
          </div>

          {/* Totals summary */}
          <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>Rs.{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-orange-500">
                <span>Discount ({discount}%)</span>
                <span>-Rs.{discountAmount.toFixed(2)}</span>
              </div>
            )}
            {insAmt > 0 && (
              <div className="flex justify-between text-sm text-blue-600">
                <span>Insurance ({insuranceProvider || 'N/A'})</span>
                <span>-Rs.{insAmt.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-gray-900 text-lg border-t border-gray-200 pt-2 mt-1">
              <span>Total</span>
              <span className="text-teal-600">Rs.{total.toFixed(2)}</span>
            </div>
            {Number(amountPaid) > 0 && (
              <div className={`flex justify-between text-sm font-semibold ${
                change >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                <span>{change >= 0 ? 'Change' : 'Balance Due'}</span>
                <span>Rs.{Math.abs(change).toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Checkout + Clear buttons */}
        <div className="p-4 border-t space-y-2">
          <button
            onClick={handleCheckout}
            disabled={loading || cart.length === 0}
            className="w-full bg-teal-600 text-white py-3.5 rounded-xl font-bold text-base hover:bg-teal-700 active:scale-95 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            {loading
              ? '⏳ Processing...'
              : `✅ Checkout — Rs.${total.toFixed(2)}`
            }
          </button>
          <button
            onClick={clearCart}
            disabled={cart.length === 0}
            className="w-full border border-red-200 text-red-500 py-2 rounded-xl text-sm hover:bg-red-50 transition disabled:opacity-30"
          >
            🗑️ Clear Cart
          </button>
          <p className="text-center text-xs text-gray-300">F4 = Quick checkout</p>
        </div>
      </div>

      {/* ════════════════════════════════
          SUCCESS MODAL
      ════════════════════════════════ */}
      {showSuccess && lastSale && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-2xl">

            {/* Success icon */}
            <div className="text-center mb-4">
              <div className="text-6xl mb-2">✅</div>
              <h3 className="text-xl font-bold text-gray-800">Sale Complete!</h3>
              <p className="text-sm text-gray-400 mt-0.5">{lastSale.invoiceNo}</p>
            </div>

            {/* Sale summary */}
            <div className="bg-gray-50 rounded-xl p-4 mb-5 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total</span>
                <span className="font-bold text-teal-600 text-lg">
                  Rs.{lastSale.total?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Amount Paid</span>
                <span className="font-semibold">Rs.{lastSale.amountPaid?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Change</span>
                <span className="font-semibold text-green-600">
                  Rs.{lastSale.change?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Payment</span>
                <span className="capitalize font-medium">{lastSale.paymentMethod}</span>
              </div>
              {lastSale.patientName && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Patient</span>
                  <span className="font-medium">{lastSale.patientName}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Items</span>
                <span className="font-medium">{lastSale.items?.length} product(s)</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => generateReceiptPDF(lastSale, PHARMACY)}
                  className="bg-teal-600 text-white py-2.5 rounded-xl hover:bg-teal-700 transition font-medium text-sm"
                >
                  📄 PDF Receipt
                </button>
                <button
                  onClick={handleThermalPrint}
                  disabled={thermalPrinting}
                  className="bg-purple-600 text-white py-2.5 rounded-xl hover:bg-purple-700 transition font-medium text-sm disabled:opacity-50"
                >
                  {thermalPrinting ? '⏳ Printing...' : '🖨️ Thermal Print'}
                </button>
              </div>
              <button
                onClick={() => {
                  setShowSuccess(false);
                  setLastSale(null);
                  barcodeRef.current?.focus();
                }}
                className="w-full border-2 border-gray-200 text-gray-700 py-2.5 rounded-xl hover:bg-gray-50 transition font-semibold"
              >
                🛒 New Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════
          RETURN INVOICE PROMPT
      ════════════════════════════════ */}
      {showReturnPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <form onSubmit={fetchSaleForReturn} className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-bold text-gray-800 text-lg mb-4">Process a Refund</h3>
            <input
              autoFocus
              className="w-full border-2 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 mb-5"
              placeholder="Enter Invoice No (e.g. INV2026...)"
              value={returnInvoiceNo}
              onChange={e => setReturnInvoiceNo(e.target.value)}
            />
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setShowReturnPrompt(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition">Cancel</button>
              <button type="submit" disabled={!returnInvoiceNo.trim()} className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 disabled:opacity-50 transition shadow-sm">Find Sale</button>
            </div>
          </form>
        </div>
      )}

      {saleForReturn && (
        <ReturnModal
          sale={saleForReturn}
          onClose={() => setSaleForReturn(null)}
          onSuccess={(updatedSale) => {
            toast.success('Return processed successfully!');
            setSaleForReturn(null);
          }}
        />
      )}
    </div>
  );
}