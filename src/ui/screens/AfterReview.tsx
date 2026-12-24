/**
 * AfterReview.tsx
 * What it does: offers what to do next, and shows a lesson's one idea.
 * Why it exists: the next step depends on where the round came from: the next case, the next
 * lesson, or sending a result to a teacher.
 */
import { lazy, Suspense, type JSX } from 'react';
import { lessonById } from '../../cases/lessons';
import { HABITS } from '../../game/habits';
import type { Review } from '../../game/review';
import type { Round } from '../../game/round';
import { nextAfter } from '../../game/sources';
import ui from '../parts/ui.module.css';
import { linkTo } from '../router';
import { useGame } from '../store';
import s from './review.module.css';

// Only class mode needs QR codes, so everyone else skips that download.
const SendResult = lazy(() => import('../class/SendResult'));

/** The one thing to do next, at the top of the review where nobody can miss it. */
export function NextStep({ round }: { round: Round }): JSX.Element {
  const watch = useGame((g) => g.watch);
  const look = `${ui.button} ${ui.main} ${s.next}`;
  if (round.source.kind === 'class')
    return (
      <button
        type="button"
        className={look}
        onClick={() => document.getElementById('next')?.scrollIntoView()}
      >
        Send your result
      </button>
    );
  const next = nextAfter(round.source);
  return (
    <div className={ui.row}>
      {next && (
        <a className={look} href={linkTo('play', { ...next })}>
          {'lesson' in next ? 'Next lesson' : 'Next case'}
        </a>
      )}
      <button type="button" className={`${ui.button} ${s.next}`} onClick={watch}>
        Watch Wren fix this one
      </button>
    </div>
  );
}

export function AfterReview({ round, review }: { round: Round; review: Review }): JSX.Element {
  const again = useGame((g) => g.again);
  const { source } = round;
  const lesson = source.kind === 'lesson' ? lessonById(source.id) : undefined;
  return (
    <section id="next" className={s.after} aria-label="What next">
      {lesson && (
        <p className={ui.note}>
          <strong>The idea:</strong> {HABITS[lesson.habit].idea}
        </p>
      )}
      {source.kind === 'class' && (
        <Suspense fallback={null}>
          <SendResult source={source} round={round} review={review} />
        </Suspense>
      )}
      <div className={ui.row}>
        {source.kind !== 'class' && (
          <button type="button" className={ui.button} onClick={again}>
            {source.kind === 'lesson' ? 'Try it again' : 'Same machine, new fault'}
          </button>
        )}
        <a className={ui.button} href={linkTo('build')}>
          Build your own machine
        </a>
      </div>
    </section>
  );
}
