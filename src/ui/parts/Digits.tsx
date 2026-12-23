/**
 * Digits.tsx
 * What it does: shows a number on a seven-segment display, like the one on a test meter.
 * Why it exists: the time is the score of the whole game, so it should look like a reading and
 * be easy to find. Screen readers get the plain number.
 */
import type { JSX } from 'react';
import s from './digits.module.css';

/** The seven bars, as paths in a box 12 wide and 20 high: top, then clockwise, then the middle. */
const BARS = [
  'M2.4 1H9.6L8.2 2.8H3.8Z',
  'M10.6 1.8V9.3L9.7 9.9L8.6 9V3.6Z',
  'M10.6 18.2V10.7L9.7 10.1L8.6 11V16.4Z',
  'M2.4 19H9.6L8.2 17.2H3.8Z',
  'M1.4 18.2V10.7L2.3 10.1L3.4 11V16.4Z',
  'M1.4 1.8V9.3L2.3 9.9L3.4 9V3.6Z',
  'M3.9 9.1H8.1L9 10L8.1 10.9H3.9L3 10Z',
];

/** Which bars are lit for the digits 0 to 9, in the same order. */
const LIT = [
  '1111110',
  '0110000',
  '1101101',
  '1111001',
  '0110011',
  '1011011',
  '1011111',
  '1110000',
  '1111111',
  '1111011',
];

/** `least` keeps a fixed number of places, so the display does not change its width. */
export function Digits({ value, least = 2 }: { value: number; least?: number }): JSX.Element {
  const text = String(value).padStart(least, ' ');
  return (
    <span className={s.digits}>
      <span className="hidden">{value}</span>
      {[...text].map((d, k) => (
        <svg key={text.length - k} viewBox="0 0 12 20" aria-hidden="true">
          {BARS.map((bar, n) => (
            <path key={bar} d={bar} data-lit={d !== ' ' && LIT[Number(d)]?.[n] === '1'} />
          ))}
        </svg>
      ))}
    </span>
  );
}
