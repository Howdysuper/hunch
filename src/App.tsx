/**
 * App.tsx
 * What it does: the bar at the top, and the screen for the current address.
 * Why it exists: screens that a first-time player does not need are loaded later, so the first
 * case appears as fast as possible.
 */
import { Suspense, type JSX } from 'react';
import { linkTo, usePlace, type Route } from './ui/router';
import { Play } from './ui/screens/Play';
import s from './ui/app.module.css';

const LINKS: { route: Route; label: string }[] = [
  { route: 'cases', label: 'Cases' },
  { route: 'build', label: 'Build' },
  { route: 'class', label: 'Class' },
  { route: 'how', label: 'How it works' },
];

export function App(): JSX.Element {
  const { route, params } = usePlace();
  return (
    <>
      <a className="hidden skip" href="#main" onClick={skipToMain}>
        Skip to the main part
      </a>
      <nav className={s.bar} aria-label="Main">
        <a className={s.logo} href={linkTo('play')} aria-label="Hunch, first case">
          <svg viewBox="0 0 44 20" width="44" height="20" aria-hidden="true">
            <path d="M0 10H12M32 10H44" />
            <circle cx="22" cy="10" r="6.5" />
          </svg>
          Hunch
        </a>
        {LINKS.map((l) => (
          <a
            key={l.route}
            href={linkTo(l.route)}
            aria-current={l.route === route ? 'page' : undefined}
          >
            {l.label}
          </a>
        ))}
      </nav>
      <Suspense fallback={null}>
        <Play params={params} />
      </Suspense>
    </>
  );
}

/** Links that start with # change screens here, so this one moves the focus by hand. */
function skipToMain(e: { preventDefault: () => void }): void {
  e.preventDefault();
  const main = document.getElementById('main');
  main?.setAttribute('tabindex', '-1');
  main?.focus();
}
