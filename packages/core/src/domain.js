import * as tr46 from 'tr46';
import { RebisError } from './errors.js';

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
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;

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
  if (domain.length === 0 || domain.length > 253 || domain.includes('..') || domain.endsWith('.')) {
    throw new RebisError('INVALID_DOMAIN', 'domain is empty, too long or has empty labels');
  }

  // 4. Rechazo de componentes de URL o patrones DNS no permitidos:
  // Bloquea espacios, barras (`/`, `\`), puertos (`:`), wildcards (`*`),
  // query strings (`?`), fragmentos (`#`), credenciales (`@`) y literales IPv6 (`[`, `]`).
  if (/[\s/\\:*?#@[\]]/.test(domain)) {
    throw new RebisError('INVALID_DOMAIN', 'domain contains scheme, port, path or wildcard');
  }

  // 5. Traducción estricta IDNA2008 / UTS #46 a Punycode ASCII (ej. `ñuñoa.cl` -> `xn--uoa-0ma.cl`).
  // Si el dominio viola reglas Bidi, Joiners, STD3 o longitud de etiqueta (63 bytes), `toASCII` devuelve `null`.
  const ascii = toASCII(domain, IDNA_OPTIONS);

  // 6. Segunda barrera de seguridad: confirma que `toASCII` no falló (`null`) y que la salida
  // cumple estrictamente la sintaxis de hostname ASCII (`a-z`, `0-9`, `-`, `.`).
  if (typeof ascii !== 'string' || ascii.length === 0 || !DOMAIN_ASCII_RE.test(ascii)) {
    throw new RebisError('INVALID_DOMAIN', `domain is not valid IDNA: ${input}`);
  }

  return ascii;
}
