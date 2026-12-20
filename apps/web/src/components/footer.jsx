import React, { useLayoutEffect, useRef } from 'react';
import { repositoryUrl } from '../js/site.js';
import { Brand } from './brand';

const subscribeUrl = import.meta.env.VITE_NEWSLETTER_URL;

export function Footer({ onHomeClick }) {
  const revealRef = useRef(null);

  useLayoutEffect(() => {
    const element = revealRef.current;
    if (!element) return;
    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.scrollHeight <= window.innerHeight
    ) {
      return;
    }

    element.dataset.reveal = 'pending';
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        element.dataset.reveal = 'visible';
        observer.disconnect();
      },
      { threshold: 0.6 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="site-footer">
      <div className="frame">
        <section className="newsletter" aria-labelledby="newsletter-title">
          <div ref={revealRef}>
            <h2 id="newsletter-title">Novedades de REBIS.</h2>
            <p>Avances del proyecto y nuevas herramientas para verificar lo que publicas.</p>
          </div>
          <form className="newsletter-form" action={subscribeUrl} method="post">
            <label htmlFor="newsletter-email">Correo electrónico</label>
            <div className="newsletter-controls">
              <input
                id="newsletter-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                aria-describedby="newsletter-note"
                required
                disabled={!subscribeUrl}
              />
              <button className="button" type="submit" disabled={!subscribeUrl}>
                Suscribirme
              </button>
            </div>
            <p id="newsletter-note">
              {subscribeUrl ? (
                'Usaremos tu correo para enviarte novedades de REBIS.'
              ) : (
                <>
                  La suscripción por correo aún no está abierta.{' '}
                  <a href={repositoryUrl}>Sigue el proyecto en GitHub</a>.
                </>
              )}
            </p>
          </form>
        </section>
        <div className="footer">
          <Brand onClick={onHomeClick} />
          <p>Registro público de integridad web</p>
        </div>
      </div>
    </footer>
  );
}
