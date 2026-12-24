/**
 * How.tsx
 * What it does: explains how to play, the engine, what it assumes, similar products, and your data.
 * Why it exists: we say the limits before anyone has to ask.
 */
import { useState, type JSX } from 'react';
import { deleteEverything } from '../../data/db';
import { Switches } from '../how/Switches';
import { Steps } from '../parts/Steps';
import ui from '../parts/ui.module.css';
import { linkTo } from '../router';
import s from '../how/how.module.css';

const SIMILAR = [
  {
    name: 'Fault-finding trainer',
    url: 'https://geekychris.github.io/tools/fault-finder/',
    what: 'real circuits with a hidden fault, and a “Teach me” mode that shows what an expert measures.',
  },
  {
    name: 'Faultpath',
    url: 'https://faultpath.org',
    what: 'practice for factory maintenance, where every check costs time.',
  },
  {
    name: 'Faultline101',
    url: 'https://faultline101.com',
    what: 'industrial scenarios with 3D machines, for trade workers.',
  },
  {
    name: 'TEAMS-RDS',
    url: 'https://teamqsi.com',
    what: 'field service software that compares a trainee with its own best choice.',
  },
];

export default function How(): JSX.Element {
  return (
    <main id="main" className={`${ui.page} ${ui.narrow} ${s.text}`}>
      <section>
        <h1>How it works</h1>
      </section>
      <section>
        <h2>How to play</h2>
        <p>Every machine hides one broken part. Find it and fix it in the fewest minutes.</p>
        <Steps />
        <p>
          <a className={`${ui.button} ${ui.main}`} href={linkTo('play', { demo: '1' })}>
            Watch Wren do one
          </a>
        </p>
      </section>
      <section>
        <h2>How it grades you</h2>
        <p>
          Hunch never guesses what a good move is. It works it out: for every list of suspects, it
          tries every useful move and keeps the fastest one on average.
        </p>
      </section>
      <section>
        <h3>1. Suspects are switches</h3>
        <p>
          Each part is a switch: on means suspected, off means cleared. A check splits the switches
          into two groups. Flip some and watch.
        </p>
        <p>
          Which switches does a check cover? Power that reaches the bulb proves every part before
          it. A meter that beeps on a cord proves only the cord.
        </p>
        <Switches />
      </section>
      <section>
        <h3>2. Every list has a value</h3>
        <p>
          The value is the average minutes left if every move is the best one. To find it, try every
          move and keep the cheapest:
        </p>
        <pre tabIndex={0}>
          {`a check   = its minutes
          + chance it reads bad  x value of the "bad" list
          + chance it reads good x value of the "good" list

a repair  = its minutes
          + chance it was not that part x value of the rest`}
        </pre>
        <p>
          The value of a long list needs the values of shorter ones. Each answer is saved, so no
          list is worked out twice.
        </p>
      </section>
      <section>
        <h3>3. Your score is about choices</h3>
        <p>
          Minutes lost is the cost of your move minus the cost of the best move. A lucky guess still
          loses minutes. The score is 100 when nothing is lost.
        </p>
      </section>
      <section>
        <h2>What it assumes</h2>
        <ul>
          <li>Exactly one part is broken.</li>
          <li>Checks never lie, and a repair always works.</li>
          <li>
            The marks in the vacuum case come from 2,080 real repairs, counted from the{' '}
            <a
              href="https://github.com/openrepair/data/tree/master/quests/vacuums"
              rel="noreferrer"
            >
              DustUp data
            </a>{' '}
            of the Open Repair Alliance (CC BY-SA 4.0). One mark is about 50 repairs. All the other
            marks, and all the minutes, are our estimates.
          </li>
          <li>Hunch is practice. It is not a repair guide for real powered equipment.</li>
        </ul>
      </section>
      <section>
        <h2>Similar products</h2>
        <p>Practicing fault finding on a computer is not a new idea. These came first:</p>
        <ul>
          {SIMILAR.map((x) => (
            <li key={x.name}>
              <a href={x.url} rel="noreferrer">
                {x.name}
              </a>
              : {x.what}
            </li>
          ))}
        </ul>
        <p>
          What we added: you draw your own machine, and the best moves are computed from the
          drawing. Choosing the most useful measurement comes from published research, starting with
          de Kleer and Williams (1987), “Diagnosing Multiple Faults”.
        </p>
      </section>
      <section>
        <h2>Looking around the bench</h2>
        <p>
          In the 3D view, drag to turn, and pinch or use the wheel to come closer. The buttons under
          the machine do the same. While you look around, point at a part to see its label, or press
          it to replace it. “Back to the bench” puts everything back.
        </p>
      </section>
      <section>
        <h2>Keyboard</h2>
        <p>
          <kbd>Tab</kbd> or the arrow keys move along the wires. <kbd>Enter</kbd> runs a check or
          opens a part. <kbd>Esc</kbd> closes a part. “Show as a list” turns the diagram into text.
        </p>
      </section>
      <YourData />
    </main>
  );
}

function YourData(): JSX.Element {
  const [said, setSaid] = useState('');
  const erase = async (): Promise<void> => {
    if (!window.confirm('Delete every case, score, class and result on this device?')) return;
    await deleteEverything();
    setSaid('Everything was deleted.');
  };
  return (
    <section>
      <h2>Your data</h2>
      <p>
        Cases, scores and class results are saved on this device only. There is no account and no
        server. Hunch works with no internet after the first visit.
      </p>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={() => void erase()}>
          Delete everything
        </button>
        <p role="status">{said}</p>
      </div>
    </section>
  );
}
