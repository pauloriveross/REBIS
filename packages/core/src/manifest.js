import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, utf8Bytes } from './bytes.js';
import { normalizeDomain } from './domain.js';
import { RebisError } from './errors.js';
import { canonicalizeJson } from './jcs.js';
import { isValidSri } from './sri.js';

// Campos exactos del manifiesto v2 (spec/manifest-v2.md §1 y JSON Schema).
const MANIFEST_FIELDS = [
  'allowedExternalOrigins',
  'assets',
  'builtAt',
  'chainId',
  'domain',
  'htmlProjection',
  'inlineScripts',
  'registry',
  'schema',
  'version',
];

const MANIFEST_FIELD_SET = new Set(MANIFEST_FIELDS);

// Redes soportadas por el manifiesto v2: Base y Base Sepolia.
const MANIFEST_CHAIN_IDS = new Set([8453, 84532]);

// Reglas sintácticas de los campos del manifiesto, alineadas con el JSON Schema.
// Registry: dirección de 20 bytes estrictamente en minúsculas. A diferencia de
// normalizeAddress(admin), que acepta EIP-55 mixto para derivar bytes, aquí el
// string exacto forma parte del JSON canonicalizado y por eso no se normaliza
// en silencio: el CLI debe emitirlo con `.toLowerCase()`.
const REGISTRY_RE = /^0x[0-9a-f]{40}$/;
const BUILT_AT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

// Valida un origen externo permitido (`https://host[:port]`):
// - `new URL` rechaza puertos fuera de rango (mayores a 65535);
// - `url.origin === origin` exige la forma canónica: sin ruta, query, fragmento,
//   credenciales, puerto por defecto explícito, mayúsculas ni IDN sin punycode;
// - se descarta el puerto 0;
// - el hostname pasa por `normalizeDomain` para bloquear etiquetas inválidas
//   (guiones al borde, puntos consecutivos, etc.).
function isValidExternalOrigin(origin) {
  if (typeof origin !== 'string') return false;

  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }

  if (url.protocol !== 'https:' || url.origin !== origin) return false;
  if (url.port === '0') return false;

  try {
    return normalizeDomain(url.hostname) === url.hostname;
  } catch {
    return false;
  }
}

