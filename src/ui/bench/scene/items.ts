/**
 * scene/items.ts
 * What it does: what the bench remembers about each part, and how a part changes its color.
 * Why it exists: the kit's parts and the flashlight's pieces move differently, but they fade and
 * change color in the same way.
 */
import * as T from 'three';
import type { PartState } from '../../../game/round';
import type { Spring } from '../spring';
import { COLORS } from '../tray';
import { TIMING } from './timing';
import type { MakeSpring } from './types';

export interface Item {
  depth: number;
  lift: Spring;
  swap: Spring;
  hover: Spring;
  fade: Spring;
  /** Change the color of the edge smoothly. */
  tint: (color: number) => void;
  state: PartState;
}

export interface Skin {
  m: T.MeshStandardMaterial;
  color: T.Color;
}

const GONE = new T.Color(0x7d8a86);
/** How far a cleared part turns toward that grey, from 0 to 1. */
const FADED = 0.3;
/** Seconds for the edge of the foam to change color. */
const TINT_SECONDS = 0.5;

/** Give a part its own copy of every paint, so that it can fade by itself. */
export function ownPaint(groups: T.Object3D[]): Skin[] {
  const copies = new Map<T.Material, T.MeshStandardMaterial>();
  for (const g of groups)
    g.traverse((o) => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
      const old = o.material;
      if (old.name === 'lamp' || old.transparent) return; // these change by themselves
      const copy = copies.get(old) ?? old.clone();
      copies.set(old, copy);
      o.material = copy;
    });
  return [...copies.values()].map((m) => ({ m, color: m.color.clone() }));
}

/** A cleared part loses some of its color. It is not interesting any more. */
export function fading(spring: MakeSpring, skins: Skin[]): Spring {
  return spring(0, TIMING.settle, (v) =>
    skins.forEach((s) => s.m.color.copy(s.color).lerp(GONE, v * FADED)),
  );
}

export function tinting(spring: MakeSpring, rim: T.MeshStandardMaterial): (color: number) => void {
  const [from, to] = [new T.Color(COLORS.suspect), new T.Color(COLORS.suspect)];
  const apply = (v: number): void => {
    rim.color.copy(from).lerp(to, v);
    rim.emissive.copy(rim.color);
  };
  const mix = spring(1, TINT_SECONDS, apply);
  return (color) => {
    if (to.getHex() === new T.Color(color).getHex()) return;
    from.copy(rim.color);
    to.set(color);
    mix.go(0);
    mix.jump();
    mix.go(1);
  };
}
