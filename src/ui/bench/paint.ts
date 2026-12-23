/**
 * paint.ts
 * What it does: every surface on the bench: metal, plastic, rubber, glass, wood and print.
 * Why it exists: what makes a shape look real is mostly how it catches the light. The patterns
 * are drawn by code when the bench opens, so there are no image files to download or license.
 */
import * as T from 'three';

/** Color, how metallic (0 to 1), how rough (0 is a mirror), and the fine pattern on it. */
const PAINTS = {
  steel: [0xc3c8cb, 1, 0.34, 'brushed'],
  chrome: [0xf1f3f4, 1, 0.07, null],
  iron: [0x5b6166, 0.9, 0.46, 'brushed'],
  brass: [0xd8a544, 1, 0.24, null],
  copper: [0xcb7145, 1, 0.28, 'brushed'],
  dark: [0x2c3236, 0.15, 0.48, 'grain'],
  black: [0x17191b, 0, 0.42, 'grain'],
  rubber: [0x1c1e20, 0, 0.86, 'grain'],
  cream: [0xeee6d3, 0, 0.42, 'grain'],
  white: [0xf4f3ee, 0, 0.3, null],
  red: [0xd0391d, 0, 0.3, null],
  blue: [0x1f5fa8, 0, 0.32, null],
  yellow: [0xf2b211, 0, 0.38, 'grain'],
  teal: [0x1f7f7c, 0, 0.34, null],
  green: [0x14603f, 0, 0.36, null],
  leaf: [0x4f9a3d, 0, 0.62, null],
  water: [0x3b86cf, 0, 0.08, null],
  mirror: [0xffffff, 1, 0.03, null],
  walnut: [0x6d4327, 0, 0.5, 'grain'],
} as const;
export type Paint = keyof typeof PAINTS;

/** These have a clear, shiny layer on top, like a painted toolbox. */
const GLOSSY = new Set<Paint>(['red', 'blue', 'teal', 'green', 'white', 'yellow']);

// ---------- patterns ----------

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

/** A picture drawn by code. In the unit tests there is no page to draw on, so it is skipped. */
export function drawn(w: number, h: number, draw: Draw, color = true): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const c = canvas.getContext('2d');
  if (!c) return null;
  draw(c, w, h);
  const t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = T.SRGBColorSpace;
  return t;
}

/** The same "random" numbers every time, so the bench never changes between visits. */
export function dice(seed: number): () => number {
  let n = seed;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 2 ** 32;
  };
}

/** Tiny bumps, like the texture on molded plastic. */
const grain = (): T.Texture | null =>
  drawn(
    256,
    256,
    (c, w, h) => {
      const next = dice(7);
      const dots = c.createImageData(w, h);
      for (let k = 0; k < dots.data.length; k += 4) {
        const v = 150 + next() * 105;
        dots.data.set([v, v, v, 255], k);
      }
      c.putImageData(dots, 0, 0);
    },
    false,
  );

/** Long, thin scratches that all run the same way, left by a polishing wheel. */
const brushed = (): T.Texture | null =>
  drawn(
    512,
    512,
    (c, w, h) => {
      const next = dice(11);
      c.fillStyle = '#c4c4c4';
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 2600; k++) {
        c.fillStyle = next() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(70,70,70,.12)';
        c.fillRect(next() * w - 100, next() * h, 60 + next() * 260, 1);
      }
    },
    false,
  );

/** Make each pattern once, the first time it is needed. */
const patterns = new Map<string, T.Texture | null>();
function pattern(name: 'grain' | 'brushed'): T.Texture | null {
  if (!patterns.has(name)) patterns.set(name, name === 'grain' ? grain() : brushed());
  return patterns.get(name) ?? null;
}

// ---------- materials ----------

const made = new Map<Paint, T.MeshPhysicalMaterial>();

