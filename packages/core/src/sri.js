import { sha384 } from '@noble/hashes/sha2.js';
import { bytesToBase64, utf8Bytes } from './bytes.js';
import { RebisError } from './errors.js';

// Formato de un SRI SHA-384 válido según spec/manifest-v2.md y el JSON Schema:
// `sha384-` seguido de 64 caracteres base64 estándar. Un digest SHA-384 mide
// 48 bytes (384 bits), que en base64 ocupan exactamente 64 caracteres.
const SRI_SHA384_RE = /^sha384-[A-Za-z0-9+/]{64}$/;

// Calcula el Subresource Integrity (SRI) SHA-384 de un contenido:
// `sha384-` + base64 del digest. Acepta un string (UTF-8), cualquier
// ArrayBufferView (Uint8Array, Buffer, DataView, otros TypedArray) o un
// ArrayBuffer, incluso si proviene de otro realm (worker, iframe, stream).
export function sha384Sri(data) {
  let bytes;

  if (typeof data === 'string') {
    bytes = utf8Bytes(data);
  } else if (ArrayBuffer.isView(data)) {
    // Vistas de memoria: se reutiliza el buffer sin copiar, respetando
    // el offset y el largo reales de la vista (DataView, Buffer, etc.).
    bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  } else if (
    data instanceof ArrayBuffer ||
    // Un ArrayBuffer transferido entre hilos/realms puede fallar `instanceof`.
    Object.prototype.toString.call(data) === '[object ArrayBuffer]'
  ) {
    bytes = new Uint8Array(data);
  } else {
    throw new RebisError('INVALID_SRI', 'data must be a string, ArrayBuffer or ArrayBufferView');
  }

  // sha384() devuelve 48 bytes; bytesToBase64() los lleva al formato SRI.
  return `sha384-${bytesToBase64(sha384(bytes))}`;
}

// Comprueba que un valor tenga el formato de SRI SHA-384 del manifiesto.
// No recalcula el hash: solo valida la forma, igual que el JSON Schema.
export function isValidSri(value) {
  return typeof value === 'string' && SRI_SHA384_RE.test(value);
}
