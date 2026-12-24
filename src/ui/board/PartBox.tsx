/**
 * PartBox.tsx
 * What it does: one part on the diagram. Press it to be offered a replacement.
 * Why it exists: replacing is the expensive move, so it takes a second press to confirm.
 */
import { useEffect, useRef, type JSX } from 'react';
import type { Part } from '../../engine/types';
import type { PartState } from '../../game/round';
import { plural } from '../../game/words';
import { Tally } from './Tally';
import s from './board.module.css';

/** State is always a word as well as a color. */
export const STATE_WORDS: Record<PartState, string> = {
  suspect: 'suspect',
  cleared: 'cleared',
  replaced: 'new part',
  fixed: 'fixed',
  aside: 'not a suspect',
};

interface PartBoxProps {
  /** The name Wren's hand uses to find this button. */
  move: string;
  part: Part | undefined;
  state: PartState;
  /** This is the part that is not working. */
  dead: boolean;
  aimed: boolean;
  /** A label to pin on it, such as "Your move". */
  pin: string | undefined;
  asking: boolean;
  /** In "Call it": has the player crossed it off? Pressing it switches that. */
  crossed?: boolean | undefined;
  onAsk: ((on: boolean) => void) | undefined;
  onReplace: () => void;
}

export function PartBox(props: PartBoxProps): JSX.Element | null {
  const { move, part, state, dead, aimed, pin, asking, crossed, onAsk, onReplace } = props;
  const box = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asking) confirm.current?.focus();
  }, [asking]);
  if (!part) return null;

  const close = (): void => {
    onAsk?.(false);
    box.current?.focus();
  };
  const replace = (): void => {
    onReplace();
    box.current?.focus(); // this panel is about to close, so do not lose the keyboard
  };

  return (
    <>
      <button
        ref={box}
        type="button"
        className={s.part}
        data-move={move}
        data-state={state}
        data-aimed={aimed}
        data-pin={pin}
        aria-expanded={onAsk && crossed === undefined ? asking : undefined}
        aria-pressed={crossed}
        disabled={!onAsk || (crossed !== undefined && state === 'aside')}
        onClick={() => onAsk?.(!asking)}
      >
        <span className={s.name}>{part.name}</span>
        {dead && <span className="hidden">not working</span>}
        <span className={s.state}>{STATE_WORDS[state]}</span>
        <span className="hidden">{plural(part.prior, 'mark')} for how often it fails</span>
        <Tally count={part.prior} />
        <span className={`${s.cost} num`}>fix {part.swapMin} min</span>
      </button>
      {asking && (
        <div
          className={s.confirm}
          role="group"
          aria-label={`Replace ${part.name}?`}
          onKeyDown={(e) => e.key === 'Escape' && close()}
        >
          <button
            ref={confirm}
            type="button"
            className={s.replace}
            data-move="confirm"
            onClick={replace}
          >
            {part.fix ?? `Replace ${part.name}`}
            <span className="num">{part.swapMin} min</span>
          </button>
          <button type="button" className={s.keep} onClick={close}>
            Leave it
          </button>
        </div>
      )}
    </>
  );
}
