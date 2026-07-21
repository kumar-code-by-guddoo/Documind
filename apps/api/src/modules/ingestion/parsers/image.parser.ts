import Anthropic from '@anthropic-ai/sdk';
import { ParsedPage } from './pdf.parser';

export async function parseImage(
  buffer: Buffer,
  mimeType: string,
  client: Anthropic,
): Promise<ParsedPage[]> {
  const base64 = buffer.toString('base64');

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const mediaType = allowedTypes.includes(mimeType)
    ? (mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp')
    : 'image/png';

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001', // haiku is cheapest for OCR
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64 },
          },
          {
            type: 'text',
            text: 'Extract all text from this image verbatim. If it is a diagram or chart, describe its content in detail. Output only the extracted content with no preamble.',
          },
        ],
      },
    ],
  });

  const text =
    response.content[0].type === 'text' ? response.content[0].text : '';

  return [{ text: text.trim(), pageNumber: 1 }];
}
