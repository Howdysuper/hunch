/**
 * Review.tsx
 * What it does: shows what each move cost, why, and what the best plan would have done.
 * Why it exists: this is where the learning happens. It opens on the most expensive move, and
 * the diagram goes back to that moment so you can see what you knew at the time.
 */
import { useEffect, useMemo, useState, type CSSProperties, type JSX } from 'react';
import { count } from '../../engine/solver';
import type { Action, Case, Grade } from '../../engine/types';
import { moveName } from '../../game/explain';
import { HABITS } from '../../game/habits';
import {
  totalMinutes,
  whereTimeWent,
  type Review as ReviewData,
  type ReviewedMove,
} from '../../game/review';
import { momentOf, type Round } from '../../game/round';
import { minutes, plural } from '../../game/words';
import { Board } from '../board/Board';
import { Digits } from '../parts/Digits';
import { MiniDiagram } from '../parts/MiniDiagram';
import { Tape, type Block } from '../parts/Tape';
import ui from '../parts/ui.module.css';
import { AfterReview, NextStep } from './AfterReview';
import s from './review.module.css';

/** Plain words for each grade. "You already knew this" is said in the reason. */
const GRADE_WORDS: Record<Grade, string> = {
  best: 'Best',
  good: 'Good',
  slip: 'Slower',
  miss: 'Much slower',
  wasted: 'Wasted',
};

/** Moves that cost real time are striped; the rest are green. */
const toneOf = (g: Grade): Block['tone'] => (g === 'best' || g === 'good' ? 'good' : 'lost');

const sameMove = (a: Action, b: Action): boolean => a.kind === b.kind && a.i === b.i;

interface ReviewProps {
  round: Round;
  review: ReviewData;
}

export function Review({ round, review }: ReviewProps): JSX.Element {
  const { c } = round;
  // The bench may have left the page scrolled down. The braces matter: new browsers return a
  // promise from scrollTo, and React would take it for a cleanup function and stop the app.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  // The review is a place on your own tape: a minute. The move follows from it.
  const starts = [0];
  for (const m of review.moves) starts.push((starts.at(-1) ?? 0) + m.minutes);
  const [time, setTime] = useState(starts[review.worst ?? 0] ?? 0);
  const at = starts.findLastIndex((start) => start <= time);
  const setAt = (k: number): void => setTime(starts[k] ?? 0);
  const done = at === review.moves.length;
  const move = review.moves[at];
  const moment = useMemo(() => momentOf(round, at), [round, at]);
  const span = Math.max(review.yourMinutes, review.perfectMinutes) * 1.04;
  const yours = review.moves.map((m, k) => ({
    label: moveName(c, m.action),
    minutes: m.minutes,
    tone: toneOf(m.grade),
    picked: k === at,
    onPick: () => setAt(k),
  }));
  const perfect = review.perfect.map((a) => ({
    label: moveName(c, a).replace(/[“”]/g, ''),
    minutes: totalMinutes(c, [a]),
    tone: 'good' as const,
  }));

  return (
    <main id="main" className={ui.page}>
      <header className={s.head}>
        <div>
          <h1>{headline(review)}</h1>
          <p className={ui.lead}>
            {c.title}. The fault was: {c.parts[round.fault]?.name}.
          </p>
          <p className={s.why}>{whereTimeWent(review)}</p>
          <NextStep round={round} />
        </div>
        <p className={s.score}>
          <strong>
            <Digits value={review.score} least={3} />
          </strong>
          <span>out of 100 for your choices. Luck does not count.</span>
        </p>
      </header>

      <p className={s.key}>
        Each block is one move, and its width is its minutes. Green was a good move. Orange stripes
        lost time.
      </p>
      <Tape
        span={span}
        rows={[
          { label: 'You', blocks: yours },
          { label: 'The best plan, same fault', blocks: perfect },
        ]}
      />

      <label className={s.scrub} style={{ '--used': review.yourMinutes / span } as CSSProperties}>
        <input
          type="range"
          min={0}
          max={review.yourMinutes}
          value={time}
          onChange={(e) => setTime(e.target.valueAsNumber)}
          aria-valuetext={`${minutes(time)}. ${done ? 'Fixed' : `Before move ${at + 1}`}`}
        />
        <span>Drag to go back in time</span>
      </label>

      <p className={s.perfect}>
        The best plan makes the fastest move on average at every step. It does not know the answer,
        so a lucky guess can beat it. Here:{' '}
        {review.perfect.map((a) => moveName(c, a)).join(', then ')}.
      </p>

      <div className={s.split}>
        <section className={s.moment} aria-label="The diagram at this move">
          <div className={s.steps}>
            <h2>{done ? 'Fixed' : `Before move ${at + 1} of ${review.moves.length}`}</h2>
            <button
              type="button"
              className={ui.button}
              disabled={at === 0}
              onClick={() => setAt(at - 1)}
            >
              Back
            </button>
            <button
              type="button"
              className={ui.button}
              disabled={done}
              onClick={() => setAt(at + 1)}
            >
              Next
            </button>
          </div>
          <Board
            c={c}
            moment={moment}
            played={move?.action}
            better={move?.recommends ?? undefined}
          />
          <Ghost round={round} review={review} time={starts[at] ?? 0} left={count(moment.S)} />
        </section>
        <section aria-label="Your moves">
          <ol className={s.moves}>
            {review.moves.map((m, k) => (
              <MoveRow
                key={k}
                c={c}
                move={m}
                number={k + 1}
                open={k === at}
                onOpen={() => setAt(k)}
              />
            ))}
          </ol>
          {review.topHabit && <HabitNote review={review} />}
        </section>
      </div>

      <AfterReview round={round} review={review} />
    </main>
  );
}

