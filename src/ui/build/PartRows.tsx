/**
 * PartRows.tsx
 * What it does: the form under the drawing: a line for each part, then the title and the story.
 * Why it exists: typing the machine gets the wiring right, and this is where the rest is corrected.
 */
import type { JSX } from 'react';
import { addPart } from '../../builder/draft';
import { MAX_NAME, MAX_PARTS, MAX_STORY, type Problem } from '../../builder/validate';
import { useDraft } from '../draftStore';
import ui from '../parts/ui.module.css';
import { PartRow } from './PartRow';
import s from './build.module.css';

export function PartRows({ problems }: { problems: Problem[] }): JSX.Element {
  const { draft, edit } = useDraft();
  const full = draft.parts.length >= MAX_PARTS;
  const general = problems.filter((p) => p.part === undefined && draft.parts.length > 0);
  return (
    <section className={s.rows} aria-label="Parts">
      {draft.parts.length > 0 && (
        <p>
          <strong>Hunch guessed the numbers from each name.</strong> Change the ones that are wrong,
          because the best plan depends on them.
        </p>
      )}
      {draft.parts.map((part, i) => (
        <PartRow key={part.key} part={part} problems={problems.filter((p) => p.part === i)} />
      ))}
      {general.map((p) => (
        <p key={p.message} className={ui.error}>
          {p.message}
        </p>
      ))}
      <button type="button" className={ui.button} disabled={full} onClick={() => edit(addPart)}>
        {full ? `${MAX_PARTS} parts is the limit` : 'Add a part'}
      </button>
      {draft.parts.length > 0 && <AboutCase />}
    </section>
  );
}

/** Title, story and safety. All optional. */
function AboutCase(): JSX.Element {
  const { draft, edit } = useDraft();
  return (
    <div className={s.about}>
      <label className={ui.field}>
        <span>Title (optional)</span>
        <input
          className={ui.input}
          value={draft.title}
          maxLength={MAX_NAME}
          onChange={(e) => edit((d) => ({ ...d, title: e.target.value }))}
        />
      </label>
      <label className={ui.field}>
        <span>What does the person notice? (optional)</span>
        <input
          className={ui.input}
          value={draft.story}
          maxLength={MAX_STORY}
          onChange={(e) => edit((d) => ({ ...d, story: e.target.value }))}
        />
      </label>
      <label className={s.tick}>
        <input
          type="checkbox"
          checked={draft.wallPower}
          onChange={(e) => edit((d) => ({ ...d, wallPower: e.target.checked }))}
        />
        It plugs into the wall
      </label>
    </div>
  );
}
