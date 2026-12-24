/**
 * Reach.tsx
 * What it does: moves Wren's hand to a button, and makes her eyes follow it.
 * Why it exists: you look where someone points. The hand asks where the button is in every frame,
 * because the page can scroll and the bench can turn while it is on its way.
 */
import { useEffect, useRef, type JSX, type RefObject } from 'react';
import { Spring } from '../bench/spring';
import { Hand } from './Hand';
import s from './wren.module.css';

/** The button for a move. Buttons on the bench carry their name in `data-move`. */
export const buttonFor = (move: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-move="${move}"]`);

const wantsStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

const between = (low: number, x: number, high: number): number => Math.max(low, Math.min(high, x));

/** The page title and the yellow meter need this much at the top of the window, in pixels. */
const TOP = 150;
/** Air between a button and the edge of Wren's strip. */
const AIR = 28;

/** The yellow meter sticks to the top of the window. Everything above it can slide away. */
const meterTop = (): number =>
  (document.querySelector('[data-meter]')?.getBoundingClientRect().top ?? 0) + scrollY;

/**
 * Slide the page just far enough to see something above Wren's strip. If the title has to go, it
 * goes completely, because half a title looks like a mistake.
 */
function uncover(box: { top: number; bottom: number }, strip: HTMLElement): void {
  const under = box.bottom + AIR - (innerHeight - strip.offsetHeight);
  let by = under > 0 ? under : Math.min(0, box.top - TOP);
  const clear = meterTop() - scrollY;
  if (by > 0 && by < clear && box.top - clear > TOP - meterTop()) by = clear;
  if (!by) return;
  // Near the end of the page there may be nothing left to scroll, so make some room.
  const page = document.documentElement;
  const main = document.getElementById('main');
  const missing = by - (page.scrollHeight - innerHeight - scrollY);
  if (main && missing > 0)
    main.style.marginBottom = `${parseFloat(main.style.marginBottom || '0') + missing}px`;
  scrollBy({ top: by, behavior: wantsStill() ? 'auto' : 'smooth' });
}

/** If every button fits above the strip, show them all, so you can play on without closing it. */
export function uncoverBench(strip: HTMLElement | null): void {
  const boxes = [...document.querySelectorAll('[data-move]')].map((b) => b.getBoundingClientRect());
  if (!strip || boxes.length === 0) return;
  const top = Math.min(...boxes.map((b) => b.top));
  const bottom = Math.max(...boxes.map((b) => b.bottom));
  if (bottom - top < innerHeight - strip.offsetHeight - TOP)
    uncover({ top: innerHeight, bottom }, strip);
}

interface ReachProps {
  /** The name of the button to point at, or null to put the hand away. */
  to: string | null;
  /** Changes every time she presses. */
  taps: number;
  wren: RefObject<SVGSVGElement | null>;
  /** The strip she stands behind. Her arm comes up from behind it too. */
  strip: RefObject<HTMLElement | null>;
}

export function Reach({ to, taps, wren, strip }: ReachProps): JSX.Element {
  const hand = useRef<HTMLDivElement>(null);
  const name = useRef(to);
  useEffect(() => {
    name.current = to;
    const button = to ? buttonFor(to) : null;
    if (button && strip.current) uncover(button.getBoundingClientRect(), strip.current);
  }, [to, strip]);

  useEffect(() => {
    const still = wantsStill();
    const home = wren.current?.getBoundingClientRect();
    const x = new Spring(home ? home.right - 20 : 0, 0.8, () => undefined);
    const y = new Spring(home ? home.bottom : innerHeight, 0.8, () => undefined);
    let frame = 0;
    let before = performance.now();
    let last = '';
    const draw = (now: number): void => {
      const [el, her] = [hand.current, wren.current];
      const button = name.current ? buttonFor(name.current) : null;
      if (el && her) {
        const box = button?.getBoundingClientRect();
        const face = her.getBoundingClientRect();
        x.go(box ? box.left + box.width * 0.62 : face.right - 20);
        y.go(box ? box.top + box.height * 0.6 : face.bottom);
        for (const spring of [x, y]) {
          if (still) spring.jump();
          else spring.step((now - before) / 1000);
        }
        // Touch the page only when something moved, so that a hand at rest costs nothing.
        const place = `translate(${x.x.toFixed(1)}px, ${y.x.toFixed(1)}px)`;
        if (place + String(!box) !== last) {
          last = place + String(!box);
          el.style.transform = place;
          el.dataset.away = String(!box);
          her.dataset.watching = String(Boolean(box));
          // From the middle of her face to the hand. 300 pixels away is as far as eyes can turn.
          const dx = x.x - (face.left + face.width / 2);
          const dy = y.x - (face.top + face.height * 0.46);
          her.style.setProperty('--ex', box ? String(between(-1, dx / 300, 1)) : '0');
          her.style.setProperty('--ey', box ? String(between(-1, dy / 300, 1)) : '0');
        }
      }
      before = now;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [wren]);

  return (
    <div ref={hand} className={s.hand} data-away="true" aria-hidden="true">
      {/* A new key starts the press again. */}
      <div key={taps} className={s.finger} data-tap={taps > 0}>
        <Hand />
      </div>
    </div>
  );
}
