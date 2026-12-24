/**
 * csv.ts
 * What it does: turns class results and checkups into spreadsheet files, and downloads files.
 * Why it exists: teachers keep grades in spreadsheets. Cells that look like formulas are made
 * harmless, so an imported nickname can never run anything.
 */
import { isDone, type Checkup } from '../game/checkup';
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

const toCsv = (rows: readonly (string | number)[][]): string =>
  rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';

/** One line for each player and machine, which is how statistics programs like it. */
export function checkupsCsv(checkups: readonly Checkup[]): string {
  const header = [
    'player',
    'first_form',
    'cases_practiced',
    'machine_pair',
    'before_best_move',
    'before_extra_minutes',
    'after_best_move',
    'after_extra_minutes',
  ];
  const rows = checkups.filter(isDone).flatMap((c) =>
    c.before.map((was) => {
      const now = c.after.find((p) => p.pair === was.pair);
      const half = (p: typeof now): (string | number)[] =>
        p ? [p.best ? 1 : 0, Number(p.lost.toFixed(2))] : ['', ''];
      return [c.player, c.first ? 'B' : 'A', c.practiced, was.pair, ...half(was), ...half(now)];
    }),
  );
  return toCsv([header, ...rows]);
}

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
  return toCsv([HEADER, ...rows]);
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
