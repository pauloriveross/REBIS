export type ProjectRoute = {
  chainId: string;
  projectId: string;
} & ({ kind: 'project' | 'admin' } | { kind: 'release'; index: number });

type Route = { kind: 'home' | 'report' | 'result' | 'how-it-works' | 'not-found' } | ProjectRoute;

export function matchRoute(pathname: string): Route {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/' || path === '/inicio') return { kind: 'home' };
  if (path === '/report') return { kind: 'report' };
  if (path === '/resultado') return { kind: 'result' };
  if (path === '/como-funciona') return { kind: 'how-it-works' };

  const match = /^\/p\/(0|[1-9]\d*)\/(0x[\da-fA-F]{64})(?:\/(admin|releases\/(0|[1-9]\d*)))?$/.exec(
    path,
  );
  const [, chainId, projectId, page, releaseIndex] = match ?? [];
  if (!chainId || !projectId) return { kind: 'not-found' };

  const project = { chainId, projectId: projectId.toLowerCase() };
  if (releaseIndex !== undefined) {
    const index = Number(releaseIndex);
    if (index > 0xffff_ffff) return { kind: 'not-found' };
    return { ...project, kind: 'release', index };
  }
  return { ...project, kind: page === 'admin' ? 'admin' : 'project' };
}

export function projectPath(chainId: string, projectId: string) {
  return `/p/${chainId}/${projectId}`;
}
