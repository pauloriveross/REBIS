import React from 'react';
import { homePath } from '../js/routes.js';

export function NotFound() {
  return (
    <div className="frame not-found">
      <h1>Página no encontrada</h1>
      <a className="button" href={homePath}>
        Volver al inicio
      </a>
    </div>
  );
}
