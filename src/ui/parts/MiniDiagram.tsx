/**
 * MiniDiagram.tsx
 * What it does: a tiny outline of a machine for lists of cases.
 * Why it exists: the shape of the wiring tells you more about a case than an icon would. It
 * uses the same layout as the real diagram.
 */
import { useMemo, type JSX } from 'react';
import type { Case } from '../../engine/types';
import { has } from '../../engine/solver';
import { layOut } from '../board/layout';
import s from './mini.module.css';

export function MiniDiagram({ c }: { c: Case }): JSX.Element {
  const plan = useMemo(() => layOut(c.parts, c.dead, 1000), [c]);
  return (
    <svg className={s.mini} viewBox={`0 0 ${plan.width} ${plan.height}`} aria-hidden="true">
      {plan.wires.map((w) => (
        <path key={w.to} d={w.path} />
      ))}
      {plan.spots.map((p) => (
        <rect
          key={p.i}
          x={p.x}
          y={p.y}
          width={plan.box.w}
          height={plan.box.h}
          data-suspect={has(c.start, p.i)}
        />
      ))}
    </svg>
  );
}
