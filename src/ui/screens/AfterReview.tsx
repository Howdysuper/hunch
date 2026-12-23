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

export function AfterReview({ round, review }: { round: Round; review: Review }): JSX.Element {
  const again = useGame((g) => g.again);
  const { source } = round;
  const next = nextAfter(source);
  const lesson = source.kind === 'lesson' ? lessonById(source.id) : undefined;
  return (
    <section className={s.after} aria-label="What next">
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
        {next && (
          <a className={`${ui.button} ${ui.main}`} href={linkTo('play', { ...next })}>
            {'lesson' in next ? 'Next lesson' : 'Next case'}
          </a>
        )}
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
