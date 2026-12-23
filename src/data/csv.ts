/**
 * csv.ts
 * What it does: turns class results into a spreadsheet file, and downloads files.
 * Why it exists: teachers keep grades in spreadsheets. Cells that look like formulas are made
 * harmless, so an imported nickname can never run anything.
 */
import type { ClassResult } from './classCodes';

/** Quote one cell. A leading = + - or @ gets a ' so the spreadsheet treats it as text. */
export function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const HEADER = [
  'class_code',
  'nickname',
  'case',
  'played_at',
  'decision_score',
  'minutes_used',
  'perfect_minutes',
  'moves',
  'lost_replacing_early',
  'lost_already_knew',
  'lost_weak_checks',
  'lost_cleared_parts',
];

export function resultsCsv(results: readonly ClassResult[]): string {
  const rows = results.map((r) => [
    r.code,
    r.nickname,
    r.title,
    new Date(r.at).toISOString(),
    r.score,
    r.minutes,
    r.perfect,
    r.moves,
    ...r.habits,
  ]);
  return [HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** Save text as a file on this device. */
export function downloadText(filename: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
