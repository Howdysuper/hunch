/**
 * layout.ts
 * What it does: decides where every part and wire goes, from what feeds what.
 * Why it exists: nobody places anything by hand, so a machine that a judge just made up gets a
 * tidy diagram too. The flat board and the 3D bench both use these places.
 *
 * Idea: the line from the source to the dead part folds back and forth like a snake. A branch
 * drops down from the part that feeds it and runs the other way, underneath, so two short
 * branches can share a row.
 */
import type { Part } from '../../engine/types';

export interface Spot {
  i: number;
  x: number;
  y: number;
  /** True on rows that run right to left. */
  flipped: boolean;
  /** Steps from the source. */
  depth: number;
  /** Where the part stands: the middle of its picture, on the wire. */
  stand: { x: number; y: number };
  /** Where the test point sits: on the wire leaving this part, or on the part if it is last. */
  probe: { x: number; y: number };
}

export interface Wire {
  from: number;
  to: number;
  /** Corners of the wire, from one part to the next. */
  at: { x: number; y: number }[];
}

export interface Layout {
  spots: Spot[];
  wires: Wire[];
  width: number;
  height: number;
  rows: number;
  /** From the middle of one column to the middle of the next. */
  between: number;
  /** One cell: a picture on top, then the part's label, then its check. */
  box: { w: number; art: number; labelH: number; tagTop: number; tagH: number };
}

/** With words, each cell holds a label and a check. Without, it is only a picture. */
export type Style = 'words' | 'picture';

const SIZES = {
  words: { gap: 40, edge: 28, ideal: 190, most: 290, labelH: 58, tagH: 48, rowGap: 16 },
  picture: { gap: 14, edge: 14, ideal: 74, most: 220, labelH: 0, tagH: 0, rowGap: 8 },
};
const TAG_GAP = 6;
const MOST_COLUMNS = 5;
/** How far down its picture a part stands. */
const STANDS_AT = 0.68;

/** How far each part is from its source. */
function depths(parts: readonly Pick<Part, 'fedBy'>[]): number[] {
  return parts.map((_, i) => {
    let d = 0;
    let k = parts[i]?.fedBy ?? null;
    while (k !== null && d <= parts.length) {
      d++;
      k = parts[k]?.fedBy ?? null;
    }
    return d;
  });
}

/** One square of the grid. `dir` is 1 on rows that run left to right, and -1 on the others. */
interface Cell {
  row: number;
  col: number;
  dir: 1 | -1;
}

/** Split the machine into lines. The first line runs from the source to the dead part. */
function linesOf(parts: readonly Pick<Part, 'fedBy'>[], dead: number): number[][] {
  const main = new Set<number>();
  for (let k: number | null = dead; k !== null && !main.has(k); k = parts[k]?.fedBy ?? null)
    main.add(k);
  const fedFrom = (from: number | null): number[] =>
    parts
      .map((_, i) => i)
      .filter((i) => parts[i]?.fedBy === from)
      .sort((a, b) => Number(main.has(b)) - Number(main.has(a))); // the main line goes first
  const lines: number[][] = [];
  const starts = fedFrom(null);
  for (let first = starts.shift(); first !== undefined; first = starts.shift()) {
    const line: number[] = [];
    for (let k: number | undefined = first; k !== undefined;) {
      line.push(k);
      const [next, ...branches] = fedFrom(k);
      starts.push(...branches);
      k = next;
    }
    lines.push(line);
  }
  return lines;
}

