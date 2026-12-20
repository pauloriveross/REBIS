import React, { useEffect, useRef, useState } from 'react';

export function Medallion({ poster, onReady }) {
  const surface = useRef(null);
  const canvas = useRef(null);
  const [hasModel, setHasModel] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const element = canvas.current;
    let dispose;

    const showPoster = () => {
      setHasModel(false);
      onReady(true);
    };

    const timeout = setTimeout(() => {
      controller.abort();
      showPoster();
    }, 2000);

    element.addEventListener('webglcontextlost', showPoster);
    import('../js/medallion-renderer.js')
      .then(({ mountMedallion }) => mountMedallion(element, surface.current, signal))
      .then((cleanup) => {
        if (signal.aborted) {
          cleanup?.();
          return;
        }
        dispose = cleanup;
        setHasModel(true);
        onReady(true);
      })
      .catch(() => {
        if (!signal.aborted) showPoster();
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
      element.removeEventListener('webglcontextlost', showPoster);
      dispose?.();
    };
  }, [onReady]);

  return (
    <div className="hero-seal" ref={surface} data-model={hasModel} aria-hidden="true">
      <img
        className="hero-seal-poster"
        src={poster}
        width="700"
        height="700"
        alt=""
        fetchPriority="high"
      />
      <canvas className="hero-seal-canvas" ref={canvas} />
    </div>
  );
}
