import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ParsedPage } from './parsers/pdf.parser';

export interface Chunk {
  text: string;
  chunkIndex: number;
  pageNumber?: number;
}

// Sentence boundary delimiters (ordered by priority)
const SENTENCE_DELIMITERS = ['. ', '! ', '? ', '\n'];

/**
 * Find the best split position within [start, end) of text, preferring
 * a sentence boundary. Returns the index of the character AFTER the split
 * point (i.e., where the next chunk begins).
 */
function findSplitPoint(text: string, start: number, end: number): number {
  // Search backwards from `end` for a sentence boundary
  for (const delim of SENTENCE_DELIMITERS) {
    let pos = text.lastIndexOf(delim, end - 1);
    // The delimiter must be within the window (strictly after start)
    if (pos !== -1 && pos > start) {
      return pos + delim.length; // start of next chunk
    }
  }
  // No sentence boundary found — hard split at end
  return end;
}

@Injectable()
export class ChunkerService {
  private readonly chunkSize: number;
  private readonly chunkOverlap: number;

  constructor(cfg: ConfigService) {
    this.chunkSize = cfg.get<number>('CHUNK_MAX_CHARS', 2000);
    this.chunkOverlap = cfg.get<number>('CHUNK_OVERLAP', 200);
  }

  chunk(pages: ParsedPage[]): Chunk[] {
    const result: Chunk[] = [];
    let chunkIndex = 0;

    for (const page of pages) {
      const text = page.text;
      if (!text || text.trim().length === 0) continue;

      let pos = 0;

      while (pos < text.length) {
        const rawEnd = Math.min(pos + this.chunkSize, text.length);
        // If we haven't reached the end of the text, try to split on a sentence boundary
        const end =
          rawEnd < text.length ? findSplitPoint(text, pos, rawEnd) : rawEnd;

        const chunkText = text.slice(pos, end).trim();
        if (chunkText.length > 0) {
          result.push({
            text: chunkText,
            chunkIndex: chunkIndex++,
            pageNumber: page.pageNumber,
          });
        }

        // Advance with overlap (but ensure forward progress)
        const nextPos = end - this.chunkOverlap;
        pos = nextPos > pos ? nextPos : end;
      }
    }

    return result;
  }
}
