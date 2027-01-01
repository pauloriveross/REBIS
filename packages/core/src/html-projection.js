import { parse } from 'parse5';
import { normalizeDomain } from './domain.js';
import { RebisError } from './errors.js';
import { canonicalizeJson } from './jcs.js';
import { isValidSri, sha384Sri } from './sri.js';

// Namespace HTML de parse5. Cualquier otro namespace (SVG o MathML) se trata
// como ajeno para las reglas de scripts y links.
const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

// Base ficticia solo para comprobar que un pathname ya es la forma serializada
// por el parser WHATWG; la resolución real usa el dominio del manifiesto.
const PATH_ROUNDTRIP_BASE = 'https://rebis.invalid';

// Tipos MIME de <script> inline que el navegador ejecuta. Ausente o vacío se
// trata como JavaScript clásico y se valida por separado como `null`.
const EXECUTABLE_INLINE_TYPES = new Set([
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript',
  'module',
]);

// Atributos que pueden contener una URL ejecutable o de navegación. Se revisan
// en todo elemento para bloquear esquemas peligrosos antes de resolver la URL.
const URL_ATTRIBUTES = new Set(['href', 'src', 'action', 'formaction', 'data']);

// Orden exacto de los campos que forman parte de cada entrada de la proyección.
// JCS ordena las claves de cada objeto, pero el arreglo se ordena con este
// comparador estable antes de serializar (JCS no reordena arreglos).
const PROJECTION_FIELDS = ['tag', 'url', 'integrity', 'crossorigin', 'type', 'rel'];

// Expresión para normalizar el hex de los escapes percent-encoded a mayúsculas
// sin decodificarlos, como exige spec/html-projection.md §3.5.
const LOWERCASE_PERCENT_RE = /%[0-9a-f]{2}/g;

// Convierte un `ArrayBufferView` o `ArrayBuffer` en una vista `Uint8Array` sin
// copiar, o devuelve `null` si la entrada no es binaria. Se usa también para
// aceptar `Buffer` de Node sin depender de APIs exclusivas de Node.
function asByteView(input) {
  if (ArrayBuffer.isView(input)) {
    try {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    } catch {
      // Una vista sobre un buffer desconectado no puede decodificarse.
      throw new RebisError('HTML_UNDECODABLE', 'HTML buffer is detached');
    }
  }
  if (Object.prototype.toString.call(input) === '[object ArrayBuffer]') {
    try {
      return new Uint8Array(input);
    } catch {
      // Un ArrayBuffer desconectado no puede usarse para decodificar el HTML.
      throw new RebisError('HTML_UNDECODABLE', 'HTML buffer is detached');
    }
  }
  return null;
}

// Caracteres de espacio ASCII que reconoce el tokenizador HTML.
function isAsciiWhitespaceCode(code) {
  return code === 0x09 || code === 0x0a || code === 0x0c || code === 0x0d || code === 0x20;
}

// Elementos cuyo contenido es texto crudo/RCDATA: un `<meta>` dentro de ellos
// es texto y no un elemento. `noscript` se incluye porque parse5 usa
// scriptingEnabled: true y lo trata como texto crudo, igual que el navegador.
const RAWTEXT_ELEMENTS = new Set([
  'script',
  'style',
  'textarea',
  'title',
  'xmp',
  'iframe',
  'noembed',
  'noframes',
  'noscript',
]);

// Lee los atributos de una etiqueta ya abierta hasta el `>`, respetando
// comillas para que un `>` dentro de un valor no corte la etiqueta. Devuelve
// `{ complete, attributes, next }`; `next` es el índice posterior al `>`.
function readTagAttributes(head, start) {
  const attributes = new Map();
  let index = start;

  while (index < head.length) {
    while (
      index < head.length &&
      (isAsciiWhitespaceCode(head.charCodeAt(index)) || head[index] === '/')
    ) {
      index += 1;
    }
    if (index >= head.length) break;
    if (head[index] === '>') {
      return { complete: true, attributes, next: index + 1 };
    }

    const nameStart = index;
    while (
      index < head.length &&
      !isAsciiWhitespaceCode(head.charCodeAt(index)) &&
      head[index] !== '=' &&
      head[index] !== '/' &&
      head[index] !== '>'
    ) {
      index += 1;
    }
    const name = head.slice(nameStart, index).toLowerCase();

    while (index < head.length && isAsciiWhitespaceCode(head.charCodeAt(index))) index += 1;

    let value = '';
    if (head[index] === '=') {
      index += 1;
      while (index < head.length && isAsciiWhitespaceCode(head.charCodeAt(index))) index += 1;
      const quote = head[index] === '"' || head[index] === "'" ? head[index] : null;
      if (quote !== null) {
        index += 1;
        const valueStart = index;
        while (index < head.length && head[index] !== quote) index += 1;
        value = head.slice(valueStart, index);
        if (index < head.length) index += 1;
      } else {
        const valueStart = index;
        while (
          index < head.length &&
          !isAsciiWhitespaceCode(head.charCodeAt(index)) &&
          head[index] !== '>'
        ) {
          index += 1;
        }
        value = head.slice(valueStart, index);
      }
    }

    // Igual que el tokenizador HTML: el primer atributo con ese nombre gana y
    // los duplicados se ignoran.
    if (name !== '' && !attributes.has(name)) attributes.set(name, value);
  }

  return { complete: false, attributes, next: index };
}

