import React from "react";

const REPO_URL = "https://github.com/pauloriveross/REBIS";
const REPO_LABEL = "https://github.com/pauloriveross/REBIS";

export default function Cierre() {
  return (
    <section className="cr-slide">
      <div className="frame">
        <h2 className="cr-title">Verifica lo que publicas.</h2>

        <p className="cr-text">
          El proyecto es público. Entra al repositorio y sigue cómo avanza.
        </p>

        <a
          className="button cr-button"
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver en GitHub
        </a>
      </div>
    </section>
  );
}