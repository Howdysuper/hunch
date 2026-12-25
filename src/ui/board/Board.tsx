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
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
} from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Action } from '../../engine/types';
import { has } from '../../engine/solver';
import type { Moment } from '../../game/round';
import { useSize } from '../hooks';
import { useView } from '../view';
import { CheckTag } from './CheckTag';
import { layOut } from './layout';
import { PartBox } from './PartBox';
import { Picture } from './Picture';
import { TurnsOn } from './TurnsOn';
import s from './board.module.css';

/** The 3D code is a separate download, so it never slows down the first screen. */
const BenchView = lazy(async () => {
  // Labels on the parts are drawn with this font, so it has to be here first.
  await document.fonts.load('700 20px "Barlow Condensed"').catch(() => undefined);
  return import('../bench/BenchView');
});

export interface BoardProps {
  c: Machine;
  moment: Moment;
  /** Leave this out to show the machine without letting anyone play on it. */
  onAct?: (a: Action) => void;
  /** In "Call it", pressing a part crosses it off, and nothing gets replaced. */
  onCross?: ((part: number) => void) | undefined;
  /** Called when a part is opened, so that nothing else covers its "Replace" button. */
  onOpen?: () => void;
  /** Use the height of the window. The play screen does this. */
  tall?: boolean;
  /** Always flat, for a machine that is on screen for a few seconds. */
  flat?: boolean;
  /** Moves to point at in the review. */
  played?: Action | undefined;
  better?: Action | undefined;
  playedLabel?: string;
  /** The move that Wren's hand is on. It lights up as if you pointed at it. */
  shown?: Action | undefined;
  shownLabel?: string | undefined;
}

