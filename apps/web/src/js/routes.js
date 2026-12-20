export const homePath = '/inicio';

const routes = {
  '/': 'home',
  [homePath]: 'home',
};

export function matchRoute(pathname) {
  return routes[pathname.replace(/\/$/, '') || '/'] ?? 'not-found';
}
