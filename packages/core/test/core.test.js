import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { encodeProjectIdPreimage, normalizeDomain, projectId, RebisError } from '../src/index.js';

// Carga síncrona de los vectores de prueba compartidos con `verify-vectors.mjs`.
// Se usa `new URL(..., import.meta.url)` para resolver la ruta relativa al archivo actual
// sin depender del directorio de trabajo (`process.cwd()`) desde donde se ejecute Vitest.
const vectors = JSON.parse(readFileSync(new URL('../test-vectors.json', import.meta.url), 'utf8'));

// Helper para verificar que una función lanza exactamente una instancia de `RebisError`
// con el `code` esperado (ej. 'INVALID_DOMAIN' o 'INVALID_ADDRESS').
function expectRebisError(fn, code) {
  let caught;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RebisError);
  expect(caught.code).toBe(code);
}

describe('normalizeDomain', () => {
  // Recorre todos los casos definidos en `test-vectors.json` bajo `domain`:
  // - Si el vector tiene `.error`, comprueba que falle con `RebisError` y ese código.
  // - Si tiene `.expected`, comprueba que devuelva el dominio ASCII canónico exacto.
  for (const vector of vectors.domain) {
    if (vector.error) {
      it(`rejects ${JSON.stringify(vector.input)}`, () => {
        expectRebisError(() => normalizeDomain(vector.input), vector.error);
      });
    } else {
      it(`normalizes ${JSON.stringify(vector.input)}`, () => {
        expect(normalizeDomain(vector.input)).toBe(vector.expected);
      });
    }
  }

  // Límite superior válido de una etiqueta DNS según RFC 1035 / UTS #46 (63 octetos).
  it('accepts a 63-byte label', () => {
    const domain = `${'a'.repeat(63)}.cl`;
    expect(normalizeDomain(domain)).toBe(domain);
  });

  // Cualquier etiqueta de 64 octetos o más debe rechazarse antes de tocar el contrato o DNS.
  it('rejects a 64-byte label', () => {
    expectRebisError(() => normalizeDomain(`${'a'.repeat(64)}.cl`), 'INVALID_DOMAIN');
  });

  // Límite superior válido para la longitud total del nombre de dominio (253 octetos):
  // 3 etiquetas de 63 + 1 etiqueta de 61 + 3 puntos separadores = 253 bytes exactos.
  it('accepts a domain of exactly 253 bytes', () => {
    const domain = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
    expect(domain.length).toBe(253);
    expect(normalizeDomain(domain)).toBe(domain);
  });

  // Cualquier dominio que supere los 253 octetos totales debe fallar con `INVALID_DOMAIN`.
  it('rejects a domain longer than 253 bytes', () => {
    const domain = `${['a', 'b', 'c', 'd'].map((char) => char.repeat(63)).join('.')}.cl`;
    expect(domain.length).toBeGreaterThan(253);
    expectRebisError(() => normalizeDomain(domain), 'INVALID_DOMAIN');
  });

  // Guardia de tipo frente a entradas nulas o no-string.
  it('rejects non-string input', () => {
    expectRebisError(() => normalizeDomain(null), 'INVALID_DOMAIN');
  });
});

describe('projectId', () => {
  // Recorre todos los vectores de `projectId`:
  // - Casos negativos (`vector.error`): direcciones malformadas o con checksum EIP-55 corrupto.
  // - Casos positivos (`vector.expected`): derivaciones contrastadas contra Foundry (`cast`).
  for (const vector of vectors.projectId) {
    const label = `${JSON.stringify(vector.domain)} / ${vector.admin}`;

    if (vector.error) {
      it(`rejects ${label}`, () => {
        expectRebisError(() => projectId(vector.domain, vector.admin), vector.error);
      });
    } else {
      it(`derives ${label}`, () => {
        expect(projectId(vector.domain, vector.admin)).toBe(vector.expected);
      });
    }
  }

  // Verifica la estructura interna de 32 bytes generada por `encodeProjectIdPreimage`
  // para asegurar que coincida con `abi.encode(string, address)` de Solidity:
  // - 96 bytes de cabecera (offset + address + string length) + 32 bytes de payload = 128 bytes.
  // - Byte 31 = 0x40 (offset de inicio del string dinámico).
  // - Bytes 44..63 = los 20 bytes de la dirección alineados a la derecha.
  // - Byte 95 = 12 (longitud en bytes de `"tudominio.cl"`).
  it('encodes ABI preimage with 32-byte word alignment', () => {
    const preimage = encodeProjectIdPreimage(
      'tudominio.cl',
      '0x1111111111111111111111111111111111111111',
    );
    expect(preimage).toBeInstanceOf(Uint8Array);
    expect(preimage.length).toBe(128);
    expect(preimage[31]).toBe(0x40);
    expect(preimage.slice(44, 64)).toEqual(new Uint8Array(20).fill(0x11));
    expect(preimage[95]).toBe(12);
  });
});