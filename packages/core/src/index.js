import { keccak_256 } from '@noble/hashes/sha3.js';
import tr46 from 'tr46';

// Resuelve `toASCII` sin importar si el bundler o entorno ESM/CJS expone
// el módulo directamente (`tr46.toASCII`) o envuelto en `.default` (`tr46.default.toASCII`).
const toASCII = tr46.toASCII ?? tr46.default?.toASCII;

// Reglas estrictas bajo el estándar IDNA2008 / UTS #46 para evitar ataques homógrafos
// y ambigüedades de resolución DNS:
// - verifyDNSLength: exige que cada etiqueta mida 1..63 bytes y el total no supere 253 bytes.
const IDNA_OPTIONS = {
  // - checkHyphens: prohíbe guiones en posiciones 3 y 4 (salvo el prefijo `xn--`) o al inicio/final.
  checkHyphens: true,
  // - checkBidi: valida reglas para caracteres de escritura derecha-a-izquierda (árabe/hebreo).
  checkBidi: true,
  // - checkJoiners: restringe caracteres invisibles de unión (Zero-Width Joiner/Non-Joiner).
  checkJoiners: true,
  // - useSTD3ASCIIRules: bloquea símbolos ASCII no permitidos en nombres de host (ej. `_`, espacios).
  useSTD3ASCIIRules: true,
  // - transitionalProcessing: `false` fuerza el estándar moderno IDNA2008 (no degrada caracteres como `ß` o `ς`).
  transitionalProcessing: false,
  // - ignoreInvalidPunycode: `false` aborta si llega un dominio `xn--` malformado.
  ignoreInvalidPunycode: false,
  // - verifyDNSLength: exige que cada etiqueta mida 1..63 bytes y el total no supere 253 bytes.
  verifyDNSLength: true,
};

// Segunda barrera defensiva post-IDNA: asegura que el resultado final contenga únicamente
// letras minúsculas `a-z`, dígitos `0-9` y guiones internos por etiqueta (máximo 63 caracteres:
// 1 inicial + hasta 61 medios + 1 final), separados por puntos.
const DOMAIN_ASCII_RE =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

  // Tabla de búsqueda (Lookup Table) precalculada con los 256 valores hexadecimales ('00'..'ff').
// Convierte bytes a hex en O(1) sin crear strings temporales ni usar `Buffer` de Node.
const HEX_BYTES = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

// Instancia única reutilizable de TextEncoder (API estándar Web/Node) para convertir strings a UTF-8.
const textEncoder = new TextEncoder();

// Error de dominio propio de REBIS. Incluye una propiedad `code` estable (ej. 'INVALID_DOMAIN')
// para que el CLI, los tests y el Service Worker puedan clasificar fallos sin parsear texto libre.
export class RebisError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RebisError';
    this.code = code;
  }
}

// Codifica cualquier string JavaScript (UTF-16 interno) a un arreglo de bytes UTF-8 (`Uint8Array`).
// Necesario porque tanto `keccak_256` como la codificación ABI trabajan sobre bytes crudos.
function utf8Bytes(value) {
  return textEncoder.encode(value);
}

// Convierte un `Uint8Array` en su representación hexadecimal en minúsculas (sin prefijo `0x`).
// Recorre cada byte (0..255) y lo traduce directamente usando la tabla `HEX_BYTES` precalculada.
function bytesToHex(bytes) {
  let out = '';
  for (const byte of bytes) out += HEX_BYTES[byte];
  return out;
}

// Convierte un string hexadecimal (con o sin prefijo `0x`/`0X`) a un `Uint8Array`.
function hexToBytes(value) {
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
function normalizeAddress(admin) {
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

// Normaliza un nombre de dominio a su forma ASCII canónica (Punycode en minúsculas,
// sin punto final ni componentes de URL) para garantizar paridad entre CLI, DNS y contrato.
export function normalizeDomain(input) {
  // 1. Validación de tipo base.
  if (typeof input !== 'string') {
    throw new RebisError('INVALID_DOMAIN', 'domain must be a string');
  }

  // 2. Limpieza inicial y eliminación de un único punto raíz DNS opcional (`example.com.` -> `example.com`).
  let domain = input.trim().toLowerCase();
  if (domain.endsWith('.')) domain = domain.slice(0, -1);

  // 3. Validación de longitud y etiquetas vacías:
  // - 0 bytes: vacío (o era solo ".").
  // - > 253 bytes: excede el límite máximo de un nombre de dominio DNS en formato texto.
  // - `..` o punto final residual (`example.com..`): etiquetas vacías que podrían colapsar o engañar parsers.
  if (
    domain.length === 0 ||
    domain.length > 253 ||
    domain.includes('..') ||
    domain.endsWith('.')
  ) {
    throw new RebisError('INVALID_DOMAIN', 'domain is empty, too long or has empty labels');
  }

  // 4. Rechazo de componentes de URL o patrones DNS no permitidos:
  // Bloquea espacios, barras (`/`, `\`), puertos (`:`), wildcards (`*`),
  // query strings (`?`), fragmentos (`#`), credenciales (`@`) y literales IPv6 (`[`, `]`).
  if (/[\s/\\:*?#@[\]]/.test(domain)) {
    throw new RebisError('INVALID_DOMAIN', 'domain contains scheme, port, path or wildcard');
  }

  // 5. Traducción estricta IDNA2008 / UTS #46 a Punycode ASCII (ej. `ñuñoa.cl` -> `xn--uoa-0ma.cl`).
  // Si el dominio viola reglas Bidi, Joiners,STD3 o longitud de etiqueta (63 bytes), `toASCII` devuelve `null`.
  const ascii = toASCII(domain, IDNA_OPTIONS);

  // 6. Segunda barrera de seguridad: confirma que `toASCII` no falló (`null`) y que la salida
  // cumple estrictamente la sintaxis de hostname ASCII (`a-z`, `0-9`, `-`, `.`).
  if (typeof ascii !== 'string' || ascii.length === 0 || !DOMAIN_ASCII_RE.test(ascii)) {
    throw new RebisError('INVALID_DOMAIN', `domain is not valid IDNA: ${input}`);
  }

  return ascii;
}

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