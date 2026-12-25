/**
 * Coach.tsx
 * What it does: after every move, puts it next to the best move there was, and says why that one
 * was faster. Wren's hand points at it on the bench.
 * Why it exists: at the end of a round it is too late to change your next move. Here you see what
 * each move could leave you with while you still remember why you made it.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type JSX } from 'react';
import type { Coaching, Lane, Outcome } from '../../game/coach';
import type { Mood } from '../../game/demo';
import type { Grade } from '../../engine/types';
import { momentOf, type Round } from '../../game/round';
import { minutes, plural } from '../../game/words';
import { ask } from '../../worker/client';
import ui from '../parts/ui.module.css';
import { Reach, uncoverBench } from './Reach';
import { Wren } from './Wren';
import s from './strip.module.css';

const FACE: Record<Grade, Mood> = {
  best: 'happy',
  good: 'look',
  slip: 'doubt',
  miss: 'oops',
  wasted: 'oops',
};

/** Time to watch the parts being crossed off, before her strip covers the bottom of the bench. */
const LET_THEM_LOOK = 900;

export interface CoachState {
  /** What she says about the last move, or null while there is nothing to say. */
  about: Coaching | null;
  /** True while she works out how good the last move was. */
  thinking: boolean;
  /** Is her strip open? If not, the verdict is still on the meter, and pressing it opens this. */
  open: boolean;
  close: () => void;
  reopen: () => void;
}

export function useCoach(round: Round, on: boolean): CoachState {
  const [said, setSaid] = useState<{ round: Round; about: Coaching | null } | null>(null);
  /** The round in which the player has had time to look at the bench. */
  const [looked, setLooked] = useState<Round | null>(null);
  /** The round in which the player waved her away. She may not even have spoken yet. */
  const [quiet, setQuiet] = useState<Round | null>(null);
  useEffect(() => {
    const made = round.moves.length;
    const last = round.moves.at(-1);
    if (!on || !last) return;
    let current = true;
    const [before, now] = [momentOf(round, made - 1), momentOf(round)];
    const look = setTimeout(() => setLooked(round), LET_THEM_LOOK);
    // The meter shows the verdict as soon as it is known, even while the 3D bench is still loading.
    void ask('coach', round.c, before.S, last, now.fixed ? 0 : now.S)
      .then((about) => {
        if (current) setSaid({ round, about });
      })
      .catch(() => {
        // Without the coach the game still works, but the meter must not say "checking" forever.
        if (current) setSaid({ round, about: null });
      });
    return () => {
      current = false;
      clearTimeout(look);
    };
  }, [round, on]);
  // A new move makes a new round, so an old answer is never shown.
  const close = useCallback(() => setQuiet(round), [round]);
  /** Pressing the verdict opens the strip at once, with no time to look first. */
  const reopen = useCallback(() => {
    setLooked(round);
    setQuiet(null);
  }, [round]);
  const answered = said?.round === round;
  const about = on && answered ? said.about : null;
  const thinking = on && !answered && round.moves.length > 0;
  const open = about !== null && looked === round && quiet !== round;
  return { about, thinking, open, close, reopen };
}

interface CoachProps {
  about: Coaching;
  fixed: boolean;
  onClose: () => void;
}

export function Coach({ about, fixed, onClose }: CoachProps): JSX.Element {
  const { grade, title, why, rule, yours, better, lost } = about;
  const wren = useRef<SVGSVGElement>(null);
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!fixed) uncoverBench(strip.current);
  }, [fixed]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const target = better && !fixed ? `${better.action.kind}-${better.action.i}` : null;
  return (
    <>
      <section
        ref={strip}
        className={`${s.strip} ${s.coach}`}
        data-strip
        data-grade={grade}
        aria-label="Coach"
      >
        <Wren
          ref={wren}
          mood={fixed && grade !== 'best' ? 'doubt' : FACE[grade]}
          className={s.figure}
        />
        <div className={s.words}>
          <h2>{title}</h2>
          <p>{why}</p>
          {rule && (
            <p className={s.rule}>
              <strong>On any machine:</strong> {rule}
            </p>
          )}
        </div>
        <div className={s.lanes}>
          <p className={s.key}>
            How it could turn out. Each <i aria-hidden="true" /> <span className="hidden">dot</span>{' '}
            is a suspect left, then the average minutes still to go.
          </p>
          <LaneRow lane={yours} label="Yours" slowest={yours.total} />
          {better && <LaneRow lane={better} label="Faster" slowest={yours.total} saves={lost} />}
        </div>
        <button type="button" className={`${ui.button} ${ui.main}`} onClick={onClose}>
          Got it
        </button>
      </section>
      {target && <Reach to={target} taps={0} {...{ wren, strip }} />}
    </>
  );
}

interface LaneRowProps {
  lane: Lane;
  label: 'Yours' | 'Faster';
  /** Average minutes of the slower lane, which fills the tape. */
  slowest: number;
  saves?: number;
}

/** One move: what it could leave you with, and how far down the tape you finish on average. */
function LaneRow({ lane, label, slowest, saves }: LaneRowProps): JSX.Element {
  // Rounded so that the two ways add up to 100.
  const first = Math.round(100 * (lane.outcomes[0]?.chance ?? 1));
  return (
    <div className={s.lane} data-label={label}>
      <p className={s.name}>
        <strong>{label}</strong> {lane.name} <span className="num">{minutes(lane.minutes)}</span>
      </p>
      <ul className={s.split}>
        {lane.outcomes.map((o, k) => (
          <li key={o.when} data-when={o.when} style={{ flexGrow: o.chance }}>
            <Leaves outcome={o} percent={k === 0 ? first : 100 - first} />
          </li>
        ))}
      </ul>
      <p className={s.finish} style={{ '--far': lane.total / slowest } as CSSProperties}>
        <span className={s.track} aria-hidden="true" />
        <span>
          Done in <strong className="num">{minutes(lane.total)}</strong> on average
          {saves !== undefined && <em>{minutes(saves)} sooner</em>}
        </span>
      </p>
    </div>
  );
}

/** "33%" and a check mark, or "67%" and one dot for each suspect that would be left. */
function Leaves({ outcome, percent }: { outcome: Outcome; percent: number }): JSX.Element {
  const { when, left, then } = outcome;
  const words =
    when === 'fixed'
      ? 'fixed'
      : when === 'no change'
        ? `nothing new, ${plural(left, 'suspect')} left`
        : `${plural(left, 'suspect')} left`;
  return (
    <>
      <span className="num">{percent}%</span>
      <span className="hidden">chance: {words}</span>{' '}
      <span className={s.dots} aria-hidden="true">
        {when === 'fixed' ? (
          <b>fixed</b>
        ) : (
          Array.from({ length: left }, (_, k) => (
            <i key={k} style={{ '--k': k } as CSSProperties} />
          ))
        )}
      </span>
      {when !== 'fixed' && (
        <span className={`${s.then} num`}>
          <span className="hidden">then </span>
          {minutes(then)}
        </span>
      )}
    </>
  );
}