interface GhostProps {
  round: Round;
  review: ReviewData;
  /** Minutes used so far. */
  time: number;
  /** How many suspects you had left at that time. */
  left: number;
}

/** The same machine, at the same minute, if every move had been the best one. */
function Ghost({ round, review, time, left }: GhostProps): JSX.Element {
  const moment = useMemo(() => {
    let used = 0;
    const made = review.perfect.filter((a) => (used += totalMinutes(round.c, [a])) <= time);
    return momentOf({ ...round, moves: made }, made.length);
  }, [round, review, time]);
  const theirs = moment.fixed
    ? 'the best plan had already fixed it'
    : `the best plan was down to ${plural(count(moment.S), 'suspect')}`;
  return (
    <figure className={s.ghost}>
      <MiniDiagram c={round.c} moment={moment} />
      <figcaption>
        After <span className="num">{minutes(time)}</span>, {theirs}.{' '}
        {left === 0 ? 'You had fixed it.' : `You had ${plural(left, 'suspect')}.`}
      </figcaption>
    </figure>
  );
}

/** Say what matters most first. */
function headline(r: ReviewData): string {
  if (r.totalLost < 1e-6) return 'Every move was the best one';
  const fixed = `Fixed in ${minutes(r.yourMinutes)}.`;
  if (r.yourMinutes < r.perfectMinutes)
    return `${fixed} Lucky: the best plan takes ${minutes(r.perfectMinutes)}.`;
  return `${fixed} The best plan takes ${minutes(r.perfectMinutes)}.`;
}

interface MoveRowProps {
  c: Case;
  move: ReviewedMove;
  number: number;
  open: boolean;
  onOpen: () => void;
}

function MoveRow({ c, move, number, open, onOpen }: MoveRowProps): JSX.Element {
  const lost = move.lost < 1e-6 ? 'none lost' : `${minutes(move.lost)} lost`;
  const isBest = sameMove(move.action, move.best);
  return (
    <li data-open={open} data-tone={toneOf(move.grade)}>
      <button type="button" onClick={onOpen} aria-pressed={open}>
        <span className="num">{number}.</span>
        <span>{moveName(c, move.action)}</span>
        <span className={s.grade}>
          {GRADE_WORDS[move.grade]}, <span className="num">{lost}</span>
        </span>
      </button>
      <p>
        {move.text}
        {move.grade === 'best' && !isBest && ' It ties with another move for best.'}
      </p>
    </li>
  );
}

function HabitNote({ review }: { review: ReviewData }): JSX.Element | null {
  if (!review.topHabit) return null;
  const habit = HABITS[review.topHabit];
  return (
    <div className={s.habit}>
      <h2>One habit to work on: {habit.name.toLowerCase()}</h2>
      <p>
        It cost <span className="num">{minutes(review.habits[review.topHabit])}</span> of the{' '}
        <span className="num">{minutes(review.totalLost)}</span> your choices lost. {habit.idea}
      </p>
    </div>
  );
}
