const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// @POST /api/printer/receipt
router.post('/receipt', protect, async (req, res) => {
  try {
    // node-thermal-printer is optional
    // install it when you have a physical printer:
    // npm i node-thermal-printer
    const { ThermalPrinter, PrinterTypes, CharacterSet } = require('node-thermal-printer');
    const { sale, printerConfig, pharmacyInfo } = req.body;
    const {
      name    = 'PharmaPOS Pharmacy',
      address = '123 Main Street, Lahore',
      phone   = '+92-300-0000000',
    } = pharmacyInfo || {};

    const printer = new ThermalPrinter({
      type:      PrinterTypes.EPSON,
      interface: printerConfig?.interface || 'tcp://192.168.1.100:9100',
      options:   { timeout: 5000 }
    });

    const isConnected = await printer.isPrinterConnected();
    if (!isConnected)
      return res.status(503).json({ message: 'Printer not connected. Check IP/port in Printer Settings.' });

    printer.alignCenter();
    printer.bold(true);
    printer.println(name);
    printer.bold(false);
    printer.println(address);
    printer.println(`Tel: ${phone}`);
    printer.drawLine();

    printer.alignLeft();
    printer.println(`Invoice : ${sale.invoiceNo}`);
    printer.println(`Date    : ${new Date(sale.createdAt).toLocaleString('en-PK')}`);
    printer.println(`Cashier : ${sale.cashier?.name || 'N/A'}`);
    if (sale.patientName) printer.println(`Patient : ${sale.patientName}`);
    printer.drawLine();

    printer.tableCustom([
      { text: 'Item',  align: 'LEFT',   width: 0.45 },
      { text: 'Qty',   align: 'CENTER', width: 0.10 },
      { text: 'Price', align: 'RIGHT',  width: 0.20 },
      { text: 'Total', align: 'RIGHT',  width: 0.25 },
    ]);
    printer.drawLine();

    sale.items.forEach(item => {
      printer.tableCustom([
        { text: item.name.substring(0, 18),      align: 'LEFT',   width: 0.45 },
        { text: String(item.quantity),            align: 'CENTER', width: 0.10 },
        { text: `${item.salePrice}`,              align: 'RIGHT',  width: 0.20 },
        { text: `${item.total?.toFixed(2)}`,      align: 'RIGHT',  width: 0.25 },
      ]);
      if (item.discount > 0) printer.println(`  Disc: ${item.discount}%`);
    });

    printer.drawLine();

    const pad = (label, value) =>
      label.padEnd(20) + String(value).padStart(10);

    printer.println(pad('Subtotal:', `Rs.${sale.subtotal?.toFixed(2)}`));
    if (sale.discountAmount > 0)
      printer.println(pad('Discount:', `-Rs.${sale.discountAmount?.toFixed(2)}`));
    if (sale.insuranceAmount > 0)
      printer.println(pad('Insurance:', `-Rs.${sale.insuranceAmount?.toFixed(2)}`));
    printer.bold(true);
    printer.println(pad('TOTAL:', `Rs.${sale.total?.toFixed(2)}`));
    printer.bold(false);
    printer.println(pad('Paid:', `Rs.${sale.amountPaid?.toFixed(2)}`));
    printer.println(pad('Change:', `Rs.${sale.change?.toFixed(2)}`));
    printer.println(pad('Payment:', sale.paymentMethod?.toUpperCase()));
    printer.drawLine();
    printer.alignCenter();
    printer.println('Thank you for your visit!');
    printer.println('Get well soon :)');
    printer.cut();
    await printer.execute();

    res.json({ message: 'Receipt printed successfully' });
  } catch (err) {
    // If node-thermal-printer is not installed yet
    if (err.code === 'MODULE_NOT_FOUND') {
      return res.status(503).json({
        message: 'Thermal printer library not installed. Run: npm i node-thermal-printer'
      });
    }
    res.status(500).json({ message: `Print failed: ${err.message}` });
  }
});

// @POST /api/printer/test
router.post('/test', protect, async (req, res) => {
  try {
    const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');
    const printer = new ThermalPrinter({
      type:      PrinterTypes.EPSON,
      interface: req.body.printerConfig?.interface || 'tcp://192.168.1.100:9100',
      options:   { timeout: 5000 }
    });
    const isConnected = await printer.isPrinterConnected();
    if (!isConnected)
      return res.status(503).json({ message: 'Printer not reachable', connected: false });

    printer.alignCenter();
    printer.println('=== PRINTER TEST ===');
    printer.println('PharmaPOS');
    printer.println(new Date().toLocaleString('en-PK'));
    printer.println('Printer is working!');
    printer.cut();
    await printer.execute();
    res.json({ message: 'Test page printed', connected: true });
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') {
      return res.status(503).json({
        message: 'Run: npm i node-thermal-printer in the server folder',
        connected: false
      });
    }
    res.status(500).json({ message: err.message, connected: false });
  }
});

module.exports = router;