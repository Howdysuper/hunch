/**
 * main.tsx
 * What it does: starts the app, loads the fonts, and turns on offline use.
 * Why it exists: the browser needs one place to begin.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './ui/tokens.css';
import { App } from './App';

/**
 * A new version swaps in only before the first tap or key. After that it waits for the next visit,
 * so an update can never reload the page in the middle of a round.
 */
let touched = false;
for (const kind of ['pointerdown', 'keydown'])
  addEventListener(kind, () => (touched = true), { once: true });
const update = registerSW({
  immediate: true,
  onNeedRefresh: () => {
    if (!touched) void update();
  },
});

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
