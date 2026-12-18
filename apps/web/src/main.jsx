import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Medallion } from './medallion';
import { matchRoute } from './routes';
import './styles.css';

const repository = 'https://github.com/pauloriveross/REBIS';
const contract = `${repository}/blob/main/contracts/src/WebIntegrityRegistry.sol`;
const homePath = '/inicio';
const seal = '/art/sello-rebis.webp';

function Brand({ onClick }) {
  return (
    <a className="brand" href={homePath} onClick={onClick} aria-label="REBIS, inicio">
      <img src={seal} width="36" height="36" alt="" />
      <span>REBIS</span>
    </a>
  );
}

function Hero() {
  const [ready, setReady] = useState(false);

  return (
    <section className="frame hero" data-waiting={ready ? undefined : ''} aria-labelledby="titulo">
      <Medallion poster={seal} onReady={setReady} />
      <div className="hero-mark">
        <span className="hero-mark-echo" aria-hidden="true">
          REBIS
        </span>
        <h1 id="titulo">REBIS</h1>
      </div>
      <div className="hero-left">
        <p className="hero-line">
          <em>Lo que publicas</em> es lo que tu gente ve.
        </p>
        <p className="hero-caption">Registro de integridad web</p>
      </div>
      <div className="hero-right">
        <p>
          REBIS guarda una huella verificable de cada versión de un sitio para que cualquiera pueda
          comprobar si lo que recibe coincide con lo publicado.
        </p>
        <a className="button" href={contract}>
          Ver el registro
        </a>
      </div>
    </section>
  );
}

function App() {
  const isHome = matchRoute(location.pathname) === 'home';

  function goHome(event) {
    if (!isHome || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    history.replaceState(history.state, '', homePath);
    window.scrollTo({ top: 0 });
  }

  function skipToContent(event) {
    event.preventDefault();
    const content = document.getElementById('inicio');
    content.focus({ preventScroll: true });
    content.scrollIntoView();
  }

  return (
    <>
      <a className="skip-link" href={homePath} onClick={skipToContent}>
        Saltar al contenido
      </a>
      <header className="site-header">
        <div className="frame masthead">
          <Brand onClick={goHome} />
          <nav aria-label="Navegación principal">
            <a href={homePath} onClick={goHome}>
              Inicio
            </a>
            <a className="button" href={repository}>
              GitHub
            </a>
          </nav>
        </div>
      </header>
      <main id="inicio" tabIndex={-1}>
        {isHome ? (
          <Hero />
        ) : (
          <div className="frame not-found">
            <h1>Página no encontrada</h1>
            <a className="button" href={homePath}>
              Volver al inicio
            </a>
          </div>
        )}
      </main>
      <footer className="site-footer">
        <div className="frame footer">
          <Brand onClick={goHome} />
          <p>Registro público de integridad web</p>
        </div>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
