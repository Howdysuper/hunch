/**
 * CaseCoach.tsx
 * What it does: says how good a drawing is as a puzzle, and can reveal the best first move.
 * Why it exists: a case where checking in order is nearly perfect does not teach much, and
 * the person building it cannot see that without the engine.
 */
import type { JSX } from 'react';
import { count } from '../../engine/solver';
import type { Case } from '../../engine/types';
import { minutes, percent } from '../../game/words';
import type { Study } from '../../worker/jobs';
import ui from '../parts/ui.module.css';
import s from './build.module.css';

/** Below this, checking in order is nearly as good as the best plan. */
const TEACHES_LITTLE = 0.1;

interface CaseCoachProps {
  c: Case;
  study: Study;
  showBest: boolean;
  onShowBest: () => void;
}

/** What the best first move does, in one sentence built from this case. */
function whyFirst(c: Case, study: Study): string {
  const { kind, i } = study.bestFirst;
  if (kind === 'swap')
    return `${study.bestFirstName}. At ${minutes(c.parts[i]?.swapMin ?? 0)}, fixing the likely part first beats any check.`;
  const t = c.tests[i];
  const cleared = c.parts.filter((_, k) => ((c.start & (t?.failMask ?? 0)) >> k) & 1);
  const names = cleared.map((p) => p.name);
  const last = names.pop() ?? '';
  const list = names.length ? `${names.join(', ')} and ${last}` : last;
  return `${study.bestFirstName}. It takes ${minutes(t?.min ?? 0)}, and if it reads good it clears ${list}.`;
}

export function CaseCoach({ c, study, showBest, onShowBest }: CaseCoachProps): JSX.Element {
  const easy = study.headroom < TEACHES_LITTLE;
  return (
    <section className={s.coach} aria-label="How this case plays">
      <p>
        <strong>
          {count(c.start)} suspects. The best plan is {percent(study.headroom)} faster than checking
          in order
        </strong>{' '}
        (<span className="num">{minutes(study.value)}</span> on average, against{' '}
        <span className="num">{minutes(study.inOrder)}</span>).
        {easy && ' That is close, so it may be too easy. A quick check far down the line helps.'}
      </p>
      {study.lookAlikes.map((group) => (
        <p key={group.join()} className={ui.error}>
          No check can tell {group.join(' and ')} apart. Add a check to {group[0]}.
        </p>
      ))}
      {showBest && (
        <p role="status" className={ui.note}>
          <strong>Best first move:</strong> {whyFirst(c, study)}
        </p>
      )}
      <button type="button" className={ui.button} aria-pressed={showBest} onClick={onShowBest}>
        {showBest ? 'Hide the best first move' : 'Show the best first move'}
      </button>
    </section>
  );
}