// Objeto JSON simple: descarta null, arreglos y primitivos. No se exige un
// prototipo concreto para aceptar objetos creados en otro realm.
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Valida una ruta de `assets` según spec/manifest-v2.md §4:
// - pathname absoluto, sin query, fragmento, backslash ni `//` en ninguna
//   posición (evita URLs protocol-relative y ambigüedad al colapsar slashes);
// - solo ASCII imprimible, con caracteres no ASCII como `%XX` y hex en mayúsculas;
// - sin segmentos `.` ni `..` (tampoco en su forma percent-encoded que resuelve
//   el parser de URLs, como `%2e%2e`).
function isValidAssetPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path[0] !== '/') return false;
  if (path.includes('//') || /[?#\\]/.test(path)) return false;
  if (/[^\x21-\x7e]/.test(path)) return false;
  if (/%(?![0-9A-F]{2})/.test(path)) return false;

  return !path.split('/').some((segment) => {
    const lower = segment.toLowerCase();
    return (
      lower === '.' || lower === '..' || lower === '.%2e' || lower === '%2e.' || lower === '%2e%2e'
    );
  });
}

// Valida `builtAt`: formato `YYYY-MM-DDTHH:mm:ssZ` y fecha/hora real.
// Compara contra `toISOString()` porque `Date.parse` normaliza fechas
// imposibles (por ejemplo, 2026-02-30 se convierte en marzo).
function isValidBuiltAt(value) {
  if (typeof value !== 'string' || !BUILT_AT_RE.test(value)) return false;
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return false;
  return new Date(timestamp).toISOString() === `${value.slice(0, -1)}.000Z`;
}

// Deduplica y ordena strings con el orden por defecto de JavaScript
// (unidades UTF-16), el mismo que usa JCS para las claves de objetos.
function sortedUniqueStrings(values) {
  return [...new Set(values)].sort();
}

// Valida un manifiesto v2 y devuelve una copia normalizada lista para JCS.
// No muta la entrada. Cualquier campo inválido, faltante o sobrante lanza
// `RebisError('INVALID_MANIFEST', ...)`.
export function canonicalizeManifest(manifest) {
  if (!isPlainObject(manifest)) {
    throw new RebisError('INVALID_MANIFEST', 'manifest must be a JSON object');
  }

  // 1. Campos exactos: sin faltantes ni adicionales (additionalProperties: false).
  const keys = Object.keys(manifest);
  const missingKeys = MANIFEST_FIELDS.filter(
    (key) => !Object.prototype.hasOwnProperty.call(manifest, key),
  );
  const unknownKeys = keys.filter((key) => !MANIFEST_FIELD_SET.has(key));
  if (missingKeys.length > 0 || unknownKeys.length > 0) {
    const details = [];
    if (missingKeys.length > 0) details.push(`missing: ${missingKeys.join(', ')}`);
    if (unknownKeys.length > 0) details.push(`unknown: ${unknownKeys.join(', ')}`);
    throw new RebisError('INVALID_MANIFEST', `invalid manifest fields (${details.join('; ')})`);
  }

  // 2. Versión del esquema y red.
  if (manifest.schema !== 2) {
    throw new RebisError('INVALID_MANIFEST', 'schema must be 2');
  }
  if (!Number.isInteger(manifest.chainId) || !MANIFEST_CHAIN_IDS.has(manifest.chainId)) {
    throw new RebisError('INVALID_MANIFEST', 'chainId must be 8453 or 84532');
  }

  // 3. Registry: dirección de 20 bytes en minúsculas.
  if (typeof manifest.registry !== 'string' || !REGISTRY_RE.test(manifest.registry)) {
    throw new RebisError('INVALID_MANIFEST', 'registry must be a lowercase 0x address');
  }

  // 4. Dominio: debe ser el resultado exacto de normalizeDomain.
  let normalizedDomain;
  try {
    normalizedDomain = normalizeDomain(manifest.domain);
  } catch {
    throw new RebisError('INVALID_MANIFEST', 'domain is not a valid domain');
  }
  if (manifest.domain !== normalizedDomain) {
    throw new RebisError('INVALID_MANIFEST', 'domain must already be normalized');
  }

  // 5. Version informativa: hasta 64 bytes UTF-8 (como el contrato).
  if (typeof manifest.version !== 'string' || utf8Bytes(manifest.version).length > 64) {
    throw new RebisError('INVALID_MANIFEST', 'version must be a string of at most 64 UTF-8 bytes');
  }

  // 6. Timestamp de build con formato y calendario válidos.
  if (!isValidBuiltAt(manifest.builtAt)) {
    throw new RebisError('INVALID_MANIFEST', 'builtAt must be a valid UTC timestamp without ms');
  }

  // 7. Assets: rutas válidas y cada valor un SRI SHA-384 válido.
  if (!isPlainObject(manifest.assets)) {
    throw new RebisError('INVALID_MANIFEST', 'assets must be an object');
  }
  for (const [path, sri] of Object.entries(manifest.assets)) {
    if (!isValidAssetPath(path)) {
      throw new RebisError('INVALID_MANIFEST', `invalid asset path: ${JSON.stringify(path)}`);
    }
    if (!isValidSri(sri)) {
      throw new RebisError('INVALID_MANIFEST', `invalid asset SRI for ${JSON.stringify(path)}`);
    }
  }

  // 8. Proyección HTML: un SRI SHA-384 válido.
  if (!isValidSri(manifest.htmlProjection)) {
    throw new RebisError('INVALID_MANIFEST', 'htmlProjection must be a valid SHA-384 SRI');
  }

  // 9. Scripts inline: arreglo de SRI SHA-384 válidos.
  if (!Array.isArray(manifest.inlineScripts) || !manifest.inlineScripts.every(isValidSri)) {
    throw new RebisError('INVALID_MANIFEST', 'inlineScripts must be an array of SHA-384 SRI');
  }

  // 10. Orígenes externos permitidos: `https://host[:port]` en forma canónica.
  if (
    !Array.isArray(manifest.allowedExternalOrigins) ||
    !manifest.allowedExternalOrigins.every(isValidExternalOrigin)
  ) {
    throw new RebisError(
      'INVALID_MANIFEST',
      'allowedExternalOrigins must be an array of https origins',
    );
  }

  // 11. Copia normalizada: arreglos ordenados y sin duplicados; el resto se
  // conserva tal cual. JCS se encarga de ordenar las claves en el paso 4.
  return {
    schema: manifest.schema,
    chainId: manifest.chainId,
    registry: manifest.registry,
    domain: manifest.domain,
    version: manifest.version,
    builtAt: manifest.builtAt,
    assets: { ...manifest.assets },
    htmlProjection: manifest.htmlProjection,
    inlineScripts: sortedUniqueStrings(manifest.inlineScripts),
    allowedExternalOrigins: sortedUniqueStrings(manifest.allowedExternalOrigins),
  };
}

// Calcula el hash canónico del manifiesto v2:
//   keccak256(utf8(JCS(canonicalizeManifest(manifest))))
//
// Devuelve `0x` + 64 caracteres hex en minúsculas (bytes32). Es el valor que
// se pasa a `WebIntegrityRegistry.anchorRelease(id, manifestHash, version)` y
// el que el verificador compara contra la cadena.
//
// El orden de las claves y el orden/duplicados de `inlineScripts` y
// `allowedExternalOrigins` no cambian el resultado, porque `canonicalizeManifest`
// normaliza los arreglos y JCS ordena las claves antes del hash.
export function manifestHash(manifest) {
  const canonical = canonicalizeJson(canonicalizeManifest(manifest));
  return `0x${bytesToHex(keccak_256(utf8Bytes(canonical)))}`;
}
