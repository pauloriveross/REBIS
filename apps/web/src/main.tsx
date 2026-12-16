import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { checkDns, normalizeDomain, type DnsReport } from './dns';
import './styles.css';

const checks = [
  ['Registro DNS', 'Vincula el dominio con un proyecto.'],
  ['Versión en cadena', 'Identifica la última versión registrada.'],
  ['Manifiesto', 'Compara su huella con la registrada.'],
  ['Archivos', 'Coteja cada archivo con el manifiesto.'],
  ['HTML', 'Revisa scripts y referencias de la página.'],
] as const;

const dnsMessages: Record<string, string> = {
  DNS_MATCH: 'Cloudflare y Google encontraron el mismo registro.',
  NO_TXT: 'Ninguno de los dos resolutores encontró el registro TXT de REBIS.',
  INVALID_TXT: 'Los resolutores devolvieron un registro inválido, ambiguo o delegado.',
  DNS_INCONSISTENT:
    'Los resolutores no dieron resultados equivalentes. Vuelve a consultar más tarde.',
  DNS_UNAVAILABLE: 'No se pudo completar la consulta a los resolutores. Inténtalo de nuevo.',
};

const statusLabels = { OK: 'Coincide', FAIL: 'Sin registro válido', ERROR: 'No concluyente' };
const reportDomain = new URLSearchParams(location.search).get('domain');
const isReport = location.pathname === '/report';

function Brand() {
  return (
    <a className="brand" href="/" aria-label="REBIS, inicio">
      <svg width="32" height="36" viewBox="0 0 32 36" fill="none" aria-hidden="true">
        <path d="M16 1 30 9v17l-14 9L2 26V9L16 1Z" stroke="currentColor" strokeWidth="2" />
        <path d="M2 9 30 26M30 9 2 26M16 1v34" stroke="currentColor" strokeWidth="2" />
        <circle cx="16" cy="17.5" r="4" fill="currentColor" />
      </svg>
      REBIS
    </a>
  );
}

function Comparison() {
  return (
    <figure className="comparison">
      <figcaption>Ejemplo ilustrativo</figcaption>
      <div className="comparison-art">
        <div className="imprint">
          <span>Publicado</span>
          <strong>Versión anclada</strong>
          <Fingerprint />
          <code>0x7f2a…c91e</code>
        </div>
        <div className="imprint">
          <span>Servido</span>
          <strong>Sitio en línea</strong>
          <Fingerprint />
          <code>0x7f2a…c91e</code>
        </div>
      </div>
      <p>
        <Icon name="check" /> La misma huella en ambos lados
      </p>
    </figure>
  );
}

function Fingerprint() {
  return (
    <svg className="fingerprint" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="46" stroke="currentColor" strokeDasharray="1 4" />
      <path
        d="M22 43a26 26 0 0 1 51-4M20 53v-4m56-1c0 10-2 20-6 29M27 64c3-6 4-12 4-18a17 17 0 0 1 34 0c0 10-2 20-7 31M35 74c5-8 7-17 7-27a6 6 0 0 1 12 0c0 11-2 20-7 29"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M0 48h9m78 0h9M48 0v9m0 78v9" stroke="currentColor" />
    </svg>
  );
}

