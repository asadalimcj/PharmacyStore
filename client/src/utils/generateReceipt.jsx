import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateReceiptPDF = (sale, pharmacyInfo = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  const {
    name = 'ZAIN MEDICAL STORE',
    address = 'ADA BATI BANGLA | Kabirwala KWL',
    phone = ' +923017806222',
    email = 'hajishahidsahu@gmail.com'
  } = pharmacyInfo;

  const pageW = doc.internal.pageSize.getWidth();
  let y = 10;

  // ── Header ──
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(name, pageW / 2, y, { align: 'center' }); y += 6;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text(address, pageW / 2, y, { align: 'center' }); y += 4;
  doc.text(`Tel: ${phone}  |  ${email}`, pageW / 2, y, { align: 'center' }); y += 6;

  // ── Divider ──
  doc.setDrawColor(180);
  doc.line(10, y, pageW - 10, y); y += 5;

  // ── Invoice Info ──
  doc.setFontSize(9);
  doc.setTextColor(0);
  doc.setFont('helvetica', 'bold');
  doc.text(`Invoice: ${sale.invoiceNo}`, 10, y);
  doc.text(`Date: ${new Date(sale.createdAt).toLocaleDateString('en-PK')}`, pageW - 10, y, { align: 'right' });
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.text(`Time: ${new Date(sale.createdAt).toLocaleTimeString('en-PK')}`, 10, y);
  doc.text(`Cashier: ${sale.cashier?.name || 'N/A'}`, pageW - 10, y, { align: 'right' });
  y += 5;

  if (sale.patientName) {
    doc.text(`Patient: ${sale.patientName}`, 10, y);
    if (sale.patientPhone) doc.text(`Phone: ${sale.patientPhone}`, pageW - 10, y, { align: 'right' });
    y += 5;
  }

  doc.line(10, y, pageW - 10, y); y += 4;

  // ── Items Table ──
autoTable(doc,{
    startY: y,
    head: [['#', 'Product', 'Qty', 'Price', 'Disc', 'Total']],
    body: sale.items.map((item, i) => [
      i + 1,
      item.name,
      item.quantity,
      `Rs.${item.salePrice?.toFixed(2)}`,
      item.discount ? `${item.discount}%` : '—',
      `Rs.${item.total?.toFixed(2)}`
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 55 },
      2: { cellWidth: 12 },
      3: { cellWidth: 22 },
      4: { cellWidth: 16 },
      5: { cellWidth: 22 }
    },
    margin: { left: 10, right: 10 }
  });

  y = doc.lastAutoTable.finalY + 5;

  // ── Totals ──
  doc.setDrawColor(180);
  doc.line(pageW / 2, y, pageW - 10, y); y += 4;

  const addRow = (label, value, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 9);
    doc.text(label, pageW / 2 + 5, y);
    doc.text(value, pageW - 10, y, { align: 'right' });
    y += 5;
  };

  addRow('Subtotal:', `Rs.${sale.subtotal?.toFixed(2)}`);
  if (sale.discountAmount > 0) addRow('Discount:', `-Rs.${sale.discountAmount?.toFixed(2)}`);
  if (sale.tax > 0) addRow('Tax:', `Rs.${sale.tax?.toFixed(2)}`);
  if (sale.insuranceAmount > 0) addRow(`Insurance (${sale.insuranceProvider || ''}) :`, `-Rs.${sale.insuranceAmount?.toFixed(2)}`);
  addRow('TOTAL:', `Rs.${sale.total?.toFixed(2)}`, true);

  y += 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  addRow('Amount Paid:', `Rs.${sale.amountPaid?.toFixed(2)}`);
  addRow('Change:', `Rs.${sale.change?.toFixed(2)}`);
  addRow('Payment:', sale.paymentMethod?.toUpperCase());

  // ── Footer ──
  y += 4;
  doc.setDrawColor(180);
  doc.line(10, y, pageW - 10, y); y += 5;
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.setFont('helvetica', 'italic');
  doc.text('Thank you for your visit. Get well soon!', pageW / 2, y, { align: 'center' }); y += 4;
  doc.text('This is a computer-generated receipt.', pageW / 2, y, { align: 'center' });

  // ── Download ──
  doc.save(`Receipt-${sale.invoiceNo}.pdf`);
};