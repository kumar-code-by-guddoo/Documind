import * as mammoth from 'mammoth';
import { ParsedPage } from './pdf.parser';

export async function parseDocx(buffer: Buffer): Promise<ParsedPage[]> {
  const result = await mammoth.extractRawText({ buffer });
  const paragraphs = result.value
    .split(/\n{2,}/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  // Group ~10 paragraphs per logical page
  const pages: ParsedPage[] = [];
  const pageSize = 10;
  for (let i = 0; i < paragraphs.length; i += pageSize) {
    pages.push({
      text: paragraphs.slice(i, i + pageSize).join('\n\n'),
      pageNumber: Math.floor(i / pageSize) + 1,
    });
  }
  return pages;
}