// Busca el charset declarado en los primeros 1024 bytes del documento con un
// recorrido similar al pre-scan del navegador: ignora comentarios, declaraciones
// y el contenido de elementos rawtext (un `<meta>` dentro de un `<script>` o
// un comentario es texto, no una declaración de charset). Revisa `<meta
// charset>` y `<meta http-equiv="content-type" content="...charset=...">` en
// cualquier orden de atributos y respeta comillas al buscar el `>` de cierre.
function sniffMetaCharset(bytes) {
  const limit = Math.min(bytes.length, 1024);
  let head = '';
  for (let i = 0; i < limit; i += 1) head += String.fromCharCode(bytes[i]);
  const lower = head.toLowerCase();
  let index = 0;

  while (index < head.length) {
    if (head[index] !== '<') {
      index += 1;
      continue;
    }

    if (head.startsWith('<!--', index)) {
      const end = head.indexOf('-->', index + 4);
      if (end === -1) return null;
      index = end + 3;
      continue;
    }

    if (head[index + 1] === '/' || head[index + 1] === '!' || head[index + 1] === '?') {
      const end = head.indexOf('>', index + 2);
      if (end === -1) return null;
      index = end + 1;
      continue;
    }

    if (!/[a-zA-Z]/.test(head[index + 1] ?? '')) {
      index += 1;
      continue;
    }

    let tagEnd = index + 1;
    while (tagEnd < head.length && /[a-zA-Z0-9-]/.test(head[tagEnd])) tagEnd += 1;
    const tagName = lower.slice(index + 1, tagEnd);

    const parsed = readTagAttributes(head, tagEnd);
    if (!parsed.complete) return null;
    index = parsed.next;

    if (tagName === 'meta') {
      const charset = parsed.attributes.get('charset');
      if (charset !== undefined) {
        const normalized = charset.trim();
        if (normalized !== '') return normalized;
      }
      const httpEquiv = (parsed.attributes.get('http-equiv') ?? '').trim().toLowerCase();
      if (httpEquiv === 'content-type') {
        const content = parsed.attributes.get('content') ?? '';
        const match = /\bcharset\s*=\s*["']?\s*([a-z0-9._:-]+)/i.exec(content);
        if (match) return match[1];
      }
      continue;
    }

    if (tagName === 'plaintext') return null;
    if (RAWTEXT_ELEMENTS.has(tagName)) {
      const closePattern = `</${tagName}`;
      const closeStart = lower.indexOf(closePattern, index);
      if (closeStart === -1) return null;
      const closeEnd = head.indexOf('>', closeStart + closePattern.length);
      if (closeEnd === -1) return null;
      index = closeEnd + 1;
    }
  }
  return null;
}

// Rechaza texto decodificado con NUL (`U+0000`). El HTML con NUL es inválido y
// suele indicar UTF-16 sin BOM: si se dejara pasar, parse5 podría devolver un
// árbol vacío y el hash de una página vacía certificaría un documento que el
// navegador (con el charset adecuado) sí ejecutaría.
function assertNoNul(text) {
  if (text.includes('\u0000')) {
    throw new RebisError('HTML_UNDECODABLE', 'HTML contains NUL characters');
  }
  return text;
}

// Decodifica el HTML respetando BOM y charset declarado, con `fatal: true`
// para que bytes inválidos fallen con `HTML_UNDECODABLE` en vez de convertirse
// silenciosamente en U+FFFD (lo que cambiaría el hash de los scripts inline).
function decodeHtml(input) {
  if (typeof input === 'string') return assertNoNul(input);

  const bytes = asByteView(input);
  if (bytes === null) {
    throw new RebisError('HTML_UNDECODABLE', 'HTML must be a string or binary data');
  }

  let encoding = null;
  let offset = 0;

  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    encoding = 'utf-8';
    offset = 3;
  } else if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    encoding = 'utf-16le';
    offset = 2;
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    encoding = 'utf-16be';
    offset = 2;
  }

  encoding ??= sniffMetaCharset(bytes) ?? 'utf-8';

  let text;
  try {
    text = new TextDecoder(encoding, { fatal: true }).decode(bytes.subarray(offset));
  } catch {
    throw new RebisError('HTML_UNDECODABLE', `HTML cannot be decoded as ${encoding}`);
  }
  return assertNoNul(text);
}