/** Narrower than this, the picture goes on top and the parts become a list below it. */
const SLIM = 600;
/** Everything on the play screen that is not the diagram takes about this much height. */
const OTHER_ROWS = 336;
/** Pictures of parts are never shorter or taller than this, in pixels. A small laptop gets `least`. */
const ART = { least: 74, most: 280 };
/** Empty bench around the diagram. Below it are the "look around" buttons, and on a phone the names of the last row. */
const ROOM = {
  wide: { side: 0, top: 34, foot: 58 },
  play: { side: 0, top: 34, foot: 46 },
  slim: { side: 8, top: 20, foot: 72 },
};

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
  const { c, moment, onAct, onCross, onOpen, tall, flat } = props;
  const { played, better, shown, shownLabel = '', playedLabel = 'Your move' } = props;
  const [ref, size] = useSize<HTMLDivElement>();
  const slim = size.w < SLIM;
  const room = slim ? ROOM.slim : tall ? ROOM.play : ROOM.wide;
  const width = size.w - 2 * room.side;
  const plan = useMemo(() => {
    if (width <= 0) return null;
    if (slim) return layOut(c.parts, c.dead, width, (rows) => (rows > 2 ? 78 : 112), 'picture');
    const free = tall ? window.innerHeight - OTHER_ROWS : 0;
    return layOut(c.parts, c.dead, width, (rows) =>
      Math.min(ART.most, Math.max(ART.least, free / rows - 128)),
    );
  }, [c, width, slim, tall]);
  /** The picture fills the whole stage. The diagram lies in the middle of it. */
  const needs = plan ? plan.height + room.top + room.foot : 0;
  const frame = useMemo(() => {
    const h = Math.max(size.h, needs);
    const top = room.top + Math.floor((h - needs) / 2);
    return { w: size.w, h, left: room.side, top };
  }, [size, needs, room]);
  const labels = useRef<HTMLDivElement>(null);

  /** The check being pointed at: its whole path lights up. */
  const [aimed, setAimed] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  /** The part being pointed at, on its label or on the bench. */
  const [pointed, setPointed] = useState<number | null>(null);
  const aim = aimed ?? (shown?.kind === 'test' ? shown.i : null);
  const covers = aim === null || moment.fixed ? 0 : (c.tests[aim]?.failMask ?? 0);
  const under = pointed ?? (shown?.kind === 'swap' ? shown.i : null);

  const { wish, set } = useView();
  const idle = useIdle();
  const wanted = idle && !flat && wish !== 'flat';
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

  // When it is fixed, bring the running machine to the middle of the window.
  useEffect(() => {
    if (tall && bench && moment.fixed) ref.current?.scrollIntoView({ block: 'center' });
  }, [tall, bench, moment.fixed, ref]);

  /** Steps along the wire from the last move, so parts are crossed off one after another. */
  const origin = moment.lastAt === null ? 0 : (plan?.spots[moment.lastAt]?.depth ?? 0);
  const stepsAway = (i: number): number => Math.abs((plan?.spots[i]?.depth ?? 0) - origin);

  /** The label to pin on a move, if it has one. An empty label is only a ring. */
  const pin = (kind: Action['kind'], i: number): string | undefined => {
    if (same(shown, kind, i)) return shownLabel;
    if (same(better, kind, i)) return 'Better move';
    return same(played, kind, i) ? playedLabel : undefined;
  };
  const ask = (part: number | null): void => {
    setAsking(part);
    if (part !== null) onOpen?.();
  };
  const act = (a: Action): void => {
    setAsking(null);
    onAct?.(a);
  };
  const canAct = onAct && !moment.fixed;

  return (
    <div
      className={s.board}
      onKeyDown={walk}
      role="group"
      aria-label={`Diagram: ${c.title}`}
      data-slim={slim}
      data-tall={tall}
      data-bench={bench}
      data-fixed={moment.fixed}
      data-tested={moment.last?.kind === 'test'}
    >
      <div ref={ref} className={s.stage} style={{ minHeight: needs }}>
        {plan && (
          <div className={s.view} style={{ left: frame.left, top: frame.top, height: plan.height }}>
            <div className={s.flat}>
              <Picture {...{ c, plan, moment, covers, stepsAway }} />
              {moment.fixed && <TurnsOn c={c} plan={plan} />}
            </div>
            {wanted && size.h >= needs && (
              <Suspense fallback={null}>
                <div className={s.bench} data-ready={ready}>
                  <BenchView
                    {...{ c, plan, moment, covers, frame, labels, onReady }}
                    pointed={under}
                    celebrate={tall ?? false}
                    onPoint={setPointed}
                    onPick={(i) => canAct && ask(asking === i ? null : i)}
                  />
                </div>
              </Suspense>
            )}
          </div>
        )}
      </div>
      <div
        ref={labels}
        className={s.labels}
        style={slim ? undefined : { left: frame.left, top: frame.top, width }}
      >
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
              data-pointed={under === spot.i}
              onPointerEnter={() => setPointed(spot.i)}
              onPointerLeave={() => setPointed(null)}
            >
              <PartBox
                move={`swap-${spot.i}`}
                part={c.parts[spot.i]}
                state={moment.parts[spot.i] ?? 'aside'}
                dead={spot.i === c.dead}
                aimed={has(covers, spot.i)}
                pin={pin('swap', spot.i)}
                asking={asking === spot.i}
                crossed={onCross ? moment.parts[spot.i] === 'cleared' : undefined}
                onAsk={
                  onCross
                    ? () => onCross(spot.i)
                    : canAct
                      ? (on) => ask(on ? spot.i : null)
                      : undefined
                }
                onReplace={() => act({ kind: 'swap', i: spot.i })}
              />
              {test >= 0 && (
                <CheckTag
                  move={`test-${test}`}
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
      {/* On a phone the labels are a list under the picture, so each part gets its name here too. */}
      {slim && plan && (
        <div className={s.names} style={{ left: frame.left, top: frame.top }} aria-hidden>
          {plan.spots.map((spot) => (
            <span
              key={spot.i}
              style={{ left: spot.x, top: spot.y + plan.box.art, width: plan.box.w }}
              data-state={moment.parts[spot.i]}
            >
              {c.parts[spot.i]?.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
