/**
 * Play.tsx
 * What it does: the screen where you look for the fault. This is the first thing anyone sees.
 * Why it exists: the first screen is a real case, with no sign-up. On the first visit a sheet lies
 * on top of it, and says what the game is.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { buildCase } from '../../builder/buildCase';
import { readyCase } from '../../cases';
import { db } from '../../data/db';
import { count } from '../../engine/solver';
import type { Action, Case } from '../../engine/types';
import type { Coaching } from '../../game/coach';
import { startDemo } from '../../game/demo';
import { meaning } from '../../game/meaning';
import { totalMinutes } from '../../game/review';
import { describeLast, momentOf, type Round } from '../../game/round';
import { startLesson, startReady } from '../../game/sources';
import { minutes } from '../../game/words';
import { Board } from '../board/Board';
import { ListView } from '../board/ListView';
import { Digits } from '../parts/Digits';
import { Tape, type Block } from '../parts/Tape';
import ui from '../parts/ui.module.css';
import { go, linkTo, usePlace } from '../router';
import { useGame } from '../store';
import { playSound } from '../sound';
import { useView } from '../view';
import { Coach, useCoach } from '../wren/Coach';
import { Demo } from '../wren/Demo';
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
  if (params.has('demo')) return start(startDemo());
  const mine = params.get('mine');
  const saved = mine ? await db.cases.get(mine).catch(() => undefined) : undefined;
  if (saved) {
    start({ c: buildCase(saved.drawing, saved.id), source: { kind: 'mine', id: saved.id } });
    return;
  }
  const number = Number(params.get('round')) || undefined;
  start(startLesson(params.get('lesson')) ?? { ...startReady(params.get('case')), number });
}

/** Someone followed a link to a case that is not here. Say so: another case would only confuse them. */
function NoSuchCase({ id }: { id: string }): JSX.Element {
  return (
    <main id="main" className={ui.page}>
      <h1>There is no case called “{id}”</h1>
      <p>The link may have a typing mistake, or it may need a newer version of Hunch.</p>
      <p className={ui.row}>
        <a className={`${ui.button} ${ui.main}`} href={linkTo('cases')}>
          See all the cases
        </a>
        <button type="button" className={ui.button} onClick={() => location.reload()}>
          Look for a newer version
        </button>
      </p>
    </main>
  );
}

export function Play({ params }: { params: URLSearchParams }): JSX.Element | null {
  const { round, review, showReview } = useGame();
  const wanted = params.get('case');
  const missing = wanted !== null && !readyCase(wanted);
  useEffect(() => {
    if (!missing) void startFrom(params);
  }, [params, missing]);
  if (missing) return <NoSuchCase id={wanted.slice(0, 40)} />;
  if (!round) return null;
  if (showReview && review) return <Review round={round} review={review} />;
  const firstScreen = params.size === 0;
  const key = `${round.c.id} ${round.number} ${round.demo ? 'demo' : ''}`;
  return <PlayRound key={key} round={round} welcome={firstScreen} />;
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

function CoachButton(): JSX.Element {
  const { coach, set } = useView();
  return (
    <button
      type="button"
      className={`${ui.button} ${ui.plain}`}
      onClick={() => set({ coach: !coach })}
    >
      {coach ? 'Turn coach off' : 'Turn coach on'}
    </button>
  );
}

interface VerdictProps {
  about: Coaching | null;
  moved: boolean;
  /** The coach can need a moment to work out how good the move was. */
  thinking: boolean;
  open: boolean;
  onOpen: () => void;
}

/** How the last move did, in two words. It stays when Wren steps aside, and brings her back. */
function Verdict({ about, moved, thinking, open, onOpen }: VerdictProps): JSX.Element {
  if (!about) {
    const words = thinking ? 'checking' : moved ? 'no answer' : 'none yet';
    return <span className={s.verdict}>{words}</span>;
  }
  const best = about.better === null;
  return (
    <button type="button" className={s.verdict} data-best={best} disabled={open} onClick={onOpen}>
      {best ? 'Best' : `+${minutes(about.lost)}`}
      <span className="hidden">
        {best ? ' move there was.' : ' slower than the best move.'}
      </span>{' '}
      <span>Why?</span>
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
  const { act, again, watch, openReview, review } = useGame();
  const { params } = usePlace();
  const [asList, setAsList] = useState(false);
  const { met, coach } = useView();
  const [helping, setHelping] = useState(welcome && !met);
  /** The move Wren is thinking about in "Show me how". */
  const [shown, setShown] = useState<Action>();
  const isClass = round.source.kind === 'class';
  // In class, everyone plays the same round for a result, so nobody gets help.
  const coached = coach && !isClass && !round.demo;
  const { about, thinking, open, close: closeCoach, reopen } = useCoach(round, coached);
  /** After the demo: the same machine, with a new fault. */
  const yourTurn = useCallback(() => {
    if (params.has('demo')) go('play', { case: 'robot' });
    else again();
  }, [params, again]);
  // Made again only after a move. The bench takes a new one as a new move, and turns back to face you.
  const moment = useMemo(() => momentOf(round), [round]);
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
  const watching = round.demo && round.moves.length === 0;

  return (
    <main id="main" className={s.play}>
      <header className={s.head}>
        <div>
          <h1>{round.c.title}</h1>
          <p>{round.c.story}</p>
          {round.c.safety && <p className={ui.safety}>{round.c.safety}</p>}
        </div>
        {!round.demo && (
          <button
            type="button"
            className={`${ui.button} ${ui.plain}`}
            onClick={() => setHelping(true)}
          >
            How to play
          </button>
        )}
      </header>

      <div className={s.meter} data-meter data-fixed={moment.fixed}>
        <div className={s.screen}>
          <div className={s.says} role={round.demo ? undefined : 'status'}>
            <p>{watching ? 'Watch Wren find the fault.' : describeLast(round)}</p>
            <p>
              {watching ? 'Every button she presses is one that you can press.' : meaning(round)}
            </p>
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
            {coached && (
              <div className={s.last}>
                <dt>Last move</dt>
                <dd>
                  <Verdict
                    moved={round.moves.length > 0}
                    thinking={thinking}
                    about={about}
                    open={open}
                    onOpen={reopen}
                  />
                </dd>
              </div>
            )}
          </dl>
        </div>
        {moment.fixed && !round.demo && (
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

      <section className={s.bench} aria-label="Machine" inert={round.demo}>
        <View
          c={round.c}
          moment={moment}
          onAct={act}
          onOpen={closeCoach}
          tall
          shown={round.demo ? shown : open && !moment.fixed ? about?.better?.action : undefined}
          shownLabel={round.demo ? '' : 'This was faster'}
        />
      </section>

      <footer className={s.foot} inert={round.demo}>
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
          {!isClass && <CoachButton />}
          <SoundButton />
        </div>
        <div className={s.legend}>
          <p>
            More marks: fails more often.{' '}
            {round.c.source === 'Estimate' ? 'These are estimates.' : round.c.source}
          </p>
          <p title="The same round number always hides the same fault.">
            Round <span className="num">{round.number}</span>
          </p>
        </div>
      </footer>
      {round.demo && <Demo round={round} onShow={setShown} onAgain={watch} onEnd={yourTurn} />}
      <div aria-live="polite">
        {about && open && (
          <Coach key={round.moves.length} about={about} fixed={moment.fixed} onClose={closeCoach} />
        )}
      </div>
      {helping && <Welcome onClose={() => setHelping(false)} />}
    </main>
  );
}
