/**
 * Welcome.tsx
 * What it does: a sheet that says what Hunch is and how to play. "How to play" opens it again.
 * Why it exists: someone who lands on a broken flashlight has to know that this is a game, what
 * winning means, and what the labels are. It opens by itself once, and only on the first screen.
 */
import { useEffect, useRef, type JSX } from 'react';
import { Steps } from '../parts/Steps';
import ui from '../parts/ui.module.css';
import { go } from '../router';
import { useView } from '../view';
import { Wren } from '../wren/Wren';
import s from './welcome.module.css';

export function Welcome({ onClose }: { onClose: () => void }): JSX.Element {
  const sheet = useRef<HTMLDialogElement>(null);
  // The browser keeps the keyboard inside, closes on Escape, and puts the focus back after.
  useEffect(() => sheet.current?.showModal(), []);
  // Saved right away. The close event comes a little later, and on a slow computer someone can
  // reload the page before it.
  const seen = (): void => useView.getState().set({ met: true });
  const close = (): void => {
    seen();
    sheet.current?.close();
  };
  return (
    <dialog
      ref={sheet}
      className={s.sheet}
      aria-labelledby="welcome"
      onCancel={seen}
      onClose={onClose}
    >
      <h2 id="welcome">Something is broken. Find it fast.</h2>
      <p className={s.lead}>
        Hunch is a game about finding faults. Every machine here hides one broken part. Find it and
        fix it in the fewest minutes.
      </p>
      <Steps />
      <div className={s.wren}>
        <Wren mood="happy" className={s.figure} />
        <p>
          This is Wren. She fixes things for a living. After every move you make, she shows you if
          there was a faster one, and why.
        </p>
      </div>
      <div className={`${ui.row} ${s.start}`}>
        <button
          type="button"
          className={`${ui.button} ${ui.main}`}
          onClick={() => {
            close();
            go('play', { demo: '1' });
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
