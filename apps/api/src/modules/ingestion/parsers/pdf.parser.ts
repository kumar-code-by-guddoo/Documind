import * as pdfParse from 'pdf-parse';

export interface ParsedPage {
  text: string;
  pageNumber: number;
}

export async function parsePdf(buffer: Buffer): Promise<ParsedPage[]> {
  const data = await pdfParse(buffer);

  // Split by form-feed character (page break) when available
  const rawPages = data.text.split('\f');
  const pages: ParsedPage[] = rawPages
    .map((text, i) => ({ text: text.trim(), pageNumber: i + 1 }))
    .filter((p) => p.text.length > 0);

  return pages.length ? pages : [{ text: data.text.trim(), pageNumber: 1 }];
}
