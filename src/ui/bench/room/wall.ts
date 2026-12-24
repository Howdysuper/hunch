/**
 * room/wall.ts
 * What it does: builds the painted pegboard at the back, with tools on hooks and a shelf of repair
 * manuals.
 * Why it exists: it is what you see behind the machine when the camera looks up.
 *
 * How to read the numbers: x goes right, y goes up, z comes toward you, in bench units. The wall
 * faces you, y = 0 is the bench top and x = 0 is its middle.
 */
import * as T from 'three';
import { drawn } from '../paint';
import type { Paint } from '../paint';
import { box, fuse, GLASS, put, rod, times, turned } from '../shapes';
import { sticker } from '../kit';
import { screwdriver, wrench, hammer, pliers } from './handTools';

const HALF = Math.PI / 2;

/** Size of the pegboard, in units, and how many holes go across and up it. */
const BOARD = { wide: 90, high: 28 };
const HOLES = { across: 90, up: 28 };

/** A tool on the wall, over its own painted outline. If it is gone, you see at once. */
function hang(
  g: T.Object3D,
  make: (g: T.Object3D) => void,
  x: number,
  y: number,
  big = 1.25, // a little larger than life, so it reads from far away
): void {
  const tool = new T.Group();
  make(tool);
  tool.scale.setScalar(big);
  tool.position.set(x, y, 0.28);
  g.add(tool);
  put(g, rod(0.05, 0.5, 0.05, 12).rotateX(HALF), 'steel', x, y + 1.62 * big, 0.2);
}

/** Painted board with holes, tools on hooks, and a shelf of repair manuals. */
export function addWall(g: T.Object3D, back: number): void {
  const wall = new T.Group();
  wall.position.z = back;
  // One hole with a light lower edge. The picture repeats to make the whole pegboard.
  const holes = drawn(256, 256, (c) => {
    c.fillStyle = '#4b6a69';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255,255,255,.1)';
    c.beginPath();
    c.arc(128, 131, 21, 0, 7);
    c.fill();
    c.fillStyle = '#142222';
    c.beginPath();
    c.arc(128, 128, 19, 0, 7);
    c.fill();
  });
  if (holes) holes.repeat.set(HOLES.across, HOLES.up);
  const board = new T.MeshPhysicalMaterial({ map: holes, roughness: 0.55 });
  put(wall, new T.PlaneGeometry(BOARD.wide, BOARD.high), board, 0, 12.5);
  put(wall, box(BOARD.wide, 0.7, 0.5, 0.05), 'walnut', 0, -0.1, 0.25);

  // Screwdrivers from large to small, then the other tools. The numbers are x, height and size.
  times(5, (k) =>
    hang(
      wall,
      (t) => screwdriver(t, (['red', 'yellow', 'teal', 'blue', 'red'] as const)[k] ?? 'red'),
      -8.2 + k * 0.95,
      3.1,
      1.15 - k * 0.09,
    ),
  );
  hang(wall, hammer, 5.4, 5);
  hang(wall, wrench, 7.4, 4.9, 1.35);
  hang(wall, wrench, 8.5, 5, 1.12);
  hang(wall, pliers, 10.1, 5.2, 1.2);
  hang(wall, pliers, -10.4, 5.1, 1.3);
  hang(wall, wrench, -12, 5, 1.3);
  hang(wall, hammer, -13.8, 5, 1.2);

  // The shelf.
  // The shelf and its two brackets.
  const shelf = new T.Group();
  shelf.position.set(-0.4, 7.4, 0.9);
  put(shelf, box(9.4, 0.22, 1.7, 0.04), 'walnut', 0, 0);
  for (const x of [-4, 4]) put(shelf, box(0.14, 0.9, 1.3, 0.03), 'iron', x, -0.5, -0.1);
  // Six repair manuals. Thickness and height vary a little, the same way every time.
  const colors: [Paint, string][] = [
    ['red', 'LAMPS'],
    ['yellow', 'ROBOTS'],
    ['teal', 'PRINTERS'],
    ['blue', 'RADIOS'],
    ['cream', 'PUMPS'],
    ['green', 'GARDENS'],
  ];
  let x = -4.2;
  colors.forEach(([color, title], k) => {
    const [thick, tall] = [0.42 + (k % 3) * 0.08, 2 - (k % 2) * 0.18];
    x += thick / 2 + 0.02;
    const book = put(shelf, box(thick, tall, 1.3, 0.04), color, x, 0.11 + tall / 2);
    const spine = sticker(
      shelf,
      title,
      [tall * 0.72, thick * 0.62],
      [x, 0.11 + tall / 2, 0.655],
      ['#f6f4ee', '#16211f'],
    );
    spine.rotation.set(HALF, 0, 0);
    spine.rotateY(HALF);
    if (k === 5) {
      book.rotation.z = spine.rotation.z = 0;
    }
    x += thick / 2;
  });
  // Three glass jars with steel lids, each partly full of metal parts. The list is each jar's x.
  for (const [k, jar] of [0.6, 1.9, 3.2].entries()) {
    put(
      shelf,
      turned([
        [0, 0],
        [0.5, 0],
        [0.54, 0.06],
        [0.54, 1],
        [0.46, 1.1],
      ]),
      GLASS,
      jar,
      0.11,
    );
    put(shelf, rod(0.48, 0.2), 'steel', jar, 1.3);
    put(
      shelf,
      rod(0.47, 0.55 - k * 0.1),
      (['brass', 'iron', 'copper'] as const)[k] ?? 'iron',
      jar,
      0.42 - k * 0.05,
    );
  }
  wall.add(shelf);
  fuse(wall);
  g.add(wall);
}
