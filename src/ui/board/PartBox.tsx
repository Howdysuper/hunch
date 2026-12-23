/**
 * PartBox.tsx
 * What it does: one part on the diagram. Press it to be offered a replacement.
 * Why it exists: replacing is the expensive move, so it takes a second press to confirm.
 */
import { useEffect, useRef, type JSX } from 'react';
import type { Part } from '../../engine/types';
import type { PartState } from '../../game/round';
import { minutes, plural } from '../../game/words';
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
  part: Part | undefined;
  state: PartState;
  /** This is the part that is not working. */
  dead: boolean;
  aimed: boolean;
  played: boolean;
  better: boolean;
  asking: boolean;
  onAsk: ((on: boolean) => void) | undefined;
  onReplace: () => void;
}

export function PartBox(props: PartBoxProps): JSX.Element | null {
  const { part, state, dead, aimed, played, better, asking, onAsk, onReplace } = props;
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
  const seen = plural(part.prior, 'failure');
  const label = `${part.name}, ${dead ? 'not working, ' : ''}${STATE_WORDS[state]}, ${seen} in the repair log, ${minutes(part.swapMin)} to fix`;

  return (
    <>
      <button
        ref={box}
        type="button"
        className={s.part}
        data-state={state}
        data-aimed={aimed}
        data-played={played}
        data-better={better}
        aria-label={label}
        aria-expanded={onAsk ? asking : undefined}
        disabled={!onAsk}
        onClick={() => onAsk?.(!asking)}
      >
        <span className={s.name}>{part.name}</span>
        <span className={s.state}>{STATE_WORDS[state]}</span>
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
          <button ref={confirm} type="button" className={s.replace} onClick={onReplace}>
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
