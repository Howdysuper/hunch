/**
 * Board.tsx
 * What it does: draws the machine as a wiring diagram you can play on.
 * Why it exists: the diagram IS the game. Checks happen at points on the wire, and parts are
 * crossed off where they sit, so the shape of the problem stays in view.
 */
import { useMemo, useState, type CSSProperties, type JSX, type KeyboardEvent } from 'react';
import type { Action, Case } from '../../engine/types';
import { has } from '../../engine/solver';
import type { Moment } from '../../game/round';
import { useWidth } from '../hooks';
import { CheckTag } from './CheckTag';
import { layOut, type Layout } from './layout';
import { PartBox } from './PartBox';
import s from './board.module.css';

export interface BoardProps {
  c: Case;
  moment: Moment;
  /** Leave this out to show the diagram without letting anyone play on it. */
  onAct?: (a: Action) => void;
  /** Moves to point at in the review. */
  played?: Action | undefined;
  better?: Action | undefined;
  /** What to call the better move. */
  betterLabel?: string;
}

const same = (a: Action | undefined, kind: Action['kind'], i: number): boolean =>
  a?.kind === kind && a.i === i;

/** Arrow keys walk through everything that can be pressed, in wiring order. */
function walk(e: KeyboardEvent<HTMLElement>): void {
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!by) return;
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  stops[(at + by + stops.length) % stops.length]?.focus();
}

export function Board(props: BoardProps): JSX.Element {
  const { c, moment, onAct, played, better, betterLabel = 'Better move' } = props;
  const [ref, width] = useWidth<HTMLDivElement>();
  const plan = useMemo(() => (width ? layOut(c.parts, c.dead, width) : null), [c, width]);
  /** The check being pointed at: its whole path lights up. */
  const [aimed, setAimed] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const covers = aimed === null ? 0 : (c.tests[aimed]?.failMask ?? 0);

  /** Steps along the wire from the last move, so parts are crossed off one after another. */
  const origin = moment.lastAt === null ? 0 : (plan?.spots[moment.lastAt]?.depth ?? 0);
  const stepsAway = (i: number): CSSProperties =>
    ({ '--step': Math.abs((plan?.spots[i]?.depth ?? 0) - origin) }) as CSSProperties;

  /** The label to pin on a move in the review, if it has one. */
  const pin = (kind: Action['kind'], i: number): string | undefined => {
    if (same(better, kind, i)) return betterLabel;
    return same(played, kind, i) ? 'Your move' : undefined;
  };

  const act = (a: Action): void => {
    setAsking(null);
    onAct?.(a);
  };

  return (
    <div
      ref={ref}
      className={s.board}
      style={{ height: plan?.height, '--box': `${plan?.box.h ?? 0}px` } as CSSProperties}
      data-narrow={plan ? plan.box.h > 90 : false}
      onKeyDown={walk}
      role="group"
      aria-label={`Diagram: ${c.title}`}
      data-fixed={moment.fixed}
    >
      {plan && <Wires {...{ c, plan, moment, covers, stepsAway }} />}
      {plan?.spots.map((spot) => {
        const test = c.tests.findIndex((t) => t.at === spot.i);
        const state = moment.parts[spot.i] ?? 'aside';
        const place: CSSProperties = { left: spot.x, top: spot.y, width: plan.box.w };
        return (
          <div
            key={spot.i}
            className={s.spot}
            style={{ ...place, ...stepsAway(spot.i) }}
            data-asking={asking === spot.i}
          >
            <PartBox
              part={c.parts[spot.i]}
              state={state}
              dead={spot.i === c.dead}
              aimed={has(covers, spot.i)}
              pin={pin('swap', spot.i)}
              asking={asking === spot.i}
              onAsk={onAct && !moment.fixed ? (on) => setAsking(on ? spot.i : null) : undefined}
              onReplace={() => act({ kind: 'swap', i: spot.i })}
            />
            {test >= 0 && (
              <CheckTag
                test={c.tests[test]}
                reading={moment.readings[test] ?? null}
                flipped={spot.flipped}
                height={plan.box.tagH}
                pin={pin('test', test)}
                onAim={(on) => setAimed(on ? test : null)}
                onRun={onAct && !moment.fixed ? () => act({ kind: 'test', i: test }) : undefined}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

interface WiresProps {
  c: Case;
  plan: Layout;
  moment: Moment;
  covers: number;
  stepsAway: (i: number) => CSSProperties;
}

/** The wires, the test points on them, and the short leads down to each check. */
function Wires({ c, plan, moment, covers, stepsAway }: WiresProps): JSX.Element {
  const { box } = plan;
  const proven = (i: number): boolean => moment.fixed || moment.parts[i] === 'cleared';
  return (
    <svg className={s.wires} width={plan.width} height={plan.height} aria-hidden="true">
      {plan.spots.map((spot) => {
        const test = c.tests.findIndex((t) => t.at === spot.i);
        if (test < 0) return null;
        const { x, y } = spot.probe;
        const partSide = spot.flipped ? spot.x : spot.x + box.w;
        const down = spot.y + box.tagTop + box.tagH / 2;
        return (
          <g key={spot.i} data-aimed={has(covers, spot.i)} className={s.point}>
            <path d={`M${partSide} ${y}H${x}`} className={s.stub} />
            <path d={`M${x} ${y}V${down}H${partSide}`} className={s.lead} />
          </g>
        );
      })}
      {plan.wires.map((w) => (
        <path
          key={w.to}
          d={w.path}
          className={s.wire}
          data-good={proven(w.from)}
          data-aimed={has(covers, w.from)}
          style={stepsAway(w.from)}
        />
      ))}
      {plan.spots.map(({ i, probe }) => {
        const test = c.tests.findIndex((t) => t.at === i);
        const reading = moment.readings[test] ?? 'none';
        if (test < 0) return null;
        return <circle key={i} cx={probe.x} cy={probe.y} r="6" data-reading={reading} />;
      })}
    </svg>
  );
}
