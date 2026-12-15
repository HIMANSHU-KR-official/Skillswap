import { useEffect, useState } from 'react';

export type Route = 'landing' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';

const HASH_TO_ROUTE: Record<string, Route> = {
  '': 'landing',
  '#': 'landing',
  '#/': 'landing',
  '#/marketplace': 'marketplace',
  '#/wallet': 'wallet',
  '#/sessions': 'sessions',
  '#/mentor': 'mentor',
};

const ROUTE_TO_HASH: Record<Route, string> = {
  landing: '#/',
  marketplace: '#/marketplace',
  wallet: '#/wallet',
  sessions: '#/sessions',
  mentor: '#/mentor',
};

export function parseHash(hash: string): Route {
  return HASH_TO_ROUTE[hash] ?? 'landing';
}

export function getRouteHash(route: Route): string {
  return ROUTE_TO_HASH[route];
}

export function navigateTo(route: Route): void {
  const target = ROUTE_TO_HASH[route];
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
}
