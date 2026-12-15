import { jsPDF } from 'jspdf';
import type { Customer, Invoice } from './types';
import { invoiceSubtotal, invoiceTotal } from './utils';

const NAVY = [11, 27, 51] as const;
const BLUE = [47, 107, 255] as const;
const MUTED = [110, 125, 148] as const;

export function downloadInvoicePdf(invoice: Invoice, customer: Customer | undefined, company = 'FlowCRM Inc.') {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;

  // Header band
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 118, 'F');
  doc.setFillColor(...BLUE);
  doc.circle(margin + 13, 52, 13, 'F');
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(2.4);
  doc.line(margin + 8, 45, margin + 8, 59);
  doc.line(margin + 8, 45, margin + 17, 45);
  doc.setLineWidth(0);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('FLOWCRM', margin + 34, 57);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(180, 200, 228);
  doc.text(company, margin + 34, 71);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', pageW - margin, 55, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(180, 200, 228);
  doc.text(invoice.number, pageW - margin, 72, { align: 'right' });

  // Meta
  let y = 158;
  doc.setTextColor(...MUTED);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('BILLED TO', margin, y);
  doc.text('INVOICE DATE', pageW / 2, y);
  doc.text('DUE DATE', pageW / 2 + 110, y);

  y += 17;
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.text(customer?.company || 'Customer', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...MUTED);
  doc.text(customer?.name || '', margin, y + 14);
  doc.text(customer?.email || '', margin, y + 27);
  if (customer?.location) doc.text(customer.location, margin, y + 40);

  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  const issue = new Date(invoice.issueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const due = new Date(invoice.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  doc.text(issue, pageW / 2, y);
  doc.text(due, pageW / 2 + 110, y);

  // Status pill
  const statusLabel = invoice.status.toUpperCase();
  doc.setFillColor(invoice.status === 'paid' ? 18 : invoice.status === 'overdue' ? 239 : 47, invoice.status === 'paid' ? 183 : invoice.status === 'overdue' ? 68 : 107, invoice.status === 'paid' ? 106 : invoice.status === 'overdue' ? 68 : 255);
  doc.roundedRect(pageW - margin - 62, y - 12, 62, 20, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(statusLabel, pageW - margin - 31, y + 1.5, { align: 'center' });

  // Table
  y += 66;
  doc.setFillColor(243, 246, 252);
  doc.roundedRect(margin, y, pageW - margin * 2, 26, 3, 3, 'F');
  doc.setTextColor(...MUTED);
  doc.setFontSize(8.5);
  doc.text('DESCRIPTION', margin + 12, y + 17);
  doc.text('QTY', pageW - margin - 170, y + 17, { align: 'right' });
  doc.text('RATE', pageW - margin - 100, y + 17, { align: 'right' });
  doc.text('AMOUNT', pageW - margin - 12, y + 17, { align: 'right' });

  y += 26;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  invoice.items.forEach((item, index) => {
    const rowH = 30;
    if (index % 2 === 1) {
      doc.setFillColor(250, 251, 254);
      doc.rect(margin, y, pageW - margin * 2, rowH, 'F');
    }
    doc.setTextColor(...NAVY);
    const desc = doc.splitTextToSize(item.description, pageW - margin * 2 - 220)[0] as string;
    doc.text(desc, margin + 12, y + 19);
    doc.setTextColor(...MUTED);
    doc.text(String(item.qty), pageW - margin - 170, y + 19, { align: 'right' });
    doc.text(`$${item.rate.toLocaleString('en-US')}`, pageW - margin - 100, y + 19, { align: 'right' });
    doc.setTextColor(...NAVY);
    doc.text(`$${(item.qty * item.rate).toLocaleString('en-US')}`, pageW - margin - 12, y + 19, { align: 'right' });
    doc.setDrawColor(232, 237, 246);
    doc.line(margin, y + rowH, pageW - margin, y + rowH);
    y += rowH;
  });

  // Totals
  const subtotal = invoiceSubtotal(invoice);
  const tax = Math.round(subtotal * invoice.taxRate) / 100;
  const total = invoiceTotal(invoice);
  y += 18;
  const totalsX = pageW - margin - 190;
  doc.setFontSize(9.5);
  const rows: [string, string][] = [
    ['Subtotal', `$${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`],
    [`Tax (${invoice.taxRate}%)`, `$${tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}`],
  ];
  rows.forEach(([label, value]) => {
    doc.setTextColor(...MUTED);
    doc.text(label, totalsX, y);
    doc.setTextColor(...NAVY);
    doc.text(value, pageW - margin, y, { align: 'right' });
    y += 16;
  });
  doc.setDrawColor(232, 237, 246);
  doc.line(totalsX, y - 4, pageW - margin, y - 4);
  y += 14;
  doc.setFillColor(...NAVY);
  doc.roundedRect(totalsX, y - 2, 190, 34, 5, 5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Total due', totalsX + 12, y + 20);
  doc.setFontSize(13);
  doc.text(`$${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, pageW - margin - 12, y + 21, { align: 'right' });

  // Notes
  let notesY = y + 70;
  if (invoice.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text('NOTES', margin, notesY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    const lines = doc.splitTextToSize(invoice.notes, pageW - margin * 2 - 20) as string[];
    doc.text(lines, margin, notesY + 15);
    notesY += 15 + lines.length * 12;
  }

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setDrawColor(232, 237, 246);
  doc.line(margin, pageH - 62, pageW - margin, pageH - 62);
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Thank you for your business. Payment by bank transfer or card.', margin, pageH - 44);
  doc.text('Generated by FLOWCRM · Designed & Developed by Chiloni Mogbolu', pageW - margin, pageH - 30, { align: 'right' });

  doc.save(`${invoice.number}-${(customer?.company || 'invoice').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`);
}
