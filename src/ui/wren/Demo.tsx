/**
 * Demo.tsx
 * What it does: "Show me how". Wren finds the fault while you watch: she thinks out loud, moves
 * her hand to a button, and presses it.
 * Why it exists: a new player needs to see how someone decides, not only where the buttons are.
 *
 * She presses the same buttons you will press. The bench does not know that it is her.
 */
import { useEffect, useRef, useState, type CSSProperties, type JSX } from 'react';
import type { Action } from '../../engine/types';
import type { Beat } from '../../game/demo';
import type { Round } from '../../game/round';
import { ask } from '../../worker/client';
import ui from '../parts/ui.module.css';
import { buttonFor, Reach, uncoverBench } from './Reach';
import { Wren } from './Wren';
import s from './strip.module.css';

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

const nameOf = (a: Action): string => `${a.kind}-${a.i}`;

/** Long enough to read it: most people read about four words a second. */
const readingTime = (say: string): number => 1100 + 250 * say.split(' ').length;

/** Everything Wren is going to think, worked out in the background when the round starts. */
function useBeats(round: Round): Beat[] {
  const [beats, setBeats] = useState<Beat[]>([]);
  const first = useRef(round);
  useEffect(() => {
    let current = true;
    void ask('demo', first.current).then((plan) => {
      if (current) setBeats(plan);
    });
    return () => {
      current = false;
    };
  }, []);
  return beats;
}

interface DemoProps {
  round: Round;
  /** Called with the move she is thinking about, so the bench can light it up. */
  onShow: (a: Action | undefined) => void;
  onAgain: () => void;
  /** Watching is over: the player's turn. */
  onEnd: () => void;
}

export function Demo({ round, onShow, onAgain, onEnd }: DemoProps): JSX.Element {
  const beats = useBeats(round);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hurry, setHurry] = useState(false);
  /** Set when a part is open, and her hand moves on to the button inside. */
  const [inside, setInside] = useState(false);
  const [taps, setTaps] = useState(0);
  /** The last thought whose move is made, so "Next" or "Pause" can never make it twice. */
  const made = useRef(-1);
  const wren = useRef<SVGSVGElement>(null);
  const strip = useRef<HTMLElement>(null);
  const beat = beats[at];
  const over = beats.length > 0 && at === beats.length - 1;

  // On a small laptop her strip would hide the last row of parts. Wait until she has something to
  // say, because a new page first jumps to its top.
  const ready = beats.length > 0;
  useEffect(() => {
    if (ready) uncoverBench(strip.current);
  }, [ready]);
  useEffect(() => onShow(beat?.at), [beat, onShow]);

  // One thought: time to read it, then the press if there is one, then the next thought.
  useEffect(() => {
    if (!beat || over || paused) return;
    let current = true;
    const press = async (button: string, isMove: boolean): Promise<void> => {
      setTaps((n) => n + 1);
      await wait(170); // the finger is down
      if (!current) return;
      if (isMove) made.current = at;
      buttonFor(button)?.click();
    };
    void (async () => {
      await wait(hurry ? 0 : readingTime(beat.say));
      if (beat.at && beat.press && current && made.current < at) {
        const isSwap = beat.at.kind === 'swap';
        if (!buttonFor('confirm')) await press(nameOf(beat.at), !isSwap);
        // Replacing a part takes a second press, the same as it does for you.
        if (isSwap && current) {
          setInside(true);
          await wait(850);
          if (current) await press('confirm', true);
        }
        await wait(500);
      }
      if (!current) return;
      setInside(false);
      setHurry(false);
      setAt(at + 1);
    })();
    return () => {
      current = false;
    };
  }, [at, beat, over, paused, hurry]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onEnd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEnd]);

  const again = (): void => {
    onAgain();
    made.current = -1;
    setAt(0);
  };

  return (
    <>
      <section ref={strip} className={s.strip} data-strip aria-label="Wren shows you how">
        <Wren ref={wren} mood={beat?.mood ?? 'look'} className={s.figure} />
        <div className={s.bubble}>
          <ol className={s.beats} aria-hidden="true" data-paused={paused}>
            {beats.map((b, k) => (
              <li
                key={k}
                data-when={k < at || over ? 'done' : k === at ? 'now' : 'later'}
                style={{ '--time': `${readingTime(b.say)}ms` } as CSSProperties}
              />
            ))}
          </ol>
          <p aria-live="polite">
            <Thought key={at} say={beat?.say ?? 'Mhmm...'} />
          </p>
        </div>
        <div className={s.controls}>
          {over ? (
            <>
              <button type="button" className={`${ui.button} ${ui.main}`} autoFocus onClick={onEnd}>
                My turn
              </button>
              <button type="button" className={ui.button} onClick={again}>
                Watch again
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`${ui.button} ${ui.main}`}
                autoFocus
                onClick={() => {
                  setPaused(false);
                  setHurry(true);
                }}
              >
                Next
              </button>
              <button type="button" className={ui.button} onClick={() => setPaused(!paused)}>
                {paused ? 'Play' : 'Pause'}
              </button>
              <button type="button" className={ui.button} onClick={onEnd}>
                Skip
              </button>
            </>
          )}
        </div>
      </section>
      <Reach
        to={inside ? 'confirm' : beat?.at ? nameOf(beat.at) : null}
        {...{ taps, wren, strip }}
      />
    </>
  );
}

/** Her words arrive one at a time, with a pause where a person would take one. */
function Thought({ say }: { say: string }): JSX.Element {
  const words = say.split(' ');
  const starts = [0];
  for (const w of words)
    starts.push((starts.at(-1) ?? 0) + (/[.?!]”?$/.test(w) ? 380 : /[,:]$/.test(w) ? 200 : 70));
  return (
    <>
      {words.map((w, k) => (
        <span key={k} className={s.word} style={{ animationDelay: `${starts[k] ?? 0}ms` }}>
          {w}{' '}
        </span>
      ))}
    </>
  );
}
