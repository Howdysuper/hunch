/**
 * draftStore.ts
 * What it does: keeps the machine being built while you visit other screens.
 * Why it exists: you can play your case, come back, and carry on editing.
 */
import { create } from 'zustand';
import type { Drawing } from '../builder/buildCase';
import { EMPTY_DRAFT, fromDrawing, toDrawing, type Draft } from '../builder/draft';
import { db } from '../data/db';

interface DraftState {
  /** The id this case is saved under on this device. */
  id: string;
  draft: Draft;
  edit: (change: (d: Draft) => Draft) => void;
  /** Open a drawing. Without an id it becomes a new case. */
  open: (drawing: Drawing | null, id?: string) => void;
  save: () => Promise<string>;
}

const newId = (): string => crypto.randomUUID();

export const useDraft = create<DraftState>((set, get) => ({
  id: newId(),
  draft: EMPTY_DRAFT,
  edit: (change) => set({ draft: change(get().draft) }),
  open: (drawing, id = newId()) => set({ id, draft: drawing ? fromDrawing(drawing) : EMPTY_DRAFT }),
  save: async () => {
    const { id, draft } = get();
    await db.cases.put({ id, drawing: toDrawing(draft), savedAt: Date.now() });
    return id;
  },
}));
