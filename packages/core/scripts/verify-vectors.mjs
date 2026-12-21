import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { encodeProjectIdPreimage, normalizeDomain, projectId, RebisError } from '../src/index.js';

// Carga síncrona de los vectores de prueba desde `test-vectors.json` usando ruta relativa al script.
const vectors = JSON.parse(readFileSync(new URL('../test-vectors.json', import.meta.url), 'utf8'));

// Contador global de aserciones ejecutadas para reportar al final de la corrida.
let checks = 0;

// Verifica igualdad estricta (`===`) entre el valor calculado y el esperado en el vector.
function assertEqual(actual, expected, label) {
  checks += 1;
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

// Verifica que la ejecución falle lanzando exactamente una instancia de `RebisError`
// con el `code` esperado (ej. 'INVALID_DOMAIN' o 'INVALID_ADDRESS').
function expectCoreError(fn, code, label) {
  checks += 1;
  try {
    fn();
  } catch (error) {
    if (!(error instanceof RebisError)) throw error;
    if (error.code !== code) {
      throw new Error(`${label}: expected ${code}, got ${error.code}`);
    }
    return;
  }
  throw new Error(`${label}: expected ${code}, but no error was thrown`);
}

// Invoca el binario `cast` de Foundry sin shell intermedia (`execFileSync` con array de argumentos)
// para evitar problemas de escapado de caracteres entre Windows PowerShell y bash.
function cast(args) {
  try {
    return execFileSync('cast', args, { encoding: 'utf8' }).trim();
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new Error('Foundry `cast` binary not found in PATH. Install Foundry or update PATH.');
    }
    throw error;
  }
}

// Calcula tanto la preimagen ABI (`abi-encode`) como el hash final (`keccak`) usando Foundry
// como fuente de verdad externa independiente de la implementación en JavaScript.
function projectIdWithCast(domain, admin) {
  const normalized = normalizeDomain(domain);
  const encoded = cast(['abi-encode', 'f(string,address)', normalized, admin]);
  const hash = cast(['keccak', encoded]);
  return { encoded, hash };
}

// 1. Verificación de vectores de normalización de dominios (válidos e inválidos).
for (const vector of vectors.domain) {
  if (vector.error) {
    expectCoreError(
      () => normalizeDomain(vector.input),
      vector.error,
      `domain ${JSON.stringify(vector.input)}`,
    );
  } else {
    assertEqual(
      normalizeDomain(vector.input),
      vector.expected,
      `domain ${JSON.stringify(vector.input)}`,
    );
  }
}

// 2. Verificación cruzada de `projectId`:
//    - Si el vector espera error (`vector.error`), comprueba que `projectId` lo rechace.
//    - Si es válido, contrasta byte a byte la preimagen ABI (`encodeProjectIdPreimage` vs `cast abi-encode`)
//      y el resultado final (`projectId` vs `cast keccak` vs `vector.expected`).
for (const vector of vectors.projectId) {
  const label = `projectId ${JSON.stringify(vector.domain)} / ${vector.admin}`;

  if (vector.error) {
    expectCoreError(() => projectId(vector.domain, vector.admin), vector.error, label);
    continue;
  }

  const { encoded, hash } = projectIdWithCast(vector.domain, vector.admin);
  const corePreimageHex = `0x${Buffer.from(encodeProjectIdPreimage(vector.domain, vector.admin)).toString('hex')}`;

  assertEqual(corePreimageHex, encoded, `abi-encode ${label}`);
  assertEqual(hash, vector.expected, `cast ${label}`);
  assertEqual(projectId(vector.domain, vector.admin), vector.expected, `core ${label}`);
}

console.log(`vectors ok (${checks} checks)`);