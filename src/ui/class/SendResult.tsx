/**
 * SendResult.tsx
 * What it does: lets a student send their result back to the teacher.
 * Why it exists: there is no server, so the result travels as a QR code, a link or a file.
 */
import { useState, type JSX } from 'react';
import { pack } from '../../builder/share';
import { makeResult } from '../../data/classCodes';
import type { Review } from '../../game/review';
import type { Round, Source } from '../../game/round';
import { Share } from '../parts/Share';
import ui from '../parts/ui.module.css';
import { fullLink } from '../router';

interface SendResultProps {
  source: Extract<Source, { kind: 'class' }>;
  round: Round;
  review: Review;
}

export default function SendResult({ source, round, review }: SendResultProps): JSX.Element {
  // Made once, so the QR code and the file carry the same id and count as one result.
  const [result] = useState(() => makeResult(source.code, source.nickname, round.c.title, review));
  return (
    <div className={ui.stack}>
      <h2>Send your result to your teacher</h2>
      <p>It holds your nickname ({result.nickname}), your score and your minutes. Nothing else.</p>
      <Share
        link={fullLink('class', { r: pack(result) })}
        label="Let your teacher scan this"
        file={{ name: `hunch-result-${result.nickname}.json`, text: JSON.stringify(result) }}
      />
    </div>
  );
}
