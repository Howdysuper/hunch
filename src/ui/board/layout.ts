/**
 * layout.ts
 * What it does: decides where each part and wire goes on the diagram.
 * Why it exists: the diagram draws itself from "what feeds what", at any screen width.
 *
 * How: the main line runs from the source to the part that is not working. Side branches get
 * their own row underneath. When a line is too long for the screen it folds back on itself,
 * like a garden hose on a wall: left to right, then right to left.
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
  /** Where the test point sits on the wire leaving this part. */
  probe: { x: number; y: number };
}

export interface Wire {
  from: number;
  to: number;
  path: string;
}

export interface Layout {
  spots: Spot[];
  wires: Wire[];
  width: number;
  height: number;
  /** Size of a part box, and of the check tag under it. */
  box: { w: number; h: number; tagTop: number; tagH: number };
}

const GAP = 40; // between columns; the test points sit in the middle of it
const EDGE = 28; // room at each side for wires that fold back
const DEAD_END = 10; // a part that feeds nothing has a short stub, clear of other wires
const ROW_GAP = 26;
const NARROW = 190; // boxes slimmer than this need taller text areas
const IDEAL_BOX = 200;
const MAX_BOX = 300;
const TWO_COLUMNS_FROM = 330; // narrower than this, use one column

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

/** Give every part a lane. The line to the dead part keeps lane 0. */
function lanes(parts: readonly Pick<Part, 'fedBy'>[], dead: number): number[] {
  const main = new Set<number>();
  for (let k: number | null = dead; k !== null && !main.has(k); k = parts[k]?.fedBy ?? null)
    main.add(k);
  const lane = parts.map(() => 0);
  let next = 0;
  const place = (i: number, own: number): void => {
    lane[i] = own;
    const kids = parts.map((_, k) => k).filter((k) => parts[k]?.fedBy === i);
    kids.sort((a, b) => Number(main.has(b)) - Number(main.has(a))); // main line goes first
    kids.forEach((k, order) => place(k, order === 0 ? own : next++));
  };
  const roots = parts.map((_, i) => i).filter((i) => parts[i]?.fedBy === null);
  roots.sort((a, b) => Number(main.has(b)) - Number(main.has(a)));
  roots.forEach((r) => place(r, next++));
  return lane;
}

/** Pick how many columns fit, then even out the rows (7 parts: 4 + 3, not 5 + 2). */
function columnsFor(width: number, longest: number): number {
  if (width < TWO_COLUMNS_FROM) return 1;
  const fit = Math.min(5, Math.max(2, Math.floor((width - 2 * EDGE + GAP) / (IDEAL_BOX + GAP))));
  return Math.ceil(longest / Math.ceil(longest / fit));
}

/** Lay out a diagram for this width. `dead` is the part that is not working. */
export function layOut(parts: readonly Pick<Part, 'fedBy'>[], dead: number, width: number): Layout {
  const depth = depths(parts);
  const lane = lanes(parts, dead);
  const cols = columnsFor(width, Math.max(...depth, 0) + 1);
  const w = Math.min(MAX_BOX, Math.floor((width - 2 * EDGE - (cols - 1) * GAP) / cols));
  const left = Math.max(EDGE, Math.floor((width - cols * w - (cols - 1) * GAP) / 2));
  const h = w < NARROW ? 104 : 68;
  const box = { w, h, tagTop: h + 10, tagH: w < NARROW ? 88 : 50 };
  const rowH = box.tagTop + box.tagH + ROW_GAP;

  // A band is one pass across the screen. Inside a band, each lane in use gets a row.
  const bandOf = (i: number): number => Math.floor((depth[i] ?? 0) / cols);
  const bands = Math.max(...parts.map((_, i) => bandOf(i)), 0) + 1;
  const spots: Spot[] = [];
  let top = 0;
  for (let band = 0; band < bands; band++) {
    const here = parts.map((_, i) => i).filter((i) => bandOf(i) === band);
    const used = [...new Set(here.map((i) => lane[i] ?? 0))].sort((a, b) => a - b);
    const flipped = band % 2 === 1;
    for (const i of here) {
      const step = (depth[i] ?? 0) % cols;
      const x = left + (flipped ? cols - 1 - step : step) * (w + GAP);
      const y = top + used.indexOf(lane[i] ?? 0) * rowH;
      const reach = parts.some((p) => p.fedBy === i) ? GAP / 2 : DEAD_END;
      const probe = { x: flipped ? x - reach : x + w + reach, y: y + h / 2 };
      spots.push({ i, x, y, flipped, depth: depth[i] ?? 0, probe });
    }
    top += used.length * rowH;
  }
  spots.sort((a, b) => a.i - b.i);
  return { spots, wires: wiresFor(parts, spots, box), width, height: top - ROW_GAP, box };
}

function wiresFor(
  parts: readonly Pick<Part, 'fedBy'>[],
  spots: Spot[],
  box: Layout['box'],
): Wire[] {
  return spots.flatMap((to) => {
    const from = spots[parts[to.i]?.fedBy ?? -1];
    if (!from) return [];
    const startX = from.flipped ? from.x : from.x + box.w;
    const endX = to.flipped ? to.x + box.w : to.x;
    const endY = to.y + box.h / 2;
    // Leave the part, reach the test point, go down if needed, then into the next part.
    const path = `M${startX} ${from.probe.y}H${from.probe.x}V${endY}H${endX}`;
    return [{ from: from.i, to: to.i, path }];
  });
}
