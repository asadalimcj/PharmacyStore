import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { useReactToPrint } from 'react-to-print';
import api from '../api/axios';

export default function Barcodes() {
  const [products, setProducts]     = useState([]);
  const [selected, setSelected]     = useState([]);
  const [search, setSearch]         = useState('');
  const [copies, setCopies]         = useState(1);
  const [labelSize, setLabelSize]   = useState('medium');
  const [showPrice, setShowPrice]   = useState(true);
  const [showName, setShowName]     = useState(true);
  const [barcodeType, setBarcodeType] = useState('CODE128');
  const [loading, setLoading]       = useState(false);
  const printRef = useRef();

  const LABEL_SIZES = {
    small:  { w: 120, h: 60,  font: 9,  barcodeH: 30 },
    medium: { w: 160, h: 80,  font: 11, barcodeH: 40 },
    large:  { w: 220, h: 110, font: 13, barcodeH: 55 },
  };

  useEffect(() => {
    api.get('/products')
      .then(r => setProducts(r.data))
      .catch(() => toast.error('Failed to load products'));
  }, []);

  // generate barcode svg into canvas element
  const generateBarcode = (barcode, canvasId) => {
    try {
      if (barcodeType === 'QR') {
        const canvas = document.getElementById(canvasId);
        if (canvas) {
          QRCode.toCanvas(canvas, barcode, {
            width: LABEL_SIZES[labelSize].barcodeH * 1.2,
            margin: 1
          });
        }
      } else {
        JsBarcode(`#${canvasId}`, barcode, {
          format:      barcodeType,
          lineColor:   '#000',
          width:       1.5,
          height:      LABEL_SIZES[labelSize].barcodeH,
          displayValue: false,
          margin:      2,
        });
      }
    } catch (e) {
      console.error('Barcode error:', e);
    }
  };

  // regenerate all barcodes when settings change
  useEffect(() => {
    if (selected.length === 0) return;
    setTimeout(() => {
      selected.forEach(p => {
        if (!p.barcode) return;
        for (let c = 0; c < copies; c++) {
          generateBarcode(p.barcode, `bc-${p._id}-${c}`);
        }
      });
    }, 100);
  }, [selected, copies, labelSize, barcodeType, showPrice, showName]);

  const toggleProduct = (product) => {
    setSelected(prev =>
      prev.find(p => p._id === product._id)
        ? prev.filter(p => p._id !== product._id)
        : [...prev, product]
    );
  };

  const selectAll = () => {
    const filtered = products.filter(p =>
      p.barcode && p.name.toLowerCase().includes(search.toLowerCase())
    );
    setSelected(filtered);
  };

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: 'Barcodes — PharmaPOS',
    pageStyle: `
      @page { size: A4; margin: 10mm; }
      @media print {
        body { margin: 0; }
        .no-print { display: none !important; }
      }
    `,
  });

  // auto-assign barcode to product that has none
  const generateAndAssign = async (product) => {
    const barcode = `PH${Date.now().toString().slice(-8)}`;
    try {
      await api.put(`/products/${product._id}`, { ...product, barcode });
      toast.success(`Barcode assigned: ${barcode}`);
      setProducts(prev => prev.map(p =>
        p._id === product._id ? { ...p, barcode } : p
      ));
    } catch {
      toast.error('Failed to assign barcode');
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode && p.barcode.includes(search)) ||
    (p.genericName && p.genericName.toLowerCase().includes(search.toLowerCase()))
  );

  const size = LABEL_SIZES[labelSize];

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">

      {/* ── Left Panel: Product List ── */}
      <div className="w-80 border-r bg-white flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-800 mb-3">Select Products</h2>
          <input
            type="text"
            placeholder="Search products..."
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 mb-2"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="flex gap-2">
            <button onClick={selectAll}
              className="flex-1 text-xs bg-teal-50 text-teal-600 px-3 py-1.5 rounded-lg hover:bg-teal-100 transition">
              Select All
            </button>
            <button onClick={() => setSelected([])}
              className="flex-1 text-xs bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition">
              Clear
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filteredProducts.map(p => (
            <div key={p._id}
              onClick={() => p.barcode ? toggleProduct(p) : null}
              className={`flex items-center gap-3 p-3 rounded-xl mb-1 transition cursor-pointer
                ${selected.find(s => s._id === p._id)
                  ? 'bg-teal-50 border border-teal-200'
                  : 'hover:bg-gray-50 border border-transparent'
                }
                ${!p.barcode ? 'opacity-60' : ''}
              `}>
              <input
                type="checkbox"
                checked={!!selected.find(s => s._id === p._id)}
                onChange={() => p.barcode && toggleProduct(p)}
                disabled={!p.barcode}
                className="w-4 h-4 accent-teal-600"
              />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-gray-800 truncate">{p.name}</div>
                {p.barcode ? (
                  <div className="text-xs text-gray-400 font-mono">{p.barcode}</div>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); generateAndAssign(p); }}
                    className="text-xs text-teal-600 hover:underline"
                  >
                    + Generate barcode
                  </button>
                )}
              </div>
              <div className="text-xs text-gray-500">Rs.{p.salePrice}</div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t text-xs text-gray-400 text-center">
          {selected.length} selected · {products.filter(p => p.barcode).length} have barcodes
        </div>
      </div>

      {/* ── Middle: Settings ── */}
      <div className="w-56 border-r bg-gray-50 flex flex-col p-4 gap-4">
        <h3 className="font-semibold text-gray-700">Label Settings</h3>

        {/* Label size */}
        <div>
          <label className="text-xs text-gray-500 font-medium block mb-1">Label Size</label>
          {['small','medium','large'].map(s => (
            <button key={s} onClick={() => setLabelSize(s)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm mb-1 capitalize transition border ${
                labelSize === s
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-teal-300'
              }`}>
              {s} — {LABEL_SIZES[s].w}×{LABEL_SIZES[s].h}px
            </button>
          ))}
        </div>

        {/* Barcode type */}
        <div>
          <label className="text-xs text-gray-500 font-medium block mb-1">Barcode Type</label>
          {['CODE128','EAN13','EAN8','QR'].map(t => (
            <button key={t} onClick={() => setBarcodeType(t)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm mb-1 transition border ${
                barcodeType === t
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'
              }`}>
              {t}
            </button>
          ))}
        </div>

        {/* Copies */}
        <div>
          <label className="text-xs text-gray-500 font-medium block mb-1">
            Copies per Product
          </label>
          <input
            type="number" min="1" max="50"
            className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            value={copies}
            onChange={e => setCopies(Math.max(1, Number(e.target.value)))}
          />
        </div>

        {/* Toggle options */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={showName}
              onChange={e => setShowName(e.target.checked)}
              className="w-4 h-4 accent-teal-600" />
            <span className="text-sm text-gray-600">Show product name</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={showPrice}
              onChange={e => setShowPrice(e.target.checked)}
              className="w-4 h-4 accent-teal-600" />
            <span className="text-sm text-gray-600">Show price</span>
          </label>
        </div>

        {/* Print button */}
        <button
          onClick={handlePrint}
          disabled={selected.length === 0}
          className="mt-auto bg-teal-600 text-white py-2.5 rounded-xl font-medium hover:bg-teal-700 transition disabled:opacity-40"
        >
          🖨️ Print Labels
        </button>
        <p className="text-xs text-gray-400 text-center -mt-2">
          {selected.length * copies} label{selected.length * copies !== 1 ? 's' : ''} total
        </p>
      </div>

      {/* ── Right: Label Preview ── */}
      <div className="flex-1 bg-gray-100 overflow-auto p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-gray-700">Preview</h3>
          {selected.length > 0 && (
            <span className="text-xs bg-white border rounded-full px-3 py-1 text-gray-500">
              {selected.length} products × {copies} copies = {selected.length * copies} labels
            </span>
          )}
        </div>

        {selected.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-300">
            <div className="text-5xl mb-3">🏷️</div>
            <p className="text-gray-400">Select products to preview labels</p>
          </div>
        ) : (
          /* Printable area */
          <div ref={printRef}
            className="bg-white rounded-xl p-4 shadow"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {selected.map(product =>
              Array.from({ length: copies }).map((_, copyIdx) => (
                <div
                  key={`${product._id}-${copyIdx}`}
                  style={{
                    width:        `${size.w}px`,
                    height:       `${size.h}px`,
                    border:       '1px solid #ddd',
                    borderRadius: '4px',
                    padding:      '6px',
                    display:      'flex',
                    flexDirection:'column',
                    alignItems:   'center',
                    justifyContent:'center',
                    backgroundColor:'#fff',
                    pageBreakInside:'avoid',
                    overflow:     'hidden',
                  }}
                >
                  {/* Product name */}
                  {showName && (
                    <div style={{
                      fontSize:   `${size.font}px`,
                      fontWeight: 600,
                      textAlign:  'center',
                      marginBottom:'2px',
                      maxWidth:   '100%',
                      overflow:   'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow:'ellipsis',
                    }}>
                      {product.name}
                    </div>
                  )}

                  {/* Barcode / QR */}
                  {barcodeType === 'QR' ? (
                    <canvas id={`bc-${product._id}-${copyIdx}`} />
                  ) : (
                    <svg id={`bc-${product._id}-${copyIdx}`} />
                  )}

                  {/* Barcode number */}
                  <div style={{
                    fontSize:  `${size.font - 2}px`,
                    fontFamily:'monospace',
                    color:     '#555',
                    marginTop: '2px',
                  }}>
                    {product.barcode}
                  </div>

                  {/* Price */}
                  {showPrice && (
                    <div style={{
                      fontSize:   `${size.font}px`,
                      fontWeight: 700,
                      color:      '#0d9488',
                      marginTop:  '2px',
                    }}>
                      Rs.{product.salePrice}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}