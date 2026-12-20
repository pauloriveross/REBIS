import React, { useLayoutEffect, useRef } from 'react';

export function ProblemSection() {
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
