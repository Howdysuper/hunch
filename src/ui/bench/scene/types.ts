/**
 * scene/types.ts
 * What it does: names the things that the bench is told, and the things it tells back.
 * Why it exists: several files pass these around, so they are written down once.
 */
import type * as T from 'three';
import type { Look } from '../../../builder/lookFor';
import type { Layout } from '../../board/layout';
import type { Spring } from '../spring';

/** What the bench needs to know to draw a machine. */
export interface Drawn {
  /** The name of the case, to find its whole machine. */
  id: string;
  looks: readonly Look[];
  /** The part that is not working. */
  dead: number;
  /** For each check, the part whose wire it is on. */
  checksAt: readonly number[];
  /** The flashlight has its own hand-made pieces. */
  flashlight: boolean;
}

/** The size of the picture, and where the diagram starts inside it. In pixels. */
export interface Frame {
  w: number;
  h: number;
  left: number;
  top: number;
}

/** How far each label has to move to stay with its part. Null when the camera is at home. */
export type Follow = { x: number; y: number; size: number }[] | null;

export interface Told {
  /** The camera moved. */
  follow: (moves: Follow) => void;
  /** The camera left home, or came back. */
  away: (away: boolean) => void;
}

/** The ground point under a part, and how large things are drawn there. */
export interface Anchor {
  at: T.Vector3;
  size: number;
}

/** A point of the diagram, in pixels, turned into a point on the mat. */
export type At = (p: { x: number; y: number }) => T.Vector3;

/** Makes a spring that the bench will move forward in every frame. */
export type MakeSpring = (x: number, seconds: number, apply: (x: number) => void) => Spring;

/** What is needed to put a machine's parts down. */
export interface Stage {
  plan: Layout;
  anchors: Anchor[];
  /** Things that never move. */
  fixed: T.Group;
  /** Everything, moving things too. */
  world: T.Group;
  at: At;
  spring: MakeSpring;
}
