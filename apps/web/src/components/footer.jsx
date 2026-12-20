import React from 'react';
import { Brand } from './brand';

export function Footer({ onHomeClick }) {
  return (
    <footer className="site-footer">
      <div className="frame footer">
        <Brand onClick={onHomeClick} />
        <p>Registro público de integridad web</p>
      </div>
    </footer>
  );
}
