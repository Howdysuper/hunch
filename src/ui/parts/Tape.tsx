/**
 * Tape.tsx
 * What it does: shows minutes as lengths on a measuring tape, one block for each move.
 * Why it exists: "29 minutes against 7" is a number. Two tapes side by side show where the
 * time went. During play there is one tape; in the review, yours lies above the best plan's.
 */
import type { JSX } from 'react';
import { minutes } from '../../game/words';
import s from './tape.module.css';

export interface Block {
  label: string;
  minutes: number;
  tone: 'check' | 'replace' | 'lost' | 'good';
  /** Makes the block a button. */
  onPick?: () => void;
  picked?: boolean;
}

export interface TapeRow {
  label: string;
  blocks: Block[];
}

/** A block needs this share of the tape before its name fits inside. */
const ROOM_FOR_WORDS = 0.12;

/** Distance between printed numbers: short tapes count by 1 or 2, long ones by 5, 10 or more. */
function numberEvery(span: number): number {
  return [1, 2, 5, 10, 20, 50, 100].find((n) => span / n <= 10) ?? 200;
}

interface TapeProps {
  rows: TapeRow[];
  span: number;
  /** During play the total is already at the top, so the tape is thinner and has no label. */
  slim?: boolean;
}

export function Tape({ rows, span, slim = false }: TapeProps): JSX.Element {
  const every = numberEvery(span);
  // Stop before the very end, where a number would be cut off.
  const marks = Array.from({ length: Math.floor((span * 0.96) / every) + 1 }, (_, k) => k * every);
  const at = (n: number): string => `${(100 * n) / span}%`;
  return (
    <div className={s.tape} data-slim={slim}>
      {rows.map((row) => (
        <div key={row.label} className={s.row}>
          <p className={slim ? 'hidden' : s.label}>
            {row.label}{' '}
            <span className="num">{minutes(row.blocks.reduce((t, b) => t + b.minutes, 0))}</span>
          </p>
          <ol className={s.blocks}>
            {row.blocks.map((b, k) => (
              <li
                key={k}
                style={{ width: at(b.minutes) }}
                data-tone={b.tone}
                data-picked={b.picked}
              >
                {b.onPick ? (
                  <button
                    type="button"
                    onClick={b.onPick}
                    aria-pressed={b.picked ?? false}
                    aria-label={`Move ${k + 1}: ${b.label}, ${minutes(b.minutes)}`}
                  >
                    <span>{k + 1}</span>
                  </button>
                ) : (
                  <span title={b.label}>
                    <span className="hidden">{`${b.label}, ${minutes(b.minutes)}`}</span>
                    {b.minutes / span > ROOM_FOR_WORDS && <span aria-hidden="true">{b.label}</span>}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <div className={`${s.scale} num`} aria-hidden="true">
        {marks.map((m) => (
          <span key={m} style={{ left: at(m) }}>
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}
