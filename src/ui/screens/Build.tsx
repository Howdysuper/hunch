/**
 * Build.tsx
 * What it does: draw a machine by typing what feeds what, and turn it into a graded case.
 * Why it exists: this is what makes Hunch different. Nobody writes any answers: the engine
 * works out the best plan from the drawing.
 */
import { useEffect, useMemo, useState, type JSX } from 'react';
import { buildCase, type Machine } from '../../builder/buildCase';
import { EMPTY_DRAFT, fromChain, toDrawing } from '../../builder/draft';
import { pack, toFile } from '../../builder/share';
import { findProblems } from '../../builder/validate';
import { readyCase } from '../../cases';
import { db } from '../../data/db';
import type { Round } from '../../game/round';
import { momentOf } from '../../game/round';
import { Board } from '../board/Board';
import { CaseCoach } from '../build/CaseCoach';
import { PartRows } from '../build/PartRows';
import { Share } from '../parts/Share';
import ui from '../parts/ui.module.css';
import { useDraft } from '../draftStore';
import { useStudy } from '../hooks';
import { fullLink, go } from '../router';
import s from '../build/build.module.css';

/** Open the case named in the address, if there is one. */
async function openFrom(params: URLSearchParams): Promise<void> {
  const ready = readyCase(params.get('case'));
  if (ready) useDraft.getState().open(ready.drawing);
  const mine = params.get('mine');
  const saved = mine ? await db.cases.get(mine) : undefined;
  if (saved) useDraft.getState().open(saved.drawing, saved.id);
}

/** A finished drawing, so the empty screen shows what one typed line can do. */
const EXAMPLE_LINE = 'Outlet > Timer switch > Pump > Garden hose > Sprinkler';
const EXAMPLE = buildCase(toDrawing(fromChain(EMPTY_DRAFT, EXAMPLE_LINE)), 'example');

/** A case that has not been played, so the diagram has something to draw. */
const asRound = (c: Machine): Round => ({
  c,
  source: { kind: 'mine', id: c.id },
  number: 0,
  fault: -1,
  opening: [],
  moves: [],
});

export default function Build({ params }: { params: URLSearchParams }): JSX.Element {
  const { draft, edit, open, save, id } = useDraft();
  const [line, setLine] = useState('');
  const [sharing, setSharing] = useState(false);
  const [showBest, setShowBest] = useState(false);
  useEffect(() => void openFrom(params), [params]);

  const drawing = useMemo(() => toDrawing(draft), [draft]);
  const problems = useMemo(() => findProblems(drawing), [drawing]);
  const c = useMemo(
    () => (problems.length ? null : buildCase(drawing, id)),
    [problems, drawing, id],
  );
  // While a name is half typed there may be no valid case, so keep showing the last one.
  const [lastGood, setLastGood] = useState<Machine | null>(null);
  if (c && c !== lastGood) setLastGood(c);
  const shown = draft.parts.length ? (c ?? lastGood) : null;
  const study = useStudy(c);
  const moment = useMemo(() => momentOf(asRound(shown ?? EXAMPLE)), [shown]);

  const draw = (): void => {
    if (!line.trim()) return;
    edit((d) => fromChain(d, line));
    setLine('');
    setShowBest(false);
  };
  const play = async (): Promise<void> => go('play', { mine: await save() });

  return (
    <main id="main" className={ui.page}>
      <h1>Build a machine</h1>
      <p className={ui.lead}>
        Say how it is connected. Hunch works out every answer and the best plan by itself.
      </p>

      <form
        className={s.line}
        onSubmit={(e) => {
          e.preventDefault();
          draw();
        }}
      >
        <label className={ui.field}>
          <span>Type the parts in order, from the source to the part that is not working</span>
          <input
            className={ui.input}
            value={line}
            placeholder={EXAMPLE_LINE}
            onChange={(e) => setLine(e.target.value)}
          />
        </label>
        <button type="submit" className={`${ui.button} ${ui.main}`} disabled={!line.trim()}>
          {draft.parts.length ? 'Replace the drawing' : 'Draw it'}
        </button>
      </form>

      {shown && (
        <section className={s.bench} aria-label="Your drawing" data-waiting={!c}>
          <Board
            c={shown}
            moment={moment}
            shown={showBest && c ? study?.bestFirst : undefined}
            shownLabel="Best first move"
          />
        </section>
      )}

      {draft.parts.length === 0 && (
        <section className={s.bench} aria-label="An example">
          <div className={s.example}>
            <p>
              <strong>An example.</strong> This one line drew the machine below:{' '}
              <span className="num">{EXAMPLE_LINE}</span>
            </p>
            <button
              type="button"
              className={ui.button}
              onClick={() => edit((d) => fromChain(d, EXAMPLE_LINE))}
            >
              Start from this one
            </button>
          </div>
          <Board c={EXAMPLE} moment={moment} />
        </section>
      )}

      {c && study && (
        <CaseCoach
          c={c}
          study={study}
          showBest={showBest}
          onShowBest={() => setShowBest(!showBest)}
        />
      )}
      <PartRows problems={problems} />

      <div className={s.finish}>
        {draft.parts.length > 0 && problems.length > 0 && (
          <p className={ui.error} role="status">
            {problems.length === 1 ? 'One thing' : `${problems.length} things`} to fix before you
            can play.
          </p>
        )}
        <div className={ui.row}>
          <button
            type="button"
            className={`${ui.button} ${ui.main}`}
            disabled={!c}
            onClick={() => void play()}
          >
            Play it
          </button>
          <button
            type="button"
            className={ui.button}
            disabled={!c}
            aria-expanded={sharing}
            onClick={() => {
              setSharing(!sharing);
              void save();
            }}
          >
            Share it
          </button>
          <button type="button" className={`${ui.button} ${ui.plain}`} onClick={() => open(null)}>
            Start over
          </button>
        </div>
        {sharing && c && (
          <Share
            link={fullLink('open', { c: pack(drawing) })}
            label="Scan to play this case"
            file={{ name: 'hunch-case.json', text: toFile(drawing) }}
          />
        )}
      </div>
    </main>
  );
}
