/**
 * Tally.tsx
 * What it does: draws a count as tally marks, in fives.
 * Why it exists: "6 marks in the repair log" is easier to compare at a glance than a chance,
 * and it is exactly what the weight means.
 */
import type { JSX } from 'react';
import s from './board.module.css';

const STEP = 5; // space between marks
const TALL = 14;

export function Tally({ count }: { count: number }): JSX.Element {
  const marks = Array.from({ length: count }, (_, k) => {
    const x = 2 + Math.floor(k / 5) * (STEP * 5 + 2);
    // The fifth mark crosses the four before it.
    return k % 5 === 4
      ? `M${x - 2} ${TALL - 2}L${x + STEP * 3 + 3} 3`
      : `M${x + (k % 5) * STEP} 1V${TALL}`;
  });
  const width = Math.ceil(count / 5) * (STEP * 5 + 2);
  return (
    <svg className={s.tally} width={width} height={TALL + 1} aria-hidden="true">
      <path d={marks.join('')} />
    </svg>
  );
}
