import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, utf8Bytes } from './bytes.js';
import { normalizeDomain } from './domain.js';
import { RebisError } from './errors.js';
import { canonicalizeJson, hasUnpairedSurrogate } from './jcs.js';
import { isValidSri } from './sri.js';

const hasOwn = Object.prototype.hasOwnProperty;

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

// Base ficticia solo para comprobar que una ruta ya es el pathname serializado
// por el parser WHATWG, sin depender del dominio del manifiesto.
const ASSET_URL_BASE = 'https://rebis.invalid';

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

// Objeto JSON plano: acepta Object.prototype de este realm, de otro realm o
// prototipo nulo; rechaza instancias de Date, Map, Set, RegExp, clases y
// objetos con prototipos personalizados.
function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return true;
  return Object.getPrototypeOf(proto) === null && hasOwn.call(proto, 'constructor');
}

// Toma una instantánea densa de un arreglo leyendo cada índice una sola vez
// desde su descriptor de dato. Rechaza huecos, accesores y propiedades extra.
function snapshotArray(value, fieldName) {
  if (!Array.isArray(value)) {
    throw new RebisError('INVALID_MANIFEST', `${fieldName} must be an array`);
  }

  if (
    Object.keys(value).length !== value.length ||
    Object.getOwnPropertySymbols(value).length > 0
  ) {
    throw new RebisError('INVALID_MANIFEST', `${fieldName} must be a dense array`);
  }

  const out = new Array(value.length);
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, index);
    if (descriptor === undefined || !hasOwn.call(descriptor, 'value')) {
      throw new RebisError('INVALID_MANIFEST', `${fieldName} must be a dense data array`);
    }
    out[index] = descriptor.value;
  }
  return out;
}

