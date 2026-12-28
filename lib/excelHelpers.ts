import ExcelJS from 'exceljs';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface ExcelSheetInput {
  name: string;
  rows: Record<string, unknown>[];
  columnWidths?: number[];
  headerHeight?: number;
}

function cellValueToPrimitive(value: ExcelJS.CellValue): unknown {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if (value instanceof Date) return value.toISOString();
    if ('result' in value && value.result !== undefined) return cellValueToPrimitive(value.result as ExcelJS.CellValue);
    if ('text' in value && typeof value.text === 'string') return value.text;
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join('');
    }
    return String(value);
  }
  return value;
}

function escapeCsvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Safely parse the first worksheet of an .xlsx ArrayBuffer into row objects.
 * Strips prototype-polluting header keys (__proto__, constructor, prototype).
 */
export async function readSpreadsheetRows(buffer: ArrayBuffer | Uint8Array): Promise<Record<string, unknown>[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];

  const headerRow = ws.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    const raw = String(cellValueToPrimitive(cell.value) ?? '').trim();
    headers[colNumber] = raw;
  });

  const rows: Record<string, unknown>[] = [];
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, unknown> = Object.create(null);
    let hasValue = false;
    for (let col = 1; col < headers.length; col++) {
      const header = headers[col];
      if (!header || FORBIDDEN_KEYS.has(header)) continue;
      const val = cellValueToPrimitive(row.getCell(col).value);
      if (val !== '') hasValue = true;
      obj[header] = val;
    }
    if (hasValue) rows.push({ ...obj });
  });

  return rows;
}

/**
 * Safely convert the first worksheet of an .xlsx ArrayBuffer into RFC-4180 CSV text.
 */
export async function readSpreadsheetAsCsv(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as ArrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return '';

  const lines: string[] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    const maxCol = row.cellCount;
    for (let c = 1; c <= maxCol; c++) {
      values.push(escapeCsvCell(cellValueToPrimitive(row.getCell(c).value)));
    }
    lines.push(values.join(','));
  });
  return lines.join('\n');
}

/**
 * Build a multi-sheet .xlsx workbook buffer using ExcelJS.
 * Works identically in Node.js (tests) and browsers (downloads).
 */
export async function buildWorkbookBuffer(sheets: ExcelSheetInput[]): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();

  for (const sheet of sheets) {
    // Excel sheet names max 31 chars, disallow : \ / ? * [ ]
    const safeName = sheet.name.replace(/[:\\/?*[\]]/g, '').slice(0, 31) || 'Sheet';
    const ws = wb.addWorksheet(safeName);

    if (sheet.rows.length > 0) {
      const headers = Object.keys(sheet.rows[0]).filter((k) => !FORBIDDEN_KEYS.has(k));
      ws.columns = headers.map((header, idx) => ({
        header,
        key: header,
        width: sheet.columnWidths?.[idx] ?? Math.max(12, header.length + 4),
      }));

      const headerRow = ws.getRow(1);
      headerRow.font = { bold: true };
      if (sheet.headerHeight) headerRow.height = sheet.headerHeight;

      for (const row of sheet.rows) {
        const cleanRow: Record<string, unknown> = {};
        for (const h of headers) {
          cleanRow[h] = row[h] ?? '';
        }
        ws.addRow(cleanRow);
      }
    }
  }

  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

/**
 * Auto-detect mapping between uploaded Excel/CSV headers and canonical farmer DB fields.
 * Covers both snake_case and human-readable template headers.
 */
export function autoDetectFarmerColumns(headers: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  const ALIASES: Record<string, string[]> = {
    farmer_name:        ['farmer_name', 'farmer name', 'name', 'farmer', 'grower'],
    village:            ['village', 'village_name', 'village name', 'town'],
    district:           ['district', 'taluk', 'tehsil'],
    state:              ['state', 'province'],
    gps_latitude:       ['gps_latitude', 'gps latitude', 'latitude', 'lat', 'gps lat'],
    gps_longitude:      ['gps_longitude', 'gps longitude', 'longitude', 'lon', 'lng', 'gps lon', 'gps lng'],
    land_area_hectares: ['land_area_hectares', 'land area (ha)', 'land area (hectares)', 'land area (acres)', 'land area', 'area (ha)', 'area', 'hectares', 'ha', 'acres'],
    crop_type:          ['crop_type', 'crop type', 'crop', 'commodity'],
    certification:      ['certification', 'cert', 'certificate'],
  };
  headers.forEach((h) => {
    const hl = h.toLowerCase().trim();
    for (const [dbKey, aliases] of Object.entries(ALIASES)) {
      if (aliases.includes(hl) && !map[dbKey]) {
        map[dbKey] = h;
        break;
      }
    }
  });
  return map;
}

/**
 * Trigger a browser download for a generated multi-sheet .xlsx workbook.
 */
export async function downloadExcelWorkbook(sheets: ExcelSheetInput[], filename: string): Promise<void> {
  const buffer = await buildWorkbookBuffer(sheets);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
