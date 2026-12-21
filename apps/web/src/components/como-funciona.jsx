import React, { useLayoutEffect, useRef } from "react";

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

const repeatDelay = 4000;

export function ComoFunciona() {
  const labelRef = useRef(null);
  const listRef = useRef(null);

  useLayoutEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const label = labelRef.current;
    const list = listRef.current;
    const lastCheck = list.querySelector("li:last-child .cp-num svg");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let listInView = false;
    let replayTimeout;

    function playSteps() {
      list.dataset.reveal = "pending";
      // Apply the reset before starting the next CSS transition.
      void getComputedStyle(lastCheck).opacity;
      list.dataset.reveal = "visible";
    }

    function syncPlayback() {
      clearTimeout(replayTimeout);

      if (listInView && !document.hidden && !reducedMotion.matches) {
        playSteps();
      } else {
        delete list.dataset.reveal;
      }
    }

    function handleStepEnd(event) {
      if (event.propertyName !== "opacity") return;

      if (list.dataset.reveal === "resetting") {
        list.dataset.reveal = "visible";
      } else if (list.dataset.reveal === "visible") {
        replayTimeout = window.setTimeout(() => {
          list.dataset.reveal = "resetting";
        }, repeatDelay);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (target === list && isIntersecting !== listInView) {
            listInView = isIntersecting;
            syncPlayback();
          } else if (target === label && isIntersecting) {
            label.dataset.reveal = "visible";
            observer.unobserve(label);
          }
        }
      },
      { threshold: 0.25 }
    );

    label.dataset.reveal = "pending";
    list.dataset.reveal = "pending";
    observer.observe(label);
    observer.observe(list);
    lastCheck.addEventListener("transitionend", handleStepEnd);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);

    return () => {
      observer.disconnect();
      clearTimeout(replayTimeout);
      lastCheck.removeEventListener("transitionend", handleStepEnd);
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, []);

  return (
    <section className="cp-slide">
      <div className="frame">
        <p className="cp-eyebrow" ref={labelRef}>
          Cómo funciona
        </p>

        <h2 className="cp-title">
          <em>Cuatro pasos,</em>
          <span>Ninguno te frena.</span>
        </h2>

        <p className="cp-sub">
          Si el registro falla, tu publicación sigue adelante igual.
        </p>

        <ol className="cp-steps" ref={listRef} role="list">
          {steps.map((step, i) => (
            <li key={step.title} style={{ "--cp-step-index": i }}>
              <div className="cp-num" aria-hidden="true">
                <span>{i + 1}</span>
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="m5 12 4 4L19 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="cp-step-title">{step.title}</h3>
              <p className="cp-sub cp-step-text">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
