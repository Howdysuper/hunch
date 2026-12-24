/**
 * Hand.tsx
 * What it does: draws Wren's hand, pointing. The tip of the finger is at (26, 6).
 * Why it exists: her sleeve and skin match, so it is plainly her hand that presses the buttons.
 */
import type { JSX } from 'react';

export function Hand(): JSX.Element {
  return (
    <svg viewBox="0 0 96 128" aria-hidden="true">
      <defs>
        <linearGradient id="hand-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e0a473" />
          <stop offset="1" stopColor="#bd7748" />
        </linearGradient>
      </defs>
      <path d="M46 88L82 80L96 128H54Z" fill="#2b7c85" />
      <path
        d="M43 80Q62 70 82 71L86 86Q64 86 47 95Z"
        fill="#f8bd1c"
        stroke="#d59a08"
        strokeWidth="1.500"
      />
      <path
        d="M17 12C15 3 28 0 32 9L42 38C46 32 55 33 57 39C62 35 69 38 70 44C76 42 81 47 81 54L82 72C76 82 52 86 44 82C36 76 26 66 19 58C13 50 22 43 30 49Z"
        fill="url(#hand-skin)"
        stroke="#99582f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M42 38L46 52M57 39L60 53M70 44L72 55"
        stroke="#99582f"
        strokeWidth="2.500"
        strokeLinecap="round"
      />
      <path d="M20 10Q24 6 28 10L29 14Q25 12 21 15Z" fill="#f6d3b4" />
    </svg>
  );
}
