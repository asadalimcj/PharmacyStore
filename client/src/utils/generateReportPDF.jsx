import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateReportPDF = (summary, trend, topProducts, categoryData, dateLabel, pharmacyInfo = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const {
    name    = 'ZAIN MEDICAL STORE',
    address = 'ADA BATI BANGLA | Kabirwala KWL',
    phone   = ' +923017806222',
  } = pharmacyInfo;

  const pageW = doc.internal.pageSize.getWidth();
  let y = 0;

  // ── Header ──
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageW, 30, 'F');
  doc.setTextColor(255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(name, 15, 13);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`${address}  |  ${phone}`, 15, 21);
  doc.text(`Generated: ${new Date().toLocaleString('en-PK')}`, pageW - 15, 21, { align: 'right' });
  y = 40;

  // ── Title ──
  doc.setTextColor(0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('SALES & ANALYTICS REPORT', pageW / 2, y, { align: 'center' });
  y += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text(`Period: ${dateLabel}`, pageW / 2, y, { align: 'center' });
  y += 10;

  // ── KPI Summary boxes ──
  doc.setTextColor(0);
  const kpis = [
    ['Total Revenue',     `Rs.${summary.totalRevenue?.toLocaleString()}`],
    ['Gross Profit',      `Rs.${summary.grossProfit?.toLocaleString()}`],
    ['Transactions',      summary.totalTransactions],
    ['Total Discount',    `Rs.${summary.totalDiscount?.toLocaleString()}`],
  ];

  const boxW = (pageW - 30) / 4 - 2;
  kpis.forEach(([label, value], i) => {
    const x = 15 + i * (boxW + 3);
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, boxW, 18, 2, 2, 'FD');
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text(String(value), x + boxW / 2, y + 9, { align: 'center' });
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(label, x + boxW / 2, y + 15, { align: 'center' });
  });
  y += 26;

  // ── Sales Trend Table ──
  if (trend?.length) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text('SALES TREND', 15, y);
    y += 4;
    autoTable(doc,{
      startY: y,
      head: [['Period', 'Revenue (Rs.)', 'Transactions', 'Discount (Rs.)']],
      body: trend.map(t => [t.label, t.revenue.toLocaleString(), t.transactions, t.discount.toLocaleString()]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: 255 },
      margin: { left: 15, right: 15 },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  // ── Top Products Table ──
  if (topProducts?.length) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text('TOP PRODUCTS BY REVENUE', 15, y);
    y += 4;
    autoTable(doc,{
      startY: y,
      head: [['Product', 'Qty Sold', 'Revenue (Rs.)', 'Cost (Rs.)', 'Profit (Rs.)']],
      body: topProducts.map((p, i) => [
        `${i+1}. ${p.name}`,
        p.qty,
        p.revenue.toLocaleString(),
        p.cost.toLocaleString(),
        p.profit.toLocaleString(),
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: 255 },
      margin: { left: 15, right: 15 },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  // ── Category Sales Table ──
  if (categoryData?.length) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text('SALES BY CATEGORY', 15, y);
    y += 4;
    autoTable(doc,{
      startY: y,
      head: [['Category', 'Units Sold', 'Revenue (Rs.)']],
      body: categoryData.map(c => [
        c.category.charAt(0).toUpperCase() + c.category.slice(1),
        c.qty,
        c.revenue.toLocaleString(),
      ]),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136], textColor: 255 },
      margin: { left: 15, right: 15 },
    });
  }

  // ── Footer ──
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(13, 148, 136);
  doc.rect(0, pageH - 10, pageW, 10, 'F');
  doc.setTextColor(255);
  doc.setFontSize(7);
  doc.text(
    'This is a computer-generated report — ZAIN MEDICAL STORE',
    pageW / 2, pageH - 4, { align: 'center' }
  );

  doc.save(`Report-${new Date().toISOString().split('T')[0]}.pdf`);
};