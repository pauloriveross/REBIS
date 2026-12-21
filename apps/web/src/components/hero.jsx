import React, { useState } from 'react';
import { repositoryUrl, sealImage } from '../js/site.js';
import { Medallion } from './medallion';

const contractUrl = `${repositoryUrl}/blob/main/contracts/src/WebIntegrityRegistry.sol`;

export function Hero() {
  const [ready, setReady] = useState(false);
  const echoLayers = [1, 2, 3, 4, 5, 6, 7];

  return (
    <section className="frame hero" data-waiting={ready ? undefined : ''} aria-labelledby="titulo">
      <Medallion poster={sealImage} onReady={setReady} />
      <div className="hero-mark">
        {echoLayers.map((layer) => (
  <span key={layer} className="hero-mark-echo" style={{ '--layer': layer }} aria-hidden="true">
    REBIS
  </span>
))}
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
        <a className="button" href={contractUrl}>
          Ver el registro
        </a>
      </div>
    </section>
  );
}
