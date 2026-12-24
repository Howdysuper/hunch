/**
 * room/light.ts
 * What it does: is the daylight in the workshop: a sun through a window, and a soft sky.
 * Why it exists: soft, believable shadows are what make the parts look like real objects.
 */
import * as T from 'three';
import { windowLight } from '../paint';

/**
 * `cone` is the half angle of its beam in radians, `soft` blurs the edge of that beam (0 to 1),
 * and `size` is how wide the sun's disc is, as a share of the lit area.
 */
const SUN = { color: 0xffe2bd, strength: 5.2, cone: 0.62, soft: 0.55, size: 0.085 };
/** The sky is blue from above, and warm from below, where light bounces off the wood. */
const SKY = { above: new T.Color(0xd4e4ff), below: new T.Color(0x9a6a42), strength: 1.25 };
/** How much the reflected room lights up shiny things, at noon. */
const REFLECT = 0.42;
/** How bright the out-of-focus room behind everything is. */
const BACKDROP = 0.55;
/** Shadow detail in pixels, and how much its edge is blurred. */
const SHADOW_PIXELS = 2048;
const SHADOW_BLUR = 5;
/** This turn, in radians, spreads points out evenly and never lands on the same spot twice. */
const GOLDEN_ANGLE = 2.39996;
/** The lowest the sky's light may come from, as a share of straight up. */
const LOWEST_SKY = 0.06;

/**
 * Daylight. The sun comes through a window on the left. The rest of the light comes from every
 * direction at once, and corners get less of it.
 */
export class Daylight {
  readonly sun = new T.SpotLight(SUN.color, SUN.strength, 0, 0.5, SUN.soft, 0);
  readonly sky = new T.DirectionalLight(SKY.above, 0);
  private readonly soft = new T.HemisphereLight(SKY.above, SKY.below, SKY.strength);
  private readonly from = new T.Vector3();
  private reach = 20;
  private level = 1;

  constructor(private readonly scene: T.Scene) {
    this.sun.map = windowLight();
    for (const light of [this.sun, this.sky]) {
      light.castShadow = true;
      light.shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
      light.shadow.radius = SHADOW_BLUR;
    }
    this.sky.shadow.autoUpdate = false;
    scene.add(this.sun, this.sun.target, this.sky, this.sky.target, this.soft);
  }

  /** Light an area this big, around the middle of the mat. */
  aim(reach: number): void {
    this.reach = reach;
    // The window: up and to the left. These are shares of the size of the lit area.
    this.from.set(-reach * 1.05, reach * 1.5, reach * 0.62);
    this.sun.position.copy(this.from);
    this.sun.target.position.set(0, 0, -reach * 0.12);
    this.sun.angle = SUN.cone;
    const far = this.from.length();
    Object.assign(this.sun.shadow.camera, { near: far * 0.3, far: far * 2.4 });
    // Small nudges that stop surfaces from shading themselves in stripes.
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.02;
    // The square of bench that the sky casts shadows over.
    const box3 = this.sky.shadow.camera;
    Object.assign(box3, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 1,
      far: reach * 4,
    });
    box3.updateProjectionMatrix();
    this.sky.shadow.normalBias = 0.04;
    this.sky.shadow.bias = -0.0004;
  }

  /** 1 is a bright day, and 0 is night. */
  dim(level: number): void {
    this.level = level;
    // The powers make the sun and the backdrop fade faster than the room, like dusk.
    this.sun.intensity = SUN.strength * level ** 1.6;
    this.soft.intensity = SKY.strength * level;
    this.scene.environmentIntensity = REFLECT * (0.25 + 0.75 * level);
    this.scene.backgroundIntensity = BACKDROP * level ** 1.4;
  }

  /** One light position for quick pictures: the middle of the sun, and an even sky. */
  quick(): void {
    this.sun.position.copy(this.from);
    this.sky.intensity = 0;
    this.sky.visible = false; // saves work on every pixel
    this.sky.shadow.needsUpdate = false;
    this.soft.color.copy(SKY.above);
  }

  /**
   * Picture number k of a long photo. The sun is a disc and not a dot, so take a new point on it
   * each time: that makes shadow edges soft. The sky is a dome, so take a new direction on it
   * each time: where the dome is blocked, it gets darker.
   */
  scatter(k: number, of: number, middle: T.Vector3): void {
    const golden = k * GOLDEN_ANGLE; // this turn spreads the points out evenly
    const r = Math.sqrt((k + 0.5) / of) * this.reach * SUN.size;
    this.sun.position.copy(this.from);
    this.sun.position.x += Math.cos(golden) * r;
    this.sun.position.z += Math.sin(golden) * r;
    const mixed = (k * 0.618034) % 1; // so that heights do not follow the sun's points
    const high = LOWEST_SKY + (1 - LOWEST_SKY) * mixed;
    const flat_ = Math.sqrt(1 - high * high);
    this.sky.target.position.copy(middle);
    this.sky.position
      .set(Math.cos(golden * 1.7) * flat_, high, Math.sin(golden * 1.7) * flat_)
      .multiplyScalar(this.reach * 2)
      .add(middle);
    this.sky.visible = true;
    this.sky.intensity = 2 * SKY.strength * this.level;
    this.sky.shadow.needsUpdate = true;
    this.soft.color.setScalar(0); // the dome replaces the light from above
  }

  dispose(): void {
    this.sun.map?.dispose();
    this.sun.dispose();
    this.sky.dispose();
  }
}
