/**
 * count-repairs.mjs
 * What it does: counts what was wrong with 3,165 real vacuum cleaners, and saves the counts to
 * data/vacuum-repairs.csv.
 * Why it exists: the marks in the vacuum case come from these counts, and anyone can count again.
 *
 * Run it with `node scripts/count-repairs.mjs`, or give it a copy of dustup.csv that you saved.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const DATA =
  'https://media.githubusercontent.com/media/openrepair/data/master/quests/vacuums/dustup.csv';

const saved = process.argv[2];
const text = saved ? readFileSync(saved, 'utf8') : await (await fetch(DATA)).text();

// Every record starts with its id, two short words, the fault number and the fault name. Those
// five never contain a comma. The notes at the end can hold line breaks, so skip any other line.
const RECORD = /^[^,]+_\d+,[^,]+,[A-Z]{3},\d+,([^,]+),/;
const counts = new Map();
for (const line of text.split('\n')) {
  const fault = RECORD.exec(line)?.[1];
  if (fault) counts.set(fault, (counts.get(fault) ?? 0) + 1);
}

const rows = [...counts].sort((a, b) => b[1] - a[1]);
writeFileSync(
  'data/vacuum-repairs.csv',
  ['fault,repairs', ...rows.map((r) => r.join())].join('\n') + '\n',
);
console.log(`${rows.reduce((sum, [, n]) => sum + n, 0)} repairs, ${rows.length} kinds of fault`);
