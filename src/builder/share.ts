/**
 * share.ts
 * What it does: packs a case into a file or a short piece of text for a link or QR code, and
 * unpacks it again.
 * Why it exists: sharing without a server. The whole case travels inside the link, after the #,
 * so it is never sent to any website.
 */
import LZString from 'lz-string';
import type { Drawing } from './buildCase';
import { parseDrawing, type Parsed } from './parse';

/** Longer than any real case. Anything bigger is refused before we unpack it. */
export const MAX_PACKED = 6000;
export const MAX_FILE = 50_000;

/** Squeeze any data into text that is safe inside a link. */
export const pack = (x: unknown): string =>
  LZString.compressToEncodedURIComponent(JSON.stringify(x));

/** Undo pack. Gives null for anything damaged, and never throws. */
export function unpack(text: string): unknown {
  if (!text || text.length > MAX_PACKED) return null;
  try {
    const json = LZString.decompressFromEncodedURIComponent(text);
    return json && json.length <= MAX_FILE ? (JSON.parse(json) as unknown) : null;
  } catch {
    return null;
  }
}

/** A case as the text of a .json file. */
export const toFile = (d: Drawing): string => JSON.stringify({ app: 'hunch', ...d }, null, 2);

/** Read a case file. */
export function fromFile(text: string): Parsed<Drawing> {
  if (text.length > MAX_FILE) return { ok: false, message: 'This file is too big to be a case.' };
  try {
    return parseDrawing(JSON.parse(text));
  } catch {
    return { ok: false, message: 'This file is damaged or is not a Hunch case.' };
  }
}

/** Read a case from a link or QR code. */
export const fromPacked = (text: string): Parsed<Drawing> => parseDrawing(unpack(text));

/** The packed text inside any Hunch link, or null: ".../#/open?c=XYZ" → "XYZ". */
export function packedFromLink(link: string, key: 'c' | 'a' | 'r'): string | null {
  const query = link.split('?')[1];
  return query ? new URLSearchParams(query.replace(/\+/g, '%2B')).get(key) : null;
}
