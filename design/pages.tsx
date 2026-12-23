/**
 * pages.tsx
 * What it does: the design pages: three ideas side by side, each idea alone, and three timings.
 * Why it exists: to help the team decide. It is built apart from the app and is not part of it.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type JSX } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '../src/ui/tokens.css';
import { playable, readyCase } from '../src/cases';
import { count } from '../src/engine/solver';
import { momentOf, type Moment, type Round } from '../src/game/round';
import { Bench, TIMING, type Drawn } from '../src/ui/bench/scene';
import { layOut, type Layout } from '../src/ui/board/layout';
import { STATE_WORDS } from '../src/ui/board/PartBox';
import { Stage, type Idea } from './stage';
import s from './pages.module.css';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INSET = 24;

function roundOf(id: string, fault: number, moves: Round['moves']): Round {
  const ready = readyCase(id);
  if (!ready) throw new Error(`No case called ${id}`);
  return {
    c: playable(ready),
    source: { kind: 'ready', id },
    number: 0,
    fault,
    opening: [],
    moves,
  };
}
const ROBOT = roundOf('robot', 4, []);
const HUB = ROBOT.c.tests.findIndex((t) => t.name.startsWith('Is the hub'));
const AFTER = { ...ROBOT, moves: [{ kind: 'test' as const, i: HUB }] };

interface Design {
  id: string;
  name: string;
  idea: Idea | 'board';
  says: string;
}
const DESIGNS: Design[] = [
  {
    id: 'a',
    name: 'A. Shadow board',
    idea: 'board',
    says: 'Every tool has a painted place, and an empty place means the job is not finished. You win by filling the holes.',
  },
  {
    id: 'b',
    name: 'B. Instruction sheet',
    idea: 'sheet',
    says: 'You are reading the assembly drawing of a machine that nobody has put together yet. Each check moves you one step closer to the last picture.',
  },
  {
    id: 'c',
    name: 'C. In suspense',
    idea: 'threads',
    says: 'Every part you doubt is hanging by a thread. Count the threads to see how much you still do not know.',
  },
];

interface SceneProps {
  idea: Design['idea'];
  drawn: Drawn;
  plan: Layout;
  moment: Moment;
}

/** Any of the three scenes, on a canvas under the labels. */
function Scene({ idea, drawn, plan, moment }: SceneProps): JSX.Element {
  const holder = useRef<HTMLDivElement>(null);
  const stage = useRef<Bench | Stage | null>(null);
  const first = useRef(true);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    holder.current?.append(canvas);
    const made = idea === 'board' ? new Bench(canvas, still) : new Stage(canvas, idea);
    made.build(drawn, plan, INSET);
    if (made instanceof Bench) made.setQuality('full');
    stage.current = made;
    first.current = true;
    return () => canvas.remove();
  }, [idea, drawn, plan]);
  useEffect(() => {
    stage.current?.know(moment, first.current || still);
    first.current = false;
  }, [moment, idea, drawn, plan]);
  return <div ref={holder} className={s.scene} style={{ inset: -INSET }} aria-hidden="true" />;
}

/** One idea, with the same paper labels and the same move, so only the idea is different. */
function One({ design }: { design: Design }): JSX.Element {
  const [after, setAfter] = useState(true);
  const round = after ? AFTER : ROBOT;
  const moment = useMemo(() => momentOf(round), [round]);
  const plan = useMemo(
    () => layOut(round.c.parts, round.c.dead, 1240, design.idea === 'board' ? 124 : 150),
    [round.c, design.idea],
  );
  const drawn = useMemo(() => ({ looks: round.c.looks, flashlight: false }), [round.c]);
  return (
    <main className={s.one} data-idea={design.idea}>
      <header>
        <h1>{design.name}</h1>
        <p>{design.says}</p>
        <button type="button" onClick={() => setAfter(!after)}>
          {after ? 'Go back to before the check' : 'Run “Is the hub light on?”'}
        </button>
        <p role="status">
          {after ? 'Light on. ' : ''}
          {count(moment.S)} suspects left.
        </p>
      </header>
      <div className={s.bench} style={{ height: plan.height } as CSSProperties}>
        <Scene idea={design.idea} drawn={drawn} plan={plan} moment={moment} />
        {plan.spots.map((spot) => (
          <div
            key={spot.i}
            className={s.label}
            data-state={moment.parts[spot.i]}
            style={{ left: spot.x, top: spot.y + plan.box.art, width: plan.box.w }}
          >
            <strong>{round.c.parts[spot.i]?.name}</strong>
            <span>{STATE_WORDS[moment.parts[spot.i] ?? 'aside']}</span>
          </div>
        ))}
      </div>
    </main>
  );
}