// Nombre local de un atributo. parse5 puede entregar `xlink:href` o atributos
// con prefijo; para las reglas de seguridad el nombre local es el que importa.
function attributeLocalName(attribute) {
  const name = attribute.name.toLowerCase();
  const colon = name.indexOf(':');
  return colon === -1 ? name : name.slice(colon + 1);
}

// Devuelve el primer atributo con ese nombre exacto (parse5 conserva el primero
// cuando el HTML trae atributos duplicados). `undefined` significa ausente.
// Para leer atributos de un elemento se usa el nombre exacto, no el local:
// `xlink:src` no es `src` para el navegador. La detección de esquemas
// peligrosos sí usa el nombre local para cubrir `xlink:href`, etc.
function getAttribute(node, name) {
  for (const attribute of node.attrs ?? []) {
    if (attribute.name.toLowerCase() === name) return attribute.value;
  }
  return undefined;
}

function hasAttribute(node, name) {
  return getAttribute(node, name) !== undefined;
}

// Identificador legible y determinista del elemento para `subject` en los
// hallazgos: `tag#id.clase`. No es un selector completo; sirve para que CLI y
// web muestren qué elemento disparó la regla.
function elementSubject(node) {
  let subject = (node.tagName || '#node').toLowerCase();
  const id = getAttribute(node, 'id');
  if (id) subject += `#${id}`;
  const classes = getAttribute(node, 'class');
  if (classes) {
    for (const className of classes.trim().split(/\s+/).filter(Boolean)) {
      subject += `.${className}`;
    }
  }
  return subject;
}

// Normaliza `integrity`: recorta extremos y colapsa espacios internos, sin
// validar el formato del SRI (eso lo hace la validación de assets/manifiesto).
function normalizeIntegrity(value) {
  if (value === undefined) return null;
  const normalized = value.trim().replace(/\s+/g, ' ');
  return normalized === '' ? null : normalized;
}

// Normaliza `crossorigin` según spec/html-projection.md §4. Ausente es `null`;
// presente vacío o `anonymous` es `"anonymous"`; `use-credentials` se conserva;
// cualquier otro valor se rechaza (regla estricta de REBIS).
function normalizeCrossorigin(value) {
  if (value === undefined) return { value: null };
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'anonymous') return { value: 'anonymous' };
  if (normalized === 'use-credentials') return { value: 'use-credentials' };
  return { error: true };
}

// Normaliza `type`: recorta, pasa a minúsculas y usa `null` si está vacío.
function normalizeType(value) {
  if (value === undefined) return null;
  const normalized = value.trim().toLowerCase();
  return normalized === '' ? null : normalized;
}

// Normaliza `rel` de un <link>: tokens ASCII separados por espacios, en
// minúsculas, ordenados y unidos por un espacio. Devuelve también los tokens
// para decidir si el link es ejecutable.
function parseRel(value) {
  if (value === undefined) return { rel: null, tokens: [] };
  // El tokenizador HTML separa `rel` por whitespace ASCII (no por `\s` Unicode).
  const tokens = value
    .trim()
    .toLowerCase()
    .split(/[ \t\n\f\r]+/)
    .filter(Boolean)
    .sort();
  return { rel: tokens.length === 0 ? null : tokens.join(' '), tokens };
}

// Un <link> entra en la proyección solo si su `rel` es ejecutable:
// stylesheet, modulepreload, o preload con `as` igual a script o style.
function isExecutableLink(tokens, node) {
  if (tokens.includes('stylesheet') || tokens.includes('modulepreload')) return true;
  if (!tokens.includes('preload')) return false;
  const as = (getAttribute(node, 'as') ?? '').trim().toLowerCase();
  return as === 'script' || as === 'style';
}

// Clasifica los esquemas peligrosos después de eliminar controles/espacios
// ASCII y pasar a minúsculas. parse5 ya decodificó entidades HTML en el valor
// del atributo; la limpieza cubre además `java\tscript:` y similares.
function dangerousSchemeCode(value) {
  const normalized = value.replace(/[\x00-\x20\x7f]+/g, '').toLowerCase();
  if (normalized.startsWith('javascript:') || normalized.startsWith('vbscript:')) {
    return 'HTML_JAVASCRIPT_URL';
  }
  if (normalized.startsWith('data:') || normalized.startsWith('blob:')) {
    return 'HTML_DENY_RULE';
  }
  return null;
}

