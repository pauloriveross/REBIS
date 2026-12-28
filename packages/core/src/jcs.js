import * as canonicalizeModule from 'canonicalize';
import { RebisError } from './errors.js';

// `canonicalize` es un paquete CJS: según el entorno (Node ESM, bundler o
// Service Worker) puede quedar expuesto como `default`, `module.exports` o
// como función nombrada. Resolvemos las tres variantes para no depender del
// empaquetador.
const canonicalize =
  canonicalizeModule.canonicalize ??
  canonicalizeModule.default ??
  canonicalizeModule['module.exports'];

if (typeof canonicalize !== 'function') {
  throw new RebisError('INTERNAL_ERROR', 'canonicalize unavailable');
}

const hasOwn = Object.prototype.hasOwnProperty;

// Comprueba que un string crudo (no serializado) no contenga surrogates UTF-16
// huérfanos. Se usa antes de canonicalizar y para validar campos Unicode del
// manifiesto como `version`.
export function hasUnpairedSurrogate(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);

    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i += 1;
        continue;
      }
      return true;
    }
    if (code >= 0xdc00 && code <= 0xdfff) return true;
  }
  return false;
}

// Acepta objetos planos de este realm, de otro realm o con prototipo nulo.
// Rechaza instancias de Date, Map, Set, RegExp, clases y objetos con
// prototipos personalizados que no son el Object.prototype de un realm.
function isPlainJsonObject(value) {
  const proto = Object.getPrototypeOf(value);
  if (proto === null) return true;
  return Object.getPrototypeOf(proto) === null && hasOwn.call(proto, 'constructor');
}

// Valida que el valor pertenezca al modelo de datos JSON antes de delegar en
// `canonicalize`. El paquete `canonicalize` acepta valores JavaScript fuera de
// JSON (undefined, funciones, símbolos, fechas, toJSON, huecos) y puede
// coaccionarlos u omitirlos; para hashes de integridad eso no es aceptable.
function assertJsonValue(value, ancestors) {
  if (value === null) return;

  const type = typeof value;

  if (type === 'string') {
    if (hasUnpairedSurrogate(value)) {
      throw new RebisError('INVALID_JSON', 'lone UTF-16 surrogates are forbidden in JCS');
    }
    return;
  }
  if (type === 'boolean') return;
  if (type === 'number') {
    if (!Number.isFinite(value)) {
      throw new RebisError('INVALID_JSON', 'JSON numbers must be finite');
    }
    return;
  }
  if (type !== 'object') {
    throw new RebisError('INVALID_JSON', `unsupported JSON value type: ${type}`);
  }

  if (ancestors.has(value)) {
    throw new RebisError('INVALID_JSON', 'cyclic structures are not valid JSON');
  }

  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      // Un arreglo JSON es denso y solo tiene índices 0..length-1.
      if (
        Object.keys(value).length !== value.length ||
        Object.getOwnPropertySymbols(value).length > 0
      ) {
        throw new RebisError('INVALID_JSON', 'JSON arrays must be dense data arrays');
      }
      for (let i = 0; i < value.length; i += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, i);
        if (descriptor === undefined || !hasOwn.call(descriptor, 'value')) {
          throw new RebisError('INVALID_JSON', 'JSON arrays must be dense data arrays');
        }
        assertJsonValue(descriptor.value, ancestors);
      }
      return;
    }

    if (!isPlainJsonObject(value)) {
      throw new RebisError('INVALID_JSON', 'only plain JSON objects are supported');
    }
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new RebisError('INVALID_JSON', 'JSON objects cannot have symbol keys');
    }
    for (const key of Object.keys(value)) {
      if (hasUnpairedSurrogate(key)) {
        throw new RebisError('INVALID_JSON', 'lone UTF-16 surrogates are forbidden in JCS');
      }
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !hasOwn.call(descriptor, 'value')) {
        throw new RebisError('INVALID_JSON', 'JSON objects cannot contain accessor properties');
      }
      assertJsonValue(descriptor.value, ancestors);
    }
  } finally {
    ancestors.delete(value);
  }
}

