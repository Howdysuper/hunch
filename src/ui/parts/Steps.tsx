/**
 * Steps.tsx
 * What it does: how to play, in three steps, each with a copy of a real label beside it.
 * Why it exists: the welcome sheet and the "How it works" screen say the same thing, once.
 */
import type { JSX } from 'react';
import { Tally } from '../board/Tally';
import b from '../board/board.module.css';
import s from './steps.module.css';

interface TagProps {
  name: string;
  marks: number;
  fix: number;
  state: 'suspect' | 'cleared';
}

/** A copy of a job tag from the bench. */
function Tag({ name, marks, fix, state }: TagProps): JSX.Element {
  return (
    <span className={b.part} data-state={state}>
      <span className={b.name}>{name}</span>
      <span className={b.state}>{state}</span>
      <Tally count={marks} />
      <span className={`${b.cost} num`}>fix {fix} min</span>
    </span>
  );
}

/** The labels are only pictures here, so screen readers skip them and read the words. */
export function Steps(): JSX.Element {
  return (
    <ol className={s.steps}>
      <li>
        <div className={s.sample} aria-hidden="true">
          <span className={b.check} data-flipped="false">
            <span className={b.question}>Does power reach the bulb?</span>
            <span className={`${b.time} num`}>1 min</span>
          </span>
        </div>
        <h3>1. Run a check</h3>
        <p>Blue tags are checks. Each one costs minutes, and its answer clears some parts.</p>
      </li>
      <li>
        <div className={s.sample} aria-hidden="true">
          <Tag name="Switch" marks={3} fix={9} state="cleared" />
          <Tag name="Bulb" marks={4} fix={4} state="suspect" />
        </div>
        <h3>2. Follow the suspects</h3>
        <p>
          Orange parts could be broken. Green parts are cleared. The marks count past failures: more
          marks, more likely.
        </p>
      </li>
      <li>
        <div className={s.sample} aria-hidden="true">
          <span className={b.replace}>
            Replace Bulb <span className="num">4 min</span>
          </span>
        </div>
        <h3>3. Fix the broken part</h3>
        <p>Tap a part to replace it. A wrong guess costs its minutes too.</p>
      </li>
    </ol>
  );
}
