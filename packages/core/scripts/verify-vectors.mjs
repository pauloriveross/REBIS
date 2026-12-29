import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  canonicalizeJson,
  canonicalizeManifest,
  encodeProjectIdPreimage,
  manifestHash,
  normalizeDomain,
  parseDnsTxt,
  parseDnsTxtRecords,
  projectHtml,
  projectId,
  RebisError,
  sha384Sri,
} from '../src/index.js';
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

// 3. Canonicalización JCS (RFC 8785): los positivos deben reproducir exactamente
//    los vectores esperados (orden UTF-16 de claves, números y escapes); los
//    negativos (como un surrogate huérfano) deben fallar con el código indicado.
//    El caso `-0` -> `0` se prueba aparte en core.test.js porque JSON no
//    distingue `-0` de `0`.
for (const vector of vectors.jcs) {
  const label = `jcs ${JSON.stringify(vector.input)}`;

  if (vector.error) {
    expectCoreError(() => canonicalizeJson(vector.input), vector.error, label);
  } else {
    assertEqual(canonicalizeJson(vector.input), vector.expected, label);
  }
}

// 4. Hash canónico del manifiesto v2:
//    - Negativos: `manifestHash` debe rechazar con el código esperado.
//    - Positivos: se compara el JCS calculado con `expectedCanonical` (fixture
//      independiente), luego se hashea ese canonical con `cast keccak` como
//      fuente externa y se compara con `manifestHash` y con el vector. Se pasa
//      `0x` + hex UTF-8 porque `cast` recibe los argumentos como texto del
//      sistema y así se evitan problemas de codificación en Windows.
for (const vector of vectors.manifestHash) {
  const label = `manifestHash ${vector.manifest.domain} / ${vector.manifest.builtAt}`;

  if (vector.error) {
    expectCoreError(() => manifestHash(vector.manifest), vector.error, label);
    continue;
  }

  const canonical = canonicalizeJson(canonicalizeManifest(vector.manifest));
  assertEqual(canonical, vector.expectedCanonical, `canonical ${label}`);

  const canonicalHex = `0x${Buffer.from(canonical, 'utf8').toString('hex')}`;
  const casted = cast(['keccak', canonicalHex]);

  assertEqual(casted, vector.expected, `cast ${label}`);
  assertEqual(manifestHash(vector.manifest), vector.expected, `core ${label}`);
}

// 5. SRI SHA-384: cada vector se contrasta contra OpenSSL (`node:crypto.createHash`,
//    implementación independiente de `@noble/hashes`) y contra `sha384Sri`.
//    Incluye `""` y `"abc"` (NIST), un script inline con comillas y otro UTF-8.
for (const vector of vectors.sri) {
  const label = `sri ${JSON.stringify(vector.input)}`;
  const openssl = `sha384-${createHash('sha384').update(vector.input, 'utf8').digest('base64')}`;

  assertEqual(openssl, vector.expected, `openssl ${label}`);
  assertEqual(sha384Sri(vector.input), vector.expected, `core ${label}`);
}

// Implementación JCS de referencia, independiente de `canonicalizeJson` y del
// paquete `canonicalize`. Los vectores de proyección solo contienen strings,
// null y objetos planos; alcanza con ordenar claves por UTF-16 (sort nativo)
// y serializar con JSON.stringify. Se usa para comprobar que `expectedCanonical`
// y `hash` guardados en el vector son coherentes entre sí y con el fixture.
function referenceJcs(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(referenceJcs).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${referenceJcs(value[key])}`).join(',')}}`;
}

function sha384Node(text) {
  return `sha384-${createHash('sha384').update(text, 'utf8').digest('base64')}`;
}

// 6. Proyección HTML: por cada vector se lee el fixture de `fixtures/`, se
//    ejecuta `projectHtml` y se contrastan `projection`, `inlineScripts` y
//    `htmlProjection`. Antes, el propio script recalcula de forma independiente
//    el JCS de `expected`, el SHA-384 del canonical (Node crypto) y el SHA-384
//    de cada `inlineSource`, para validar que el vector no copia la salida de
//    core ni quedó desactualizado respecto del fixture.
for (const vector of vectors.htmlProjection) {
  const label = `htmlProjection ${vector.fixture}`;

  const referenceCanonical = referenceJcs(vector.expected);
  assertEqual(referenceCanonical, vector.expectedCanonical, `reference canonical ${label}`);
  assertEqual(sha384Node(referenceCanonical), vector.hash, `node hash ${label}`);

  const expectedInline = [
    ...new Set((vector.inlineSources ?? []).map((source) => sha384Node(source))),
  ].sort();
  assertEqual(
    JSON.stringify(expectedInline),
    JSON.stringify(vector.inlineScripts),
    `inline ${label}`,
  );

  // Se lee el fixture como Buffer crudo (sin `'utf8'`) para ejercitar también
  // el sniffing de charset y la decodificación estricta de `projectHtml`.
  const fixtureHtml = readFileSync(new URL(`../../../fixtures/${vector.fixture}`, import.meta.url));
  const result = projectHtml(fixtureHtml, {
    domain: vector.domain,
    allowedExternalOrigins: vector.allowedExternalOrigins ?? [],
    localAllowedExternalOrigins: vector.localAllowedExternalOrigins ?? [],
    allowedElements: vector.allowedElements ?? [],
  });

  assertEqual(referenceJcs(result.projection), referenceCanonical, `projection ${label}`);
  assertEqual(
    JSON.stringify(result.inlineScripts),
    JSON.stringify(vector.inlineScripts),
    `core inline ${label}`,
  );
  assertEqual(result.htmlProjection, vector.hash, `core hash ${label}`);
}

// 7. Registro TXT `_webintegrity`: vectores de gramática y de conjunto de RRs.
//    Cada vector con `records` ejercita `parseDnsTxtRecords` (múltiples RRs,
//    CNAME y ausencia); el resto ejercita `parseDnsTxt` (un RR, que puede venir
//    como string o como arreglo de character-strings DNS). Los positivos se
//    comparan por JCS/JSON para que el orden de claves no afecte y se exige
//    que el objeto devuelto sea idéntico al `expected` del vector.
for (const vector of vectors.dnsTxt) {
  const label = `dnsTxt ${JSON.stringify(vector.input ?? vector.records)}`;
  const usesRecords = Object.prototype.hasOwnProperty.call(vector, 'records');

  if (vector.error) {
    expectCoreError(
      () =>
        usesRecords
          ? parseDnsTxtRecords(vector.records, { cname: vector.cname === true })
          : parseDnsTxt(vector.input),
      vector.error,
      label,
    );
    continue;
  }

  const actual = usesRecords
    ? parseDnsTxtRecords(vector.records, { cname: false })
    : parseDnsTxt(vector.input);
  assertEqual(referenceJcs(actual), referenceJcs(vector.expected), `canonical ${label}`);
  assertEqual(actual.v, 1, `v ${label}`);
  assertEqual(actual.registry, actual.registry.toLowerCase(), `registry lowercase ${label}`);
  assertEqual(actual.project, actual.project.toLowerCase(), `project lowercase ${label}`);
}

console.log(`vectors ok (${checks} checks)`);
