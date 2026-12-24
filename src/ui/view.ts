/**
 * view.ts
 * What it does: remembers how this person likes the bench: 3D or flat, and sound or none. It
 * also remembers that they have seen the welcome sheet.
 * Why it exists: the choice is about the device, so it is saved here and not with a case.
 */
import { create } from 'zustand';
import type { Wish } from './bench/quality';

interface View {
  wish: Wish;
  /** Is a 3D bench on the screen right now? */
  showing: boolean;
  sound: boolean;
  /** Has this person seen the welcome sheet? */
  met: boolean;
  set: (change: Partial<Pick<View, 'wish' | 'showing' | 'sound' | 'met'>>) => void;
}

const KEY = 'hunch-view';

/** Private windows may refuse storage. Then the choice lasts until the page closes. */
function saved(): Partial<View> {
  try {
    const { wish, sound, met } = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<View>;
    return {
      wish: wish === 'bench' || wish === 'flat' ? wish : 'auto',
      sound: sound === true,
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
  met: false,
  ...saved(),
  set: (change) => {
    set(change);
    const { wish, sound, met } = get();
    try {
      localStorage.setItem(KEY, JSON.stringify({ wish, sound, met }));
    } catch {
      // Nothing to do: the choice still works on this page.
    }
  },
}));
