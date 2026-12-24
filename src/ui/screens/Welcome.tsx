/**
 * Welcome.tsx
 * What it does: a sheet that says what Hunch is and how to play. "How to play" opens it again.
 * Why it exists: someone who lands on a broken flashlight has to know that this is a game, what
 * winning means, and what the labels are. It opens by itself once, and only on the first screen.
 */
import { useEffect, useRef, type JSX } from 'react';
import { startGuided } from '../../game/guide';
import { Steps } from '../parts/Steps';
import ui from '../parts/ui.module.css';
import { go, linkTo } from '../router';
import { useGame } from '../store';
import s from './welcome.module.css';

const GUIDED = { guide: '1' };

/** Start the round with help, even if the address already asks for it. */
function showMeHow(): void {
  if (window.location.hash === linkTo('play', GUIDED)) useGame.getState().start(startGuided());
  else go('play', GUIDED);
}

export function Welcome({ onClose }: { onClose: () => void }): JSX.Element {
  const sheet = useRef<HTMLDialogElement>(null);
  // The browser keeps the keyboard inside, closes on Escape, and puts the focus back after.
  useEffect(() => sheet.current?.showModal(), []);
  const close = (): void => sheet.current?.close();
  return (
    <dialog ref={sheet} className={s.sheet} aria-labelledby="welcome" onClose={onClose}>
      <h2 id="welcome">Something is broken. Find it fast.</h2>
      <p className={s.lead}>
        Hunch is a game about finding faults. Every machine here hides one broken part. Find it and
        fix it in the fewest minutes.
      </p>
      <Steps />
      <p>After each round, Hunch shows what every move cost you, next to the best way to do it.</p>
      <div className={ui.row}>
        <button
          type="button"
          className={`${ui.button} ${ui.main}`}
          onClick={() => {
            close();
            showMeHow();
          }}
        >
          Show me how
        </button>
        <button type="button" className={ui.button} onClick={close}>
          Just let me play
        </button>
      </div>
    </dialog>
  );
}