/** One material for each paint. A part gets its own copy later, so it can fade by itself. */
export function paint(name: Paint): T.MeshPhysicalMaterial {
  const ready = made.get(name);
  if (ready) return ready;
  const [color, metalness, roughness, fine] = PAINTS[name];
  const m = new T.MeshPhysicalMaterial({ color, metalness, roughness });
  if (GLOSSY.has(name)) Object.assign(m, { clearcoat: 0.7, clearcoatRoughness: 0.12 });
  if (fine === 'brushed') m.roughnessMap = pattern('brushed');
  if (fine === 'grain') {
    m.bumpMap = pattern('grain');
    m.bumpScale = 0.35;
  }
  m.name = name;
  made.set(name, m);
  return m;
}

/**
 * Clear glass. It is black paint that only ADDS light to what is behind it, so all you see of
 * it are its reflections. That is also true of a clean window.
 */
export const glass = (tint = 0x05080a): T.MeshPhysicalMaterial =>
  new T.MeshPhysicalMaterial({
    name: `glass ${tint}`,
    color: tint,
    roughness: 0.03,
    envMapIntensity: 2.4,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });

/** Something that gives off light. It starts dark. */
export const lamp = (color: number, body = color): T.MeshStandardMaterial =>
  new T.MeshStandardMaterial({
    name: 'lamp',
    color: body,
    emissive: color,
    emissiveIntensity: 0,
    roughness: 0.35,
  });

/** Words or a small drawing, printed on a flat label. */
export function printed(w: number, h: number, draw: Draw, rough = 0.5): T.MeshStandardMaterial {
  const m = new T.MeshStandardMaterial({ map: drawn(w, h, draw), roughness: rough });
  m.name = `printed ${m.uuid}`;
  return m;
}

export const WORDS_FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

/** A silk-screened repair mat: a fine grid, a bolder line every five, and rulers at the edge. */
export function matPrint(wide: number, deep: number): T.CanvasTexture | null {
  const dot = Math.min(110, 4096 / wide, 4096 / deep); // pixels for one unit
  return drawn(Math.round(wide * dot), Math.round(deep * dot), (c, w, h) => {
    const next = dice(3);
    c.fillStyle = '#1d4d5c';
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 14000; k++) {
      c.fillStyle = next() > 0.5 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.04)';
      c.fillRect(next() * w, next() * h, 2.5, 2.5);
    }
    const edge = 0.42 * dot;
    const step = dot / 2;
    c.strokeStyle = c.fillStyle = '#d5e6e2';
    for (let x = edge, k = 0; x <= w - edge; x += step, k++) {
      const [thin, long] = k % 5 ? [0.09, 0.28] : [0.26, 0.5];
      c.globalAlpha = thin;
      c.fillRect(x - 0.75, edge, 1.5, h - 2 * edge);
      c.globalAlpha = 0.6;
      c.fillRect(x - 0.75, edge * (1 - long), 1.5, edge * long);
      c.fillRect(x - 0.75, h - edge, 1.5, edge * long);
    }
    for (let y = edge, k = 0; y <= h - edge; y += step, k++) {
      const [thin, long] = k % 5 ? [0.09, 0.28] : [0.26, 0.5];
      c.globalAlpha = thin;
      c.fillRect(edge, y - 0.75, w - 2 * edge, 1.5);
      c.globalAlpha = 0.6;
      c.fillRect(edge * (1 - long), y - 0.75, edge * long, 1.5);
      c.fillRect(w - edge, y - 0.75, edge * long, 1.5);
    }
    c.lineWidth = 2;
    c.strokeRect(edge, edge, w - 2 * edge, h - 2 * edge);
  });
}

