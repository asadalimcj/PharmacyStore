import { useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../api/axios';

export default function PrinterSettings() {
  const [config, setConfig] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('printerConfig') || '{}');
    } catch { return {}; }
  });
  const [testing, setTesting] = useState(false);
  const [status, setStatus]   = useState(null);

  const set = (key, val) => setConfig(c => ({ ...c, [key]: val }));

  const saveConfig = () => {
    localStorage.setItem('printerConfig', JSON.stringify(config));
    toast.success('Printer config saved');
  };

  const testPrinter = async () => {
    setTesting(true);
    setStatus(null);
    try {
      const { data } = await api.post('/printer/test', { printerConfig: config });
      setStatus({ ok: true, message: data.message });
      toast.success(data.message);
    } catch (err) {
      const msg = err.response?.data?.message || 'Connection failed';
      setStatus({ ok: false, message: msg });
      toast.error(msg);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="p-6 max-w-xl">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">Printer Settings</h2>

      <div className="bg-white rounded-xl shadow p-6 space-y-5">
        {/* Connection type */}
        <div>
          <label className="text-sm text-gray-600 font-medium block mb-2">Connection Type</label>
          <div className="grid grid-cols-3 gap-2">
            {['tcp','usb','serial'].map(t => (
              <button key={t} onClick={() => set('connectionType', t)}
                className={`py-2 rounded-lg text-sm uppercase transition border ${
                  config.connectionType === t
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-gray-200 text-gray-600 hover:border-teal-400'
                }`}>{t}</button>
            ))}
          </div>
        </div>

        {/* TCP settings */}
        {(!config.connectionType || config.connectionType === 'tcp') && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Printer IP</label>
              <input
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="192.168.1.100"
                value={config.ip || ''}
                onChange={e => {
                  set('ip', e.target.value);
                  set('interface', `tcp://${e.target.value}:${config.port || 9100}`);
                }}
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Port</label>
              <input
                type="number"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="9100"
                value={config.port || ''}
                onChange={e => {
                  set('port', e.target.value);
                  set('interface', `tcp://${config.ip || '192.168.1.100'}:${e.target.value}`);
                }}
              />
            </div>
          </div>
        )}

        {/* USB / Serial path */}
        {config.connectionType === 'usb' && (
          <div>
            <label className="text-sm text-gray-600 mb-1 block">USB Device Path</label>
            <input
              className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
              placeholder="\\.\USB001  or  /dev/usb/lp0"
              value={config.interface || ''}
              onChange={e => set('interface', e.target.value)}
            />
          </div>
        )}
        {config.connectionType === 'serial' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Serial Port</label>
              <input
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="COM3  or  /dev/ttyS0"
                value={config.serialPort || ''}
                onChange={e => {
                  set('serialPort', e.target.value);
                  set('interface', e.target.value);
                }}
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 mb-1 block">Baud Rate</label>
              <select
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
                value={config.baudRate || 9600}
                onChange={e => set('baudRate', Number(e.target.value))}
              >
                {[9600, 19200, 38400, 57600, 115200].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Printer model */}
        <div>
          <label className="text-sm text-gray-600 mb-1 block">Printer Model</label>
          <select
            className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            value={config.printerType || 'EPSON'}
            onChange={e => set('printerType', e.target.value)}
          >
            {['EPSON','STAR','BIXOLON','CITIZEN'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Paper width */}
        <div>
          <label className="text-sm text-gray-600 mb-1 block">Paper Width</label>
          <div className="grid grid-cols-2 gap-2">
            {['58mm', '80mm'].map(w => (
              <button key={w} onClick={() => set('paperWidth', w)}
                className={`py-2 rounded-lg text-sm transition border ${
                  config.paperWidth === w
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-gray-200 text-gray-600 hover:border-teal-400'
                }`}>{w}</button>
            ))}
          </div>
        </div>

        {/* Status indicator */}
        {status && (
          <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${
            status.ok
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            <span>{status.ok ? '✅' : '❌'}</span>
            <span>{status.message}</span>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={testPrinter} disabled={testing}
            className="flex-1 border border-teal-600 text-teal-600 py-2 rounded-xl hover:bg-teal-50 transition disabled:opacity-50">
            {testing ? 'Testing...' : '🖨️ Test Print'}
          </button>
          <button onClick={saveConfig}
            className="flex-1 bg-teal-600 text-white py-2 rounded-xl hover:bg-teal-700 transition">
            💾 Save Config
          </button>
        </div>
      </div>

      {/* ── Usage instructions ── */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800 space-y-2">
        <p className="font-semibold">Setup Instructions</p>
        <p>TCP: Connect printer to same network, enter its IP and port (default 9100).</p>
        <p>USB: Use device path like <code className="bg-blue-100 px-1 rounded">\\.\USB001</code> on Windows or <code className="bg-blue-100 px-1 rounded">/dev/usb/lp0</code> on Linux.</p>
        <p>Serial: Use <code className="bg-blue-100 px-1 rounded">COM3</code> on Windows or <code className="bg-blue-100 px-1 rounded">/dev/ttyS0</code> on Linux.</p>
        <p>Tested with Epson TM-T20, TM-T88, and most ESC/POS compatible printers.</p>
      </div>
    </div>
  );
}