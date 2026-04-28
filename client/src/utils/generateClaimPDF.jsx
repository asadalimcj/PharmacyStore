import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateClaimPDF = (claim, pharmacyInfo = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const {
    name    = 'PharmaPOS Pharmacy',
    address = '123 Main Street, Lahore, Pakistan',
    phone   = '+92-300-0000000',
    email   = 'pharmacy@email.com',
    license = 'LIC-0000000'
  } = pharmacyInfo;

  const pageW = doc.internal.pageSize.getWidth();
  let y = 15;

  // ── Header ──
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(name, 15, 12);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`${address}  |  ${phone}  |  ${email}`, 15, 20);
  doc.text(`License: ${license}`, pageW - 15, 20, { align: 'right' });
  y = 38;

  // ── Title ──
  doc.setTextColor(0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('INSURANCE CLAIM DOCUMENT', pageW / 2, y, { align: 'center' });
  y += 8;

  // ── Status Badge ──
  const statusColors = {
    pending:            [234, 179, 8],
    submitted:          [59, 130, 246],
    approved:           [34, 197, 94],
    partially_approved: [249, 115, 22],
    rejected:           [239, 68, 68],
    paid:               [16, 185, 129],
  };
  const [r, g, b] = statusColors[claim.status] || [150, 150, 150];
  doc.setFillColor(r, g, b);
  doc.roundedRect(pageW / 2 - 20, y - 5, 40, 8, 2, 2, 'F');
  doc.setTextColor(255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(claim.status.replace('_', ' ').toUpperCase(), pageW / 2, y + 0.5, { align: 'center' });
  y += 12;

  // ── Claim & Invoice Info ──
  doc.setTextColor(0);
  doc.setDrawColor(200);
  doc.setLineWidth(0.3);

  const infoBox = (title, rows, x, bY, w) => {
    doc.setFillColor(248, 250, 252);
    doc.rect(x, bY, w, 6 + rows.length * 6, 'F');
    doc.rect(x, bY, w, 6 + rows.length * 6);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text(title, x + 4, bY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60);
    rows.forEach(([label, val], i) => {
      doc.text(`${label}:`, x + 4, bY + 10 + i * 6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0);
      doc.text(String(val || '—'), x + w / 2, bY + 10 + i * 6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60);
    });
  };

  const half = (pageW - 30) / 2;
  infoBox('CLAIM INFORMATION', [
    ['Claim Date', new Date(claim.createdAt).toLocaleDateString('en-PK')],
    ['Invoice No', claim.sale?.invoiceNo || '—'],
    ['Created By', claim.createdBy?.name || '—'],
    ['Submitted',  claim.submittedAt ? new Date(claim.submittedAt).toLocaleDateString('en-PK') : '—'],
  ], 15, y, half);

  infoBox('INSURANCE PROVIDER', [
    ['Provider',  claim.provider?.name],
    ['Contact',   claim.provider?.contactNumber || '—'],
    ['Email',     claim.provider?.email || '—'],
    ['Approved',  claim.approvedAt ? new Date(claim.approvedAt).toLocaleDateString('en-PK') : '—'],
  ], 15 + half + 4, y, half);

  y += 6 + 4 * 6 + 8;

  infoBox('PATIENT INFORMATION', [
    ['Patient Name', claim.patient?.name],
    ['Phone',        claim.patient?.phone || '—'],
    ['Policy No',    claim.patient?.policyNumber || '—'],
    ['Member ID',    claim.patient?.memberId || '—'],
  ], 15, y, half);

  infoBox('FINANCIAL SUMMARY', [
    ['Claim Amount',    `Rs. ${claim.claimAmount?.toFixed(2)}`],
    ['Approved Amount', `Rs. ${claim.approvedAmount?.toFixed(2)}`],
    ['Paid Amount',     `Rs. ${claim.paidAmount?.toFixed(2)}`],
    ['Outstanding',     `Rs. ${((claim.approvedAmount || 0) - (claim.paidAmount || 0)).toFixed(2)}`],
  ], 15 + half + 4, y, half);

  y += 6 + 4 * 6 + 8;

  // ── Sale Items Table ──
  if (claim.sale?.items?.length > 0) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(13, 148, 136);
    doc.text('PRESCRIBED ITEMS', 15, y);
    y += 4;

    autoTable(doc,{
      startY: y,
      head: [['#', 'Product', 'Qty', 'Unit Price', 'Discount', 'Total']],
      body: claim.sale.items.map((item, i) => [
        i + 1,
        item.name,
        item.quantity,
        `Rs.${item.salePrice?.toFixed(2)}`,
        item.discount ? `${item.discount}%` : '—',
        `Rs.${item.total?.toFixed(2)}`
      ]),
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [13, 148, 136], textColor: 255 },
      margin: { left: 15, right: 15 },
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  // ── Notes / Rejection ──
  if (claim.notes || claim.rejectionReason) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    doc.text(claim.rejectionReason ? 'REJECTION REASON:' : 'NOTES:', 15, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80);
    doc.text(claim.rejectionReason || claim.notes, 15, y, { maxWidth: pageW - 30 });
    y += 10;
  }

  // ── Signature Block ──
  y += 5;
  doc.setDrawColor(180);
  doc.line(15, y, 80, y);
  doc.line(pageW - 80, y, pageW - 15, y);
  y += 5;
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text('Pharmacist Signature', 15, y);
  doc.text('Insurance Officer Signature', pageW - 15, y, { align: 'right' });

  // ── Footer ──
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(13, 148, 136);
  doc.rect(0, pageH - 12, pageW, 12, 'F');
  doc.setTextColor(255);
  doc.setFontSize(7);
  doc.text(
    `Generated on ${new Date().toLocaleString('en-PK')}  |  ${name}  |  This is a computer-generated document`,
    pageW / 2, pageH - 5, { align: 'center' }
  );

  doc.save(`Claim-${claim.sale?.invoiceNo || claim._id}.pdf`);
};