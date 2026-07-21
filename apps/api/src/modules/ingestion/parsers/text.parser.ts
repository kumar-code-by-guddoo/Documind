import { ParsedPage } from './pdf.parser';

export function parseText(buffer: Buffer): ParsedPage[] {
  const content = buffer.toString('utf-8');
  const paragraphs = content.split(/\n{2,}/).filter((p) => p.trim().length > 0);

  // Group into logical pages of ~800 chars each
  const pages: ParsedPage[] = [];
  let current = '';
  let pageNum = 1;

  for (const para of paragraphs) {
    if (current.length + para.length > 800) {
      if (current.trim()) pages.push({ text: current.trim(), pageNumber: pageNum++ });
      current = para;
    } else {
      current += (current ? '\n\n' : '') + para;
    }
  }
  if (current.trim()) pages.push({ text: current.trim(), pageNumber: pageNum });

  return pages.length ? pages : [{ text: content.trim(), pageNumber: 1 }];
}
