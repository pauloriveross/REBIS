const routes = {
  '/': 'home',
  '/inicio': 'home',
};

export function matchRoute(pathname) {
  return routes[pathname.replace(/\/$/, '') || '/'] ?? 'not-found';
}
