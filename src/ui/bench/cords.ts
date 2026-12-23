/**
 * cords.ts
 * What it does: the wires between parts, the test points on them, and the red test probe.
 * Why it exists: a check is about a place on a wire. Here you can see the place, watch the
 * current run toward it, and see the probe touch it.
 */
import * as T from 'three';
import { drawn, paint } from './paint';
import { box, put, rod, times, turned } from './shapes';
import type { Spring } from './spring';
import { COLORS } from './tray';

const THICK = 0.068;

/** Short bright dashes that fade at the back, like car lights at night. */
let dashes: T.Texture | null = null;
const dashPrint = (): T.Texture | null =>
  (dashes ??= drawn(128, 4, (c, w, h) => {
    const fade = c.createLinearGradient(0, 0, w, 0);
    fade.addColorStop(0, '#000');
    fade.addColorStop(0.35, '#111');
    fade.addColorStop(0.86, '#fff');
    fade.addColorStop(0.9, '#000');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
  }));

/** Round off the corners, and let the wire lie a little loose, as real wires do. */
function relaxed(corners: T.Vector3[]): T.Vector3[] {
  const out: T.Vector3[] = [];
  corners.forEach((p, k) => {
    const [before, after] = [corners[k - 1], corners[k + 1]];
    if (!before || !after) {
      out.push(p.clone());
    } else {
      const bend = Math.min(0.55, p.distanceTo(before) * 0.4, p.distanceTo(after) * 0.4);
      const toward = (q: T.Vector3): T.Vector3 => p.clone().add(q.clone().sub(p).setLength(bend));
      out.push(
        toward(before),
        p.clone().lerp(toward(before).lerp(toward(after), 0.5), 0.5),
        toward(after),
      );
    }
    if (after) {
      const middle = p.clone().lerp(after, 0.5);
      const long = p.distanceTo(after);
      if (long > 1.6)
        out.push(middle.setZ(middle.z + Math.min(0.09, long * 0.02) * (k % 2 ? 1 : -1)));
    }
  });
  return out;
}

export class Cord {
  private readonly skin: T.MeshPhysicalMaterial;
  private readonly light: T.Texture | null;

  /** `from` is the part that feeds this wire. `corners` go from the edge of one tray to the next. */
  constructor(
    g: T.Object3D,
    readonly from: number,
    corners: T.Vector3[],
  ) {
    const curve = new T.CatmullRomCurve3(relaxed(corners), false, 'centripetal');
    const long = curve.getLength();
    this.light = dashPrint()?.clone() ?? null;
    this.light?.repeat.set(Math.max(1, Math.round(long / 1.1)), 1);
    this.skin = paint('black').clone();
    Object.assign(this.skin, {
      clearcoat: 0.5,
      bumpMap: null,
      emissiveMap: this.light,
      emissiveIntensity: 0,
    });
    put(g, new T.TubeGeometry(curve, Math.ceil(long * 16), THICK, 14), this.skin);
    for (const at of [0, 1]) {
      const end = put(g, rod(THICK * 1.55, 0.26, THICK * 1.4, 24), 'brass');
      end.position.copy(curve.getPointAt(at));
      end.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), curve.getTangentAt(at));
    }
    // A brass arrow shows which way the current runs, even when nothing moves.
    const arrow = put(g, rod(0.17, 0.32, 0.01, 28), 'brass');
    arrow.position.copy(curve.getPointAt(0.62));
    arrow.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), curve.getTangentAt(0.62));
  }

  /** `lit` goes from 0 to 1. `speed` is how fast the dashes run. */
  flow(lit: number, alive: number, moved: number): void {
    this.skin.emissive.set(COLORS.current).lerp(new T.Color(COLORS.alive), alive);
    this.skin.emissiveIntensity = lit * 3.2;
    if (this.light) this.light.offset.x -= moved;
  }
  dispose(): void {
    this.light?.dispose();
  }
}

