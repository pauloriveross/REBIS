import React, { useEffect, useRef, useState } from "react";

const steps = [
  {
    title: "Publicar",
    text: "Cada versión de tu sitio recibe una huella única, como una firma digital.",
  },
  {
    title: "Anclar",
    text: "Esa huella se registra en la blockchain de Base. Nadie puede modificarla.",
  },
  {
    title: "Verificar",
    text: "Comparamos tu sitio en vivo con la huella registrada de esa versión.",
  },
  {
    title: "Vigilar",
    text: "La revisión se repite cada pocos minutos y avisa si algo cambia.",
  },
];

export function ComoFunciona() {
  const listRef = useRef(null);
  const [visible, setVisible] = useState(false);

  // Dispara la animación de los pasos una sola vez, al entrar en pantalla
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="cp-slide">
      <div className="frame">
        <p className="cp-eyebrow">Cómo funciona</p>

        <h2 className="cp-title">
          <em>Cuatro pasos,</em>
          <span>Ninguno te frena.</span>
        </h2>

        <p className="cp-sub">
          Si el registro falla, tu publicación sigue adelante igual.
        </p>

        <ol
          className="cp-steps"
          ref={listRef}
          data-reveal={visible ? "visible" : "pending"}
        >
          {steps.map((step, i) => (
            <li key={step.title}>
              <div className={`cp-num${i === 0 ? " active" : ""}`}>{i + 1}</div>
              <h3 className="cp-step-title">{step.title}</h3>
              <p className="cp-sub cp-step-text">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}