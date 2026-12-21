import React, { useLayoutEffect, useRef } from "react";

const states = [
  {
    key: "ok",
    title: "Todo en orden",
    text: "El sitio coincide con la versión anclada.",
  },
  {
    key: "warn",
    title: "Con avisos",
    text: "Hay elementos permitidos por la configuración.",
  },
  {
    key: "transit",
    title: "En transición",
    text: "Ventana corta entre una versión nueva y su confirmación.",
  },
  {
    key: "unknown",
    title: "Sin comprobar",
    text: "No se pudo realizar la lectura o el registro no respondió.",
  },
  {
    key: "bad",
    title: "Manipulación",
    text: "Hay evidencia de que el sitio fue alterado.",
  },
];

export default function Verificacion() {
  const statesRef = useRef(null);

  useLayoutEffect(() => {
    const list = statesRef.current;
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      list.dataset.reveal = "visible";
      observer.disconnect();
    });

    list.dataset.reveal = "pending";
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="vd-slide">
      <div className="frame vd-layout">
        <h2 className="vd-statement">
          No evita que alguien intente manipular tu sitio.{" "}
          <em>Hace que se note en minutos</em> y que puedas{" "}
          <em>revocarlo de inmediato.</em>
        </h2>

        <div className="vd-panel">
          <p className="vd-label">Qué te dice cada verificación</p>

          <ul className="vd-states" ref={statesRef}>
            {states.map((s, index) => (
              <li
                key={s.key}
                className={`vd-state vd-state--${s.key}`}
                style={{ "--vd-dot-delay": `${index * 60}ms` }}
              >
                <span className="vd-dot" aria-hidden="true" />
                <strong className="vd-state-title">{s.title}</strong>
                <p className="vd-state-text">{s.text}</p>
              </li>
            ))}
          </ul>

          <p className="vd-note">
            Puedes revocar en cualquier momento desde tu panel de control.
          </p>
        </div>
      </div>
    </section>
  );
}
