import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes, utf8Bytes } from './bytes.js';
import { RebisError } from './errors.js';

// Verifica el checksum EIP-55 de una dirección hexadecimal de 40 caracteres (sin `0x`).
// EIP-55 codifica un hash de control dentro de las mayúsculas/minúsculas de las letras `a-f`.
function isValidEip55(hex) {
  const lower = hex.toLowerCase();

  // Según EIP-55, se calcula Keccak-256 sobre los bytes ASCII de la dirección en minúsculas.
  const hash = bytesToHex(keccak_256(utf8Bytes(lower)));

  for (let i = 0; i < lower.length; i++) {
    const ch = hex[i];

    // Los dígitos numéricos (0-9) no tienen mayúscula/minúscula; se omiten.
    if (ch >= '0' && ch <= '9') continue;

    // Para cada letra (a-f / A-F), se mira el nibble correspondiente en `hash[i]`:
    // si su valor numérico es >= 8 (8..f), la letra DEBE estar en mayúscula; si es < 8 (0..7), en minúscula.
    const isUpper = ch >= 'A' && ch <= 'F';
    const shouldBeUpper = Number.parseInt(hash[i], 16) >= 8;

    // Si una sola letra no coincide con su bit de checksum, la dirección tiene un error de tipeo.
    if (isUpper !== shouldBeUpper) return false;
  }
  return true;
}

// Valida y convierte una dirección Ethereum (`0x...`) en un `Uint8Array` de 20 bytes.
// Uso interno de `project-id.js`: no forma parte de la API pública del paquete.
export function normalizeAddress(admin) {
  // 1. Validación sintáctica estricta:
  // - Debe ser string.
  // - Debe empezar con `0x` en minúscula (estándar EVM/ABI) seguido de exactamente
  //   40 caracteres hexadecimales (40 nibbles = 20 bytes = 160 bits).
  if (typeof admin !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(admin)) {
    throw new RebisError('INVALID_ADDRESS', 'admin must be a 20-byte hex address');
  }
  // Extrae los 40 caracteres hexadecimales sin el prefijo `0x`.
  const hex = admin.slice(2);

  // 2. Detección de capitalización mixta (EIP-55):
  // - Si la dirección viene toda en minúsculas (`0xabc...`) o toda en mayúsculas (`0xABC...`),
  //   se acepta sin checksum porque muchas herramientas (ej. `cast` o logs raw) emiten lowercase.
  // - Si mezcla minúsculas y mayúsculas, significa que intenta llevar checksum EIP-55:
  //   se verifica bit a bit con `isValidEip55`. Si falla, hubo un error de tipeo en la dirección.
  const hasLower = /[a-f]/.test(hex);
  const hasUpper = /[A-F]/.test(hex);
  if (hasLower && hasUpper && !isValidEip55(hex)) {
    throw new RebisError('INVALID_ADDRESS', 'admin has an invalid EIP-55 checksum');
  }

  // 3. Devuelve el buffer binario de 20 bytes listo para empaquetarse en el slot de 32 bytes de `abi.encode`.
  return hexToBytes(hex);
}
