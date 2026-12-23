/**
 * Switches.tsx
 * What it does: three light switches that show how a suspect list is stored as one number.
 * Why it exists: `S & failMask` is the most important line in the engine, and it is much easier
 * to understand by flipping switches than by reading about it.
 */
import { useState, type JSX } from 'react';
import { has } from '../../engine/solver';
import s from './how.module.css';

const PARTS = ['Battery', 'Switch', 'Bulb'];

/** A number as binary. The Battery is the last digit, because it is part 0. */
const binary = (n: number): string => n.toString(2).padStart(PARTS.length, '0');

interface RowProps {
  title: string;
  value: number;
  onFlip?: (i: number) => void;
}

function Row({ title, value, onFlip }: RowProps): JSX.Element {
  return (
    <div className={s.row} role="group" aria-label={title}>
      <p>{title}</p>
      {PARTS.map((name, i) => {
        const on = has(value, i);
        const label = on ? 'on' : 'off';
        return onFlip ? (
          <button
            key={name}
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={name}
            data-on={on}
            onClick={() => onFlip(i)}
          >
            {label}
          </button>
        ) : (
          <span key={name} data-on={on}>
            <span className="hidden">{name} </span>
            {label}
          </span>
        );
      })}
      <p className="num">
        {binary(value)} = {value}
      </p>
    </div>
  );
}

export function Switches(): JSX.Element {
  const [S, setS] = useState(0b111);
  const [mask, setMask] = useState(0b011);
  const flip = (set: typeof setS) => (i: number) => set((n) => n ^ (1 << i));
  return (
    <div className={s.switches} tabIndex={0} role="region" aria-label="Try it with three switches">
      <div className={s.row} aria-hidden="true">
        <p />
        {PARTS.map((p, i) => (
          <strong key={p}>
            {p} ({1 << i})
          </strong>
        ))}
        <p>As a number</p>
      </div>
      <Row title="Suspects (S)" value={S} onFlip={flip(setS)} />
      <Row title="Makes this check read bad (failMask)" value={mask} onFlip={flip(setMask)} />
      <Row title="Left if it reads bad: S & failMask" value={S & mask} />
      <Row title="Left if it reads good: S & ~failMask" value={S & ~mask} />
    </div>
  );
}
