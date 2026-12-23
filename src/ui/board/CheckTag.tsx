/**
 * CheckTag.tsx
 * What it does: one check, tied to a test point on the wire. Press it to run the check.
 * Why it exists: pointing at a check lights up everything it covers, so a learner can see what
 * the answer will rule out before spending the minutes.
 */
import type { JSX } from 'react';
import type { Test } from '../../engine/types';
import s from './board.module.css';

interface CheckTagProps {
  test: Test | undefined;
  reading: 'good' | 'bad' | null;
  flipped: boolean;
  height: number;
  played: boolean;
  better: boolean;
  onAim: (on: boolean) => void;
  onRun: (() => void) | undefined;
}

export function CheckTag(props: CheckTagProps): JSX.Element | null {
  const { test, reading, flipped, height, played, better, onAim, onRun } = props;
  if (!test) return null;
  const result = reading && `${test[reading]}, ${reading}`;
  return (
    <button
      type="button"
      className={s.check}
      style={{ height }}
      data-reading={reading ?? 'none'}
      data-flipped={flipped}
      data-played={played}
      data-better={better}
      disabled={!onRun}
      aria-label={`${test.name} ${test.min} min.${result ? ` Read: ${result}.` : ''}`}
      onClick={onRun}
      onPointerEnter={() => onAim(true)}
      onPointerLeave={() => onAim(false)}
      onFocus={() => onAim(true)}
      onBlur={() => onAim(false)}
    >
      <span className={s.question}>{test.name}</span>
      {reading ? (
        <span className={`${s.reading} num`}>
          {test[reading]} <span className={s.verdict}>{reading}</span>
        </span>
      ) : (
        <span className={`${s.time} num`}>{test.min} min</span>
      )}
    </button>
  );
}
