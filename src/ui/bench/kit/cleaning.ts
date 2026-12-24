/**
 * kit/cleaning.ts
 * What it does: builds the parts of a vacuum cleaner: air filter, dust bag, brush head and
 * the wide hose for air.
 * Why it exists: the vacuum case has the only marks that come from real repairs, so its parts
 * should look like the ones people really took apart.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you. One part is about 1.5
 * wide, stands on y = 0, and has its middle at x = 0, z = 0. To change a part, change its numbers
 * and look at it.
 */
import * as T from 'three';
import { bar, box, loop, put, ring, rod, rounded, sheet, spinner, times } from '../shapes';
import { HALF, type Recipes } from './details';

/** Folds of paper in the filter. More folds would only look like a flat sheet from above. */
const FOLDS = 18;
/** Tufts of bristle along the roller. */
const TUFTS = 14;
/** Rings along the hose. They make it look like it can bend. */
const HOSE_RINGS = 26;

export const CLEANING: Recipes<'filter' | 'bag' | 'brush' | 'duct'> = {
  filter(g) {
    // The frame: two long sides, two short sides and a floor.
    for (const z of [-0.5, 0.5]) put(g, box(1.5, 0.34, 0.1, 0.03), 'blue', 0, 0.17, z);
    for (const x of [-0.7, 0.7]) put(g, box(0.1, 0.34, 1, 0.03), 'blue', x, 0.17);
    put(g, box(1.36, 0.04, 0.96, 0.01), 'dark', 0, 0.04);
    // The folded paper. Every second sheet leans the other way.
    times(FOLDS, (k) => {
      const fold = put(
        g,
        box(0.018, 0.27, 0.92, 0.004),
        'white',
        (k + 0.5) * 0.0725 - 0.6525,
        0.18,
      );
      fold.rotation.z = k % 2 ? 0.24 : -0.24;
    });
    // A pull tab, so that you can lift it out.
    put(g, box(0.34, 0.03, 0.2, 0.01), 'yellow', 0, 0.35, 0.56);
  },
  bag(g) {
    // The full paper bag, with a crease on each side.
    put(g, box(1.4, 0.6, 1, 0.24), 'cream', 0, 0.31);
    for (const x of [-0.46, 0.46]) put(g, box(0.02, 0.61, 0.52, 0.005), 'white', x, 0.31);
    // The card collar, with the rubber ring that the hose pushes into.
    put(g, sheet(rounded(0.78, 0.66, 0.06), 0.05).rotateX(-HALF), 'walnut', 0, 0.63);
    put(g, loop(0.2, 0.04), 'rubber', 0, 0.665);
    put(g, rod(0.18, 0.02), 'black', 0, 0.655);
  },
  duct(g) {
    // The hose lies in an S, with a ring every few steps and a hard collar at each end.
    const path = new T.CatmullRomCurve3(
      [
        [-0.72, 0.17, 0.4],
        [-0.3, 0.17, 0.46],
        [-0.12, 0.17, 0],
        [0.12, 0.17, 0],
        [0.3, 0.17, -0.46],
        [0.72, 0.17, -0.4],
      ].map((p) => new T.Vector3(...p)),
    );
    put(g, new T.TubeGeometry(path, 70, 0.14, 14), 'dark');
    times(HOSE_RINGS, (k) => {
      const at = (k + 0.5) / HOSE_RINGS;
      const r = put(g, ring(0.145, 0.024), 'iron');
      r.position.copy(path.getPointAt(at));
      r.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(at));
    });
    put(g, bar(0.175, 0.2), 'red', -0.74, 0.17, 0.4);
    put(g, bar(0.175, 0.2), 'red', 0.74, 0.17, -0.4);
  },
  brush(g) {
    // The wide flat head, a red bumper, and the neck that the wand clicks into.
    put(g, box(1.5, 0.2, 0.52, 0.08), 'dark', 0, 0.26, -0.12);
    put(g, box(1.52, 0.07, 0.54, 0.03), 'red', 0, 0.2, -0.12);
    put(g, bar(0.13, 0.36), 'black', 0, 0.3, -0.42);
    put(g, rod(0.12, 0.5), 'chrome', 0, 0.52, -0.56).rotation.x = -0.5;
    for (const x of [-0.62, 0.62]) put(g, bar(0.1, 0.07), 'rubber', x, 0.1, -0.34);
    // The roller at the front. Its bristles wind round it, and it spins when the vacuum works.
    for (const x of [-0.71, 0.71]) put(g, box(0.07, 0.3, 0.34, 0.03), 'dark', x, 0.17, 0.24);
    const roller = spinner(g, 'x', [0, 0.17, 0.24], 2);
    put(roller, bar(0.075, 1.36), 'yellow');
    times(TUFTS, (k) => {
      const tuft = put(roller, box(0.05, 0.31, 0.03, 0.005), 'white', (k + 0.5) * 0.095 - 0.665);
      tuft.rotation.x = k * 0.7;
    });
  },
};
