/**
 * ClassPage.tsx
 * What it does: one class: its link, its results, and the habit that cost it the most.
 * Why it exists: "nine of you replaced before testing" is a better lesson than a list of grades.
 */
import { useCallback, useState, type JSX } from 'react';
import { packedFromLink, unpack } from '../../builder/share';
import { HABIT_ORDER, packAssignment, parseResult, type ClassResult } from '../../data/classCodes';
import { downloadText, resultsCsv } from '../../data/csv';
import { db, type SavedClass } from '../../data/db';
import { HABITS } from '../../game/habits';
import { minutes, plural } from '../../game/words';
import { FilePicker } from '../parts/FilePicker';
import { QrScanner } from '../parts/Qr';
import { Share } from '../parts/Share';
import ui from '../parts/ui.module.css';
import { useSaved } from '../hooks';
import { fullLink, go, linkTo } from '../router';
import s from './class.module.css';

/** Text from a file may be anything, so a bad one becomes null instead of an error. */
function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function ClassPage({ room }: { room: SavedClass }): JSX.Element {
  const load = useCallback(
    () => db.results.where('code').equals(room.code).sortBy('at'),
    [room.code],
  );
  const results = useSaved(load, []);
  const [scanning, setScanning] = useState(false);
  const [said, setSaid] = useState('');

  const add = useCallback(
    async (found: unknown[]): Promise<void> => {
      const good = found
        .map(parseResult)
        .flatMap((r) => (r.ok && r.value.code === room.code ? [r.value] : []));
      await db.results.bulkPut(good); // the same id twice is saved once
      const bad = found.length - good.length;
      const problem = bad ? ` ${plural(bad, 'file or code')} did not belong to this class.` : '';
      setSaid(`Added ${plural(good.length, 'result')}.${problem}`);
    },
    [room.code],
  );
  const onScan = useCallback(
    (text: string) => {
      setScanning(false);
      void add([unpack(packedFromLink(text, 'r') ?? '')]);
    },
    [add],
  );
  const remove = async (): Promise<void> => {
    if (!window.confirm(`Delete class ${room.code} and its ${plural(results.length, 'result')}?`))
      return;
    await db.results.where('code').equals(room.code).delete();
    await db.classes.delete(room.code);
    go('class');
  };

  return (
    <main id="main" className={`${ui.page} ${ui.stack}`}>
      <a href={linkTo('class')}>All classes</a>
      <h1>
        Class <span className="num">{room.code}</span>: {room.drawing.title}
      </h1>
      <Share
        link={fullLink('join', { a: packAssignment(room) })}
        label="Students scan this to play"
      />

      <h2>Results</h2>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={() => setScanning(!scanning)}>
          {scanning ? 'Stop the camera' : 'Scan a result'}
        </button>
        <FilePicker label="Add result files" many onRead={(t) => void add(t.map(readJson))} />
        <button
          type="button"
          className={ui.button}
          disabled={!results.length}
          onClick={() =>
            downloadText(`hunch-class-${room.code}.csv`, resultsCsv(results), 'text/csv')
          }
        >
          Save as a spreadsheet
        </button>
        <button type="button" className={`${ui.button} ${ui.plain}`} onClick={() => void remove()}>
          Delete this class
        </button>
      </div>
      <p role="status">{said}</p>
      {scanning && <QrScanner hint="Hold a student's QR code up to the camera." onRead={onScan} />}
      {results.length === 0 ? (
        <p>Results show up here as students send them.</p>
      ) : (
        <>
          <ClassHabit results={results} />
          <ResultsTable results={results} />
        </>
      )}
    </main>
  );
}

/** Made-up results, so a new teacher can see what a class looks like when it is finished. */
const EXAMPLE: ClassResult[] = (
  [
    ['Heron', 91, 9, 7, [0, 0, 2, 0]],
    ['Otter', 64, 21, 7, [11, 0, 2, 0]],
    ['Finch', 72, 16, 7, [8, 2, 0, 0]],
    ['Newt', 48, 34, 7, [15, 3, 5, 0]],
  ] as const
).map(([nickname, score, used, perfect, habits]) => ({
  id: nickname,
  code: 'EXAMPLE',
  nickname,
  title: 'The robot will not drive',
  at: 0,
  score,
  minutes: used,
  perfect,
  moves: 4,
  habits: [...habits],
}));

export function ExampleClass(): JSX.Element {
  return (
    <section className={ui.stack} aria-label="An example class">
      <h2>What you will see</h2>
      <p>This is an example. The names and numbers are made up.</p>
      <ClassHabit results={EXAMPLE} />
      <ResultsTable results={EXAMPLE} />
    </section>
  );
}

/** The habit that cost the whole class the most. */
function ClassHabit({ results }: { results: readonly ClassResult[] }): JSX.Element | null {
  const totals = HABIT_ORDER.map((habit, k) => ({
    habit,
    lost: results.reduce((sum, r) => sum + (r.habits[k] ?? 0), 0),
    people: results.filter((r) => (r.habits[k] ?? 0) > 0).length,
  }));
  const top = totals.reduce((a, b) => (b.lost > a.lost ? b : a));
  if (top.lost === 0) return <p className={ui.note}>Nobody lost any minutes.</p>;
  return (
    <p className={ui.note}>
      <strong>Talk about this next: {HABITS[top.habit].name.toLowerCase()}.</strong> It cost{' '}
      {minutes(top.lost)} in total, from {top.people} of {plural(results.length, 'student')}.{' '}
      {HABITS[top.habit].idea}
    </p>
  );
}

function ResultsTable({ results }: { results: readonly ClassResult[] }): JSX.Element {
  return (
    <>
      <div className={s.scroll} tabIndex={0} role="region" aria-label="Results table">
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">Nickname</th>
              <th scope="col">Score</th>
              <th scope="col">Minutes</th>
              {HABIT_ORDER.map((h) => (
                <th key={h} scope="col">
                  {HABITS[h].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.nickname}</th>
                <td className="num">{r.score}</td>
                <td className="num">
                  {r.minutes} (best plan: {r.perfect})
                </td>
                {r.habits.map((h, k) => (
                  <td key={HABIT_ORDER[k]} className="num">
                    {h ? minutes(h) : 'none'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>What the four habits mean</h3>
      <dl className={s.habits}>
        {HABIT_ORDER.map((h) => (
          <div key={h}>
            <dt>{HABITS[h].name}</dt>
            <dd>{HABITS[h].idea}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