const TIMINGS = [
  {
    name: 'Snappy',
    settle: 0.32,
    ripple: 0.04,
    alive: 0.55,
    says: 'Feels like a tool. Easy to miss what moved.',
  },
  { name: 'Steady', ...TIMING, says: 'You can follow each part home. The app uses this one now.' },
  {
    name: 'Slow reveal',
    settle: 0.95,
    ripple: 0.16,
    alive: 1.7,
    says: 'Best for a room full of people. Long if you play ten rounds.',
  },
];

const LIGHT = roundOf('flashlight', 2, []);
const LIGHT_STEPS = [
  LIGHT,
  { ...LIGHT, moves: [{ kind: 'test' as const, i: 1 }] },
  {
    ...LIGHT,
    moves: [
      { kind: 'test' as const, i: 1 },
      { kind: 'swap' as const, i: 2 },
    ],
  },
];
const LIGHT_WORDS = ['Not checked yet', 'Power reaches the bulb', 'New bulb: fixed'];

function Timings(): JSX.Element {
  const [pick, setPick] = useState(1);
  const [step, setStep] = useState(0);
  const timing = TIMINGS[pick] ?? TIMINGS[1];
  const plan = useMemo(() => {
    Object.assign(TIMING, TIMINGS[pick]); // the bench reads these numbers as it is built
    return layOut(LIGHT.c.parts, LIGHT.c.dead, 1180, 260);
  }, [pick]);
  const moment = useMemo(() => momentOf(LIGHT_STEPS[step] ?? LIGHT), [step]);
  const drawn = useMemo(() => ({ looks: LIGHT.c.looks, flashlight: true }), []);
  return (
    <main className={s.one} data-idea="board">
      <header>
        <h1>Three timings for the flashlight</h1>
        <div role="group" aria-label="Timing">
          {TIMINGS.map((t, k) => (
            <button
              key={t.name}
              type="button"
              aria-pressed={k === pick}
              onClick={() => {
                setPick(k);
                setStep(0);
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
        <p>
          {timing?.says} Parts settle in {timing?.settle} s, and it turns on in {timing?.alive} s.
        </p>
        <button type="button" onClick={() => setStep((step + 1) % LIGHT_STEPS.length)}>
          {['Check the wire', 'Replace the bulb', 'Start again'][step]}
        </button>
        <p role="status">{LIGHT_WORDS[step]}</p>
      </header>
      <div className={s.bench} style={{ height: plan.height } as CSSProperties}>
        <Scene key={pick} idea="board" drawn={drawn} plan={plan} moment={moment} />
      </div>
    </main>
  );
}

function SideBySide(): JSX.Element {
  return (
    <main className={s.all}>
      <h1>Three designs for the bench</h1>
      <p>
        The robot will not drive, and “Is the hub light on?” just read good. The words, the check
        and the parts are the same in all three. Pick one, or mix them.
      </p>
      <div className={s.three}>
        {DESIGNS.map((d) => (
          <article key={d.id}>
            <h2>
              <a href={`?show=${d.id}`}>{d.name}</a>
            </h2>
            <div className={s.small}>
              <iframe src={`?show=${d.id}&bare`} title={d.name} tabIndex={-1} />
            </div>
            <p>{d.says}</p>
          </article>
        ))}
      </div>
      <p>
        <a href="?show=timing">Three timings for the flashlight</a>
      </p>
    </main>
  );
}

const params = new URLSearchParams(location.search);
const show = params.get('show');
if (params.has('bare')) document.body.dataset.bare = 'true';
const design = DESIGNS.find((d) => d.id === show);
const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    design ? <One design={design} /> : show === 'timing' ? <Timings /> : <SideBySide />,
  );
