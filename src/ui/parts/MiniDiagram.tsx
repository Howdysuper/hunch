/**
 * MiniDiagram.tsx
 * What it does: a small picture of a machine for lists of cases.
 * Why it exists: cover the words, and you can still spot the coffee maker. It is the flat board's
 * own picture, so a machine someone just typed gets one too.
 */
import { useMemo, type JSX } from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Moment } from '../../game/round';
import { layOut } from '../board/layout';
import { Picture } from '../board/Picture';
import s from './mini.module.css';

/** Drawn at this size, then shrunk to fit. */
const WIDTH = 520;

export function MiniDiagram({ c, moment }: { c: Machine; moment?: Moment }): JSX.Element {
  const plan = useMemo(() => layOut(c.parts, c.dead, WIDTH, 104, 'picture'), [c]);
  return (
    <div className={s.mini} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${Math.max(plan.height, 150)}`}>
        <foreignObject width={WIDTH} height={plan.height} y={Math.max(0, (150 - plan.height) / 2)}>
          <Picture c={c} plan={plan} {...(moment ? { moment } : {})} />
        </foreignObject>
      </svg>
    </div>
  );
}