// Comprueba que el string JCS no contenga surrogates UTF-16 huérfanos, ni en
// crudo ni como escape `\uXXXX`. `JSON.stringify` (y por lo tanto
// `canonicalize`) escapa los surrogates huérfanos en vez de lanzar, así que
// revisar solo el string serializado con una regex de surrogates en crudo no
// alcanza: hay que analizar también los escapes dentro de strings JSON.
//
// Un surrogate alto (`\uD800`-`\uDBFF`) debe formar pareja con un surrogate bajo
// (`\uDC00`-`\uDFFF`), ya sea en crudo o como escape; un surrogate bajo suelto
// es inválido. Los escapes de barra (`\\`, `\"`, `\n`, ...) se consumen para no
// confundir un literal como `\\ud800` con un escape de surrogate.
function hasLoneSurrogate(serialized) {
  for (let i = 0; i < serialized.length; i++) {
    const code = serialized.charCodeAt(i);

    // Surrogates en crudo: los pares altos+bajos válidos (emoji, etc.) se saltan.
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = serialized.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i += 1;
        continue;
      }
      return true;
    }
    if (code >= 0xdc00 && code <= 0xdfff) return true;

    // Escapes dentro de strings JSON.
    if (code === 0x5c) {
      const next = serialized[i + 1];

      if (next === '\\') {
        i += 1; // `\\`: barra escapada, no inicia `\uXXXX`.
        continue;
      }
      if (next !== 'u') {
        i += 1; // `\"`, `\n`, `\t`, ...: escape simple de dos caracteres.
        continue;
      }

      const unit = Number.parseInt(serialized.slice(i + 2, i + 6), 16);

      if (unit >= 0xd800 && unit <= 0xdbff) {
        // Un surrogate alto escapado debe ir seguido de `\u` + surrogate bajo.
        const lowEscape = serialized.slice(i + 6, i + 12);
        if (!/^\\u[dD][c-fC-F][0-9a-fA-F]{2}$/.test(lowEscape)) return true;
        i += 11; // consume ambos escapes `\uXXXX\uYYYY`.
        continue;
      }
      if (unit >= 0xdc00 && unit <= 0xdfff) return true;

      i += 5; // consume `\uXXXX` completo.
    }
  }
  return false;
}

// Serializa un valor JSON según RFC 8785 (JSON Canonicalization Scheme, JCS).
//
// Garantías del resultado:
// - Las claves de cada objeto se ordenan por unidades de código UTF-16 (el
//   orden nativo de JavaScript), no por bytes UTF-8.
// - Los arreglos conservan su orden original: JCS no reordena arreglos.
// - Los strings usan el escapado mínimo de JSON y los caracteres no ASCII se
//   emiten tal cual en UTF-8.
// - Los números siguen la serialización de ECMAScript (por ejemplo `-0` -> `0`).
//
// El string devuelto es determinista y es la entrada exacta de `keccak256`
// para calcular `manifestHash`.
export function canonicalizeJson(value) {
  // Primero se valida el modelo de datos JSON completo; `canonicalize` no lo
  // hace por sí solo y puede producir strings JSON inválidos con entradas JS.
  assertJsonValue(value, new Set());

  let canonical;

  // `canonicalize` lanza para valores no finitos o BigInt. Lo convertimos a
  // `RebisError` para que CLI, web y Service Worker clasifiquen por `code`.
  try {
    canonical = canonicalize(value);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'unsupported value';
    throw new RebisError('INVALID_JSON', `value is not JSON-canonicalizable: ${detail}`);
  }

  // Para `undefined`, funciones o símbolos, `canonicalize` devuelve `undefined`
  // en vez de lanzar; tampoco son valores JSON válidos.
  if (typeof canonical !== 'string') {
    throw new RebisError('INVALID_JSON', 'value is not JSON-serializable');
  }

  // Guardia RFC 8785 §3.2.2.2: rechaza surrogates UTF-16 huérfanos antes de que
  // `TextEncoder` los reemplace por U+FFFD al calcular el hash. Se revisan tanto
  // los surrogates en crudo como los escapes que emite `canonicalize`.
  if (hasLoneSurrogate(canonical)) {
    throw new RebisError('INVALID_JSON', 'lone UTF-16 surrogates are forbidden in JCS');
  }

  return canonical;
}
