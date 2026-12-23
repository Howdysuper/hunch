/**
 * Share.tsx
 * What it does: gives a link as a QR code and a copy button, plus a file to download.
 * Why it exists: sharing a case, a class and a result all look the same to the person doing it.
 */
import { useState, type JSX } from 'react';
import { downloadText } from '../../data/csv';
import { QrCode } from './Qr';
import ui from './ui.module.css';
import s from './share.module.css';

interface ShareProps {
  link: string;
  /** What the QR code is for, such as "Scan to play this case". */
  label: string;
  file?: { name: string; text: string };
}

export function Share({ link, label, file }: ShareProps): JSX.Element {
  const [said, setSaid] = useState('');
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(link);
      setSaid('Link copied.');
    } catch {
      setSaid('Copying is blocked in this browser. Use the QR code instead.');
    }
  };
  return (
    <div className={s.share}>
      <QrCode text={link} label={label} />
      <div className={ui.stack}>
        <p>{label}, or send it another way:</p>
        <div className={ui.row}>
          <button type="button" className={ui.button} onClick={() => void copy()}>
            Copy link
          </button>
          {file && (
            <button
              type="button"
              className={ui.button}
              onClick={() => downloadText(file.name, file.text, 'application/json')}
            >
              Save as a file
            </button>
          )}
        </div>
        <p role="status" className={ui.small}>
          {said}
        </p>
      </div>
    </div>
  );
}
