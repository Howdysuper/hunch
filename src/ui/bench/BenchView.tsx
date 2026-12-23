/**
 * BenchView.tsx
 * What it does: connects the 3D bench to the game, and lets you turn it with your hand.
 * Why it exists: React decides what is true. The bench only draws it. The picture is hidden from
 * screen readers, because the labels on top already say everything it shows.
 */
import { useEffect, useRef, useState, type JSX, type PointerEvent, type RefObject } from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Moment } from '../../game/round';
import type { Layout } from '../board/layout';
import { isFlashlight } from '../board/pictures';
import { useView } from '../view';
import { hasChip, pickQuality, type Quality } from './quality';
import { Bench, type Follow, type Frame } from './scene';
import s from './bench.module.css';

/** The answer for this device, once we know it. Testing again for every case would be slow. */
let decided: Quality | null = null;

/**
 * Move each label with its part. It is only a transform, so nothing on the page moves. Labels
 * keep their size, because drawing words again at a new size in every frame would be slow.
 */
function moveLabels(box: HTMLElement | null, moves: Follow, art: number): void {
  if (!box) return;
  const away = String(moves !== null && box.style.width !== ''); // on a phone, labels are a list
  if (box.dataset.away !== away) box.dataset.away = away;
  [...box.children].forEach((el, i) => {
    const m = moves?.[i];
    const { style } = el as HTMLElement;
    // When you lean in, the part is larger, so its label has to be lower.
    style.transform = m ? `translate(${m.x}px, ${m.y + (m.size - 1) * 0.32 * art}px)` : '';
    style.zIndex = m ? String(Math.round(m.size * 20)) : ''; // near ones cover far ones
  });
}

interface BenchViewProps {
  c: Machine;
  plan: Layout;
  moment: Moment;
  covers: number;
  /** The part being pointed at. */
  pointed: number | null;
  /** The size of the picture, and where the diagram starts inside it. */
  frame: Frame;
  /** The labels that lie on top of the picture, one for each part. */
  labels: RefObject<HTMLDivElement | null>;
  /** On the play screen, the camera shows the machine running when it is fixed. */
  celebrate: boolean;
  /** Called with true when the bench can be shown, or false if it cannot. */
  onReady: (ok: boolean) => void;
  onPoint: (part: number | null) => void;
  onPick: (part: number) => void;
}

export default function BenchView(props: BenchViewProps): JSX.Element {
  const { c, plan, moment, covers, pointed, frame, labels, celebrate, onReady } = props;
  const holder = useRef<HTMLDivElement>(null);
  const bench = useRef<Bench | null>(null);
  const wish = useView((v) => v.wish);
  const [away, setAway] = useState(false);
  const art = useRef(plan.box.art);

  // One bench for as long as this board is on the screen.
  useEffect(() => {
    const canvas = document.createElement('canvas');
    holder.current?.append(canvas);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      bench.current = new Bench(canvas, still, {
        follow: (moves) => moveLabels(labels.current, moves, art.current),
        away: setAway,
      });
    } catch {
      onReady(false); // no 3D on this device: the flat board simply stays
    }
    const box = labels.current;
    return () => {
      bench.current?.dispose();
      bench.current = null;
      canvas.remove();
      moveLabels(box, null, 0);
    };
  }, [onReady, labels]);

  // A new machine, or a new size.
  const built = useRef<Moment | null>(null);
  /** The last machine that was introduced. A new window size is not a new machine. */
  const met = useRef<Machine | null>(null);
  useEffect(() => {
    const b = bench.current;
    if (!b) return;
    art.current = plan.box.art;
    const checksAt = c.tests.map((t) => t.at ?? -1);
    b.build(
      { id: c.id, looks: c.looks, dead: c.dead, checksAt, flashlight: isFlashlight(c) },
      plan,
      frame,
    );
    built.current = null;
    let current = true;
    const show = (quality: Quality): void => {
      if (quality !== 'flat') b.setQuality(quality);
      onReady(quality !== 'flat');
    };
    if (decided && !(decided === 'flat' && wish === 'bench')) show(decided);
    else
      void pickQuality((q) => b.time(q), wish, hasChip()).then(({ quality, ms }) => {
        if (bench.current !== b) return; // this bench is gone, so its times mean nothing
        decided = quality;
        performance.mark('hunch-bench', { detail: { quality, ms } }); // for measuring
        if (current) show(quality);
      });
    return () => {
      current = false;
    };
  }, [c, plan, frame, wish, onReady]);

  // A move was made. The first time after building, skip straight to how things are.
  useEffect(() => {
    bench.current?.know(moment, built.current === null, celebrate, met.current !== c);
    met.current = c;
    built.current = moment;
  }, [moment, c, plan, frame, celebrate]);

  const aimed = useRef(covers);
  useEffect(() => {
    if (aimed.current !== covers) bench.current?.aim(covers, moment);
    aimed.current = covers;
  }, [covers, moment]);

  useEffect(() => bench.current?.point(pointed), [pointed]);

  const tool = (label: string, path: string, use: (b: Bench) => void): JSX.Element => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => bench.current && use(bench.current)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  );

  return (
    <>
      <div
        ref={holder}
        className={s.bench}
        style={{ left: -frame.left, top: -frame.top, width: frame.w, height: frame.h }}
        aria-hidden="true"
        {...useHand(bench, holder, props)}
      />
      <div
        className={s.tools}
        role="group"
        aria-label="Look around"
        style={{ top: frame.h - frame.top }}
      >
        {tool('Turn left', 'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 6v2', (b) => b.turn(-1))}
        {tool('Turn right', 'm15 5 5 5-5 5M20 10h-9a6 6 0 0 0-6 6v2', (b) => b.turn(1))}
        {tool('Closer', 'M12 5v14M5 12h14', (b) => b.zoom(0.75))}
        {tool('Farther', 'M5 12h14', (b) => b.zoom(1.33))}
        {away ? (
          <button type="button" className={s.home} onClick={() => bench.current?.home()}>
            Back to the bench
          </button>
        ) : (
          <span aria-hidden="true">Drag to look around</span>
        )}
      </div>
    </>
  );
}

