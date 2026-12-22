import { RebisError } from './errors.js';

// Tabla de búsqueda (Lookup Table) precalculada con los 256 valores hexadecimales ('00'..'ff').
// Convierte bytes a hex en O(1) sin crear strings temporales ni usar `Buffer` de Node.
const HEX_BYTES = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

// Alfabeto base64 estándar de RFC 4648 con relleno `=`.
const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Instancia única reutilizable de TextEncoder (API estándar Web/Node) para convertir strings a UTF-8.
const textEncoder = new TextEncoder();

// Codifica cualquier string JavaScript (UTF-16 interno) a un arreglo de bytes UTF-8 (`Uint8Array`).
// Necesario porque tanto `keccak_256` como la codificación ABI trabajan sobre bytes crudos.
export function utf8Bytes(value) {
  return textEncoder.encode(value);
}

// Convierte un `Uint8Array` en su representación hexadecimal en minúsculas (sin prefijo `0x`).
// Recorre cada byte (0..255) y lo traduce directamente usando la tabla `HEX_BYTES` precalculada.
export function bytesToHex(bytes) {
  let out = '';
  for (const byte of bytes) out += HEX_BYTES[byte];
  return out;
}

// Convierte un string hexadecimal (con o sin prefijo `0x`/`0X`) a un `Uint8Array`.
export function hexToBytes(value) {
  const hex = value.startsWith('0x') || value.startsWith('0X') ? value.slice(2) : value;

  // Exige: cadena no vacía, cantidad par de caracteres (2 nibbles = 1 byte)
  // y ausencia total de caracteres fuera del rango hexadecimal 0-9 / a-f / A-F.
  if (hex.length === 0 || hex.length % 2 !== 0 || /[^0-9a-fA-F]/.test(hex)) {
    throw new RebisError('INVALID_HEX', 'invalid hex string');
  }

  // Reserva el buffer exacto de bytes y parsea de a 2 caracteres (1 byte) en base 16.
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

// Codifica bytes en base64 estándar sin depender de `Buffer` (Node) ni `btoa`
// (navegador), para que el resultado sea idéntico en CLI, web y Service Worker.
export function bytesToBase64(bytes) {
  let out = '';

  // Procesa la entrada en grupos de 3 bytes (24 bits) -> 4 caracteres de 6 bits.
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    // Empaqueta los tres bytes en un entero de 24 bits (big-endian).
    const triplet = (b0 << 16) | (b1 << 8) | b2;

    // Extrae cada grupo de 6 bits y lo traduce con el alfabeto base64.
    out += BASE64_ALPHABET[(triplet >> 18) & 0x3f];
    out += BASE64_ALPHABET[(triplet >> 12) & 0x3f];

    // Si faltan bytes al final, completa con `=` según RFC 4648.
    out += hasB1 ? BASE64_ALPHABET[(triplet >> 6) & 0x3f] : '=';
    out += hasB2 ? BASE64_ALPHABET[triplet & 0x3f] : '=';
  }

  return out;
}
