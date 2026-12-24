/**
 * Cases.tsx
 * What it does: lists ready cases, lessons and your own cases, and suggests what to do next.
 * Why it exists: the suggestion comes from the habit that cost you the most minutes lately.
 */
import { useState, type CSSProperties, type JSX, type ReactNode } from 'react';
import { buildCase, type Machine } from '../../builder/buildCase';
import { fromFile } from '../../builder/share';
import { playable, READY_CASES } from '../../cases';
import { LESSONS } from '../../cases/lessons';
import { bestScores, db, recentMoves } from '../../data/db';
import type { Habit } from '../../engine/types';
import { HABITS, recentHabits, weakestHabit } from '../../game/habits';
import { minutes } from '../../game/words';
import { FilePicker } from '../parts/FilePicker';
import { MiniDiagram } from '../parts/MiniDiagram';
import ui from '../parts/ui.module.css';
import { useDraft } from '../draftStore';
import { useSaved } from '../hooks';
import { go, linkTo } from '../router';
import s from './cases.module.css';

const READY = READY_CASES.map((r) => ({ ...r, c: playable(r) }));
const TAUGHT = LESSONS.map((l) => ({ ...l, c: buildCase(l.drawing, `lesson-${l.id}`) }));
const loadMine = () => db.cases.orderBy('savedAt').reverse().toArray();
const NO_SCORES = new Map<string, number>();

export default function Cases(): JSX.Element {
  const best = useSaved(bestScores, NO_SCORES);
  const mine = useSaved(loadMine, []);
  return (
    <main id="main" className={ui.page}>
      <h1>Cases</h1>
      <p className={ui.lead}>
        Each case is a machine with one hidden fault. New here?{' '}
        <a href={linkTo('play', { demo: '1' })}>Watch Wren solve one</a>, then go in order. To see
        if practice helps you, <a href={linkTo('checkup')}>take the checkup</a> first.
      </p>
      <PracticeNext />

      <h2 className={s.title}>Ready to play</h2>
      <p>
        The marks in the vacuum case come from 2,080 real repairs. The other marks, and all the
        minutes, are estimates.
      </p>
      <ul className={s.shelf}>
        {READY.map((r) => (
          <Manual key={r.id} ready={r} best={best.get(r.id)} />
        ))}
      </ul>

      <h2 className={s.title}>Four short lessons, and a drill</h2>
      <p>
        <a href={linkTo('call')}>Call it</a>: see what a check read, and cross off the parts
        yourself. Five machines, about two minutes.
      </p>
      <ul className={s.list}>
        {TAUGHT.map((l) => (
          <CaseRow
            key={l.id}
            c={l.c}
            href={linkTo('play', { lesson: l.id })}
            best={best.get(l.c.id)}
          >
            <p>Fixes a habit: {HABITS[l.habit].name.toLowerCase()}.</p>
          </CaseRow>
        ))}
      </ul>

      <h2 className={s.title}>Your machines</h2>
      {mine.length === 0 ? (
        <p>Machines you build or open show up here.</p>
      ) : (
        <ul className={s.list}>
          {mine.map((m) => (
            <CaseRow
              key={m.id}
              c={buildCase(m.drawing, m.id)}
              href={linkTo('play', { mine: m.id })}
              best={best.get(m.id)}
            >
              <p className={ui.row}>
                <a href={linkTo('build', { mine: m.id })}>Change or share</a>
                <button
                  type="button"
                  className={`${ui.button} ${ui.plain}`}
                  aria-label={`Delete ${m.drawing.title}`}
                  onClick={() => {
                    if (window.confirm(`Delete “${m.drawing.title}”?`)) void db.cases.delete(m.id);
                  }}
                >
                  Delete
                </button>
              </p>
            </CaseRow>
          ))}
        </ul>
      )}
      <OpenFile />
    </main>
  );
}

/** The color of each cover, and of the words on it. */
const COVERS: Record<string, { cover: string; words: string }> = {
  flashlight: { cover: '#f8bd1c', words: '#10242c' },
  lights: { cover: '#173a4c', words: '#fff' },
  coffee: { cover: '#1d726e', words: '#fff' },
  laptop: { cover: '#bf3d17', words: '#fff' },
  robot: { cover: '#1c5c94', words: '#fff' },
  printer: { cover: '#7b2b3a', words: '#fff' },
  vacuum: { cover: '#4a4f8c', words: '#fff' },
  program: { cover: '#14603f', words: '#fff' },
  greenhouse: { cover: '#a5cc86', words: '#10242c' },
};

