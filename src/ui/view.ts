/**
 * view.ts
 * What it does: remembers how this person likes to play: 3D or flat, sound or none, and with the
 * coach or without. It also remembers that they have seen the welcome sheet.
 * Why it exists: the choice is about the device, so it is saved here and not with a case.
 */
import { create } from 'zustand';
import type { Wish } from './bench/quality';

interface View {
  wish: Wish;
  /** Is a 3D bench on the screen right now? */
  showing: boolean;
  sound: boolean;
  /** Does Wren compare every move with the best one? */
  coach: boolean;
  /** Has this person seen the welcome sheet? */
  met: boolean;
  set: (change: Partial<Pick<View, 'wish' | 'showing' | 'sound' | 'coach' | 'met'>>) => void;
}

const KEY = 'hunch-view';

/** Private windows may refuse storage. Then the choice lasts until the page closes. */
function saved(): Partial<View> {
  try {
    const { wish, sound, coach, met } = JSON.parse(
      localStorage.getItem(KEY) ?? '{}',
    ) as Partial<View>;
    return {
      wish: wish === 'bench' || wish === 'flat' ? wish : 'auto',
      sound: sound === true,
      coach: coach !== false,
      met: met === true,
    };
  } catch {
    return {};
  }
}

export const useView = create<View>((set, get) => ({
  wish: 'auto',
  showing: false,
  sound: false,
  coach: true,
  met: false,
  ...saved(),
  set: (change) => {
    set(change);
    const { wish, sound, coach, met } = get();
    try {
      localStorage.setItem(KEY, JSON.stringify({ wish, sound, coach, met }));
    } catch {
      // Nothing to do: the choice still works on this page.
    }
  },
}));
