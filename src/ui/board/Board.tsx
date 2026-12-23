/**
 * Board.tsx
 * What it does: shows the machine as something you can play on: a picture of the parts, with a
 * paper label and a check for each one.
 * Why it exists: the picture IS the game. The labels are always real buttons in the same places.
 * Only the picture under them changes, from flat to 3D, when the 3D bench is ready.
 */
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
} from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Action } from '../../engine/types';
import { has } from '../../engine/solver';
import type { Moment } from '../../game/round';
import { useWidth } from '../hooks';
import { useView } from '../view';
import { CheckTag } from './CheckTag';
import { layOut } from './layout';
import { PartBox } from './PartBox';
import { Picture } from './Picture';
import { TurnsOn } from './TurnsOn';
import s from './board.module.css';

/** The 3D code is a separate download, so it never slows down the first screen. */
const BenchView = lazy(() => import('../bench/BenchView'));

export interface BoardProps {
  c: Machine;
  moment: Moment;
  /** Leave this out to show the machine without letting anyone play on it. */
  onAct?: (a: Action) => void;
  /** Use the height of the window. The play screen does this. */
  tall?: boolean;
  /** Moves to point at in the review. */
  played?: Action | undefined;
  better?: Action | undefined;
  /** What to call the better move. */
  betterLabel?: string;
}

/** Narrower than this, the picture goes on top and the parts become a list below it. */
const SLIM = 600;
/** The play screen's other rows take about this much height. */
const OTHER_ROWS = 372;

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

/** True once the browser has nothing better to do, so the flat board always comes first. */
function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (!('requestIdleCallback' in window)) {
      const timer = setTimeout(() => setIdle(true), 300);
      return () => clearTimeout(timer);
    }
    const id = requestIdleCallback(() => setIdle(true), { timeout: 2000 });
    return () => cancelIdleCallback(id);
  }, []);
  return idle;
}

export function Board(props: BoardProps): JSX.Element {
  const { c, moment, onAct, tall, played, better, betterLabel = 'Better move' } = props;
  const [ref, width] = useWidth<HTMLDivElement>();
  const slim = width < SLIM;
  const plan = useMemo(() => {
    if (!width) return null;
    if (slim) return layOut(c.parts, c.dead, width, (rows) => (rows > 2 ? 78 : 104), 'picture');
    const room = tall ? window.innerHeight - OTHER_ROWS : 0;
    return layOut(c.parts, c.dead, width, (rows) => Math.min(250, Math.max(88, room / rows - 128)));
  }, [c, width, slim, tall]);

  /** The check being pointed at: its whole path lights up. */
  const [aimed, setAimed] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const covers = aimed === null || moment.fixed ? 0 : (c.tests[aimed]?.failMask ?? 0);

  const { wish, set } = useView();
  const idle = useIdle();
  const wanted = idle && wish !== 'flat';
  const [ready, setReady] = useState(false);
  const bench = wanted && ready;
  const onReady = useCallback(
    (ok: boolean) => {
      setReady(ok);
      set({ showing: ok });
    },
    [set],
  );
  useEffect(() => {
    if (!wanted) onReady(false);
    return () => set({ showing: false });
  }, [wanted, onReady, set]);

  /** Steps along the wire from the last move, so parts are crossed off one after another. */
  const origin = moment.lastAt === null ? 0 : (plan?.spots[moment.lastAt]?.depth ?? 0);
  const stepsAway = (i: number): number => Math.abs((plan?.spots[i]?.depth ?? 0) - origin);

  /** The label to pin on a move in the review, if it has one. */
  const pin = (kind: Action['kind'], i: number): string | undefined => {
    if (same(better, kind, i)) return betterLabel;
    return same(played, kind, i) ? 'Your move' : undefined;
  };
  const act = (a: Action): void => {
    setAsking(null);
    onAct?.(a);
  };
  const canAct = onAct && !moment.fixed;

  return (
    <div
      ref={ref}
      className={s.board}
      onKeyDown={walk}
      role="group"
      aria-label={`Diagram: ${c.title}`}
      data-slim={slim}
      data-bench={bench}
      data-fixed={moment.fixed}
      data-tested={moment.last?.kind === 'test'}
    >
      {plan && (
        <div className={s.view} style={{ height: plan.height }}>
          {!bench && <Picture {...{ c, plan, moment, covers, stepsAway }} />}
          {wanted && (
            <Suspense fallback={null}>
              <div className={s.bench} data-ready={ready}>
                <BenchView {...{ c, plan, moment, covers, onReady }} inset={slim ? 8 : 24} />
              </div>
            </Suspense>
          )}
          {moment.fixed && <TurnsOn c={c} plan={plan} bench={bench} />}
        </div>
      )}
      <div className={s.labels}>
        {plan?.spots.map((spot) => {
          const test = c.tests.findIndex((t) => t.at === spot.i);
          const place: CSSProperties = slim
            ? {}
            : { left: spot.x, top: spot.y + plan.box.art, width: plan.box.w };
          return (
            <div
              key={spot.i}
              className={s.spot}
              style={{ ...place, '--step': stepsAway(spot.i) } as CSSProperties}
              data-asking={asking === spot.i}
            >
              <PartBox
                part={c.parts[spot.i]}
                state={moment.parts[spot.i] ?? 'aside'}
                dead={spot.i === c.dead}
                aimed={has(covers, spot.i)}
                pin={pin('swap', spot.i)}
                asking={asking === spot.i}
                onAsk={canAct ? (on) => setAsking(on ? spot.i : null) : undefined}
                onReplace={() => act({ kind: 'swap', i: spot.i })}
              />
              {test >= 0 && (
                <CheckTag
                  test={c.tests[test]}
                  reading={moment.readings[test] ?? null}
                  flipped={spot.flipped && !slim}
                  pin={pin('test', test)}
                  onAim={(on) => setAimed(on ? test : null)}
                  onRun={canAct ? () => act({ kind: 'test', i: test }) : undefined}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
