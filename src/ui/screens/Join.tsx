/**
 * Join.tsx
 * What it does: where a student lands from a class link: pick a nickname, then play.
 * Why it exists: no accounts. The nickname is only used to label the result.
 */
import { useMemo, useState, type JSX } from 'react';
import { buildCase } from '../../builder/buildCase';
import { cleanNickname, MAX_NICKNAME, parseAssignment } from '../../data/classCodes';
import ui from '../parts/ui.module.css';
import { useGame } from '../store';
import { PlayRound } from './Play';
import { Review } from './Review';

export default function Join({ params }: { params: URLSearchParams }): JSX.Element {
  const read = useMemo(() => parseAssignment(params.get('a') ?? ''), [params]);
  const { round, review, showReview, start } = useGame();
  const [nickname, setNickname] = useState('');
  const [problem, setProblem] = useState('');

  if (!read.ok)
    return (
      <main id="main" className={`${ui.page} ${ui.narrow} ${ui.stack}`}>
        <h1>This class link did not work</h1>
        <p role="alert">{read.message}</p>
      </main>
    );

  const { code, drawing } = read.value;
  const playing = round?.source.kind === 'class' && round.source.code === code;
  if (playing && showReview && review) return <Review round={round} review={review} />;
  if (playing) return <PlayRound round={round} />;

  const begin = (): void => {
    const clean = cleanNickname(nickname);
    if (!clean) {
      setProblem('Type a nickname, using letters or numbers.');
      return;
    }
    start({
      c: buildCase(drawing, `class-${code}`),
      source: { kind: 'class', code, nickname: clean },
    });
  };

  return (
    <main id="main" className={`${ui.page} ${ui.narrow}`}>
      <form
        className={ui.stack}
        onSubmit={(e) => {
          e.preventDefault();
          begin();
        }}
      >
        <h1>{drawing.title}</h1>
        <p>
          Class <span className="num">{code}</span>. You get one machine with a hidden fault. Find
          it in the fewest minutes.
        </p>
        <label className={ui.field}>
          <span>Nickname or code, not your real name</span>
          <input
            className={ui.input}
            value={nickname}
            maxLength={MAX_NICKNAME}
            autoComplete="off"
            aria-describedby="join-problem"
            onChange={(e) => setNickname(e.target.value)}
          />
        </label>
        <p id="join-problem" role="alert" className={ui.error}>
          {problem}
        </p>
        <button type="submit" className={`${ui.button} ${ui.main}`}>
          Start
        </button>
      </form>
    </main>
  );
}
