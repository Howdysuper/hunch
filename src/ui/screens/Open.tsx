/**
 * Open.tsx
 * What it does: shows a case that arrived in a link or QR code, and lets you play it.
 * Why it exists: the link could come from anyone, so it is checked first and nothing starts
 * until you say so.
 */
import { useMemo, type JSX } from 'react';
import { buildCase } from '../../builder/buildCase';
import { fromPacked } from '../../builder/share';
import { MiniDiagram } from '../parts/MiniDiagram';
import ui from '../parts/ui.module.css';
import { useDraft } from '../draftStore';
import { go, linkTo } from '../router';

export default function Open({ params }: { params: URLSearchParams }): JSX.Element {
  const read = useMemo(() => fromPacked(params.get('c') ?? ''), [params]);
  if (!read.ok)
    return (
      <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
        <h1>This link did not work</h1>
        <p role="alert">{read.message}</p>
        <p>Ask for the link again, or ask for the case as a file.</p>
        <a href={linkTo('cases')}>See the ready cases</a>
      </main>
    );
  const c = buildCase(read.value);
  const use = async (then: 'play' | 'build'): Promise<void> => {
    useDraft.getState().open(read.value);
    go(then, { mine: await useDraft.getState().save() });
  };
  return (
    <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
      <p>Someone sent you a case.</p>
      <h1>{c.title}</h1>
      {c.story && <p>{c.story}</p>}
      {c.safety && <p className={ui.safety}>{c.safety}</p>}
      <MiniDiagram c={c} />
      <div className={ui.row}>
        <button
          type="button"
          className={`${ui.button} ${ui.main}`}
          onClick={() => void use('play')}
        >
          Play it
        </button>
        <button type="button" className={ui.button} onClick={() => void use('build')}>
          Open it in the builder
        </button>
      </div>
    </main>
  );
}