/** A ready case, as a repair manual with the machine on its cover. */
function Manual({ ready, best }: { ready: (typeof READY)[number]; best: number | undefined }) {
  const { id, c, level, teaches } = ready;
  const { cover, words } = COVERS[id] ?? { cover: '#173a4c', words: '#fff' };
  return (
    <li>
      <a
        className={s.book}
        href={linkTo('play', { case: id })}
        style={{ '--cover': cover, '--words': words } as CSSProperties}
      >
        <h3>{c.title}</h3>
        <img src={`/pictures/case-${id}.webp`} alt="" width="720" height="540" />
        <span>
          <span>{level}</span>
          <span>{c.parts.length} parts</span>
        </span>
      </a>
      <p>{teaches}</p>
      <p className={s.under}>
        <Best score={best} />
        <a href={linkTo('build', { case: id })}>
          Edit a copy<span className="hidden">: {c.title}</span>
        </a>
      </p>
    </li>
  );
}

function Best({ score }: { score: number | undefined }): JSX.Element {
  if (score === undefined) return <span>Not played yet</span>;
  return (
    <span>
      Best score <strong className="num">{score}</strong>
    </span>
  );
}

/** Build your own, or open a case file. */
function OpenFile(): JSX.Element {
  const [problem, setProblem] = useState('');
  const open = async ([text = '']: string[]): Promise<void> => {
    const read = fromFile(text);
    if (!read.ok) {
      setProblem(read.message);
      return;
    }
    useDraft.getState().open(read.value);
    go('play', { mine: await useDraft.getState().save() });
  };
  return (
    <div className={s.open}>
      <div className={ui.row}>
        <a className={`${ui.button} ${ui.main}`} href={linkTo('build')}>
          Build a machine
        </a>
        <FilePicker label="Open a case file" onRead={(t) => void open(t)} />
      </div>
      <p role="alert" className={ui.error}>
        {problem}
      </p>
    </div>
  );
}

interface CaseRowProps {
  c: Machine;
  href: string;
  best: number | undefined;
  children: ReactNode;
}

function CaseRow({ c, href, best, children }: CaseRowProps): JSX.Element {
  return (
    <li>
      <MiniDiagram c={c} />
      <div>
        <h3>
          <a href={href}>{c.title}</a>
        </h3>
        {children}
      </div>
      <p className={s.best}>
        <Best score={best} />
      </p>
    </li>
  );
}

const NO_MOVES: Awaited<ReturnType<typeof recentMoves>> = [];

/** Bars for the four habits, and a case that practices the biggest one. */
function PracticeNext(): JSX.Element | null {
  const moves = useSaved(recentMoves, NO_MOVES);
  const weakest = weakestHabit(moves);
  if (!weakest) return null;
  const totals = recentHabits(moves);
  const most = totals[weakest];
  const lesson = TAUGHT.find((l) => l.habit === weakest);
  const ready = READY.find((r) => r.practices === weakest);
  return (
    <section className={s.next} aria-label="Practice next">
      <div className={ui.stack}>
        <h2>Work on this next: {HABITS[weakest].name.toLowerCase()}</h2>
        <p>{HABITS[weakest].idea}</p>
        <div className={ui.row}>
          {ready && (
            <a className={`${ui.button} ${ui.main}`} href={linkTo('play', { case: ready.id })}>
              Play: {ready.c.title}
            </a>
          )}
          {lesson && (
            <a className={ui.button} href={linkTo('play', { lesson: lesson.id })}>
              Two-minute lesson
            </a>
          )}
        </div>
      </div>
      <dl className={s.habits} aria-label="Minutes lost in your last 20 moves">
        {(Object.entries(totals) as [Habit, number][]).map(([habit, lost]) => (
          <div key={habit}>
            <dt>{HABITS[habit].name}</dt>
            <dd>
              <span style={{ width: `${(100 * lost) / most}%` }} />
              <span className="num">{minutes(lost)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
