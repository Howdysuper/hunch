/**
 * Play.tsx
 * What it does: the screen where you look for the fault. This is the first thing anyone sees.
 * Why it exists: the first screen is a real case, with no sign-up. On the first visit a sheet lies
 * on top of it, and says what the game is.
 */
import { useEffect, useRef, useState, type JSX } from 'react';
import { buildCase } from '../../builder/buildCase';
import { db } from '../../data/db';
import { count } from '../../engine/solver';
import type { Action, Case } from '../../engine/types';
import { guide, meaning, READING_STEPS, startGuided } from '../../game/guide';
import { totalMinutes } from '../../game/review';
import { describeLast, momentOf, type Round } from '../../game/round';
import { startLesson, startReady } from '../../game/sources';
import { Board } from '../board/Board';
import { ListView } from '../board/ListView';
import { Digits } from '../parts/Digits';
import { Tape, type Block } from '../parts/Tape';
import ui from '../parts/ui.module.css';
import { useGame } from '../store';
import { playSound } from '../sound';
import { useView } from '../view';
import { Review } from './Review';
import { Welcome } from './Welcome';
import s from './play.module.css';

/** The tape starts this long, and grows when more time is used. */
const SHORTEST_TAPE = 20;

const blockFor = (c: Case, a: Action): Block => ({
  label: (a.kind === 'test' ? c.tests[a.i]?.name : c.parts[a.i]?.name) ?? '',
  minutes: totalMinutes(c, [a]),
  tone: a.kind === 'test' ? 'check' : 'replace',
});

/** Start the round named in the address. */
async function startFrom(params: URLSearchParams): Promise<void> {
  const { start } = useGame.getState();
  if (params.has('guide')) return start(startGuided());
  const mine = params.get('mine');
  const saved = mine ? await db.cases.get(mine).catch(() => undefined) : undefined;
  if (saved) {
    start({ c: buildCase(saved.drawing, saved.id), source: { kind: 'mine', id: saved.id } });
    return;
  }
  const number = Number(params.get('round')) || undefined;
  start(startLesson(params.get('lesson')) ?? { ...startReady(params.get('case')), number });
}

export function Play({ params }: { params: URLSearchParams }): JSX.Element | null {
  const { round, review, showReview } = useGame();
  useEffect(() => void startFrom(params), [params]);
  if (!round) return null;
  if (showReview && review) return <Review round={round} review={review} />;
  const firstScreen = params.size === 0;
  return <PlayRound key={`${round.c.id} ${round.number}`} round={round} welcome={firstScreen} />;
}

/** Switch between the 3D bench and the flat board. It is always here. */
function ViewButton(): JSX.Element {
  const { showing, set } = useView();
  return (
    <button
      type="button"
      className={`${ui.button} ${ui.plain}`}
      onClick={() => set({ wish: showing ? 'flat' : 'bench' })}
    >
      {showing ? 'Flat view' : '3D view'}
    </button>
  );
}

function SoundButton(): JSX.Element {
  const { sound, set } = useView();
  return (
    <button
      type="button"
      className={`${ui.button} ${ui.plain}`}
      onClick={() => set({ sound: !sound })}
    >
      {sound ? 'Turn sound off' : 'Turn sound on'}
    </button>
  );
}

interface PlayRoundProps {
  round: Round;
  /** Open the welcome sheet for someone who has not seen it. */
  welcome?: boolean;
}

/** One round in progress. Class mode uses this too. */
export function PlayRound({ round, welcome = false }: PlayRoundProps): JSX.Element {
  const { act, openReview, review } = useGame();
  const [asList, setAsList] = useState(false);
  const { met, set } = useView();
  const [helping, setHelping] = useState(welcome && !met);
  const closeHelp = (): void => {
    setHelping(false);
    set({ met: true });
  };
  const [page, setPage] = useState(0);
  const step = round.guided ? guide(round, page) : null;
  const machine = useRef<HTMLElement>(null);
  // "Next" is gone after the reading steps, so the keyboard moves on to the pinned check.
  useEffect(() => {
    if (page === READING_STEPS) machine.current?.querySelector<HTMLElement>('[data-pin]')?.focus();
  }, [page]);
  const moment = momentOf(round);
  const used = totalMinutes(round.c, round.moves);
  const reviewButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (review) reviewButton.current?.focus();
  }, [review]);
  const heard = useRef(round.moves.length);
  useEffect(() => {
    const made = round.moves.length;
    if (made <= heard.current) return;
    heard.current = made;
    const [before, now] = [momentOf(round, made - 1), momentOf(round)];
    if (useView.getState().sound) playSound(now, count(before.S) - count(now.S));
  }, [round]);
  const View = asList ? ListView : Board;

  return (
    <main id="main" className={s.play}>
      <header className={s.head}>
        <div>
          <h1>{round.c.title}</h1>
          <p>{round.c.story}</p>
          {round.c.safety && <p className={ui.safety}>{round.c.safety}</p>}
        </div>
        <button
          type="button"
          className={`${ui.button} ${ui.plain}`}
          onClick={() => setHelping(true)}
        >
          How to play
        </button>
      </header>

      <div className={s.meter} data-fixed={moment.fixed}>
        <div className={s.screen}>
          <div className={s.says} role="status">
            <p>{step?.say ?? describeLast(round)}</p>
            <p>{step?.more ?? meaning(round)}</p>
          </div>
          <dl>
            <div>
              <dt>Time used</dt>
              <dd>
                <Digits value={used} /> min
              </dd>
            </div>
            <div>
              <dt>Suspects left</dt>
              <dd>
                <Digits value={count(moment.S)} /> of {count(round.c.start)}
              </dd>
            </div>
          </dl>
        </div>
        {step?.next && (
          <button type="button" className={ui.button} onClick={() => setPage(page + 1)}>
            Next
          </button>
        )}
        {moment.fixed && (
          <button
            ref={reviewButton}
            type="button"
            className={ui.button}
            disabled={!review}
            onClick={openReview}
          >
            See how you did
          </button>
        )}
      </div>

      <section ref={machine} className={s.bench} aria-label="Machine">
        <View
          c={round.c}
          moment={moment}
          onAct={act}
          tall
          better={step?.point}
          betterLabel={step?.pin}
        />
      </section>

      <footer className={s.foot}>
        <Tape
          span={Math.max(SHORTEST_TAPE, used * 1.1)}
          slim
          rows={[{ label: 'Your moves', blocks: round.moves.map((a) => blockFor(round.c, a)) }]}
        />
        <div className={s.tools}>
          {!asList && <ViewButton />}
          <button
            type="button"
            className={`${ui.button} ${ui.plain}`}
            onClick={() => setAsList(!asList)}
          >
            {asList ? 'Show the diagram' : 'Show as a list'}
          </button>
          <SoundButton />
        </div>
        <div className={s.legend}>
          <p>Marks count past failures.</p>
          <p title="The same round number always hides the same fault.">
            Round <span className="num">{round.number}</span>
          </p>
        </div>
      </footer>
      {helping && <Welcome onClose={closeHelp} />}
    </main>
  );
}
