/**
 * Picture.tsx
 * What it does: draws the machine flat: photos of its parts, with the wires between them.
 * Why it exists: it shows right away on any device, before the 3D bench is ready or instead of
 * it. The rule is the same: a suspect floats, and a cleared part settles into its place.
 */
import type { CSSProperties, JSX } from 'react';
import type { Machine } from '../../builder/buildCase';
import { has } from '../../engine/solver';
import type { Moment, PartState } from '../../game/round';
import type { Layout, Wire } from './layout';
import { isFlashlight, JOINED, PICTURE, pictureOf, trayOf, unitFor } from './pictures';
import s from './picture.module.css';

interface PictureProps {
  c: Machine;
  plan: Layout;
  /** Without a moment, every suspect floats, as at the start. */
  moment?: Moment;
  /** The parts covered by the check being pointed at. */
  covers?: number;
  /** Steps from the last move, so parts settle one after another. */
  stepsAway?: (i: number) => number;
}

/** "M 10 20 L 40 20", stopping short of the next part so that the arrow can be seen. */
function pathOf(w: Wire, short: number): string {
  const points = w.at.map((p) => ({ ...p }));
  const [a, b] = [points.at(-2), points.at(-1)];
  if (a && b) b.x -= Math.sign(b.x - a.x) * short;
  return points.map((p, k) => `${k ? 'L' : 'M'}${p.x} ${p.y}`).join('');
}

export function Picture(props: PictureProps): JSX.Element {
  const { c, plan, moment, covers = 0, stepsAway = () => 0 } = props;
  const flashlight = isFlashlight(c);
  const unit = unitFor(plan, flashlight);
  const { w, h } = flashlight ? PICTURE.piece : PICTURE.part;
  const stateOf = (i: number): PartState =>
    moment?.parts[i] ?? (has(c.start, i) ? 'suspect' : 'aside');
  /** How far a flashlight piece slides to join the others. Other parts settle where they are. */
  const home = (i: number): number =>
    flashlight ? (plan.spots[1]?.x ?? 0) - (plan.spots[i]?.x ?? 0) + (JOINED[i] ?? 0) * unit : 0;
  const step = (i: number): CSSProperties => ({ '--step': stepsAway(i) }) as CSSProperties;

  return (
    <div className={s.picture} data-fixed={moment?.fixed ?? false} aria-hidden="true">
      <svg width={plan.width} height={plan.height}>
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="9"
            markerHeight="9"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M0 0L8 4L0 8Z" />
          </marker>
        </defs>
        {plan.wires.map((wire) => (
          <g
            key={wire.to}
            // The flashlight's parts connect along its own middle line.
            opacity={flashlight && plan.spots.some((p) => stateOf(p.i) !== 'suspect') ? 0 : 1}
            transform={flashlight ? `translate(0 ${-0.73 * unit})` : undefined}
            data-aimed={has(covers, wire.from)}
          >
            <path d={pathOf(wire, unit * 1.12)} markerEnd="url(#arrow)" />
            <path d={pathOf(wire, unit * 1.12)} className={s.current} />
          </g>
        ))}
        {plan.box.tagH > 0 &&
          plan.spots.map((spot) => {
            const k = c.tests.findIndex((t) => t.at === spot.i);
            if (k < 0 || spot.probe === spot.stand) return null;
            const reading = moment?.readings[k] ?? 'none';
            return (
              <circle
                key={spot.i}
                cx={spot.probe.x}
                cy={spot.probe.y - (flashlight ? 0.73 * unit : 0)}
                r="6"
                data-reading={reading}
              />
            );
          })}
      </svg>
      {plan.spots.map((spot) => (
        <span
          key={spot.i}
          className={s.spot}
          data-state={stateOf(spot.i)}
          data-aimed={has(covers, spot.i)}
          data-loose={flashlight}
          style={
            {
              ...step(spot.i),
              left: spot.stand.x,
              top: spot.stand.y,
              '--unit': `${unit}px`,
              '--home': `${home(spot.i)}px`,
            } as CSSProperties
          }
        >
          {!flashlight && (
            <img
              className={s.tray}
              src={trayOf(c, spot.i)}
              alt=""
              width={Math.round(w * unit)}
              height={Math.round(h * unit)}
            />
          )}
          <img
            className={s.part}
            src={pictureOf(c, spot.i)}
            alt=""
            width={Math.round(w * unit)}
            height={Math.round(h * unit)}
          />
        </span>
      ))}
    </div>
  );
}
