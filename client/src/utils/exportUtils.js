/**
 * Export utilities for CSV and Excel (.xls) downloads.
 *
 * We generate:
 * - CSV: plain text, opens in Excel/Sheets
 * - Excel: an HTML-table-based .xls file (no extra dependencies). Excel opens it.
 *
 * This keeps the project dependency-free for export.
 */

export const EXPORT_COLUMNS = [
  { key: 'companyName', label: 'Company Name' },
  { key: 'contactPerson', label: 'Contact Person' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'country', label: 'Country' },
  { key: 'city', label: 'City / Location' },
  { key: 'website', label: 'Website' },
  { key: 'industry', label: 'Industry' },
  { key: 'businessCategory', label: 'Business Category' },
  { key: 'products', label: 'Products / Keywords' },
  { key: 'status', label: 'Status' },
  { key: 'source', label: 'Source' },
  { key: 'notes', label: 'Notes' },
  { key: 'createdAt', label: 'Created At' },
];

function normalizeValue(value) {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.filter(Boolean).join('; ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsv(value) {
  const s = normalizeValue(value);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

/**
 * Normalize a record (manual buyer or discovered buyer) into a flat row
 * with consistent keys for export.
 */
export function normalizeRecord(record, fallbackSource = '') {
  const contact = record.contact || {};
  // Discovered records use `location` (may contain city); manual use `city`
  const city = record.city || record.location || '';
  // Discovered records may have `products` array; manual may have productInterest
  const products = Array.isArray(record.products)
    ? record.products
    : record.productInterest
      ? [record.productInterest]
      : [];

  return {
    companyName: record.companyName || '',
    contactPerson: record.contactPerson || contact.contactPerson || '',
    email: record.email || contact.email || '',
    phone: record.phone || contact.phone || '',
    country: record.country || '',
    city,
    website: record.website || '',
    industry: record.industry || '',
    businessCategory: record.businessCategory || '',
    products,
    status: record.status || '',
    source: record.source || fallbackSource || '',
    notes: record.notes || '',
    createdAt: record.createdAt ? new Date(record.createdAt).toLocaleString() : '',
  };
}

export function recordsToRows(records, fallbackSource = '') {
  return records.map((r) => normalizeRecord(r, fallbackSource));
}

export function toCSV(rows, columns = EXPORT_COLUMNS) {
  const headerLine = columns.map((c) => escapeCsv(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCsv(row[c.key])).join(','));
  // BOM helps Excel detect UTF-8 correctly
  return '\uFEFF' + [headerLine, ...lines].join('\n');
}

/**
 * Build an Excel-readable .xls file using an HTML table.
 * This avoids external dependencies while producing a file Excel opens.
 */
export function toExcelHtml(rows, columns = EXPORT_COLUMNS, sheetName = 'Buyers') {
  const header = columns
    .map(
      (c) =>
        `<th style="background:#f1f5f9;font-weight:bold;border:1px solid #cbd5e1;padding:6px;text-align:left;">${escapeHtml(c.label)}</th>`
    )
    .join('');
  const body = rows
    .map((row) => {
      const cells = columns
        .map((c) => {
          const val = escapeHtml(normalizeValue(row[c.key]));
          return `<td style="border:1px solid #e2e8f0;padding:6px;vertical-align:top;mso-number-format:'\\@';">${val}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
  <x:Name>${escapeHtml(sheetName)}</x:Name>
  <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
  </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
</head>
<body>
  <table border="1" cellspacing="0" cellpadding="4">
    <thead><tr>${header}</tr></thead>
    <tbody>${body}</tbody>
  </table>
</body>
</html>`;
}

export function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Release the object URL after a short delay
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCSV(rows, filenameBase = 'export') {
  const csv = toCSV(rows);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(csv, `${filenameBase}-${stamp}.csv`, 'text/csv;charset=utf-8;');
}

export function downloadExcel(rows, filenameBase = 'export', sheetName = 'Buyers') {
  const html = toExcelHtml(rows, EXPORT_COLUMNS, sheetName);
  const stamp = new Date().toISOString().slice(0, 10);
  // .xls is opened by Excel; content is HTML table which Excel understands.
  downloadBlob(html, `${filenameBase}-${stamp}.xls`, 'application/vnd.ms-excel;charset=utf-8;');
}
