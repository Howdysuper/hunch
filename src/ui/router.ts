/**
 * router.ts
 * What it does: decides which screen to show from the part of the address after the #.
 * Why it exists: it works offline and on any host, and it is small enough to explain in
 * thirty seconds. "#/play?case=robot" becomes { route: 'play', params: { case: 'robot' } }.
 */
import { useEffect, useState } from 'react';

const ROUTES = [
  'play',
  'cases',
  'build',
  'open',
  'class',
  'join',
  'how',
  'checkup',
  'call',
] as const;
export type Route = (typeof ROUTES)[number];

export interface Place {
  route: Route;
  params: URLSearchParams;
}

/** Anything unknown goes to play, so the first screen is always a case. */
export function parseHash(hash: string): Place {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  // Packed cases can contain "+", which a query string would turn into a space.
  const params = new URLSearchParams(query.replace(/\+/g, '%2B'));
  return { route: ROUTES.find((r) => r === path) ?? 'play', params };
}

export function linkTo(route: Route, params: Record<string, string> = {}): string {
  const query = new URLSearchParams(params).toString();
  return `#/${route}${query ? `?${query}` : ''}`;
}

/** A full address someone else can open. */
export const fullLink = (route: Route, params: Record<string, string>): string =>
  `${window.location.origin}/${linkTo(route, params)}`;

export const go = (route: Route, params?: Record<string, string>): void => {
  window.location.hash = linkTo(route, params);
};

/** The current place. Updates when the address changes. */
export function usePlace(): Place {
  const [place, setPlace] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = (): void => {
      setPlace(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return place;
}
