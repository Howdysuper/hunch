/**
 * BenchView.tsx
 * What it does: connects the 3D bench to the game. It is only a picture: it has no buttons and
 * no words, and screen readers skip it.
 * Why it exists: React decides what is true. The bench only draws it.
 */
import { useEffect, useRef, type JSX } from 'react';
import type { Machine } from '../../builder/buildCase';
import type { Moment } from '../../game/round';
import type { Layout } from '../board/layout';
import { isFlashlight } from '../board/pictures';
import { useView } from '../view';
import { pickQuality, type Quality } from './quality';
import { Bench } from './scene';
import s from './bench.module.css';

/** The answer for this device, once we know it. Testing again for every case would be slow. */
let decided: Quality | null = null;

interface BenchViewProps {
  c: Machine;
  plan: Layout;
  moment: Moment;
  covers: number;
  /** Space around the diagram, in pixels. */
  inset: number;
  /** Called with true when the bench can be shown, or false if it cannot. */
  onReady: (ok: boolean) => void;
}

export default function BenchView(props: BenchViewProps): JSX.Element {
  const { c, plan, moment, covers, inset, onReady } = props;
  const holder = useRef<HTMLDivElement>(null);
  const bench = useRef<Bench | null>(null);
  const wish = useView((v) => v.wish);

  // One bench for as long as this board is on the screen.
  useEffect(() => {
    const canvas = document.createElement('canvas');
    holder.current?.append(canvas);
    try {
      bench.current = new Bench(canvas, matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      onReady(false); // no 3D on this device: the flat board simply stays
    }
    return () => {
      bench.current?.dispose();
      bench.current = null;
      canvas.remove();
    };
  }, [onReady]);

  // A new machine, or a new size.
  const built = useRef<Moment | null>(null);
  useEffect(() => {
    const b = bench.current;
    if (!b) return;
    b.build({ looks: c.looks, flashlight: isFlashlight(c) }, plan, inset);
    built.current = null;
    let current = true;
    const show = (quality: Quality): void => {
      if (quality !== 'flat') b.setQuality(quality);
      onReady(quality !== 'flat');
    };
    if (decided && !(decided === 'flat' && wish === 'bench')) show(decided);
    else
      void pickQuality((q) => b.time(q), wish).then(({ quality, ms }) => {
        if (bench.current !== b) return; // this bench is gone, so its times mean nothing
        decided = quality;
        performance.mark('hunch-bench', { detail: { quality, ms } }); // for measuring
        if (current) show(quality);
      });
    return () => {
      current = false;
    };
  }, [c, plan, inset, wish, onReady]);

  // A move was made. The first time after building, skip straight to how things are.
  useEffect(() => {
    bench.current?.know(moment, built.current === null);
    built.current = moment;
  }, [moment, c, plan, inset]);

  const aimed = useRef(covers);
  useEffect(() => {
    if (aimed.current !== covers) bench.current?.aim(covers, moment);
    aimed.current = covers;
  }, [covers, moment]);

  return <div ref={holder} className={s.bench} style={{ inset: -inset }} aria-hidden="true" />;
}
