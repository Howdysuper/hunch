/**
 * photo.ts
 * What it does: turns the 3D scene into the picture you see.
 * Why it exists: real shadows have soft edges, and corners are a little darker. That normally
 * needs a very fast computer. But this bench rests most of the time, so we use the idea of a long
 * photo: while nothing moves, take the same picture 72 times with the light and the camera moved
 * a tiny bit each time, and show the average. Then stop, and use no power at all.
 */
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** How many pictures go into one long photo. */
export const EXPOSURES = 72;

const VERTEX = `varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const pass = (fragmentShader: string, uniforms: Record<string, unknown>): T.ShaderMaterial =>
  new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    depthTest: false,
    depthWrite: false,
  });

/** new average = old average + (new picture - old average) / count */
const AVERAGE = `uniform sampler2D old; uniform sampler2D shot; uniform float count; varying vec2 at;
  void main() { gl_FragColor = mix(texture2D(old, at), texture2D(shot, at), 1.0 / count); }`;

/**
 * Smooth the stair steps on slanted edges, while things move. (A long photo does not need this:
 * it moves the camera by less than a pixel each time, so its average is already smooth.) It finds
 * which way an edge runs from the brightness of four neighbors, then blurs along the edge and
 * never across it. This is a short version of a known method called FXAA.
 */
const SMOOTH = `uniform sampler2D shot; uniform vec2 pixel; varying vec2 at;
  vec3 look(vec2 p) { vec3 c = texture2D(shot, p).rgb; return c / (1.0 + max(c.r, max(c.g, c.b))); }
  float light(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
  void main() {
    vec3 middle = look(at);
    float nw = light(look(at + vec2(-1.0, 1.0) * pixel)), ne = light(look(at + pixel));
    float sw = light(look(at - pixel)), se = light(look(at + vec2(1.0, -1.0) * pixel));
    float m = light(middle);
    float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
    vec3 c = middle;
    if (high - low > max(0.02, high * 0.1)) {
      vec2 along = vec2(sw + se - nw - ne, nw + sw - ne - se);
      float shortest = min(abs(along.x), abs(along.y)) + max((nw + ne + sw + se) * 0.03, 0.002);
      along = clamp(along / shortest, -8.0, 8.0) * pixel;
      vec3 near_ = 0.5 * (look(at - along / 6.0) + look(at + along / 6.0));
      vec3 wide = near_ * 0.5 + 0.25 * (look(at - along * 0.5) + look(at + along * 0.5));
      float w = light(wide);
      c = w < low || w > high ? near_ : wide;
    }
    gl_FragColor = vec4(c / max(0.001, 1.0 - max(c.r, max(c.g, c.b))), 1.0);
  }`;

/** Keep only what is brighter than white paper, and spread it out in one direction. */
const SPREAD = `uniform sampler2D from; uniform vec2 step_; uniform float floor_; varying vec2 at;
  void main() {
    vec3 sum = vec3(0.0);
    float total = 0.0;
    for (int k = -8; k <= 8; k++) {
      float far = float(k) / 8.0;
      float weight = exp(-far * far * 4.0);
      vec3 c = min(texture2D(from, at + step_ * float(k)).rgb, vec3(40.0));
      sum += max(c - floor_, 0.0) * weight;
      total += weight;
    }
    gl_FragColor = vec4(sum / total, 1.0);
  }`;

/** The last step: add the glow, darken the corners a little, and fit the light to the screen. */
const DEVELOP = `uniform sampler2D now; uniform sampler2D was; uniform float keep;
  uniform sampler2D near_; uniform sampler2D far_; uniform float glow; uniform float corners;
  varying vec2 at;
  float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 c = texture2D(now, at).rgb;
    if (keep > 0.0) c = mix(c, texture2D(was, at).rgb, keep);
    if (glow > 0.0) c += (texture2D(near_, at).rgb * 0.5 + texture2D(far_, at).rgb * 0.65) * glow;
    vec2 d = at - 0.5;
    c *= 1.0 - corners * smoothstep(0.12, 0.62, dot(d, d) * 1.6);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (noise(gl_FragCoord.xy) - 0.5) / 255.0; // hides bands in smooth areas
  }`;

export class Photo {
  private readonly shot: T.WebGLRenderTarget;
  private averages: [T.WebGLRenderTarget, T.WebGLRenderTarget];
  /** The last moving picture, with smooth edges. The long photo fades in over it. */
  private readonly before: T.WebGLRenderTarget;
  private readonly blurs: T.WebGLRenderTarget[];
  private readonly average = pass(AVERAGE, { old: null, shot: null, count: 1 });
  private readonly smooth = pass(SMOOTH, { shot: null, pixel: new T.Vector2() });
  private readonly spread = pass(SPREAD, { from: null, step_: new T.Vector2(), floor_: 0 });
  private readonly develop = pass(DEVELOP, {
    now: null,
    was: null,
    keep: 0,
    near_: null,
    far_: null,
    glow: 0,
    corners: 0.34,
  });
  private readonly quad = new FullScreenQuad();
  private size = { w: 1, h: 1 };
  /** Pictures in the average so far. */
  count = 0;
  /** While moving, draw this share of the pixels. A slower computer gets fewer, so it stays smooth. */
  private share = 1;

  constructor(private readonly gl: T.WebGLRenderer) {
    const exact = gl.extensions.has('EXT_color_buffer_float') ? T.FloatType : T.HalfFloatType;
    this.shot = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      stencilBuffer: true,
    });
    const plain = (type: T.TextureDataType, filter: T.MagnificationTextureFilter) =>
      new T.WebGLRenderTarget(1, 1, {
        type,
        minFilter: filter,
        magFilter: filter,
        depthBuffer: false,
      });
    this.averages = [plain(exact, T.NearestFilter), plain(exact, T.NearestFilter)];
    this.before = plain(T.HalfFloatType, T.LinearFilter);
    this.blurs = [0, 1, 2, 3].map(() => plain(T.HalfFloatType, T.LinearFilter));
  }

  resize(w: number, h: number): void {
    if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h };
    this.shot.setSize(Math.round(w * this.share), Math.round(h * this.share));
    [...this.averages, this.before].forEach((a) => a.setSize(w, h));
    this.blurs.forEach((b, k) => {
      const small = k < 2 ? 4 : 12;
      b.setSize(Math.ceil(w / small), Math.ceil(h / small));
    });
    this.count = 0;
  }

  /** Fewer pixels while moving. A long photo always uses all of them. */
  setShare(share: number): void {
    if (share === this.share) return;
    this.share = share;
    this.shot.setSize(Math.round(this.size.w * share), Math.round(this.size.h * share));
  }

  /**
   * One picture of a moving scene. `keep` mixes in the last long photo, so that starting to move
   * is a short fade and not a flicker.
   */
  snap(scene: T.Scene, camera: T.Camera, glow: number, keep: number): void {
    this.gl.setRenderTarget(this.shot);
    this.gl.render(scene, camera);
    this.soften();
    this.show(this.before.texture, glow, this.averages[0].texture, keep);
  }

  private soften(): void {
    const pixel = new T.Vector2(1 / this.shot.width, 1 / this.shot.height);
    this.run(this.smooth, this.before, { shot: this.shot.texture, pixel });
  }

  /** Add one more picture to the long photo. The caller moves the light and camera a bit first. */
  expose(scene: T.Scene, camera: T.Camera, glow: number): void {
    this.setShare(1);
    this.gl.setRenderTarget(this.shot);
    this.gl.render(scene, camera);
    this.count++;
    const [old, next] = this.averages;
    this.run(this.average, next, { old: old.texture, shot: this.shot.texture, count: this.count });
    this.averages = [next, old];
    // The first few pictures alone look uneven, so bring the average in slowly.
    const done = Math.min(1, this.count / 40);
    this.show(next.texture, glow, this.before.texture, 1 - done * done * (3 - 2 * done));
  }

  private show(now: T.Texture, glow: number, was: T.Texture, keep: number): void {
    const [a, b, c, d] = this.blurs as [
      T.WebGLRenderTarget,
      T.WebGLRenderTarget,
      T.WebGLRenderTarget,
      T.WebGLRenderTarget,
    ];
    if (glow > 0.01) {
      this.blur(now, a, 1, 0, 1.05);
      this.blur(a.texture, b, 0, 1, 0);
      this.blur(b.texture, c, 1, 0, 0);
      this.blur(c.texture, d, 0, 1, 0);
    }
    this.run(this.develop, null, {
      now,
      was,
      keep,
      near_: b.texture,
      far_: d.texture,
      glow: glow > 0.01 ? glow : 0,
    });
  }

  private blur(
    from: T.Texture,
    to: T.WebGLRenderTarget,
    x: number,
    y: number,
    floor_: number,
  ): void {
    const step_ = new T.Vector2((x * 1.4) / to.width, (y * 1.4) / to.height);
    this.run(this.spread, to, { from, step_, floor_ });
  }

  private run(
    m: T.ShaderMaterial,
    to: T.WebGLRenderTarget | null,
    set: Record<string, unknown>,
  ): void {
    for (const [k, value] of Object.entries(set)) (m.uniforms[k] ??= { value }).value = value;
    this.quad.material = m;
    this.gl.setRenderTarget(to);
    this.quad.render(this.gl);
  }

  dispose(): void {
    [this.shot, this.before, ...this.averages, ...this.blurs].forEach((t) => t.dispose());
    [this.average, this.smooth, this.spread, this.develop].forEach((m) => m.dispose());
    this.quad.dispose();
  }
}
