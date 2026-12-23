/**
 * sound.ts
 * What it does: three small sounds, made by code: a probe tap, a part set down, and "it works".
 * Why it exists: they repeat what the screen already shows. They are off until someone turns
 * them on, so a room full of laptops stays quiet.
 */
import type { Moment } from '../game/round';

let speaker: AudioContext | null = null;

/** One note that fades out. Pitch is in hertz, times are in seconds. */
function note(pitch: number, wait: number, long: number, shape: OscillatorType = 'sine'): void {
  speaker ??= new AudioContext();
  const start = speaker.currentTime + wait;
  const tone = new OscillatorNode(speaker, { type: shape, frequency: pitch });
  const loud = new GainNode(speaker, { gain: 0 });
  loud.gain.setValueAtTime(0.12, start);
  loud.gain.exponentialRampToValueAtTime(0.001, start + long);
  tone.connect(loud).connect(speaker.destination);
  tone.start(start);
  tone.stop(start + long);
}

/** Play what just happened. `cleared` is how many suspects the move ruled out. */
export function playSound(now: Moment, cleared: number): void {
  if (now.last?.kind === 'test') note(1250, 0.18, 0.05, 'triangle');
  // One soft knock for each part that settles, four at most.
  for (let k = 0; k < Math.min(cleared, 4); k++) note(170 - k * 8, 0.45 + k * 0.08, 0.12);
  if (now.fixed) [392, 494, 587].forEach((pitch, k) => note(pitch, 0.7 + k * 0.11, 0.7));
}
