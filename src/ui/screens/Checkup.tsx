/**
 * Checkup.tsx
 * What it does: six new machines before practice and six matched ones after, one move on each.
 * Why it exists: a game can feel like learning without teaching anything. This is how a player, a
 * teacher or we can find out. The answers stay hidden until both halves are done, because showing
 * them after the first half would only test memory.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { PAIRS, question } from '../../cases/checkup';
import { checkupsCsv, downloadText } from '../../data/csv';
import { db } from '../../data/db';
import type { Action } from '../../engine/types';
import { gradePick, groupOf, halfOf, isDone, type Checkup, type Pick } from '../../game/checkup';
import { moveName } from '../../game/explain';
import { momentOf } from '../../game/round';
import { minutes, plural } from '../../game/words';
import { Board } from '../board/Board';
import ui from '../parts/ui.module.css';
import { useSaved } from '../hooks';
import { linkTo } from '../router';
import table from '../class/class.module.css';
import s from './checkup.module.css';

const loadAll = () => db.checkups.orderBy('at').toArray();
/** What we ask people to play between the halves. More is better, and fewer is allowed. */
const PRACTICE = 3;

type Part = 'before' | 'after';

export default function CheckupScreen(): JSX.Element | null {
  const all = useSaved(loadAll, null as Checkup[] | null);
  const [taking, setTaking] = useState<Part | null>(null);
  if (!all) return null;
  const last = all.at(-1);
  const waiting = last && !isDone(last) ? last : undefined;
  // Every second player starts with the other form, in case one of them is easier.
  const first = waiting?.first ?? (all.length % 2 === 0 ? 0 : 1);

  const save = async (picks: Pick[]): Promise<void> => {
    const now = Date.now();
    if (taking === 'after' && waiting) {
      const practiced = await db.rounds.where('at').between(waiting.at, now).count();
      await db.checkups.update(waiting.id, { after: picks, practiced });
    } else {
      const player = (last?.player ?? 0) + 1;
      const fresh: Checkup = {
        id: crypto.randomUUID(),
        player,
        at: now,
        first,
        before: picks,
        after: [],
        practiced: 0,
      };
      await db.checkups.add(fresh);
    }
    setTaking(null);
  };

  if (taking) {
    const form = taking === 'before' ? first : first === 0 ? 1 : 0;
    return <Machines key={taking} form={form} onDone={(picks) => void save(picks)} />;
  }
  return (
    <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
      {waiting ? (
        <Halfway since={waiting.at} onNext={() => setTaking('after')} />
      ) : last ? (
        <Result checkup={last} onNext={() => setTaking('before')} />
      ) : (
        <Intro onNext={() => setTaking('before')} />
      )}
      <Everyone all={all} />
    </main>
  );
}

