import { describe, it, expect } from 'vitest';
import {
  autoDetectFarmerColumns,
  buildWorkbookBuffer,
  readSpreadsheetAsCsv,
  readSpreadsheetRows,
} from '../lib/excelHelpers';

describe('excelHelpers — ExcelJS replacement for SheetJS (xlsx)', () => {
  it('round-trips farmer rows losslessly through .xlsx buffer', async () => {
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Farmers Data',
        rows: [
          { 'Farmer Name': 'Ramesh Nair', Village: 'Aldur', 'GPS Latitude': 13.3161, 'GPS Longitude': 75.772, 'Land Area (ha)': 2.5 },
          { 'Farmer Name': 'Lakshmi Menon', Village: 'Pala', 'GPS Latitude': 9.7138, 'GPS Longitude': 76.6836, 'Land Area (ha)': 4.1 },
        ],
        columnWidths: [20, 16, 14, 14, 14],
        headerHeight: 28,
      },
      {
        name: 'Summary',
        rows: [{ Metric: 'Total Farmers', Value: 2 }],
      },
    ]);

    const rows = await readSpreadsheetRows(buffer);
    expect(rows).toHaveLength(2);
    expect(rows[0]['Farmer Name']).toBe('Ramesh Nair');
    expect(rows[0]['GPS Latitude']).toBe(13.3161);
    expect(rows[1]['Village']).toBe('Pala');
  });

  it('exports first sheet as RFC-4180 CSV with proper quoting', async () => {
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Farmers Data',
        rows: [
          { 'Farmer Name': 'Estate, North', Crop: 'Coffee' },
        ],
      },
    ]);
    const csv = await readSpreadsheetAsCsv(buffer);
    expect(csv).toContain('Farmer Name,Crop');
    expect(csv).toContain('"Estate, North",Coffee');
  });

  it('strips prototype-polluting header keys on import', async () => {
    const buffer = await buildWorkbookBuffer([
      {
        name: 'Bad',
        rows: [
          { __proto__: 'evil', constructor: 'evil', 'Farmer Name': 'Safe Farmer' } as unknown as Record<string, unknown>,
        ],
      },
    ]);
    const rows = await readSpreadsheetRows(buffer);
    expect(rows).toHaveLength(1);
    expect(rows[0]['Farmer Name']).toBe('Safe Farmer');
    expect(Object.prototype.hasOwnProperty.call(rows[0], '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(rows[0], 'constructor')).toBe(false);
  });

  it('auto-maps all 9 template headers including GPS Latitude, GPS Longitude, Land Area (ha), and Crop Type', () => {
    const mapping = autoDetectFarmerColumns([
      'Farmer Name',
      'Village',
      'District',
      'State',
      'GPS Latitude',
      'GPS Longitude',
      'Land Area (ha)',
      'Crop Type',
      'Certification',
    ]);
    expect(mapping).toEqual({
      farmer_name: 'Farmer Name',
      village: 'Village',
      district: 'District',
      state: 'State',
      gps_latitude: 'GPS Latitude',
      gps_longitude: 'GPS Longitude',
      land_area_hectares: 'Land Area (ha)',
      crop_type: 'Crop Type',
      certification: 'Certification',
    });
  });
});
