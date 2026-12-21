import React, { useLayoutEffect, useRef } from "react";

const ready = [
  { value: "50", text: "pruebas automáticas del contrato, sin una sola falla." },
  { value: "98,48 %", text: "del código del contrato cubierto por pruebas." },
  { value: "16.384", text: "llamadas aleatorias de prueba, todas sin errores." },
  { value: "0", text: "hallazgos en el análisis de seguridad automático." },
];

const upcoming = [
  {
    title: "Prueba pública en Base Sepolia",
    text: "La red de pruebas de Base, antes del lanzamiento real.",
  },
  {
    title: "Herramienta para publicar y verificar",
    text: "Un comando para anclar versiones y revisar el sitio.",
  },
  {
    title: "Protección dentro del navegador",
    text: "Cada visita comprueba que nadie haya alterado tu sitio.",
  },
  {
    title: "Plataforma web completa",
    text: "Consulta sitios, versiones e historial en un solo lugar.",
  },
];

export default function EstadoProyecto() {
  const labelRef = useRef(null);
  const cardsRef = useRef(null);
  const statsRef = useRef(null);

  useLayoutEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const label = labelRef.current;
    function reveal(entries, observer) {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;

        target.dataset.reveal = "visible";
        observer.unobserve(target);
      }
    }

    const observer = new IntersectionObserver(reveal);
    const cardInset = Math.min(96, window.innerHeight * 0.15);
    const cardObserver = new IntersectionObserver(reveal, {
      rootMargin: `0px 0px -${cardInset}px 0px`,
    });

    label.dataset.reveal = "pending";
    observer.observe(label);
    for (const card of cardsRef.current.children) {
      card.dataset.reveal = "pending";
      cardObserver.observe(card);
    }
    for (const value of statsRef.current.querySelectorAll(".ep-value")) {
      observer.observe(value);
    }
    return () => {
      observer.disconnect();
      cardObserver.disconnect();
    };
  }, []);

  return (
    <section className="ep-slide">
      <div className="frame">
        <p className="ep-eyebrow" ref={labelRef}>
          Estado de proyecto
        </p>

        <h2 className="ep-title">
          <em>En construcción,</em>
          <span>Con la base lista.</span>
        </h2>

        <div className="ep-cards" ref={cardsRef}>
          <article className="ep-card">
            <p className="ep-label">Listo</p>
            <ul className="ep-stats" ref={statsRef}>
              {ready.map((item) => (
                <li key={item.value}>
                  <strong className="ep-value">{item.value}</strong>
                  <p className="ep-stat-text">{item.text}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="ep-card ep-card--next">
            <p className="ep-label">En camino</p>
            <ul className="ep-next">
              {upcoming.map((item) => (
                <li key={item.title}>
                  <h3 className="ep-next-title">{item.title}</h3>
                  <p className="ep-next-text">{item.text}</p>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
