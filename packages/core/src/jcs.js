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

  // Guardia extra (RFC 8785 §3.2.2.2): rechaza surrogates UTF-16 huérfanos
  // antes de que `TextEncoder` los reemplace por `\uFFFD` al calcular el hash.
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(canonical)) {
    throw new RebisError('INVALID_JSON', 'lone UTF-16 surrogates are forbidden in JCS');
  }

  return canonical;
}
