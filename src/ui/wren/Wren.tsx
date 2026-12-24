/**
 * Wren.tsx
 * What it does: draws Wren, the repair tech who shows you how to play and coaches you after.
 * Why it exists: watching a person think is easier to follow than reading rules. Her face says
 * whether a move was good before you read a word. She is drawn here, by code, from simple shapes.
 *
 * One attribute, `data-mood`, picks the eyebrows, the mouth and the arm. Her eyes follow whatever
 * `--ex` and `--ey` say, from -1 to 1. The demo points them at her hand.
 */
import type { JSX, Ref } from 'react';
import type { Mood } from '../../game/demo';
import s from './wren.module.css';

interface WrenProps {
  mood: Mood;
  /** Only her head, for small places. */
  face?: boolean;
  className?: string | undefined;
  ref?: Ref<SVGSVGElement>;
}

const HAIR = '#43241a';
const INK = '#10242c';

/** Screen readers skip her: everything she shows is also said in words. */
export function Wren({ mood, face = false, className = '', ref }: WrenProps): JSX.Element {
  return (
    <svg
      ref={ref}
      className={`${s.wren} ${className}`}
      viewBox={face ? '34 14 132 132' : '0 -6 200 216'}
      data-mood={mood}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wren-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d99b69" />
          <stop offset="1" stopColor="#bd7748" />
        </linearGradient>
        <linearGradient id="wren-shirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#36919a" />
          <stop offset="1" stopColor="#1f646d" />
        </linearGradient>
        <linearGradient id="wren-bib" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffcd46" />
          <stop offset="1" stopColor="#e7a70d" />
        </linearGradient>
        <linearGradient id="wren-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9f4f5" />
          <stop offset="0.5" stopColor="#7cc5cc" />
          <stop offset="1" stopColor="#3f8f9a" />
        </linearGradient>
      </defs>

      {!face && <Body />}
      <g className={s.head}>
        <g fill={HAIR}>
          <circle cx="104" cy="19" r="19" />
          <circle cx="58" cy="62" r="25" />
          <circle cx="143" cy="62" r="25" />
          <circle cx="50" cy="92" r="18" />
          <circle cx="151" cy="92" r="18" />
          <circle cx="100" cy="50" r="38" />
        </g>
        <circle cx="54" cy="97" r="10" fill="#c5814f" />
        <circle cx="146" cy="97" r="10" fill="#c5814f" />
        <circle cx="53" cy="109" r="3" fill="#f8bd1c" />
        <circle cx="147" cy="109" r="3" fill="#f8bd1c" />
        <path
          d="M56 80C56 46 144 46 144 80C147 115 127 140 100 140C73 140 53 115 56 80Z"
          fill="url(#wren-skin)"
        />
        <g fill="#e2613c" opacity="0.28">
          <ellipse cx="69" cy="112" rx="10" ry="7" />
          <ellipse cx="131" cy="112" rx="10" ry="7" />
        </g>
        <path
          d="M53 88C47 50 76 36 104 37C135 38 153 58 147 88C143 74 134 67 121 65C113 74 97 73 88 65C75 70 60 72 53 88Z"
          fill={HAIR}
        />
        <Eyes />
        <g className={s.brows} fill="none" stroke={HAIR} strokeWidth="5.5" strokeLinecap="round">
          <path className={s.browLeft} d="M69 81Q79 75 89 80" />
          <path className={s.browRight} d="M111 80Q121 75 131 81" />
        </g>
        <path
          d="M97 107Q101 112 106 107"
          fill="none"
          stroke="#99582f"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Mouths />
        <Goggles />
        <path d="M150 80L166 52" stroke="#ef8a2b" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M165 54L168 48" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
      {!face && <Arms />}
    </svg>
  );
}

function Body(): JSX.Element {
  return (
    <g className={s.body}>
      <path d="M84 128H116V164Q100 176 84 164Z" fill="#a9663a" />
      <path
        d="M14 212C16 176 44 160 80 154L100 170L120 154C156 160 184 176 186 212Z"
        fill="url(#wren-shirt)"
      />
      <path d="M80 153L100 171L89 182L70 160ZM120 153L100 171L111 182L130 160Z" fill="#49a8b0" />
      <path d="M62 212L66 184Q100 192 134 184L138 212Z" fill="url(#wren-bib)" />
      <path
        d="M70 188L56 160M130 188L144 160"
        stroke="#f0b016"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="70" cy="189" r="4.5" fill={INK} />
      <circle cx="130" cy="189" r="4.5" fill={INK} />
    </g>
  );
}