type Hand = Record<
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onPointerLeave',
  (e: PointerEvent) => void
>;

/** Drag to turn, pinch or scroll to zoom, and press a part to pick it. */
function useHand(
  bench: RefObject<Bench | null>,
  holder: RefObject<HTMLDivElement | null>,
  { onPoint, onPick }: BenchViewProps,
): Hand {
  /** Fingers that are down now, and where they are. */
  const down = useRef(new Map<number, { x: number; y: number }>());
  const speed = useRef({ x: 0, y: 0, at: 0, far: 0 });

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    // The wheel zooms only if the page has nowhere to scroll, or if Ctrl is held.
    const wheel = (e: WheelEvent): void => {
      const page = document.documentElement;
      if (!e.ctrlKey && page.scrollHeight > page.clientHeight + 4) return;
      e.preventDefault();
      bench.current?.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [bench, holder]);

  const partUnder = (e: PointerEvent): number | null => {
    const box = holder.current?.getBoundingClientRect();
    return box ? (bench.current?.partAt(e.clientX - box.left, e.clientY - box.top) ?? null) : null;
  };
  const end = (e: PointerEvent): void => {
    if (!down.current.delete(e.pointerId) || down.current.size) return;
    const { x, y, at, far } = speed.current;
    const part = partUnder(e);
    if (far < 6 && e.type === 'pointerup') {
      if (part !== null) onPick(part);
    } else if (performance.now() - at < 60) bench.current?.fling(x, y);
    if (holder.current) holder.current.dataset.held = 'false';
  };
  return {
    onPointerDown: (e) => {
      if (e.button) return;
      down.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      speed.current = { x: 0, y: 0, at: 0, far: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
      if (holder.current) holder.current.dataset.held = 'true';
    },
    onPointerMove: (e) => {
      const was = down.current.get(e.pointerId);
      if (!was) {
        if (e.pointerType === 'mouse') onPoint(partUnder(e));
        return;
      }
      const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
      const others = [...down.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
      down.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [other] = others;
      if (other) {
        const before = Math.hypot(was.x - other.x, was.y - other.y);
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (after > 10) bench.current?.zoom(before / after);
        speed.current.far = 99;
        return;
      }
      const now = performance.now();
      const v = speed.current;
      const dt = Math.max(1, now - v.at) / 1000;
      v.far += Math.hypot(dx, dy);
      if (v.at) [v.x, v.y] = [v.x * 0.6 + (dx / dt) * 0.4, v.y * 0.6 + (dy / dt) * 0.4];
      v.at = now;
      if (v.far >= 6) bench.current?.drag(dx, dy);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: () => onPoint(null),
  };
}