/** Oiled oak boards, side by side. Each board has its own shade and its own grain. */
export const woodPrint = (): T.CanvasTexture | null =>
  drawn(2048, 2048, (c, w, h) => {
    const next = dice(21);
    const boards = 7;
    const tall = h / boards;
    for (let b = 0; b < boards; b++) {
      const y0 = b * tall;
      c.save();
      c.beginPath();
      c.rect(0, y0, w, tall);
      c.clip();
      c.fillStyle = `hsl(${27 + next() * 5} 44% ${38 + next() * 9}%)`;
      c.fillRect(0, y0, w, tall);
      const knot = { x: next() * w, y: y0 + tall * (0.25 + next() * 0.5), big: 26 + next() * 40 };
      for (let k = 0; k < 150; k++) {
        const y = y0 + (k / 150) * tall + next() * 4;
        c.strokeStyle = next() > 0.35 ? 'rgba(58,28,10,.17)' : 'rgba(255,214,160,.13)';
        c.lineWidth = 0.6 + next() * 2.6;
        c.beginPath();
        for (let x = -20; x <= w + 40; x += 32) {
          // The grain bends around the knot, more when it is closer.
          const near = Math.exp(-(((x - knot.x) / (knot.big * 3.2)) ** 2));
          const far = Math.exp(-Math.abs(y - knot.y) / (knot.big * 1.3));
          const push = near * far * knot.big * (y < knot.y ? -1 : 1);
          c.lineTo(x, y + push + Math.sin(x / 210 + b * 9 + k * 0.05) * 5);
        }
        c.stroke();
      }
      const heart = c.createRadialGradient(knot.x, knot.y, 1, knot.x, knot.y, knot.big * 0.8);
      heart.addColorStop(0, 'rgba(44,20,8,.75)');
      heart.addColorStop(1, 'rgba(44,20,8,0)');
      c.fillStyle = heart;
      c.fillRect(knot.x - 99, knot.y - 99, 198, 198);
      c.fillStyle = 'rgba(24,11,4,.8)';
      c.fillRect(0, y0 - 1.5, w, 3);
      c.fillStyle = 'rgba(255,220,170,.14)';
      c.fillRect(0, y0 + 1.5, w, 2);
      c.restore();
    }
  });

/** Window panes and a few leaves, out of focus. The sun shines through this picture. */
export const windowLight = (): T.CanvasTexture | null =>
  drawn(512, 512, (c, w, h) => {
    const next = dice(5);
    c.fillStyle = '#6a655f';
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(9px)';
    c.fillStyle = '#fff';
    for (let k = 0; k < 9; k++)
      c.fillRect(28 + (k % 3) * 156, 22 + Math.floor(k / 3) * 160, 142, 146);
    c.filter = 'blur(6px)';
    c.fillStyle = 'rgba(60,62,58,.6)';
    for (let k = 0; k < 26; k++) {
      c.save();
      c.translate(w * (0.02 + next() * 0.3), h * (0.05 + next() * 0.5));
      c.rotate(next() * 6.3);
      c.beginPath();
      c.ellipse(0, 0, 26 + next() * 20, 8 + next() * 7, 0, 0, 6.3);
      c.fill();
      c.restore();
    }
  });

/**
 * The room as the parts see it: a bright window on the left, a warm lamp above, and dim walls.
 * Metal and glass look like metal and glass only because there is a room to reflect.
 */
export function roomToReflect(): T.Scene {
  const room = new T.Scene();
  const glowing = (r: number, g: number, b: number): T.MeshBasicMaterial =>
    new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide });
  room.add(new T.Mesh(new T.BoxGeometry(40, 24, 40), glowing(0.34, 0.3, 0.26)));
  const panel = (w: number, h: number, x: number, y: number, z: number, m: T.Material): void => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), m);
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    room.add(p);
  };
  panel(40, 40, 0, -11.9, 0.01, glowing(0.2, 0.13, 0.08)); // the bench itself
  for (let k = 0; k < 4; k++)
    panel(7, 6.4, -19, k < 2 ? 9 : 1.5, k % 2 ? 1 : -7, glowing(9, 10, 11));
  panel(16, 5, 3, 11.6, -3, glowing(5, 4.3, 3.4));
  panel(5, 14, 18, 3, 9, glowing(2.6, 2.1, 1.6));
  panel(20, 2.2, 0, 6, 19, glowing(2.2, 2.1, 2));
  return room;
}
