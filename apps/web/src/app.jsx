import React from 'react';
import { Footer } from './components/footer';
import { Hero } from './components/hero';
import { Navbar } from './components/navbar';
import { NotFound } from './components/not-found';
import { ProblemSection } from './components/problem-section';
import { homePath, matchRoute } from './js/routes.js';
import {ComoFunciona} from './components/como-funciona.jsx';
import Verificacion from './components/verificacion.jsx';
import EstadoProyecto from './components/estado-proyecto.jsx';
import Cierre from './components/cierre.jsx';

export function App() {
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
      <Navbar onHomeClick={goHome} />
      <main id="inicio" tabIndex={-1}>
        {isHome ? (
          <>
            <Hero />
            <ProblemSection />
            <ComoFunciona/>
            <Verificacion/>
            <EstadoProyecto/>
            <Cierre/>
          </>
        ) : (
          <NotFound />
        )}
      </main>
      <Footer onHomeClick={goHome} />
    </>
  );
}
