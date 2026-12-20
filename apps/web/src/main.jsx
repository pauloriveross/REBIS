import React, { useLayoutEffect, useRef, useState } from 'react';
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

function ProblemSection() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (
      !('IntersectionObserver' in window) ||
      document.documentElement.scrollHeight <= window.innerHeight
    ) {
      return;
    }

    section.classList.add('problem--pending');
    let hasScrolled = false;
    let endingVisible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        endingVisible = entry?.intersectionRatio >= 0.5;
        reveal();
      },
      { threshold: 0.5 },
    );

    function reveal() {
      if (!hasScrolled || !endingVisible) return;
      section.classList.remove('problem--pending');
      observer.disconnect();
    }

    function registerScroll() {
      hasScrolled = true;
      reveal();
    }

    observer.observe(section.querySelector('.problem-ending'));
    window.addEventListener('scroll', registerScroll, { passive: true, once: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', registerScroll);
    };
  }, []);

  return (
    <section className="problem" ref={sectionRef} aria-labelledby="el-problema">
      <div className="frame">
        <h2 className="problem-label" id="el-problema">
          El problema
        </h2>
        <div className="problem-layout">
          <p className="problem-headline">
            <em>El contrato</em>
            <span>estaba bien.</span>
            <em className="problem-ending">Cayó el sitio.</em>
          </p>
          <div>
            <p className="problem-copy">
              Un contrato puede estar auditado y seguir intacto aunque cambie el sitio desde el que
              firmas. Si alguien altera la interfaz, puede pedirte que firmes una transacción
              distinta de la que crees estar aprobando.
            </p>
            <p className="problem-cases-label" id="casos">
              Casos que motivan REBIS
            </p>
            <ul className="problem-cases" aria-labelledby="casos" role="list">
              <li>BadgerDAO</li>
              <li>Curve</li>
              <li>Ledger Connect Kit</li>
              <li>Polyfill.io</li>
            </ul>
          </div>
        </div>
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
          <>
            <Hero />
            <ProblemSection />
          </>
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
