/**
 * ListView.tsx
 * What it does: the same diagram as a plain table, with the same buttons.
 * Why it exists: a picture of wires does not help everyone. Here, what feeds what is written
 * in words, which works with a screen reader and at any zoom.
 */
import type { JSX } from 'react';
import { has } from '../../engine/solver';
import { minutes, plural } from '../../game/words';
import type { BoardProps } from './Board';
import { STATE_WORDS } from './PartBox';
import ui from '../parts/ui.module.css';
import s from './list.module.css';

export function ListView({ c, moment, onAct }: BoardProps): JSX.Element {
  const canAct = onAct && !moment.fixed;
  return (
    <ul className={s.list}>
      {c.parts.map((p, i) => {
        const k = c.tests.findIndex((t) => t.at === i);
        const test = c.tests[k];
        const reading = moment.readings[k];
        const covered = c.parts.filter((_, n) => test && has(test.failMask, n)).map((x) => x.name);
        return (
          <li key={p.name} data-state={moment.parts[i]}>
            <div>
              <h3>{p.name}</h3>
              <p>
                {STATE_WORDS[moment.parts[i] ?? 'aside']}
                {i === c.dead && ', and the part that is not working'}.{' '}
                {p.fedBy === null ? 'The source.' : `Fed by ${c.parts[p.fedBy]?.name ?? ''}.`}{' '}
                {plural(p.prior, 'mark')} for how often it fails.
              </p>
            </div>
            {test && (
              <div>
                <p>
                  {test.name}{' '}
                  {reading && (
                    <strong>
                      {test[reading]} ({reading})
                    </strong>
                  )}
                </p>
                <p className={s.covers}>Covers {covered.join(', ')}.</p>
              </div>
            )}
            {canAct && (
              <div className={s.actions}>
                {test && (
                  <button
                    type="button"
                    className={ui.button}
                    data-move={`test-${k}`}
                    onClick={() => onAct({ kind: 'test', i: k })}
                  >
                    Check <span className="hidden">{test.name}</span> {minutes(test.min)}
                  </button>
                )}
                <button
                  type="button"
                  className={ui.button}
                  data-move={`swap-${i}`}
                  onClick={() => onAct({ kind: 'swap', i })}
                >
                  {p.fix ?? 'Replace'} {!p.fix && <span className="hidden">{p.name}</span>}{' '}
                  {minutes(p.swapMin)}
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