function Intro({ onNext }: { onNext: () => void }): JSX.Element {
  return (
    <>
      <h1>Is this game teaching you anything?</h1>
      <p className={ui.lead}>
        Find out. You get {PAIRS.length} new machines before you practice and {PAIRS.length} after.
        On each one you make only the first move, and Hunch checks how close it was to the fastest.
      </p>
      <ol className={s.plan}>
        <li>
          <strong>Part 1:</strong> {PAIRS.length} machines, about 3 minutes.
        </li>
        <li>
          <strong>Practice:</strong> play {PRACTICE} cases or more.
        </li>
        <li>
          <strong>Part 2:</strong> {PAIRS.length} different machines, then your results.
        </li>
      </ol>
      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.main}`} onClick={onNext}>
          Start part 1
        </button>
      </div>
      <p className={ui.small}>No names. Your answers stay on this device.</p>
    </>
  );
}

/** Part 1 is done. Part 2 can start at any time, but practice is the point. */
function Halfway({ since, onNext }: { since: number; onNext: () => void }): JSX.Element {
  const played = useSaved(
    useCallback(() => db.rounds.where('at').above(since).count(), [since]),
    0,
  );
  const ready = played >= PRACTICE;
  const main = `${ui.button} ${ui.main}`;
  return (
    <>
      <h1>Part 1 is saved. Now practice.</h1>
      <p className={ui.lead}>
        You will see the answers after part 2. Showing them now would only test your memory.
      </p>
      <p>
        Cases played since part 1: <strong className="num">{played}</strong> of {PRACTICE}.
      </p>
      <div className={ui.row}>
        <a className={ready ? ui.button : main} href={linkTo('cases')}>
          {played ? 'Play another case' : 'Pick a case'}
        </a>
        <button type="button" className={ready ? main : ui.button} onClick={onNext}>
          Start part 2
        </button>
      </div>
    </>
  );
}

/** The machines of one half, one move on each. */
function Machines({ form, onDone }: { form: 0 | 1; onDone: (picks: Pick[]) => void }) {
  const [picks, setPicks] = useState<Pick[]>([]);
  const pair = PAIRS[picks.length];
  const asked = useMemo(() => (pair ? question(pair, form) : null), [pair, form]);
  const title = useRef<HTMLHeadingElement>(null);
  // A new machine: move the keyboard and the screen reader to its name.
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, [picks.length]);
  if (!pair || !asked) return null;
  const { c, opening, fault } = asked;
  const moment = momentOf({
    c,
    source: { kind: 'ready', id: c.id },
    number: 0,
    fault,
    opening,
    moves: [],
  });
  const answer = (a: Action): void => {
    const next = [...picks, gradePick(pair.id, form, a)];
    if (next.length === PAIRS.length) onDone(next);
    else setPicks(next);
  };
  return (
    <main id="main" className={`${ui.page} ${ui.stack}`}>
      <p className="num">
        Machine {picks.length + 1} of {PAIRS.length}
      </p>
      <div>
        <h1 ref={title} tabIndex={-1} className={s.title}>
          {c.title}
        </h1>
        <p className={ui.lead}>{c.story}</p>
      </div>
      <p className={ui.note}>
        <strong>What would you do first?</strong> Run one check, or tap a part and replace it. The
        goal is to get it fixed in the fewest minutes on average. Marks count how often each part
        has failed before.
      </p>
      <Board key={c.id} c={c} moment={moment} onAct={answer} flat />
    </main>
  );
}

interface ResultProps {
  checkup: Checkup;
  onNext: () => void;
}

function Result({ checkup, onNext }: ResultProps): JSX.Element {
  const [before, after] = [halfOf(checkup.before), halfOf(checkup.after)];
  const saved = before.extra - after.extra;
  const all = PAIRS.length;
  return (
    <>
      <h1>
        Best first move: {before.best} of {all} before, {after.best} of {all} after
      </h1>
      <p className={ui.lead}>
        {saved > 0.05
          ? `Your first moves now cost ${minutes(saved)} less on each machine.`
          : saved < -0.05
            ? `Your first moves cost ${minutes(-saved)} more on each machine this time.`
            : 'Your first moves cost about the same as before.'}{' '}
        These were new machines, so you could not have remembered the answers. Still, one person and
        six moves can be luck.
      </p>
      <div className={table.scroll} tabIndex={0} role="region" aria-label="Your moves">
        <table className={`${table.table} ${s.moves}`}>
          <thead>
            <tr>
              <th scope="col">The idea</th>
              <th scope="col">Before</th>
              <th scope="col">After</th>
            </tr>
          </thead>
          <tbody>
            {PAIRS.map((pair, k) => (
              <tr key={pair.id}>
                <th scope="row">{pair.rule}</th>
                <Move pick={checkup.before[k]} form={checkup.first} />
                <Move pick={checkup.after[k]} form={checkup.first === 0 ? 1 : 0} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={ui.row}>
        <button type="button" className={ui.button} onClick={onNext}>
          Next person: start part 1
        </button>
        <a className={ui.button} href={linkTo('cases')}>
          Keep practicing
        </a>
      </div>
    </>
  );
}

/** What you did first on one machine, and what it cost. */
function Move({ pick, form }: { pick: Pick | undefined; form: 0 | 1 }): JSX.Element {
  const pair = PAIRS.find((p) => p.id === pick?.pair);
  if (!pick || !pair) return <td />;
  return (
    <td data-best={pick.best}>
      <span>{moveName(question(pair, form).c, pick.action)}</span>
      <strong className="num">
        {pick.best ? 'Best move' : `${minutes(pick.lost)} slower on average`}
      </strong>
    </td>
  );
}

/** Everyone who finished on this device: the numbers for a class, or for a user test. */
function Everyone({ all }: { all: readonly Checkup[] }): JSX.Element | null {
  const group = groupOf(all);
  if (!group) return null;
  const { people, before, after } = group;
  const rows = all.filter(isDone);
  const remove = async (): Promise<void> => {
    if (window.confirm(`Delete the checkups of ${plural(people, 'player')} on this device?`))
      await db.checkups.clear();
  };
  return (
    <section className={`${ui.stack} ${s.everyone}`} aria-label="Everyone on this device">
      <h2>Everyone on this device</h2>
      <p>
        {plural(people, 'player')} finished both parts. On average they made the best first move on{' '}
        <strong className="num">{before.best.toFixed(1)}</strong> of {PAIRS.length} machines before
        practice and <strong className="num">{after.best.toFixed(1)}</strong> after. Extra time on
        each machine went from <span className="num">{minutes(before.extra)}</span> to{' '}
        <span className="num">{minutes(after.extra)}</span>.
      </p>
      <div className={table.scroll} tabIndex={0} role="region" aria-label="All players">
        <table className={table.table}>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Cases between</th>
              <th scope="col">Best moves</th>
              <th scope="col">Extra time each</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const [was, now] = [halfOf(c.before), halfOf(c.after)];
              return (
                <tr key={c.id}>
                  <th scope="row">Player {c.player}</th>
                  <td className="num">{c.practiced}</td>
                  <td className="num">
                    {was.best} → {now.best}
                  </td>
                  <td className="num">
                    {minutes(was.extra)} → {minutes(now.extra)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={ui.row}>
        <button
          type="button"
          className={ui.button}
          onClick={() => downloadText('hunch-checkups.csv', checkupsCsv(all), 'text/csv')}
        >
          Save as a spreadsheet
        </button>
        <button type="button" className={`${ui.button} ${ui.plain}`} onClick={() => void remove()}>
          Delete these results
        </button>
      </div>
    </section>
  );
}
