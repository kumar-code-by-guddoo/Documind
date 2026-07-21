import * as XLSX from 'xlsx';
import { ParsedPage } from './pdf.parser';

export function parseSpreadsheet(buffer: Buffer): ParsedPage[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames.map((sheetName, idx) => {
    const sheet = workbook.Sheets[sheetName];
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
    return {
      text: `Sheet: ${sheetName}\n\n${csv}`,
      pageNumber: idx + 1,
    };
  }).filter((p) => p.text.trim().length > 10);
}
