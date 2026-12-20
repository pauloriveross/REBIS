import React from 'react';
import { homePath } from '../js/routes.js';
import { sealImage } from '../js/site.js';

export function Brand({ onClick }) {
  return (
    <a className="brand" href={homePath} onClick={onClick} aria-label="REBIS, inicio">
      <img src={sealImage} width="36" height="36" alt="" />
      <span>REBIS</span>
    </a>
  );
}
