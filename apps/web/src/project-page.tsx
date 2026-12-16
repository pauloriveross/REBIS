import { type FormEvent } from 'react';
import { normalizeDomain } from './dns';
import { projectPath, type ProjectRoute } from './routes';

const titles = {
  project: 'Ficha del proyecto',
  release: 'Detalle de versión',
  admin: 'Administración del proyecto',
} as const;

export function ProjectPage({ route }: { route: ProjectRoute }) {
  const query = new URLSearchParams(location.search);
  const registry = query.get('registry');
  const referenceRegistry = registry && /^0x[\da-fA-F]{40}$/.test(registry) ? registry : undefined;
  let domain: string | undefined;
  try {
    domain = normalizeDomain(query.get('domain') ?? '');
  } catch {
    // The project URL can be opened without a domain reference.
  }

  const context = new URLSearchParams();
  if (domain) context.set('domain', domain);
  if (referenceRegistry) context.set('registry', referenceRegistry);
  const queryString = context.size ? `?${context}` : '';
  const path = projectPath(route.chainId, route.projectId);

  function openRelease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const index = new FormData(event.currentTarget).get('index');
    if (typeof index === 'string') {
      location.assign(`${path}/releases/${Number(index)}${queryString}`);
    }
  }

  return (
    <section className="route-page layout" aria-labelledby="route-title">
      {route.kind !== 'project' && <a href={`${path}${queryString}`}>Volver al proyecto</a>}
      <h1 id="route-title">{titles[route.kind]}</h1>
      <dl className="route-details">
        <dt>Red</dt>
        <dd>{route.chainId === '8453' ? 'Base (8453)' : route.chainId}</dd>
        <dt>Proyecto</dt>
        <dd>
          <code>{route.projectId}</code>
        </dd>
        {route.kind === 'release' && (
          <>
            <dt>Índice de versión</dt>
            <dd>{route.index}</dd>
          </>
        )}
        {referenceRegistry && (
          <>
            <dt>Contrato de referencia</dt>
            <dd>
              <code>{referenceRegistry}</code>
            </dd>
          </>
        )}
        {domain && (
          <>
            <dt>Dominio de referencia</dt>
            <dd>{domain}</dd>
          </>
        )}
      </dl>
      {route.kind === 'project' && (
        <>
          <p>La lectura de la versión vigente y del historial en cadena aún no está disponible.</p>
          <form className="release-form" onSubmit={openRelease}>
            <label htmlFor="release-index">Consultar un índice de versión</label>
            <div className="input-row">
              <input
                id="release-index"
                name="index"
                type="number"
                min="0"
                max="4294967295"
                step="1"
                placeholder="0"
                required
              />
              <button type="submit">Abrir versión</button>
            </div>
          </form>
        </>
      )}
      {route.kind === 'release' && (
        <p>
          El índice viene del enlace. Aún no se ha consultado en cadena si la versión existe ni cuál
          es su estado.
        </p>
      )}
      {route.kind === 'admin' && (
        <p>
          La conexión de wallet y las operaciones de registro, confirmación y revocación aún no
          están disponibles.
        </p>
      )}
      <div className="route-links">
        {route.kind === 'project' && (
          <a href={`${path}/admin${queryString}`}>Administración del proyecto</a>
        )}
        {domain && (
          <a href={`/resultado?${new URLSearchParams({ domain })}`}>Consultar informe DNS</a>
        )}
        {route.chainId === '8453' && referenceRegistry && (
          <a href={`https://basescan.org/address/${referenceRegistry}`}>Ver contrato en Basescan</a>
        )}
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="route-page layout" aria-labelledby="route-title">
      <h1 id="route-title">Página no encontrada</h1>
      <p>
        La dirección no coincide con una ruta de REBIS o el identificador del enlace no es válido.
      </p>
      <a href="/inicio">Volver a consultar un dominio</a>
    </section>
  );
}
