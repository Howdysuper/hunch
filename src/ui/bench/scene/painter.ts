/**
 * scene/painter.ts
 * What it does: owns the graphics chip. It sets how good the picture is, and draws it.
 * Why it exists: everything about drawing quality is in one place, apart from what is drawn.
 */
import * as T from 'three';
import { roomToReflect } from '../paint';
import { Photo } from '../photo';
import type { Daylight } from '../room';
import { Pace } from './pace';
import type { Frame } from './types';

/** The dark brown of the far end of the workshop. */
const DARK = 0x15100c;
/** A little brighter than neutral, like a photo of a warm room. */
const EXPOSURE = 1.08;
/** How soft the edges are in the reflected room, so that metal does not look like a mirror. */
const REFLECT_BLUR = 0.015;
/** How out of focus the room behind the bench looks, from 0 to 1. */
const BACKDROP_BLUR = 0.32;
/** Distance in units where the fog starts, and where only fog is left. */
const FOG = { from: 70, to: 170 };
/** Most screen pixels for each page pixel. Above 2 nobody can see the difference. */
const SHARPEST = { full: 2, light: 1 };
/** While the camera moves, the old long photo fades this fast, and this fast otherwise. */
const FADE_SECONDS = { looking: 0.02, moving: 0.05 };
/** Below this share, the old photo cannot be seen any more. */
const UNSEEN = 0.01;

/** Something moved, so its shadow has to be drawn again. */
export function reshade(shades: T.LightShadow[]): void {
  for (const shadow of shades) {
    shadow.autoUpdate = false;
    shadow.needsUpdate = true;
  }
}

export class Painter {
  readonly gl: T.WebGLRenderer;
  readonly photo: Photo;
  readonly pace = new Pace();
  quality: 'full' | 'light' | null = null;
  /** How much of the old long photo still shows, from 0 to 1. */
  private keep = 0;
  private moved = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    scene: T.Scene,
  ) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      stencil: true,
      powerPreference: 'high-performance',
    });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = EXPOSURE;
    this.gl.shadowMap.type = T.PCFShadowMap;
    this.gl.localClippingEnabled = true;
    this.gl.setClearColor(DARK);
    this.photo = new Photo(this.gl);
    const mirror = new T.PMREMGenerator(this.gl);
    scene.environment = mirror.fromScene(roomToReflect(), REFLECT_BLUR).texture;
    // Turn around, and you see the same room that the metal reflects, out of focus.
    scene.background = scene.environment;
    scene.backgroundBlurriness = BACKDROP_BLUR;
    mirror.dispose();
    scene.fog = new T.Fog(DARK, FOG.from, FOG.to);
  }

  use(q: 'full' | 'light', frame: Frame): void {
    this.quality = q;
    this.gl.shadowMap.enabled = q === 'full';
    this.fitCanvas(frame);
  }

  fitCanvas({ w, h }: Frame): void {
    const sharp = Math.min(devicePixelRatio, SHARPEST[this.quality === 'full' ? 'full' : 'light']);
    this.gl.setPixelRatio(sharp);
    this.gl.setSize(w, h, false);
    if (this.quality === 'full') this.photo.resize(this.canvas.width, this.canvas.height);
  }

  /** Get everything ready to draw, hidden things too, so the first move does not stutter. */
  warmUp(scene: T.Scene, camera: T.Camera, day: Daylight): void {
    for (const long of [true, false]) {
      day.sky.visible = long; // the sky's own light is only used in long photos
      this.gl.compile(scene, camera);
    }
  }

  /** The same, but in the background. */
  warmUpLater(scene: T.Scene, camera: T.Camera, day: Daylight): Promise<unknown> {
    const jobs = [true, false].map((long) => {
      day.sky.visible = long; // the sky's own light is only used in long photos
      return this.gl.compileAsync(scene, camera);
    });
    return Promise.all(jobs);
  }

  /** Draw one moving picture. `shine` is how much glows, from 0 to 1. */
  draw(scene: T.Scene, camera: T.PerspectiveCamera, shine: number): void {
    if (this.quality === 'full') {
      this.photo.setShare(this.pace.share);
      this.photo.snap(scene, camera, shine, this.keep);
    } else {
      this.gl.setRenderTarget(null);
      this.gl.render(scene, camera);
    }
    // The tests read this count, to prove that a bench at rest draws nothing.
    this.canvas.dataset.frames = String(++this.moved);
  }

  /** Ask for one pixel back. This only returns when the chip has really finished drawing. */
  waitForChip(): void {
    const gl = this.gl.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  /** Something is about to move, so start a new long photo. */
  restartPhoto(still: boolean): void {
    if (this.quality === 'full' && this.photo.count > 0) {
      this.keep = still ? 0 : 1; // fade from the long photo into the moving picture
      this.photo.count = 0;
    }
  }

  /** When the camera moves, let go of the old photo faster, or you would see everything twice. */
  fadeOld(seconds: number, looked: boolean, moving: boolean): void {
    const pace = looked ? FADE_SECONDS.looking : FADE_SECONDS.moving;
    if (moving) this.keep *= Math.exp(-seconds / pace);
    if (this.keep < UNSEEN) this.keep = 0;
  }

  dispose(scene: T.Scene): void {
    this.photo.dispose();
    scene.environment?.dispose();
    this.gl.dispose();
    this.gl.forceContextLoss();
  }
}