/** Give every part a cell. */
function placeAll(
  parts: readonly Pick<Part, 'fedBy'>[],
  dead: number,
  cols: number,
): { cells: Cell[]; rows: number } {
  const cells: Cell[] = [];
  /** Rows from top to bottom. Each one lists its taken columns and the main row it hangs from. */
  const rows: { taken: Set<number>; under: number | null; id: number }[] = [];
  let nextId = 0;

  for (const line of linesOf(parts, dead)) {
    const parent = cells[parts[line[0] ?? 0]?.fedBy ?? -1];
    let dir: 1 | -1 = parent ? (parent.dir === 1 ? -1 : 1) : 1;
    let col = parent?.col ?? 0;
    const home = rows.find((r) => r.id === parent?.row);
    const under = home ? (home.under ?? home.id) : null;
    for (let done = 0; done < line.length;) {
      const room = dir === 1 ? cols - col : col + 1;
      const run = line.slice(done, done + room);
      const wants = run.map((_, k) => col + k * dir);
      // A branch may share a row with another branch of the same main row.
      let row = rows.find(
        (r) => under !== null && r.under === under && wants.every((c) => !r.taken.has(c)),
      );
      if (!row) {
        row = { taken: new Set(), under, id: nextId++ };
        const last = rows.findLastIndex((r) => r.id === under || r.under === under);
        rows.splice(under === null ? rows.length : last + 1, 0, row);
      }
      for (const [k, i] of run.entries()) {
        cells[i] = { row: row.id, col: col + k * dir, dir };
        row.taken.add(col + k * dir);
      }
      done += run.length;
      col = dir === 1 ? cols - 1 : 0;
      dir = dir === 1 ? -1 : 1;
    }
  }
  const order = new Map(rows.map((r, at) => [r.id, at]));
  return {
    cells: cells.map((c) => ({ ...c, row: order.get(c.row) ?? 0 })),
    rows: rows.length,
  };
}

/** Pick how many columns fit, then even out the rows (7 parts: 4 + 3, not 5 + 2). */
function columnsFor(width: number, longest: number, style: Style): number {
  const { gap, edge, ideal } = SIZES[style];
  const room = Math.floor((width - 2 * edge + gap) / (ideal + gap));
  const fit = Math.min(MOST_COLUMNS, Math.max(1, room));
  return Math.ceil(longest / Math.ceil(longest / fit));
}

/**
 * Lay out a diagram for this width. `dead` is the part that is not working. `art` is the height
 * of each picture: a number, or a rule that picks one once the number of rows is known.
 */
export function layOut(
  parts: readonly Pick<Part, 'fedBy'>[],
  dead: number,
  width: number,
  art: number | ((rows: number) => number) = 104,
  style: Style = 'words',
): Layout {
  const { gap, edge, most, labelH, tagH, rowGap } = SIZES[style];
  const depth = depths(parts);
  const cols = columnsFor(width, Math.max(...depth, 0) + 1, style);
  // A machine with few parts can have larger ones.
  const w = Math.min(
    cols > 3 ? most : most * 1.25,
    Math.floor((width - 2 * edge - (cols - 1) * gap) / cols),
  );
  const left = Math.max(edge, Math.floor((width - cols * w - (cols - 1) * gap) / 2));

  const { cells, rows } = placeAll(parts, dead, cols);
  const tall = typeof art === 'number' ? art : art(rows);
  const tagTop = tall + labelH + (tagH ? TAG_GAP : 0);
  const rowH = tagTop + tagH + rowGap;

  const spots = parts.map((_, i): Spot => {
    const { row, col, dir } = cells[i] ?? { row: 0, col: 0, dir: 1 };
    const flipped = dir === -1;
    const x = left + col * (w + gap);
    const y = row * rowH;
    const stand = { x: x + w / 2, y: y + tall * STANDS_AT };
    // Nothing leaves the last part of a line, so it is checked on the part itself.
    const last = !parts.some((p) => p.fedBy === i);
    const probe = last ? stand : { x: flipped ? x - gap / 2 : x + w + gap / 2, y: stand.y };
    return { i, x, y, flipped, depth: depth[i] ?? 0, stand, probe };
  });
  const box = { w, art: tall, labelH, tagTop, tagH };
  return {
    spots,
    wires: wiresFor(parts, spots),
    width,
    height: rows * rowH - rowGap,
    rows,
    between: w + gap,
    box,
  };
}

/** Leave the part, reach the test point, go down if needed, then into the next part. */
function wiresFor(parts: readonly Pick<Part, 'fedBy'>[], spots: Spot[]): Wire[] {
  return spots.flatMap((to) => {
    const from = spots[parts[to.i]?.fedBy ?? -1];
    if (!from) return [];
    const turn = { x: from.probe.x, y: to.stand.y };
    const at = from.y === to.y ? [from.stand, to.stand] : [from.stand, from.probe, turn, to.stand];
    return [{ from: from.i, to: to.i, at }];
  });
}