// Valida una ruta de `assets` según spec/manifest-v2.md §4:
// - pathname absoluto, sin query, fragmento, backslash ni `//` en ninguna
//   posición (evita URLs protocol-relative y ambigüedad al colapsar slashes);
// - solo ASCII imprimible, con caracteres no ASCII como `%XX` y hex en mayúsculas;
// - sin segmentos `.` ni `..` (tampoco en sus formas percent-encoded);
// - debe ser ya el pathname serializado por el parser WHATWG: si el parser
//   recodifica la ruta o resuelve un segmento dot, el pathname resultante no
//   coincide y se rechaza.
function isValidAssetPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path[0] !== '/') return false;
  if (path.includes('//') || /[?#\\]/.test(path)) return false;
  if (/[^\x21-\x7e]/.test(path)) return false;
  if (/%(?![0-9A-F]{2})/.test(path)) return false;

  let url;
  try {
    url = new URL(path, ASSET_URL_BASE);
  } catch {
    return false;
  }
  return url.pathname === path;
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
  // Se leen una sola vez como propiedades de dato para evitar getters con
  // efectos laterales o cambios entre validación y copia.
  const keys = Object.keys(manifest);
  const hasSymbolKeys = Object.getOwnPropertySymbols(manifest).length > 0;
  const missingKeys = [];
  const fields = {};

  for (const key of MANIFEST_FIELDS) {
    const descriptor = Object.getOwnPropertyDescriptor(manifest, key);
    if (descriptor === undefined) {
      missingKeys.push(key);
      continue;
    }
    if (!hasOwn.call(descriptor, 'value')) {
      throw new RebisError('INVALID_MANIFEST', `${key} must be a data property`);
    }
    fields[key] = descriptor.value;
  }

  const unknownKeys = keys.filter((key) => !MANIFEST_FIELD_SET.has(key));
  if (missingKeys.length > 0 || unknownKeys.length > 0 || hasSymbolKeys) {
    const details = [];
    if (missingKeys.length > 0) details.push(`missing: ${missingKeys.join(', ')}`);
    if (unknownKeys.length > 0) details.push(`unknown: ${unknownKeys.join(', ')}`);
    if (hasSymbolKeys) details.push('unknown: symbol keys');
    throw new RebisError('INVALID_MANIFEST', `invalid manifest fields (${details.join('; ')})`);
  }

  // 2. Versión del esquema y red.
  if (fields.schema !== 2) {
    throw new RebisError('INVALID_MANIFEST', 'schema must be 2');
  }
  if (!Number.isInteger(fields.chainId) || !MANIFEST_CHAIN_IDS.has(fields.chainId)) {
    throw new RebisError('INVALID_MANIFEST', 'chainId must be 8453 or 84532');
  }

  // 3. Registry: dirección de 20 bytes en minúsculas.
  if (typeof fields.registry !== 'string' || !REGISTRY_RE.test(fields.registry)) {
    throw new RebisError('INVALID_MANIFEST', 'registry must be a lowercase 0x address');
  }

  // 4. Dominio: debe ser el resultado exacto de normalizeDomain.
  let normalizedDomain;
  try {
    normalizedDomain = normalizeDomain(fields.domain);
  } catch {
    throw new RebisError('INVALID_MANIFEST', 'domain is not a valid domain');
  }
  if (fields.domain !== normalizedDomain) {
    throw new RebisError('INVALID_MANIFEST', 'domain must already be normalized');
  }

  // 5. Version informativa: hasta 64 bytes UTF-8 (como el contrato) y Unicode
  // válido para que el manifiesto siempre sea canonicalizable por JCS.
  if (
    typeof fields.version !== 'string' ||
    hasUnpairedSurrogate(fields.version) ||
    utf8Bytes(fields.version).length > 64
  ) {
    throw new RebisError(
      'INVALID_MANIFEST',
      'version must be a valid UTF-8 string of at most 64 bytes',
    );
  }

  // 6. Timestamp de build con formato y calendario válidos.
  if (!isValidBuiltAt(fields.builtAt)) {
    throw new RebisError('INVALID_MANIFEST', 'builtAt must be a valid UTC timestamp without ms');
  }

  // 7. Assets: rutas válidas y cada valor un SRI SHA-384 válido. Se toma una
  // instantánea de las entradas para que la copia devuelta no dependa del objeto
  // original.
  if (!isPlainObject(fields.assets)) {
    throw new RebisError('INVALID_MANIFEST', 'assets must be an object');
  }
  if (Object.getOwnPropertySymbols(fields.assets).length > 0) {
    throw new RebisError('INVALID_MANIFEST', 'assets cannot have symbol keys');
  }
  const assets = {};
  for (const path of Object.keys(fields.assets)) {
    const descriptor = Object.getOwnPropertyDescriptor(fields.assets, path);
    if (descriptor === undefined || !hasOwn.call(descriptor, 'value')) {
      throw new RebisError('INVALID_MANIFEST', 'assets must contain data properties');
    }
    const sri = descriptor.value;
    if (!isValidAssetPath(path)) {
      throw new RebisError('INVALID_MANIFEST', `invalid asset path: ${JSON.stringify(path)}`);
    }
    if (!isValidSri(sri)) {
      throw new RebisError('INVALID_MANIFEST', `invalid asset SRI for ${JSON.stringify(path)}`);
    }
    assets[path] = sri;
  }

  // 8. Proyección HTML: un SRI SHA-384 válido.
  if (!isValidSri(fields.htmlProjection)) {
    throw new RebisError('INVALID_MANIFEST', 'htmlProjection must be a valid SHA-384 SRI');
  }

  // 9. Scripts inline: arreglo denso de SRI SHA-384 válidos.
  const inlineScripts = snapshotArray(fields.inlineScripts, 'inlineScripts');
  if (!inlineScripts.every(isValidSri)) {
    throw new RebisError('INVALID_MANIFEST', 'inlineScripts must be an array of SHA-384 SRI');
  }

  // 10. Orígenes externos permitidos: `https://host[:port]` en forma canónica.
  const allowedExternalOrigins = snapshotArray(
    fields.allowedExternalOrigins,
    'allowedExternalOrigins',
  );
  if (!allowedExternalOrigins.every(isValidExternalOrigin)) {
    throw new RebisError(
      'INVALID_MANIFEST',
      'allowedExternalOrigins must be an array of https origins',
    );
  }

  // 11. Copia normalizada: arreglos ordenados y sin duplicados; el resto se
  // conserva tal cual. JCS se encarga de ordenar las claves en el paso 4.
  return {
    schema: fields.schema,
    chainId: fields.chainId,
    registry: fields.registry,
    domain: fields.domain,
    version: fields.version,
    builtAt: fields.builtAt,
    assets,
    htmlProjection: fields.htmlProjection,
    inlineScripts: sortedUniqueStrings(inlineScripts),
    allowedExternalOrigins: sortedUniqueStrings(allowedExternalOrigins),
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
