import { jsPDF } from 'jspdf';
import { CleanerPaySummary } from '../types';
import { getCleanerTaskHours } from '../utils/formatters';

export interface PaySlipPdfOptions {
  periodLabel: string;
  periodTypeLabel: string;
  weeksCountInPeriod: number;
  isWeeklyMode: boolean;
  isPaid?: boolean;
  paidAt?: string;
}

export const exportPaySlipPDF = (
  paySummary: CleanerPaySummary,
  options: PaySlipPdfOptions
): void => {
  const {
    periodLabel,
    periodTypeLabel,
    weeksCountInPeriod,
    isWeeklyMode,
    isPaid = false,
    paidAt,
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let y = 18;

  // Top amber accent bar
  doc.setFillColor(255, 181, 9);
  doc.rect(marginX, 12, contentWidth, 2.2, 'F');
  y = 22;

  // Brand Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(23, 23, 23);
  doc.text('DBuzzingBees', marginX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(115, 115, 115);
  doc.text('Cleaning Services  •  Timesheet Wage Slip', marginX, y + 5.5);

  // Right-aligned Period
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(140, 140, 140);
  doc.text('PERIOD', pageWidth - marginX, y - 1, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(23, 23, 23);
  doc.text(periodLabel, pageWidth - marginX, y + 4.5, { align: 'right' });

  y += 11;
  doc.setDrawColor(229, 229, 229);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // Cleaner Info Box
  const infoBoxHeight = 19;
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(marginX, y, contentWidth, infoBoxHeight, 2.5, 2.5, 'FD');

  const col1X = marginX + 5;
  const col2X = marginX + contentWidth * 0.42;
  const col3X = marginX + contentWidth * 0.74;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text('Cleaner:', col1X, y + 6.5);
  doc.text('Base Pay Rate:', col2X, y + 6.5);
  doc.text('Status:', col3X, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(23, 23, 23);
  doc.text(paySummary.cleanerName, col1X, y + 12.2);
  if (paySummary.employmentType === 'contractor') {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 82, 82);
    doc.text(
      `Contractor${paySummary.abn ? `  •  ABN: ${paySummary.abn}` : ''}`,
      col1X,
      y + 16.5,
      { maxWidth: contentWidth * 0.38 }
    );
  } else if (paySummary.employmentType === 'cash_on_hand') {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 82, 82);
    doc.text('Cash on Hand', col1X, y + 16.5);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(23, 23, 23);
  doc.text(`$${paySummary.hourlyRate.toFixed(2)} / hr`, col2X, y + 13.5);

  if (isWeeklyMode) {
    if (isPaid) {
      doc.setTextColor(5, 150, 105);
      doc.setFontSize(9.5);
      doc.text(paidAt ? `PAID (${paidAt})` : 'PAID', col3X, y + 13.5, {
        maxWidth: contentWidth * 0.24,
      });
    } else {
      doc.setTextColor(217, 119, 6);
      doc.setFontSize(10);
      doc.text('UNPAID', col3X, y + 13.5);
    }
  } else {
    doc.setTextColor(64, 64, 64);
    doc.setFontSize(10);
    doc.text(periodTypeLabel.toUpperCase(), col3X, y + 13.5);
  }

  y += infoBoxHeight + 10;

  // Work Completed Section Heading
  const sortedTasks = [...paySummary.tasks].sort((a, b) => {
    const dateCmp = (a.date || '').localeCompare(b.date || '');
    if (dateCmp !== 0) return dateCmp;
    return (a.startTime || '').localeCompare(b.startTime || '');
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(82, 82, 82);
  doc.text(`WORK COMPLETED (${sortedTasks.length} ${sortedTasks.length === 1 ? 'JOB' : 'JOBS'})`, marginX, y);
  y += 4;

  // Table Column X Positions
  const cDateX = marginX + 2;
  const cClientX = marginX + 28;
  const cStatusX = marginX + contentWidth - 46;
  const cHoursX = marginX + contentWidth - 22;
  const cPayX = pageWidth - marginX - 2;

  const drawTableHeader = () => {
    doc.setFillColor(245, 245, 245);
    doc.rect(marginX, y, contentWidth, 7.5, 'F');
    doc.setDrawColor(212, 212, 212);
    doc.line(marginX, y + 7.5, pageWidth - marginX, y + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('DATE', cDateX, y + 5.2);
    doc.text('CLIENT NAME & TIME', cClientX, y + 5.2);
    doc.text('STATUS', cStatusX, y + 5.2);
    doc.text('HOURS', cHoursX, y + 5.2, { align: 'right' });
    doc.text('PAY', cPayX, y + 5.2, { align: 'right' });
    y += 9.5;
  };

  drawTableHeader();

  if (sortedTasks.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(150, 150, 150);
    doc.text('No jobs recorded in this period.', pageWidth / 2, y + 6, { align: 'center' });
    y += 14;
  } else {
    sortedTasks.forEach((t, idx) => {
      const hasSubline = Boolean(t.startTime && t.endTime);
      const rowHeight = hasSubline ? 11.5 : 8;

      // Page break check before rendering row
      if (y + rowHeight > pageHeight - 38) {
        doc.addPage();
        y = 18;
        drawTableHeader();
      }

      const cleanerHours = getCleanerTaskHours(t);
      const cleanerPay = cleanerHours * paySummary.hourlyRate;

      // Subtle alternating band
      if (idx % 2 === 1) {
        doc.setFillColor(252, 252, 252);
        doc.rect(marginX, y - 3.5, contentWidth, rowHeight, 'F');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(82, 82, 82);
      doc.text(t.date || '-', cDateX, y + 1);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(23, 23, 23);
      const clientLabel = t.clientName || 'Client Unspecified';
      doc.text(clientLabel, cClientX, y + 1, {
        maxWidth: cStatusX - cClientX - 4,
      });

      if (hasSubline) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(115, 115, 115);
        const teamSuffix =
          t.assignedCleanerIds && t.assignedCleanerIds.length > 1
            ? `  •  Team of ${t.assignedCleanerIds.length}`
            : '';
        doc.text(`${t.startTime} – ${t.endTime}${teamSuffix}`, cClientX, y + 5.2);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      if (t.completed) {
        doc.setTextColor(5, 150, 105);
        doc.text('Completed', cStatusX, y + 1);
      } else {
        doc.setTextColor(217, 119, 6);
        doc.text('Pending', cStatusX, y + 1);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(23, 23, 23);
      doc.text(`${Number(cleanerHours.toFixed(2))}h`, cHoursX, y + 1, { align: 'right' });
      doc.text(`$${cleanerPay.toFixed(2)}`, cPayX, y + 1, { align: 'right' });

      y += rowHeight;
      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(0.2);
      doc.line(marginX, y - 3.2, pageWidth - marginX, y - 3.2);
    });
  }

  // Ensure summary fits cleanly on current page
  if (y + 38 > pageHeight - 18) {
    doc.addPage();
    y = 20;
  }

  y += 4;
  doc.setDrawColor(212, 212, 212);
  doc.setLineWidth(0.4);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // Wage Calculation Breakdown
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 82);
  doc.text(
    `Total Work Hours (${Number(paySummary.completedHours.toFixed(2))} hrs):`,
    marginX,
    y
  );
  doc.text(`$${paySummary.regularPay.toFixed(2)}`, pageWidth - marginX, y, { align: 'right' });

  y += 6;
  doc.text(
    `Special Task Allowance (${weeksCountInPeriod} ${weeksCountInPeriod === 1 ? 'wk' : 'wks'}):`,
    marginX,
    y
  );
  doc.text(`$${paySummary.specialTaskPay.toFixed(2)}`, pageWidth - marginX, y, { align: 'right' });

  y += 5;
  doc.setDrawColor(23, 23, 23);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 8;

  // Total Payout Highlight
  doc.setFillColor(255, 249, 230);
  doc.roundedRect(marginX, y - 6, contentWidth, 12, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(23, 23, 23);
  doc.text('TOTAL PAYOUT:', marginX + 4, y + 1.5);
  doc.text(`$${paySummary.totalPay.toFixed(2)}`, pageWidth - marginX - 4, y + 1.5, { align: 'right' });

  // Footer
  const totalPages = doc.getNumberOfPages();
  const generatedLabel = new Date().toLocaleDateString('en-AU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`DBuzzingBees Payroll Statement  •  Generated ${generatedLabel}`, marginX, pageHeight - 10);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 10, { align: 'right' });
  }

  const safeCleaner = paySummary.cleanerName.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '');
  const safePeriod = periodLabel.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '');
  doc.save(`PaySlip_${safeCleaner || 'Cleaner'}_${safePeriod || 'Period'}.pdf`);
};
