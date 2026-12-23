/**
 * Review.tsx
 * What it does: shows what each move cost, why, and what perfect play would have done.
 * Why it exists: this is where the learning happens. It opens on the most expensive move, and
 * the diagram goes back to that moment so you can see what you knew at the time.
 */
import { useRef, useState, type JSX } from 'react';
import type { Action, Case, Grade } from '../../engine/types';
import { moveName } from '../../game/explain';
import { HABITS } from '../../game/habits';
import { totalMinutes, type Review as ReviewData, type ReviewedMove } from '../../game/review';
import { momentOf, type Round } from '../../game/round';
import { minutes } from '../../game/words';
import { Board } from '../board/Board';
import { Tape, type Block } from '../parts/Tape';
import ui from '../parts/ui.module.css';
import { AfterReview } from './AfterReview';
import s from './review.module.css';

/** Kind words for each grade. "You already knew this" is said in the reason. */
const GRADE_WORDS: Record<Grade, string> = {
  best: 'Best',
  good: 'Good',
  slip: 'Slip',
  miss: 'Miss',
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
  const [at, setAt] = useState(review.worst ?? 0);
  const move = review.moves[at];
  const diagram = useRef<HTMLElement>(null);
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
        </div>
        <p className={s.score}>
          <strong className="num">{review.score}</strong>
          <span>decision score out of 100. It grades your choices, not your luck.</span>
        </p>
      </header>

      <Tape
        span={span}
        rows={[
          { label: 'You', blocks: yours },
          { label: 'Perfect play for this fault', blocks: perfect },
        ]}
      />

      <p className={s.perfect}>
        Perfect play: {review.perfect.map((a) => moveName(c, a)).join(', then ')}.
      </p>

      <div className={s.split}>
        <section ref={diagram} className={s.moment} aria-label="The diagram at this move">
          <div className={s.steps}>
            <h2>
              Before move {at + 1} of {review.moves.length}
            </h2>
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
              disabled={at === review.moves.length - 1}
              onClick={() => setAt(at + 1)}
            >
              Next
            </button>
          </div>
          {move && (
            <Board
              c={c}
              moment={momentOf(round, at)}
              played={move.action}
              better={move.recommends ?? undefined}
            />
          )}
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

/** Say what matters most first. */
function headline(r: ReviewData): string {
  if (r.totalLost < 1e-6) return 'Perfect play';
  const lucky = r.moves.at(-1)?.text.startsWith('Lucky');
  if (lucky) return `Fixed in ${minutes(r.yourMinutes)}, with some luck`;
  return `Fixed in ${minutes(r.yourMinutes)}. Perfect play takes ${minutes(r.perfectMinutes)}.`;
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
        <span className="num">{minutes(review.totalLost)}</span> you lost. {habit.idea}
      </p>
    </div>
  );
}
