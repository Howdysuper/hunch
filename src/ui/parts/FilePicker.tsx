/**
 * FilePicker.tsx
 * What it does: a button that opens files and hands over their text.
 * Why it exists: cases and class results both arrive as files.
 */
import type { JSX } from 'react';
import { MAX_FILE } from '../../builder/share';
import ui from './ui.module.css';
import s from './file.module.css';

interface FilePickerProps {
  label: string;
  many?: boolean;
  /** One text per file. Files that are far too big arrive as an empty text. */
  onRead: (texts: string[]) => void;
}

export function FilePicker({ label, many = false, onRead }: FilePickerProps): JSX.Element {
  const read = async (input: HTMLInputElement): Promise<void> => {
    const files = [...(input.files ?? [])];
    const texts = files.map((f) => (f.size > MAX_FILE ? '' : f.text().catch(() => '')));
    onRead(await Promise.all(texts));
    input.value = ''; // so the same file can be picked again
  };
  return (
    <label className={`${ui.button} ${s.picker}`}>
      {label}
      <input
        type="file"
        className="hidden"
        accept=".json,application/json"
        multiple={many}
        onChange={(e) => void read(e.currentTarget)}
      />
    </label>
  );
}
