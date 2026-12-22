import { keccak_256 } from '@noble/hashes/sha3.js';
import { normalizeAddress } from './address.js';
import { bytesToHex, utf8Bytes } from './bytes.js';
import { normalizeDomain } from './domain.js';

// Construye la preimagen binaria idéntica a `abi.encode(domain, admin)` en Solidity.
// La especificación ABI de Ethereum organiza los parámetros en palabras de 32 bytes (256 bits) big-endian:
//   - Slot 0 (bytes  0..31): Offset donde empiezan los datos dinámicos del `string` (`0x40` = 64 bytes).
//   - Slot 1 (bytes 32..63): Valor estático `address` (20 bytes alineados a la derecha, 12 ceros a la izquierda).
//   - Slot 2 (bytes 64..95): Longitud en bytes del `string` UTF-8 (`domainBytes.length`).
//   - Slot 3+ (bytes 96..):  Contenido UTF-8 del dominio rellenado con ceros (`0x00`) hasta múltiplo de 32 bytes.
export function encodeProjectIdPreimage(domain, admin) {
  // 1. Normaliza ambas entradas para garantizar que variaciones de formato produzcan los mismos bytes.
  const canonicalDomain = normalizeDomain(domain);
  const address = normalizeAddress(admin);

  // 2. Convierte el dominio ASCII a bytes y calcula el tamaño total del buffer:
  //    3 slots fijos (96 bytes) + N slots de 32 bytes redondeados hacia arriba para el texto.
  const domainBytes = utf8Bytes(canonicalDomain);
  const paddedLength = Math.ceil(domainBytes.length / 32) * 32;
  const out = new Uint8Array(96 + paddedLength); // Uint8Array nace inicializado en ceros (`0x00`).
  const view = new DataView(out.buffer);

  // 3. Escribe el offset `0x40` (64 en decimal) en el último byte del primer slot (byte 31).
  //    Indica que los datos dinámicos del primer argumento (`string`) comienzan tras los 2 slots de cabecera (2 * 32 = 64).
  out[31] = 0x40;

  // 4. Escribe los 20 bytes de `admin` alineados a la derecha en el segundo slot (bytes 32..63 -> 32 + 12 = 44).
  out.set(address, 44);

  // 5. Escribe la longitud del string en los últimos 4 bytes del tercer slot (bytes 92..95) en big-endian (`false`).
  //    Como un dominio nunca supera 253 bytes, un entero de 32 bits sin signo (`setUint32`) basta y sobra.
  view.setUint32(64 + 28, domainBytes.length, false);

  // 6. Copia los bytes del dominio a partir del byte 96; los bytes sobrantes hasta `paddedLength` ya son `0x00`.
  out.set(domainBytes, 96);

  return out;
}

// Calcula el `projectId` determinista (`bytes32` en formato `0x` + 64 caracteres hex en minúsculas),
// coincidiendo bit a bit con `keccak256(abi.encode(domain, adminOriginal))` en `WebIntegrityRegistry.sol`.
export function projectId(domain, admin) {
  return `0x${bytesToHex(keccak_256(encodeProjectIdPreimage(domain, admin)))}`;
}
