/**
 * Call.tsx
 * What it does: "Call it". You see what a check read, and tap every part that it rules out.
 * Why it exists: ruling parts out is the skill under every good move. In a round Hunch does it for
 * you, so this is the place to find out if you can do it yourself.
 */
import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { has } from '../../engine/solver';
import { CALLS, makeCalls, missed, type Call } from '../../game/call';
import { proof } from '../../game/meaning';
import { newRoundNumber } from '../../game/rng';
import { momentOf, type Moment } from '../../game/round';
import { Board } from '../board/Board';
import ui from '../parts/ui.module.css';
import { linkTo } from '../router';
import s from './call.module.css';

export default function CallScreen({ params }: { params: URLSearchParams }): JSX.Element {
  // A number in the address gives the same five again, so a judge can check them.
  const [seed, setSeed] = useState(() => Number(params.get('round')) || newRoundNumber());
  const calls = useMemo(() => makeCalls(seed), [seed]);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const call = calls[at];
  if (!call)
    return (
      <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
        <h1>
          You called {right} of {CALLS}
        </h1>
        <p className={ui.lead}>
          One question works on any machine:{' '}
          <strong>if this part were broken, what would the check read?</strong> If that is not what
          it read, cross the part off.
        </p>
        <div className={ui.row}>
          <button
            type="button"
            className={`${ui.button} ${ui.main}`}
            onClick={() => {
              setSeed(newRoundNumber());
              setAt(0);
              setRight(0);
            }}
          >
            {CALLS} more
          </button>
          <a className={ui.button} href={linkTo('cases')}>
            Play a case
          </a>
        </div>
      </main>
    );
  return (
    <Question
      key={`${seed} ${at}`}
      call={call}
      number={at + 1}
      onNext={(ok) => {
        setRight(right + (ok ? 1 : 0));
        setAt(at + 1);
      }}
    />
  );
}

interface QuestionProps {
  call: Call;
  number: number;
  onNext: (right: boolean) => void;
}

function Question({ call, number, onNext }: QuestionProps): JSX.Element {
  const { round, test, bad, before } = call;
  const { c } = round;
  /** The suspects the player has left. */
  const [kept, setKept] = useState(before);
  const [told, setTold] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (told) answer.current?.focus();
  }, [told]);

  // The board shows the player's list until the answer, and the true one after it.
  const moment = useMemo((): Moment => {
    const now = momentOf(round);
    if (told) return now;
    const parts = now.parts.map((state, i) =>
      has(before, i) ? (has(kept, i) ? 'suspect' : 'cleared') : state,
    );
    return { ...now, S: kept, parts };
  }, [round, before, kept, told]);
  const wrong = missed(call, kept);
  const ok = wrong.length === 0;
  const check = c.tests[test];

  return (
    <main id="main" className={`${ui.page} ${ui.stack}`}>
      <div>
        <p className="num">
          Call {number} of {CALLS}
        </p>
        <h1 ref={title} tabIndex={-1} className={s.title}>
          {c.title}
        </h1>
      </div>
      <section className={s.ask} data-bad={bad} aria-label="The check">
        <p className={s.reading}>
          <span>{check?.name}</span>{' '}
          <strong>{bad ? `${check?.bad} (bad)` : `${check?.good} (good)`}</strong>
        </p>
        {told ? (
          <div className={s.answer}>
            <h2 ref={answer} tabIndex={-1}>
              {ok ? 'You called it.' : 'Not quite.'} {proof(round)?.shows}
            </h2>
            {wrong.length > 0 && (
              <ul>
                {wrong.map((m) => (
                  <li key={m.name}>
                    <strong>{m.name}:</strong> {m.why}
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className={`${ui.button} ${ui.main}`} onClick={() => onNext(ok)}>
              {number === CALLS ? 'See how you did' : 'Next machine'}
            </button>
          </div>
        ) : (
          <div className={s.answer}>
            <p>
              Which parts does that rule out? <strong>Tap each one to cross it off.</strong>
            </p>
            <button
              type="button"
              className={`${ui.button} ${ui.main}`}
              disabled={kept === before}
              onClick={() => setTold(true)}
            >
              Check my answer
            </button>
          </div>
        )}
      </section>
      <Board
        c={c}
        moment={moment}
        flat
        played={{ kind: 'test', i: test }}
        playedLabel="Just checked"
        onCross={told ? undefined : (i) => has(before, i) && setKept(kept ^ (1 << i))}
      />
    </main>
  );
}