function Eyes(): JSX.Element {
  return (
    <g className={s.eyes}>
      {[79, 121].map((x) => (
        <g key={x} className={s.eye}>
          <ellipse cx={x} cy="97" rx="11" ry="12.5" fill="#fffdf8" />
          <g className={s.iris}>
            <circle cx={x} cy="97" r="7" fill="#2c1610" />
            <circle cx={x + 2.4} cy="94.2" r="2.3" fill="#fff" />
          </g>
        </g>
      ))}
    </g>
  );
}

/** All six mouths are here, and the mood shows one. */
function Mouths(): JSX.Element {
  const line = { fill: 'none', stroke: '#6b2a1b', strokeWidth: 4, strokeLinecap: 'round' } as const;
  return (
    <g className={s.mouths}>
      <path data-for="look" d="M89 123Q100 130 111 123" {...line} />
      <path data-for="think" d="M92 126Q102 121 112 124" {...line} />
      <path data-for="doubt" d="M88 125Q94 120 100 125T112 124" {...line} />
      <g data-for="idea">
        <path d="M86 119Q100 124 114 119Q112 135 100 135Q88 135 86 119Z" fill="#6b2118" />
        <path d="M88.500 121Q100 125 111.500 121L110.500 125Q100 128 89.500 125Z" fill="#fff" />
      </g>
      <g data-for="happy">
        <path d="M81 116Q100 123 119 116Q117 138 100 138Q83 138 81 116Z" fill="#6b2118" />
        <path d="M84 118Q100 124 116 118L114.500 123Q100 128 85.500 123Z" fill="#fff" />
        <path d="M91 134Q100 127 109 134Q100 139 91 134Z" fill="#e2705a" />
      </g>
      <g data-for="oops">
        <rect
          x="85"
          y="118"
          width="30"
          height="13"
          rx="6"
          fill="#fff"
          stroke="#6b2a1b"
          strokeWidth="3"
        />
        <path
          d="M92.500 119V130M100 119V130M107.500 119V130M86 124.500H114"
          stroke="#c9b8ae"
          strokeWidth="1.5"
        />
      </g>
    </g>
  );
}

/** Safety goggles, pushed up while she thinks. */
function Goggles(): JSX.Element {
  return (
    <g>
      <path d="M53 66Q100 44 147 66" fill="none" stroke={INK} strokeWidth="9" />
      {[80, 121].map((x) => (
        <g key={x}>
          <circle cx={x} cy="53" r="17" fill="url(#wren-glass)" stroke="#f8bd1c" strokeWidth="6" />
          <path
            d={`M${x - 9} 50Q${x - 6} 43 ${x + 1} 42`}
            fill="none"
            stroke="#fff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

function Arms(): JSX.Element {
  const skin = 'url(#wren-skin)';
  return (
    <>
      <g className={s.arm} data-for="think doubt">
        <path
          d="M178 216C176 190 160 170 134 158"
          fill="none"
          stroke="#2b7c85"
          strokeWidth="27"
          strokeLinecap="round"
        />
        <path d="M141 164L131 154" stroke="#f0b016" strokeWidth="27" />
        <path
          d="M106 143Q104 131 117 131H131Q143 133 142 146Q140 160 126 159Q108 158 106 143Z"
          fill={skin}
        />
        <path d="M118 137L126 118" stroke="#cb8856" strokeWidth="9.500" strokeLinecap="round" />
        <path
          d="M112 145Q119 149 127 146M113 151Q120 155 127 152"
          fill="none"
          stroke="#99582f"
          strokeWidth="2.500"
          strokeLinecap="round"
        />
      </g>
      <g className={s.arm} data-for="idea">
        <path
          d="M168 218C178 198 178 184 172 166"
          fill="none"
          stroke="#2b7c85"
          strokeWidth="27"
          strokeLinecap="round"
        />
        <path d="M174 170L171 158" stroke="#f0b016" strokeWidth="27" />
        <path d="M168 134V102" stroke="#d08d5b" strokeWidth="11" strokeLinecap="round" />
        <rect x="153" y="126" width="33" height="29" rx="12" fill={skin} />
        <path
          d="M176 134V146M182 135V145"
          stroke="#99582f"
          strokeWidth="2.500"
          strokeLinecap="round"
        />
      </g>
      <g className={s.arm} data-for="happy">
        <path
          d="M166 218C180 200 182 186 176 166"
          fill="none"
          stroke="#2b7c85"
          strokeWidth="27"
          strokeLinecap="round"
        />
        <path d="M178 170L175 158" stroke="#f0b016" strokeWidth="27" />
        <path d="M166 132V112" stroke="#d08d5b" strokeWidth="12" strokeLinecap="round" />
        <rect x="157" y="124" width="34" height="31" rx="12" fill={skin} />
        <path
          d="M172 132H188M172 139H189M172 146H187"
          stroke="#99582f"
          strokeWidth="2.500"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
