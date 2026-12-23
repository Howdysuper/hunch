/**
 * TurnsOn.tsx
 * What it does: the flat version of "every machine turns on". A light shines, a wheel turns, a
 * total rolls over to the right answer.
 * Why it exists: fixing something should feel like fixing something, on any device.
 */
import type { CSSProperties, JSX } from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Look } from '../../builder/lookFor';
import type { Layout } from './layout';
import { isFlashlight, JOINED, unitFor } from './pictures';
import s from './turnson.module.css';

type Show = 'light' | 'turn' | 'warm' | 'wake' | 'draw' | 'number' | 'sound';

/** What the part that was not working does when it works again. */
const SHOWS: Partial<Record<Look, Show>> = {
  bulb: 'light',
  wheel: 'turn',
  motor: 'turn',
  fan: 'turn',
  pump: 'turn',
  plate: 'warm',
  screen: 'wake',
  print: 'draw',
  sensor: 'number',
  card: 'number',
  speaker: 'sound',
};

/** Two cases end with a number that was wrong and is now right. Any other says OK. */
const NUMBERS: Record<string, string[]> = {
  'The program prints the wrong total': ['$19.76', '$20.49', '$21.22', '$21.95'],
  'The greenhouse sensor reads wrong': ['0%', '14%', '28%', '41%'],
};

const DRAWN: Partial<Record<Show, JSX.Element>> = {
  turn: (
    <g className={s.turn}>
      <circle cx="24" cy="24" r="17" />
      <path d="M24 7V41M7 24H41M12 12L36 36M36 12L12 36" />
    </g>
  ),
  warm: (
    <>
      <ellipse className={s.plate} cx="24" cy="36" rx="18" ry="6" />
      <path className={s.line} d="M24 28C16 22 32 18 24 10" />
    </>
  ),
  wake: (
    <>
      <rect className={s.screen} x="8" y="10" width="32" height="22" />
      <path d="M4 38H44" />
    </>
  ),
  draw: <path className={s.line} d="M10 38V12H38V38H10" />,
  sound: (
    <path className={s.line} d="M8 18V30H16L26 40V8L16 18H8M32 17Q38 24 32 31M38 12Q48 24 38 36" />
  ),
};

interface TurnsOnProps {
  c: Machine;
  plan: Layout;
  /** On the 3D bench the parts do this themselves, so only numbers are shown. */
  bench: boolean;
}

export function TurnsOn({ c, plan, bench }: TurnsOnProps): JSX.Element | null {
  const show = SHOWS[c.looks[c.dead] ?? 'box'];
  const spot = plan.spots[c.dead];
  if (!show || !spot || (bench && show !== 'number')) return null;
  if (isFlashlight(c)) {
    const u = unitFor(plan, true);
    const lens = (plan.spots[1]?.stand.x ?? 0) + ((JOINED[2] ?? 0) + 1) * u;
    return (
      <div
        className={s.beam}
        style={
          { left: lens, top: spot.stand.y - 0.72 * u, '--lens': `${1.3 * u}px` } as CSSProperties
        }
        aria-hidden="true"
      />
    );
  }
  if (show === 'light')
    return (
      <div className={s.lights} aria-hidden="true">
        {plan.spots
          .filter((p) => c.looks[p.i] === 'bulb')
          .map((p) => (
            <i
              key={p.i}
              style={
                {
                  left: p.stand.x,
                  top: p.y + plan.box.art * 0.42,
                  '--step': p.depth,
                } as CSSProperties
              }
            />
          ))}
      </div>
    );
  return (
    <div
      className={s.badge}
      style={{ left: spot.stand.x, top: spot.y }}
      data-show={show}
      aria-hidden="true"
    >
      {show === 'number' ? (
        <span className="num">
          {(NUMBERS[c.title] ?? ['--', 'OK']).map((n) => (
            <b key={n}>{n}</b>
          ))}
        </span>
      ) : (
        <svg viewBox="0 0 48 48">{DRAWN[show]}</svg>
      )}
    </div>
  );
}
