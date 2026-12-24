/**
 * store.ts
 * What it does: holds the round being played, and saves it when it is finished.
 * Why it exists: the diagram, the tape and the review all look at the same round.
 */
import { create } from 'zustand';
import type { Machine } from '../builder/buildCase';
import type { Action } from '../engine/types';
import { db } from '../data/db';
import type { Review } from '../game/review';
import { chooseFault, newRoundNumber } from '../game/rng';
import { momentOf, type Round, type Source } from '../game/round';
import { ask } from '../worker/client';

interface Setup {
  c: Machine;
  source: Source;
  /** Use this number to replay a round. */
  number?: number | undefined;
  /** Lessons hide the same fault every time. */
  fault?: number;
  opening?: Action[];
  /** Help a new player through this round. */
  guided?: boolean;
}

interface GameState {
  round: Round | null;
  review: Review | null;
  /** Is the review on screen? It can be ready before the player asks for it. */
  showReview: boolean;
  start: (s: Setup) => void;
  again: () => void;
  act: (a: Action) => void;
  openReview: () => void;
}

/** Work out the review in the background, then save the round on this device. */
async function finish(round: Round): Promise<Review> {
  const review = await ask('review', round.c, round.fault, round.moves, round.opening);
  // Help was given, so this must not count as a best score, or as a habit.
  if (round.guided) return review;
  const saved = {
    at: Date.now(),
    caseId: round.c.id,
    title: round.c.title,
    score: review.score,
    minutes: review.yourMinutes,
    perfect: review.perfectMinutes,
    moves: review.moves.map(({ tag, lost }) => ({ tag, lost })),
  };
  // Private windows may refuse storage. The review still works without it.
  await db.rounds.add(saved).catch(() => undefined);
  return review;
}

export const useGame = create<GameState>((set, get) => ({
  round: null,
  review: null,
  showReview: false,

  start: ({ c, source, number = newRoundNumber(), fault, opening = [], guided = false }) => {
    // The fault is fixed here, before the first move. Nothing later can change it.
    const hidden = fault ?? chooseFault(c, number);
    set({
      round: { c, source, number, fault: hidden, opening, moves: [], guided },
      review: null,
      showReview: false,
    });
  },

  again: () => {
    const { round, start } = get();
    if (!round) return;
    const { c, source, opening, fault } = round;
    start(source.kind === 'lesson' ? { c, source, opening, fault } : { c, source });
  },

  act: (a) => {
    const { round } = get();
    if (!round || momentOf(round).fixed) return;
    const next = { ...round, moves: [...round.moves, a] };
    set({ round: next });
    if (!momentOf(next).fixed) return;
    void finish(next).then((review) => {
      // Ignore the answer if the player has already started another round.
      if (get().round === next) set({ review });
    });
  },

  openReview: () => set({ showReview: true }),
}));
