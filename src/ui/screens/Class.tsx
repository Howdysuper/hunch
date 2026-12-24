/**
 * Class.tsx
 * What it does: a teacher makes a class, shares one case, and collects results.
 * Why it exists: the class table shows which habit to talk about next. Everything stays on the
 * teacher's device.
 */
import { useEffect, useState, type JSX } from 'react';
import type { Drawing } from '../../builder/buildCase';
import { unpack } from '../../builder/share';
import { READY_CASES } from '../../cases';
import { newClassCode, parseResult } from '../../data/classCodes';
import { db } from '../../data/db';
import { ClassPage, ExampleClass } from '../class/ClassPage';
import ui from '../parts/ui.module.css';
import { useSaved } from '../hooks';
import { go, linkTo } from '../router';
import s from '../class/class.module.css';

const loadClasses = () => db.classes.orderBy('madeAt').reverse().toArray();
const loadCases = () => db.cases.orderBy('savedAt').reverse().toArray();

export default function Class({ params }: { params: URLSearchParams }): JSX.Element {
  const classes = useSaved(loadClasses, null as Awaited<ReturnType<typeof loadClasses>> | null);
  const arriving = params.get('r');
  if (arriving) return <Arriving packed={arriving} />;
  const code = params.get('code');
  const open = classes?.find((c) => c.code === code);
  if (open) return <ClassPage key={open.code} room={open} />;
  return (
    <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
      <h1>For teachers</h1>
      <p className={ui.lead}>
        Share one case with everyone. Students send their results back by QR code, link or file, and
        you see which habit the class needs.
      </p>
      <NewClass />
      <p>
        Want to know if it works? <a href={linkTo('checkup')}>The checkup</a> compares each student
        before and after practice, on machines they have never seen.
      </p>
      {classes && classes.length > 0 && (
        <>
          <h2>Your classes</h2>
          <ul className={s.classes}>
            {classes.map((c) => (
              <li key={c.code}>
                <a href={linkTo('class', { code: c.code })}>
                  <span className="num">{c.code}</span> {c.drawing.title}
                </a>
                <span className={ui.small}>{new Date(c.madeAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {classes?.length === 0 && <ExampleClass />}
    </main>
  );
}

function NewClass(): JSX.Element {
  const mine = useSaved(loadCases, []);
  const [pick, setPick] = useState('robot');
  const choices: { id: string; drawing: Drawing }[] = [...READY_CASES, ...mine];
  const make = async (): Promise<void> => {
    const drawing = choices.find((x) => x.id === pick)?.drawing;
    if (!drawing) return;
    const code = newClassCode();
    await db.classes.add({ code, drawing, madeAt: Date.now() });
    go('class', { code });
  };
  return (
    <div className={s.make}>
      <label className={ui.field}>
        <span>Case to share</span>
        <select className={ui.input} value={pick} onChange={(e) => setPick(e.target.value)}>
          {choices.map((x) => (
            <option key={x.id} value={x.id}>
              {x.drawing.title}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={`${ui.button} ${ui.main}`} onClick={() => void make()}>
        Make a class
      </button>
    </div>
  );
}

/** A result opened from a link: check it, save it, and go to its class. */
function Arriving({ packed }: { packed: string }): JSX.Element {
  const [problem, setProblem] = useState('');
  useEffect(() => {
    const save = async (): Promise<void> => {
      const read = parseResult(unpack(packed));
      if (!read.ok) return setProblem(read.message);
      if (!(await db.classes.get(read.value.code)))
        return setProblem(
          `This result is for class ${read.value.code}, which was not made on this device. Open it on the teacher's device.`,
        );
      await db.results.put(read.value);
      go('class', { code: read.value.code });
    };
    save().catch(() => setProblem('This result could not be saved on this device.'));
  }, [packed]);
  return (
    <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
      <h1>{problem ? 'This result was not added' : 'Adding the result'}</h1>
      <p role="alert">{problem}</p>
      <a href={linkTo('class')}>Go to your classes</a>
    </main>
  );
}