// Extrae la porción de path de una URL cruda antes de que el parser WHATWG
// resuelva segmentos `.`/`..`. Se usa solo para detectar dot segments y no para
// resolver la URL final.
function rawUrlPath(rawValue) {
  // El parser WHATWG elimina tabuladores/saltos de línea y, en esquemas
  // especiales como `https`, trata `\` como `/`; replicamos ambas cosas antes
  // de leer la ruta cruda para que `/\..\x` no esquive la detección de `..`.
  let value = rawValue
    .replace(/[\t\n\r]/g, '')
    .replace(/\\/g, '/')
    .trim();
  let hasAuthority = false;

  const scheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.exec(value);
  if (scheme) {
    value = value.slice(scheme[0].length);
    if (value.startsWith('//')) {
      hasAuthority = true;
      value = value.slice(2);
    }
  } else if (value.startsWith('//')) {
    hasAuthority = true;
    value = value.slice(2);
  }

  if (hasAuthority) {
    const slash = value.indexOf('/');
    const queryOrFragment = value.search(/[?#]/);
    if (slash === -1 || (queryOrFragment !== -1 && queryOrFragment < slash)) return '';
    value = value.slice(slash);
  }

  const end = value.search(/[?#]/);
  return end === -1 ? value : value.slice(0, end);
}

// Un segmento es dot segment si es `.` o `..`, incluso con puntos codificados
// como `%2E`/`%2e` (que WHATWG puede reconocer como parte de un dot segment).
function isDotSegment(segment) {
  const decodedDots = segment.toLowerCase().replace(/%2e/g, '.');
  return decodedDots === '.' || decodedDots === '..';
}

function hasDotSegment(path) {
  return path.split('/').some(isDotSegment);
}

// Devuelve el pathname canónico si la URL es same-origin y su ruta cumple las
// reglas de §3; devuelve `null` para señalar `HTML_INVALID_PATH`.
function canonicalSameOriginPath(rawValue, url) {
  if (hasDotSegment(rawUrlPath(rawValue))) return null;

  const pathname = url.pathname.replace(LOWERCASE_PERCENT_RE, (match) => match.toUpperCase());
  if (!pathname.startsWith('/')) return null;
  if (/[^\x21-\x7e]/.test(pathname)) return null;
  if (/%(?![0-9A-F]{2})/.test(pathname)) return null;
  if (hasDotSegment(pathname)) return null;

  try {
    if (new URL(pathname, PATH_ROUNDTRIP_BASE).pathname !== pathname) return null;
  } catch {
    return null;
  }
  return pathname;
}

// Compara dos entradas de la proyección con el orden del spec §6.2:
// null-first y luego ascendente por unidades UTF-16. El arreglo resultante se
// serializa con JCS, que no reordena arreglos.
function compareProjectionEntries(a, b) {
  for (const field of PROJECTION_FIELDS) {
    const left = a[field];
    const right = b[field];
    if (left === right) continue;
    if (left === null) return -1;
    if (right === null) return 1;
    if (left < right) return -1;
    if (left > right) return 1;
  }
  return 0;
}

// Parsea un selector simple de `allowedElements`: tag, #id, .clase y
// [attr] o [attr=valor], combinados sin espacios ni combinadores. Lanza
// `CONFIG_SCHEMA` si el selector no pertenece a esa gramática para no eximir
// nada por accidente.
function parseAllowedSelector(selector) {
  if (typeof selector !== 'string' || selector.length === 0 || /\s/.test(selector)) {
    throw new RebisError('CONFIG_SCHEMA', 'allowedElements entries must be simple selectors');
  }

  let index = 0;
  let tag = null;
  const ids = [];
  const classes = [];
  const attributes = [];

  const tagMatch = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(selector);
  if (tagMatch) {
    tag = tagMatch[0].toLowerCase();
    index = tagMatch[0].length;
  }

  while (index < selector.length) {
    const char = selector[index];

    if (char === '#') {
      const match = /^#([A-Za-z0-9_-]+)/.exec(selector.slice(index));
      if (!match)
        throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
      ids.push(match[1]);
      index += match[0].length;
      continue;
    }

    if (char === '.') {
      const match = /^\.([A-Za-z0-9_-]+)/.exec(selector.slice(index));
      if (!match)
        throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
      classes.push(match[1]);
      index += match[0].length;
      continue;
    }

    if (char === '[') {
      let cursor = index + 1;
      let quote = null;
      for (; cursor < selector.length; cursor += 1) {
        const current = selector[cursor];
        if (quote !== null) {
          if (current === quote) quote = null;
        } else if (current === '"' || current === "'") {
          quote = current;
        } else if (current === ']') {
          break;
        } else if (current === '[') {
          throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
        }
      }
      if (cursor >= selector.length) {
        throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
      }

      const inner = selector.slice(index + 1, cursor);
      const equal = inner.indexOf('=');
      const name = equal === -1 ? inner : inner.slice(0, equal);
      if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(name)) {
        throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
      }

      let value = null;
      if (equal !== -1) {
        value = inner.slice(equal + 1);
        if (
          value.length >= 2 &&
          ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'")))
        ) {
          value = value.slice(1, -1);
        }
      }
      attributes.push({ name: name.toLowerCase(), value });
      index = cursor + 1;
      continue;
    }

    throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
  }

  if (tag === null && ids.length === 0 && classes.length === 0 && attributes.length === 0) {
    throw new RebisError('CONFIG_SCHEMA', `invalid allowedElements selector: ${selector}`);
  }
  return { selector, tag, ids, classes, attributes };
}

function matchesAllowedSelector(node, parsed) {
  if (parsed.tag !== null && (node.tagName || '').toLowerCase() !== parsed.tag) return false;

  for (const id of parsed.ids) {
    if (getAttribute(node, 'id') !== id) return false;
  }

  if (parsed.classes.length > 0) {
    const classValue = getAttribute(node, 'class') ?? '';
    const classList = classValue.split(/[ \t\n\f\r]+/).filter(Boolean);
    for (const className of parsed.classes) {
      if (!classList.includes(className)) return false;
    }
  }

  for (const attribute of parsed.attributes) {
    const actual = getAttribute(node, attribute.name);
    if (actual === undefined) return false;
    if (attribute.value !== null && actual !== attribute.value) return false;
  }
  return true;
}

// Recoge el texto crudo de nodos de texto descendientes. En `<script>` parse5
// no decodifica entidades HTML y ya normaliza CRLF/CR a LF, igual que el parser
// del navegador.
function collectText(node, chunks) {
  if (node.nodeName === '#text') {
    chunks.push(node.value);
    return;
  }
  for (const child of node.childNodes ?? []) collectText(child, chunks);
}

function textContent(node) {
  const chunks = [];
  collectText(node, chunks);
  return chunks.join('');
}

// Valida y clasifica una URL de un atributo de recurso. Devuelve:
// - `null` si ya se registró un hallazgo (vacía o inválida);
// - `{ url, sameOrigin }` si puede seguir procesándose.
function resolveUrlAttribute(rawValue, node, attributeName, baseUrl, baseOrigin, addFailure) {
  if (rawValue.trim() === '') {
    // El spec solo exige HTML_EMPTY_URL para `src`/`href`. Un `action` o
    // `data` vacío se resuelve como la URL del documento (mismo origen).
    if (attributeName === 'src' || attributeName === 'href') {
      addFailure('HTML_EMPTY_URL', node, { attribute: attributeName });
      return null;
    }
    const base = new URL(baseUrl);
    return { url: base, sameOrigin: true };
  }

  let url;
  try {
    url = new URL(rawValue, baseUrl);
  } catch {
    // Una URL que el parser WHATWG no puede ni construir se rechaza: aceptar
    // el atributo sin clasificarlo abriría un caso no cubierto por la spec.
    addFailure('HTML_DENY_RULE', node, { attribute: attributeName });
    return null;
  }

  return { url, sameOrigin: url.origin === baseOrigin };
}

function sortedUnique(values) {
  return [...new Set(values)].sort();
}

// Edita solo los atributos SRI; serializar todo el árbol podría cambiar el HTML
// ajeno al build, incluidas plantillas y scripts inline.
export function injectHtmlSri(input, { domain, assets }) {
  const html = decodeHtml(input);
  let bom = '';
  if (typeof input !== 'string') {
    const utf8 = new TextDecoder('utf-8', { ignoreBOM: true }).decode(input);
    bom = utf8.startsWith('\uFEFF') ? '\uFEFF' : '';
    if (html !== utf8.slice(bom.length)) {
      throw new RebisError('HTML_UNDECODABLE', 'build requires UTF-8 HTML');
    }
  }

  const baseUrl = `https://${normalizeDomain(domain)}/`;
  const baseOrigin = new URL(baseUrl).origin;
  const edits = [];
  const document = parse(html, { sourceCodeLocationInfo: true });

  function visit(node) {
    if (node.namespaceURI === HTML_NAMESPACE && node.tagName !== 'template') {
      const isScript = node.tagName === 'script';
      const isLink =
        node.tagName === 'link' &&
        isExecutableLink(parseRel(getAttribute(node, 'rel')).tokens, node);
      const attribute = isScript ? 'src' : 'href';
      const rawUrl = isScript || isLink ? getAttribute(node, attribute) : undefined;

      if (rawUrl !== undefined) {
        const resolved = resolveUrlAttribute(
          rawUrl,
          node,
          attribute,
          baseUrl,
          baseOrigin,
          (code) => {
            throw new RebisError(code, `Invalid ${attribute} in index.html`);
          },
        );
        if (resolved.sameOrigin) {
          const pathname = canonicalSameOriginPath(rawUrl, resolved.url);
          const integrity = pathname === null ? undefined : assets[pathname];
          if (pathname === null) {
            throw new RebisError('HTML_INVALID_PATH', `Invalid ${attribute} in index.html`);
          }
          if (integrity === undefined) {
            throw new RebisError('ASSET_NOT_FOUND', `No build asset for ${pathname}`);
          }
          if (!isValidSri(integrity)) {
            throw new RebisError('INVALID_MANIFEST', `Invalid SRI for ${pathname}`);
          }
          const { startTag } = node.sourceCodeLocation;
          const existing = startTag.attrs.integrity;
          const insertion = startTag.startOffset + 1 + node.tagName.length;
          edits.push({
            start: existing?.startOffset ?? insertion,
            end: existing?.endOffset ?? insertion,
            text: `${existing ? '' : ' '}integrity="${integrity}"`,
          });
        }
      }
    }
    for (const child of node.childNodes ?? []) visit(child);
  }

  visit(document);
  let result = html;
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, start) + text + result.slice(end);
  }
  return bom + result;
}

// Analiza un HTML y devuelve la proyección de seguridad junto con los
// hallazgos de rechazo y los recursos externos detectados.
//
// Opciones:
// - `domain`: dominio canónico del sitio (se normaliza con `normalizeDomain`).
// - `allowedExternalOrigins`: orígenes permitidos por el manifiesto (`OK`).
// - `localAllowedExternalOrigins`: orígenes permitidos solo por la config
//   local (`WARN`, nunca `OK`).
// - `allowedElements`: selectores simples locales que convierten un hallazgo
//   de rechazo en `WARN` con `exemption: 'ALLOWED_ELEMENT'`.
export function projectHtml(input, options = {}) {
  const {
    domain,
    allowedExternalOrigins = [],
    localAllowedExternalOrigins = [],
    allowedElements = [],
  } = options;

  const normalizedDomain = normalizeDomain(domain);
  const baseUrl = `https://${normalizedDomain}/`;
  const baseOrigin = new URL(baseUrl).origin;

  if (
    !Array.isArray(allowedExternalOrigins) ||
    !Array.isArray(localAllowedExternalOrigins) ||
    !Array.isArray(allowedElements)
  ) {
    throw new RebisError('CONFIG_SCHEMA', 'HTML policy lists must be arrays');
  }

  const manifestOrigins = new Set(allowedExternalOrigins);
  const localOrigins = new Set(localAllowedExternalOrigins);
  const parsedSelectors = allowedElements.map(parseAllowedSelector);
  const html = decodeHtml(input);
  // Se usa `parse(html)` sin opciones: parse5 mantiene `scriptingEnabled: true`,
  // igual que un navegador con JS activo. Por eso `<noscript>` se parsea como
  // texto crudo y su contenido no genera nodos ni hallazgos. No pasar
  // `scriptingEnabled: false`: cambiaría el árbol y el hash.
  const document = parse(html);

  const projection = [];
  const inlineHashes = new Set();
  const externalResources = [];
  const findings = [];

  // Busca el primer selector local que exime el elemento. Devuelve el selector
  // para el reporte o `null` si no está eximido.
  function findExemption(node) {
    for (const parsed of parsedSelectors) {
      if (matchesAllowedSelector(node, parsed)) return parsed.selector;
    }
    return null;
  }

  // Registra una regla de rechazo que puede convertirse en WARN si el elemento
  // coincide con `allowedElements`.
  function addDenyFinding(code, node, details = {}) {
    const selector = findExemption(node);
    const finding = {
      code,
      ...details,
      status: selector === null ? 'FAIL' : 'WARN',
      subject: elementSubject(node),
    };
    if (selector !== null) {
      finding.exemption = 'ALLOWED_ELEMENT';
      finding.selector = selector;
    }
    findings.push(finding);
  }

  // Registra un fallo de proyección que no es una regla de §7 y por tanto no
  // lo exime `allowedElements` (por ejemplo, un `crossorigin` inválido).
  function addFailure(code, node, details = {}) {
    findings.push({
      code,
      ...details,
      status: 'FAIL',
      subject: elementSubject(node),
    });
  }

  // Clasifica un origen externo frente a las dos listas permitidas.
  function classifyOrigin(origin) {
    if (manifestOrigins.has(origin)) return { status: 'OK', allowedBy: 'manifest' };
    if (localOrigins.has(origin)) return { status: 'WARN', allowedBy: 'local' };
    return { status: 'FAIL', allowedBy: null };
  }

  // Aplica la política de origen a reglas de rechazo de elementos externos.
  function addExternalDeny(code, node, attributeName, origin) {
    const classification = classifyOrigin(origin);
    if (classification.status === 'OK') return;

    if (classification.status === 'WARN') {
      findings.push({
        code,
        status: 'WARN',
        subject: elementSubject(node),
        attribute: attributeName,
        origin,
        exemption: 'LOCAL_EXTERNAL_ORIGIN',
      });
      return;
    }
    addDenyFinding(code, node, { attribute: attributeName, origin });
  }

  // Lee los atributos normalizados de una entrada de proyección. Si
  // `crossorigin` es inválido registra el fallo y devuelve `null` para omitir
  // la entrada (la verificación falla de todos modos).
  function readProjectionAttributes(node, tag) {
    const crossorigin = normalizeCrossorigin(getAttribute(node, 'crossorigin'));
    if (crossorigin.error) {
      addFailure('HTML_INVALID_CROSSORIGIN', node, { attribute: 'crossorigin' });
      return null;
    }

    return {
      integrity: normalizeIntegrity(getAttribute(node, 'integrity')),
      crossorigin: crossorigin.value,
      type: normalizeType(getAttribute(node, 'type')),
      rel: tag === 'link' ? parseRel(getAttribute(node, 'rel')).rel : null,
    };
  }

  function processScriptSource(node, rawValue) {
    const resolved = resolveUrlAttribute(rawValue, node, 'src', baseUrl, baseOrigin, addFailure);
    if (resolved === null) return;

    const attributes = readProjectionAttributes(node, 'script');
    if (attributes === null) return;

    if (!resolved.sameOrigin) {
      const classification = classifyOrigin(resolved.url.origin);
      externalResources.push({
        tag: 'script',
        url: resolved.url.href,
        origin: resolved.url.origin,
        subject: elementSubject(node),
        status: classification.status,
        allowedBy: classification.allowedBy,
      });
      return;
    }

    const pathname = canonicalSameOriginPath(rawValue, resolved.url);
    if (pathname === null) {
      addFailure('HTML_INVALID_PATH', node, { attribute: 'src' });
      return;
    }

    projection.push({
      tag: 'script',
      url: pathname,
      integrity: attributes.integrity,
      crossorigin: attributes.crossorigin,
      type: attributes.type,
      rel: null,
    });
  }

  function processLink(node) {
    const relInfo = parseRel(getAttribute(node, 'rel'));
    if (!isExecutableLink(relInfo.tokens, node)) return;

    const href = getAttribute(node, 'href');
    if (href === undefined) return;
    if (dangerousSchemeCode(href) !== null) return;

    const resolved = resolveUrlAttribute(href, node, 'href', baseUrl, baseOrigin, addFailure);
    if (resolved === null) return;

    const attributes = readProjectionAttributes(node, 'link');
    if (attributes === null) return;

    if (!resolved.sameOrigin) {
      const classification = classifyOrigin(resolved.url.origin);
      externalResources.push({
        tag: 'link',
        url: resolved.url.href,
        origin: resolved.url.origin,
        subject: elementSubject(node),
        status: classification.status,
        allowedBy: classification.allowedBy,
      });
      return;
    }

    const pathname = canonicalSameOriginPath(href, resolved.url);
    if (pathname === null) {
      addFailure('HTML_INVALID_PATH', node, { attribute: 'href' });
      return;
    }

    projection.push({
      tag: 'link',
      url: pathname,
      integrity: attributes.integrity,
      crossorigin: attributes.crossorigin,
      type: attributes.type,
      rel: attributes.rel,
    });
  }

  function processElement(node) {
    const tag = (node.tagName || '').toLowerCase();
    const namespace = node.namespaceURI || HTML_NAMESPACE;
    const dangerousAttributes = new Set();

    if (tag === 'base') addDenyFinding('HTML_BASE', node);

    if (tag === 'meta' && namespace === HTML_NAMESPACE) {
      const httpEquiv = getAttribute(node, 'http-equiv');
      if (httpEquiv !== undefined && httpEquiv.trim().toLowerCase() === 'refresh') {
        addDenyFinding('HTML_META_REFRESH', node);
      }
    }

    for (const attribute of node.attrs ?? []) {
      const localName = attributeLocalName(attribute);

      if (localName.startsWith('on')) {
        addDenyFinding('HTML_INLINE_HANDLER', node, { attribute: localName });
      }

      if (URL_ATTRIBUTES.has(localName)) {
        const schemeCode = dangerousSchemeCode(attribute.value);
        if (schemeCode !== null) {
          dangerousAttributes.add(localName);
          addDenyFinding(schemeCode, node, { attribute: localName });
        }
      }

      if (tag === 'iframe' && localName === 'srcdoc') {
        addDenyFinding('HTML_SRCDOC', node);
      }
    }

    if (tag === 'script') {
      if (namespace !== HTML_NAMESPACE) {
        addDenyFinding('HTML_SVG_SCRIPT', node);
        return;
      }

      if (hasAttribute(node, 'src')) {
        if (!dangerousAttributes.has('src')) {
          processScriptSource(node, getAttribute(node, 'src'));
        }
        return;
      }

      const type = normalizeType(getAttribute(node, 'type'));
      if (type === null || EXECUTABLE_INLINE_TYPES.has(type)) {
        inlineHashes.add(sha384Sri(textContent(node)));
      }
      return;
    }

    if (tag === 'link' && namespace === HTML_NAMESPACE) {
      processLink(node);
      return;
    }

    if (tag === 'iframe' && namespace === HTML_NAMESPACE) {
      if (dangerousAttributes.has('src')) return;
      const src = getAttribute(node, 'src');
      if (src === undefined) return;

      const resolved = resolveUrlAttribute(src, node, 'src', baseUrl, baseOrigin, addFailure);
      if (resolved === null) return;

      if (resolved.sameOrigin) {
        // Un iframe al mismo origen también puede cargar HTML no verificado.
        addDenyFinding('HTML_EXTERNAL_FRAME', node, {
          attribute: 'src',
          origin: resolved.url.origin,
        });
      } else {
        addExternalDeny('HTML_EXTERNAL_FRAME', node, 'src', resolved.url.origin);
      }
      return;
    }

    if ((tag === 'object' || tag === 'embed') && namespace === HTML_NAMESPACE) {
      const attributeName = tag === 'object' ? 'data' : 'src';
      if (dangerousAttributes.has(attributeName)) return;
      const rawValue = getAttribute(node, attributeName);
      if (rawValue === undefined) return;

      const resolved = resolveUrlAttribute(
        rawValue,
        node,
        attributeName,
        baseUrl,
        baseOrigin,
        addFailure,
      );
      if (resolved === null) return;
      if (resolved.sameOrigin) {
        // Igual que un iframe, un object/embed al mismo origen puede cargar
        // HTML u otro contenido activo que la proyección no cubre.
        addDenyFinding('HTML_EXTERNAL_EMBED', node, {
          attribute: attributeName,
          origin: resolved.url.origin,
        });
      } else {
        addExternalDeny('HTML_EXTERNAL_EMBED', node, attributeName, resolved.url.origin);
      }
      return;
    }

    if (tag === 'form' && namespace === HTML_NAMESPACE) {
      if (dangerousAttributes.has('action')) return;
      const action = getAttribute(node, 'action');
      if (action === undefined) return;

      const resolved = resolveUrlAttribute(action, node, 'action', baseUrl, baseOrigin, addFailure);
      if (resolved === null) return;
      if (!resolved.sameOrigin) {
        addExternalDeny('HTML_EXTERNAL_FORM', node, 'action', resolved.url.origin);
      }
    }
  }

  function visitChildren(parent) {
    for (const child of parent.childNodes ?? []) visitNode(child);
  }

  function visitNode(node) {
    if (!node || typeof node !== 'object') return;
    if (node.tagName) {
      processElement(node);
      // `<template>` guarda sus hijos en `content` (DocumentFragment); se
      // recorre igual que el resto para no ocultar scripts ni handlers.
      if (node.content) visitChildren(node.content);
      visitChildren(node);
      return;
    }
    visitChildren(node);
  }

  visitNode(document);

  projection.sort(compareProjectionEntries);
  const canonical = canonicalizeJson(projection);

  return {
    projection,
    inlineScripts: sortedUnique(inlineHashes),
    htmlProjection: sha384Sri(canonical),
    externalResources,
    findings,
  };
}
