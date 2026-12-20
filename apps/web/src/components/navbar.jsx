import React from 'react';
import { homePath } from '../js/routes.js';
import { repositoryUrl } from '../js/site.js';
import { Brand } from './brand';

export function Navbar({ onHomeClick }) {
  return (
    <header className="site-header">
      <div className="frame masthead">
        <Brand onClick={onHomeClick} />
        <nav aria-label="Navegación principal">
          <a href={homePath} onClick={onHomeClick}>
            Inicio
          </a>
          <a className="button" href={repositoryUrl}>
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