/** A brass post where the probe can touch. The ring around it shows the last reading. */
export function testPoint(g: T.Object3D, at: T.Vector3): T.MeshStandardMaterial {
  const p = new T.Group();
  p.position.copy(at);
  put(
    p,
    turned([
      [0, 0],
      [0.24, 0],
      [0.24, 0],
      [0.24, 0.05],
      [0.2, 0.07],
      [0, 0.07],
    ]),
    'black',
  );
  put(
    p,
    turned([
      [0, 0.07],
      [0.09, 0.07],
      [0.09, 0.16],
      [0.055, 0.2],
      [0.055, 0.26],
      [0.085, 0.3],
      [0.06, 0.34],
      [0, 0.35],
    ]),
    'brass',
  );
  const ringSkin = new T.MeshStandardMaterial({
    color: 0xdfe8ea,
    roughness: 0.35,
    emissiveIntensity: 0,
  });
  put(p, new T.TorusGeometry(0.17, 0.03, 12, 48).rotateX(Math.PI / 2), ringSkin, 0, 0.075);
  g.add(p);
  return ringSkin;
}

/** The red probe, with a wire that trails behind it. */
export class Probe {
  readonly g = new T.Group();
  readonly x: Spring;
  readonly y: Spring;
  readonly z: Spring;
  private readonly lead: T.Mesh;
  private readonly tail = new T.Object3D();
  /** Where the wire goes off the table. */
  anchor = new T.Vector3(14, 0, -10);

  constructor(
    world: T.Object3D,
    spring: (x: number, seconds: number, f: (x: number) => void) => Spring,
  ) {
    const { g } = this;
    put(
      g,
      turned([
        [0, 0],
        [0.012, 0.03],
        [0.045, 0.12],
        [0.045, 0.42],
      ]),
      'chrome',
    );
    put(
      g,
      turned([
        [0.07, 0.4],
        [0.12, 0.44],
        [0.17, 0.5],
        [0.17, 0.56],
        [0.1, 0.62],
        [0.1, 0.72],
      ]),
      'black',
    );
    put(
      g,
      turned([
        [0.09, 0.7],
        [0.125, 0.78],
        [0.135, 1.2],
        [0.12, 1.9],
        [0.08, 2.06],
        [0, 2.07],
      ]),
      'red',
    );
    times(6, (k) =>
      put(
        g,
        turned([
          [0.125, 0],
          [0.145, 0.02],
          [0.125, 0.04],
        ]),
        'black',
        0,
        0.9 + k * 0.09,
      ),
    );
    put(g, box(0.05, 0.4, 0.02, 0.008), 'white', 0, 1.62, 0.12);
    this.tail.position.y = 2.05;
    g.add(this.tail);
    this.lean(-1);
    this.lead = put(world, new T.BufferGeometry(), 'red');
    world.add(g);
    this.x = spring(0, 0.34, (v) => (g.position.x = v));
    this.z = spring(0, 0.34, (v) => (g.position.z = v));
    this.y = spring(12, 0.34, (v) => {
      g.position.y = v;
      g.visible = this.lead.visible = v < 11;
      if (g.visible) this.trail();
    });
  }

  /** Lean the handle to the left (1) or right (-1), so that it stays in the picture. */
  lean(side: 1 | -1): void {
    this.g.rotation.set(0.32, 0, side * 0.5);
  }

  /** Bend the wire from the end of the handle to the edge of the table. */
  private trail(): void {
    this.g.updateMatrixWorld(true);
    const world = this.lead.parent;
    if (!world) return;
    const start = world.worldToLocal(this.tail.getWorldPosition(new T.Vector3()));
    const up = new T.Vector3(0, 0.9, 0).applyQuaternion(this.g.quaternion);
    const end = this.anchor;
    const curve = new T.CubicBezierCurve3(
      start,
      start.clone().addScaledVector(up, 1.7),
      new T.Vector3((start.x + end.x) / 2, 0.1 + start.y * 0.35, (start.z + end.z) / 2 + 1.5),
      end,
    );
    this.lead.geometry.dispose();
    this.lead.geometry = new T.TubeGeometry(curve, 60, 0.05, 10);
  }
}
