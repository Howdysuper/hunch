/**
 * PartRow.tsx
 * What it does: one line to type in for each part: what feeds it, how often it fails, minutes.
 * Why it exists: a machine with ten parts has to stay readable, so each part is one line. What
 * people rarely change (the shape, what a check clears, removing it) is behind "More".
 */
import { useId, useState, type JSX } from 'react';
import { changePart, removePart, type DraftPart } from '../../builder/draft';
import { lookFor, LOOKS, type Look } from '../../builder/lookFor';
import { MAX_NAME, type Problem } from '../../builder/validate';
import { useDraft } from '../draftStore';
import ui from '../parts/ui.module.css';
import s from './build.module.css';

/** The three choices, and the weight each one means. */
const HOW_OFTEN = [
  { word: 'Rarely', weight: 1 },
  { word: 'Sometimes', weight: 3 },
  { word: 'Often', weight: 6 },
];

/** Shapes whose short name would not be clear in a list. */
const SHAPE_NAMES: Partial<Record<Look, string>> = {
  board: 'Circuit board',
  plate: 'Hot plate',
  print: 'Printed part',
  spool: 'Spool of thread',
  card: 'Step of a program',
  box: 'Plain box',
};

type Change = (change: Partial<DraftPart>) => void;

export function PartRow({ part, problems }: { part: DraftPart; problems: Problem[] }): JSX.Element {
  const { draft, edit } = useDraft();
  const id = useId();
  const [more, setMore] = useState(false);
  const set: Change = (change) => edit((d) => changePart(d, part.key, change));
  const others = draft.parts.filter((p) => p.key !== part.key);
  const label = part.name || 'this part';
  const known = HOW_OFTEN.some((h) => h.weight === part.howOften);

  const linked = (
    field: Problem['field'],
  ): { 'aria-invalid'?: true; 'aria-describedby'?: string } =>
    problems.some((p) => p.field === field)
      ? { 'aria-invalid': true, 'aria-describedby': `${id}-${field}` }
      : {};

  return (
    <fieldset className={s.part}>
      <legend className="hidden">{label}</legend>
      <label className={`${ui.field} ${s.named}`}>
        <span>Part</span>
        <img src={`/pictures/${part.look ?? lookFor(part.name)}.webp`} alt="" />
        <input
          className={ui.input}
          value={part.name}
          maxLength={MAX_NAME}
          onChange={(e) => set({ name: e.target.value })}
          {...linked('name')}
        />
      </label>
      <label className={ui.field}>
        <span>Fed by</span>
        <select
          className={ui.input}
          value={part.fedBy ?? ''}
          onChange={(e) => set({ fedBy: e.target.value === '' ? null : Number(e.target.value) })}
          {...linked('fedBy')}
        >
          <option value="">None (source)</option>
          {others.map((p) => (
            <option key={p.key} value={p.key}>
              {p.name || 'Unnamed part'}
            </option>
          ))}
        </select>
      </label>
      <label className={ui.field}>
        <span>Fails</span>
        <select
          className={ui.input}
          value={part.howOften}
          onChange={(e) => set({ howOften: Number(e.target.value) })}
        >
          {HOW_OFTEN.map((h) => (
            <option key={h.word} value={h.weight}>
              {h.word}
            </option>
          ))}
          {!known && <option value={part.howOften}>{part.howOften} marks</option>}
        </select>
      </label>
      <Minutes
        label="Check, min"
        hint="Leave empty if it cannot be checked"
        value={part.checkMin}
        onChange={(checkMin) => set({ checkMin })}
        {...linked('checkMin')}
      />
      <Minutes
        label="Fix, min"
        value={part.swapMin}
        onChange={(n) => set({ swapMin: n ?? NaN })}
        {...linked('swapMin')}
      />
      <label className={s.tick}>
        <input
          type="radio"
          name="dead"
          checked={draft.dead === part.key}
          onChange={() => edit((d) => ({ ...d, dead: part.key }))}
        />
        Not working
      </label>
      <button
        type="button"
        className={`${ui.button} ${ui.plain}`}
        aria-label={`${more ? 'Less' : 'More'} about ${label}`}
        aria-expanded={more}
        onClick={() => setMore(!more)}
      >
        {more ? 'Less' : 'More'}
      </button>
      {more && (
        <More
          part={part}
          set={set}
          label={label}
          onRemove={() => edit((d) => removePart(d, part.key))}
        />
      )}
      {problems.map((p) => (
        <p key={p.field} id={`${id}-${p.field}`} className={`${ui.error} ${s.problem}`}>
          {p.message}
        </p>
      ))}
    </fieldset>
  );
}

interface MoreProps {
  part: DraftPart;
  set: Change;
  label: string;
  onRemove: () => void;
}

/** What people rarely change about a part. */
function More({ part, set, label, onRemove }: MoreProps): JSX.Element {
  return (
    <div className={s.more}>
      <label className={ui.field}>
        <span>Shape</span>
        <select
          className={ui.input}
          value={part.look ?? ''}
          onChange={(e) => set({ look: (e.target.value || undefined) as Look | undefined })}
        >
          <option value="">From its name</option>
          {LOOKS.map((look) => (
            <option key={look} value={look}>
              {SHAPE_NAMES[look] ?? look[0]?.toUpperCase() + look.slice(1)}
            </option>
          ))}
        </select>
      </label>
      {part.checkMin !== null && part.fedBy !== null && (
        <label className={ui.field}>
          <span>A good check clears</span>
          <select
            className={ui.input}
            value={part.alsoProves ? part.alsoProves.length : 'path'}
            onChange={(e) => set({ alsoProves: e.target.value === '0' ? [] : undefined })}
          >
            <option value="path">Every part up to here</option>
            <option value="0">Only this part</option>
            {!!part.alsoProves?.length && (
              <option value={part.alsoProves.length}>
                This part and {part.alsoProves.length} more
              </option>
            )}
          </select>
        </label>
      )}
      <button type="button" className={`${ui.button} ${ui.plain}`} onClick={onRemove}>
        Remove {label}
      </button>
    </div>
  );
}

interface MinutesProps {
  label: string;
  hint?: string;
  value: number | null;
  onChange: (n: number | null) => void;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

function Minutes({ label, hint, value, onChange, ...aria }: MinutesProps): JSX.Element {
  return (
    <label className={ui.field} title={hint}>
      <span>{label}</span>
      <input
        type="number"
        className={`${ui.input} num`}
        min={1}
        inputMode="numeric"
        value={value === null || Number.isNaN(value) ? '' : value}
        placeholder={hint ? 'None' : ''}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.valueAsNumber)}
        {...aria}
      />
    </label>
  );
}