function Icon({ name }: { name: 'arrow' | 'check' }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d={name === 'arrow' ? 'M3.5 10h12m-5-5 5 5-5 5' : 'm4.5 10 3.5 3.5 7.5-7.5'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function downloadReport(report: DnsReport) {
  const blob = new Blob([JSON.stringify({ scope: 'dns', ...report }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rebis-dns-${report.domain}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function App() {
  const [input, setInput] = useState(isReport ? (reportDomain ?? '') : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<DnsReport>();
  const checksRef = useRef<HTMLOListElement>(null);

  async function run(value: string) {
    setReport(undefined);
    setError('');
    let domain: string;
    try {
      domain = normalizeDomain(value);
    } catch {
      setError('Escribe un dominio público, por ejemplo, ejemplo.com.');
      return;
    }
    setInput(domain);
    setBusy(true);
    try {
      setReport(await checkDns(domain));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (isReport && reportDomain) void run(reportDomain);
  }, []);

  useEffect(() => {
    const list = checksRef.current;
    if (!list || !('IntersectionObserver' in window)) return;
    if (list.getBoundingClientRect().top < window.innerHeight) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      list.classList.add('checks--revealed');
      observer.disconnect();
    });

    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (isReport) {
      try {
        const domain = normalizeDomain(input);
        history.replaceState(null, '', `/report?${new URLSearchParams({ domain })}`);
      } catch {
        // The form displays the validation error in run().
      }
    }
    void run(input);
  }

  return (
    <>
      <header className="site-header">
        <div className="header layout">
          <Brand />
          <nav aria-label="Navegación principal">
            <a href="/">Consultar</a>
            <a href="#como-funciona">Cómo funciona</a>
          </nav>
          <span className="header-note">Registro de integridad web</span>
        </div>
      </header>
      <main>
        <section className="hero" aria-labelledby="title">
          <div className="hero-inner layout">
            <div className="hero-copy">
              <h1 id="title">{isReport ? 'Informe de dominio.' : 'La web deja huella.'}</h1>
              <p>
                Una versión publicada tiene una huella. REBIS la registra para poder cotejarla con
                el sitio que ves. Empieza por consultar su registro DNS.
              </p>
              <form onSubmit={submit} noValidate>
                <label htmlFor="domain">Dominio del sitio</label>
                <div className="input-row">
                  <input
                    id="domain"
                    name="domain"
                    type="text"
                    inputMode="url"
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="ejemplo.com"
                    value={input}
                    disabled={busy}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'domain-error' : 'domain-hint'}
                    onChange={(event) => {
                      setInput(event.target.value);
                      setError('');
                    }}
                  />
                  <button type="submit" disabled={busy}>
                    {busy ? 'Consultando…' : 'Consultar DNS'}
                    <Icon name="arrow" />
                  </button>
                </div>
                <p className="form-note" id="domain-hint">
                  Consulta pública con dos resolutores. No requiere wallet.
                </p>
                {error && (
                  <p className="error" id="domain-error" role="alert">
                    {error}
                  </p>
                )}
                <div role="status">
                  {report && (
                    <a className="result-link" href="#resultado">
                      Ver resultado DNS
                    </a>
                  )}
                </div>
              </form>
            </div>
            <Comparison />
          </div>
        </section>
        {busy && (
          <section className="result result--loading layout" aria-label="Consulta DNS en curso">
            <p role="status">Consultando a Cloudflare y Google…</p>
            <div className="result-placeholder" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </section>
        )}
        {report && (
          <section
            className="result layout"
            id="resultado"
            tabIndex={-1}
            aria-labelledby="result-title"
          >
            <div>
              <span className="check-state" data-status={report.status}>
                {statusLabels[report.status]}
              </span>
              <h2 id="result-title">
                Resultado DNS: <code>{report.domain}</code>
              </h2>
              <p>{dnsMessages[report.code]}</p>
              <p>
                Este informe cubre el registro DNS del dominio. La integridad del sitio no se ha
                comprobado.
              </p>
              {report.record && (
                <dl>
                  <dt>Red</dt>
                  <dd>{report.record.chainId}</dd>
                  <dt>Contrato</dt>
                  <dd>
                    <code>{report.record.registry}</code>
                  </dd>
                  <dt>Proyecto</dt>
                  <dd>
                    <code>{report.record.projectId}</code>
                  </dd>
                </dl>
              )}
            </div>
            <div className="result-actions">
              <button type="button" onClick={() => downloadReport(report)}>
                Descargar JSON
              </button>
              {!isReport && (
                <a href={`/report?${new URLSearchParams({ domain: report.domain })}`}>
                  Abrir enlace compartible
                </a>
              )}
            </div>
          </section>
        )}
        <section className="ledger layout" id="como-funciona" aria-labelledby="checks-title">
          <div className="ledger-heading">
            <h2 id="checks-title">Ruta de verificación</h2>
            <p>Del registro del dominio a los archivos que recibe tu navegador.</p>
          </div>
          <ol className="checks" role="list" ref={checksRef}>
            {checks.map(([title, description], index) => (
              <li key={title}>
                <span className="step" aria-hidden="true">
                  0{index + 1}
                </span>
                <div className="step-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <span
                  className="check-state"
                  data-status={index === 0 ? report?.status : undefined}
                >
                  {index === 0 && report
                    ? statusLabels[report.status]
                    : index === 0 && busy
                      ? 'Consultando…'
                      : 'No realizado'}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="layout">
        <span>REBIS</span>
        <span>Lectura pública del registro de integridad</span>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
