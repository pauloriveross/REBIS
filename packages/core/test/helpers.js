import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { RebisError } from '../src/index.js';

// Carga síncrona de los vectores de prueba compartidos con `verify-vectors.mjs`.
// Se usa `new URL(..., import.meta.url)` para resolver la ruta relativa al archivo
// sin depender del directorio de trabajo (`process.cwd()`) desde donde se ejecute Vitest.
export const vectors = JSON.parse(
  readFileSync(new URL('../test-vectors.json', import.meta.url), 'utf8'),
);

// Helper para verificar que una función lanza exactamente una instancia de `RebisError`
// con el `code` esperado (ej. 'INVALID_DOMAIN' o 'HTML_UNDECODABLE').
export function expectRebisError(fn, code) {
  let caught;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RebisError);
  expect(caught.code).toBe(code);
}
