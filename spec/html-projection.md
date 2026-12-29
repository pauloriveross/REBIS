# Proyección de seguridad del HTML

Destino en el repo: `spec/html-projection.md` · Versión 0.1 (borrador para revisar antes de la semana 2)

Define exactamente qué se extrae de `index.html`, cómo se normaliza, cómo se ordena y cómo se hashea. `manifest-v2.md` §6 describe la idea; este documento fija la serialización que implementa `@rebis/core` y que ejecutan el CLI, la plataforma web y el Service Worker.

## 1. Entrada

- Se analiza **solo** la página `/` (el `index.html` servido). Las rutas SPA que devuelven el mismo HTML no se verifican por separado en v1.
- El HTML se parsea con `parse5` y se trabaja sobre el árbol resultante, no sobre los bytes crudos. El charset se resuelve según el propio HTML; si no se puede decodificar, `FAIL (HTML_UNDECODABLE)`. Se acepta `string` o bytes (`Uint8Array`, `ArrayBuffer`, `DataView`). Para bytes: se respeta el BOM (UTF-8, UTF-16LE, UTF-16BE) y, si no hay BOM, se busca `<meta charset>` / `<meta http-equiv="content-type">` en los primeros 1024 bytes con un pre-scan que ignora comentarios, declaraciones y el contenido de elementos rawtext (`script`, `style`, `textarea`, `title`, `xmp`, `iframe`, `noembed`, `noframes`, `noscript`, `plaintext`); si no hay declaración, se usa `utf-8`. La decodificación es estricta (`fatal: true`). Un string de entrada o un texto decodificado que contenga NUL (`U+0000`) se rechaza con `HTML_UNDECODABLE`: es la señal típica de UTF-16 sin BOM decodificado como UTF-8, que dejaría una proyección vacía y un hash falso. Un charset desconocido también da `HTML_UNDECODABLE`.
- El contenido de `<noscript>` se trata como texto crudo, igual que un navegador con JavaScript activado: `parse5` se invoca como `parse(html)` sin opciones (`scriptingEnabled: true` por defecto). Pasar `scriptingEnabled: false` cambiaría el árbol y el hash; no debe hacerse.
- El charset se resuelve ANTES de parsear; el árbol de `parse5` resultado de `parse(html)` es la única fuente de nodos, atributos y texto.
- `parse5` se declara en `dependencies` de `@rebis/core` (no en `devDependencies`) y se importa solo desde su entrypoint raíz (`parse5`). No se usa `parse5-htmlparser2-tree-adapter` ni APIs de Node en el código compartido, para que el bundle de `@rebis/sw-verifier` funcione en navegador/Service Worker.
- No se ejecuta JavaScript ni se renderiza el DOM. La proyección es estática.
- Los comentarios y los atributos `data-cf-*` se ignoran.
- El contenido de `<template>` **no** se ignora: aunque no se ejecuta al parsear, una SPA o un script atacante puede clonar `template.content` e insertarlo en el DOM. Se recorre su `DocumentFragment` (en `parse5`, la propiedad `content` del nodo `template`) con las mismas reglas que el resto del documento, de modo que cualquier `script`, URL o atributo `on*` oculto quede proyectado o rechazado.

## 2. Entradas de la proyección

La proyección es un arreglo con una entrada por cada:

- `<script src>` cuyo `src` resuelve al **mismo origen**.
- `<link href>` cuyo `href` resuelve al **mismo origen** y cuyo `rel` es ejecutable: `stylesheet`, `modulepreload`, o `preload` con `as` en `script` o `style`.

Un `<script src>` del mismo origen entra en la proyección **sin filtrar por `type`**: el filtro de tipos ejecutables de §5 aplica solo a los scripts inline. Así, un cambio a `type="text/rocketscript"` o similar no hace desaparecer el script de la proyección de forma silenciosa.

Cada entrada es un objeto con exactamente estas claves:

| Clave | Tipo | Regla |
| --- | --- | --- |
| `tag` | string | `"script"` o `"link"` |
| `url` | string | `pathname` normalizado, empieza por `/` |
| `integrity` | string \| null | Valor del atributo, normalizado; `null` si falta |
| `crossorigin` | string \| null | `"anonymous"` o `"use-credentials"`; `null` si falta |
| `type` | string \| null | Tipo en minúsculas; `null` si falta o está vacío |
| `rel` | string \| null | Solo para `link`; tokens ordenados; `null` para `script` |

Se usa `null`, no la ausencia de la clave, para que la serialización JCS sea estable. Un objeto con una clave ausente y otro con `null` producirían hashes distintos; el spec prohíbe la ambigüedad.

Ejemplo:

```json
[
  {
    "tag": "link",
    "url": "/assets/index-D8x9kL.css",
    "integrity": "sha384-...",
    "crossorigin": "anonymous",
    "type": null,
    "rel": "stylesheet"
  },
  {
    "tag": "script",
    "url": "/assets/index-D8x9kL.js",
    "integrity": "sha384-...",
    "crossorigin": null,
    "type": "module",
    "rel": null
  }
]
```

### 2.1 Qué queda fuera

- `<script>` sin `src`: se trata en §5.
- `script` y `link` de otro origen: no entran en la proyección; se evalúan con `HTML_EXTERNAL` contra `allowedExternalOrigins`.
- `link` con `rel` `icon`, `manifest`, `canonical`, `alternate`, `prefetch`, `dns-prefetch` o `preconnect`: no son ejecutables, no entran en la proyección ni en `externalResources` (tampoco generan hallazgos). Es deliberado: `prefetch`, `dns-prefetch` y `preconnect` no ejecutan código; un auditor que quiera vigilar filtraciones de metadatos hacia orígenes externos lo hace fuera de v1.
- `link rel=preload` con `as` distinto de `script` o `style`: no entra.
- `link rel=modulepreload`: entra.
- Atributos no listados (`async`, `defer`, `media`, `nonce`, `fetchpriority`, etc.): no entran. No cambian el código que se ejecuta.
- `srcset` de imágenes: fuera de alcance; las imágenes no se ejecutan.

## 3. Normalización de URL

1. Si el documento tiene un `<base>` (también dentro de `<template>`), se rechaza antes de proyectar (`HTML_DENY_RULE`); por eso no hay que resolver contra una base distinta.
2. La URL del documento es `https://<dominio>/`, con el dominio canónico normalizado.
3. Una URL relativa se resuelve contra esa base.
4. Se considera **mismo origen** solo si el esquema es `https`, el host es exactamente el dominio canónico y el puerto es el 443 (implícito o explícito). `www.tudominio.cl` no es el mismo origen que `tudominio.cl`.
5. Se conserva el `pathname` serializado por el parser WHATWG URL, con el porcentaje en mayúsculas. No se decodifica.
6. Se descartan `query` y `fragment`. La Query no forma parte de la ruta del manifiesto; si cambia, el hash del asset sigue protegiendo los bytes.
7. Se rechazan los segmentos `.` y `..` (`HTML_INVALID_PATH`), incluidos los ocultos tras backslash o codificación porcentual (`%2e`, `%2e%2e`) y los valores con espacios exteriores o controles tras el recorte. Un `pathname` que no empiece por `/` es inválido. El doble encoding (`%252e%252e`) no es un dot segment para WHATWG y se conserva literal en el `pathname`. Los valores con esquema no especial (`foo:bar/../baz.js`, `foo:..`) se resuelven como URL absoluta de origen `null` y se clasifican como recurso externo `FAIL`, no como ruta del mismo origen.
8. Un `src`/`href` vacío es `HTML_EMPTY_URL` (`FAIL`).
9. Para clasificar esquemas peligrosos en `href`, `src`, `action`, `formaction` y `data`, se toma el valor del atributo ya decodificado por `parse5` y se normaliza con `value.replace(/[\x00-\x20\x7f]+/g, '').toLowerCase()`. Se rechazan `javascript:` y `vbscript:` (`HTML_JAVASCRIPT_URL`), y `data:` y `blob:` (`HTML_DENY_RULE`). Esta limpieza se usa solo para detectar el esquema; la resolución de URLs y el cálculo del `pathname` usan el valor original con el parser WHATWG. `srcdoc` se rechaza siempre (§7).
10. Un `src`/`href` que resuelve a otro origen no entra en la proyección; se evalúa como externo.

## 4. Normalización de atributos

- `integrity`: se recorta, se colapsan los espacios internos a uno y se conserva el orden de los hashes. Si queda vacío, es `null`. No se valida el formato aquí; el chequeo de assets lo hace.
- `crossorigin`: se pasa a minúsculas. Ausente → `null`; presente sin valor o con valor vacío → `"anonymous"`; `"anonymous"` → `"anonymous"`; `"use-credentials"` → `"use-credentials"`; cualquier otro valor → `FAIL (HTML_INVALID_CROSSORIGIN)`. La ausencia del atributo se conserva como `null` y no se equipara a `"anonymous"`: son estados distintos en la proyección. Regla estricta de REBIS: a diferencia del fallback del navegador, que trata un valor inválido como `"anonymous"`, aquí se rechaza para no aceptar atributos malformados en silencio. `build`, `verify`, la web y el Service Worker deben compartir exactamente esta normalización desde `@rebis/core`.
- `type`: se recorta y se pasa a minúsculas. Vacío → `null`.
- `rel`: solo en `link`. Se pasa a minúsculas, se separa por espacios, se ordenan los tokens y se unen con un espacio. Vacío → `null`. En `script` siempre es `null`.
- Los atributos duplicados en el HTML: `parse5` conserva el primero; se usa ese. Un HTML con atributos duplicados es válido para el parser, no para el spec; se documenta como limitación.

## 5. Scripts inline

Un `<script>` sin `src` es inline. Solo se consideran **ejecutables** estos `type`:

- Ausente o vacío.
- `text/javascript`, `application/javascript`.
- `text/ecmascript`, `application/ecmascript`.
- `module`.

Cualquier otro `type` (`application/json`, `application/ld+json`, `text/template`, `text/x-handlebars-template`, etc.) es **no ejecutable** y no se registra. Esto es deliberado: si un atacante cambia un bloque de datos a `type="text/javascript"`, su hash no estará en `inlineScripts` y el chequeo dará `FAIL`.

Reglas:

1. Si el `<script>` tiene `src`, su contenido inline se ignora (el navegador también lo ignora).
2. El hash se calcula sobre `textContent` tal como lo entrega `parse5`, es decir, el texto crudo del elemento. En `<script>` no se decodifican entidades HTML; `&amp;` dentro del script es literal. El parser normaliza los saltos de línea CRLF y CR a LF; el hash usa esa forma.
3. Se codifica en UTF-8 y se calcula SHA-384; el resultado es `sha384-…`.
4. Se incluyen los scripts inline vacíos: su hash es el de la cadena vacía.
5. `inlineScripts` se ordena y se deduplica. El orden es lexicográfico por el string SRI completo.
6. En vivo, cada script inline ejecutable debe cumplir:
   - Su hash está en `inlineScripts` → `OK`.
   - Solo está en `allowedInlineHashes` de la configuración → `WARN`.
   - No está en ninguna → `FAIL`.
7. Un script inline que en el build era no ejecutable y en vivo pasa a ejecutable no tiene hash permitido → `FAIL`. Es el caso de un JSON-LD convertido en JavaScript.
8. `build` añade a la CSP un `'sha384-…'` por cada entrada de `inlineScripts`; sin eso, la CSP bloquearía los scripts legítimos.

### 5.1 Scripts en SVG y MathML

Un `<script>` dentro de `<svg>` o `<math>` también puede ejecutarse. La proyección HTML no lo cubre, así que en v1 se **rechaza** con `HTML_SVG_SCRIPT` (`FAIL`), salvo que el elemento completo esté en `allowedElements` (→ `WARN`). Un dApp que necesite SVG con script debe justificarlo; es un caso raro y peligroso.

## 6. Orden y hash

1. Se construye el arreglo con **todas** las entradas, sin deduplicar. Un `script` repetido en el documento aparece dos veces; el navegador lo ejecuta dos veces, y el hash debe reflejarlo.
2. Se ordena con este comparador, estable:
   1. `tag` ascendente por unidades de código UTF-16 (`link` antes que `script`).
   2. `url` ascendente por unidades de código UTF-16.
   3. `integrity`: `null` antes que cualquier string; los strings, ascendente.
   4. `crossorigin`, `type`, `rel`: mismo criterio null-first y luego ascendente.
3. Se serializa el arreglo con RFC 8785 (JCS).
4. Se codifica en UTF-8 y se calcula SHA-384.
5. `htmlProjection = "sha384-" + base64(hash)`.

JCS ordena las claves de cada objeto por unidades de código UTF-16; el orden del arreglo lo fija el comparador de §6.2, no JCS. Esto es importante: JCS **no** ordena arreglos.

## 7. Reglas de rechazo

Además de la proyección, se aplican reglas que no hashean nada. Si se cumplen, el resultado es `FAIL (HTML_DENY_RULE)` con el `subject` del elemento.

| Regla | Condición | Código |
| --- | --- | --- |
| `<base>` | Cualquier `<base>` | `HTML_BASE` |
| Meta refresh | `<meta http-equiv="refresh">` | `HTML_META_REFRESH` |
| iframe externo | `<iframe src>` a un origen no permitido | `HTML_EXTERNAL_FRAME` |
| object/embed | `<object data>` o `<embed src>` (mismo origen o origen no permitido) | `HTML_EXTERNAL_EMBED` |
| Formulario externo | `<form action>` a un origen no permitido | `HTML_EXTERNAL_FORM` |
| Atributo `on*` | Cualquier atributo que empiece por `on` y no esté eximido por `allowedElements` | `HTML_INLINE_HANDLER` |
| URL `javascript:` o `vbscript:` | En `href`, `src`, `action`, `formaction` o `data`, tras eliminar controles/espacios ASCII y pasar a minúsculas | `HTML_JAVASCRIPT_URL` |
| URL `data:` o `blob:` | En `href`, `src`, `action`, `formaction` o `data`, con la misma normalización | `HTML_DENY_RULE` |
| `srcdoc` | `<iframe srcdoc>` | `HTML_SRCDOC` |
| Script en SVG/MathML | `<script>` en namespace SVG o MathML | `HTML_SVG_SCRIPT` |

- “Origen no permitido” significa que el origen no está en `allowedExternalOrigins` del manifiesto ni en el de la configuración local. Si está solo en la configuración local, el resultado es `WARN`, no `FAIL`.
- Los atributos `on*` que ya existían en el build se registran en `allowedElements`; si no, cualquier `onclick` legítimo daría `FAIL`.
- `srcdoc` se rechaza siempre en v1: permite inyectar un documento completo con scripts sin que la proyección lo vea.
- Los `<iframe>` al mismo origen también se rechazan si no están en `allowedElements`: un iframe same-origin puede cargar otro HTML no verificado.
- Los `<object data>` y `<embed src>` se rechazan igual que un `<iframe>`, incluso al mismo origen: pueden cargar HTML u otro contenido activo que la proyección no cubre. Solo se eximen con `allowedElements` (→ `WARN (ALLOWED_ELEMENT)`).

## 8. `allowedElements`

`allowedElements` es una lista local de selectores CSS que exime una regla de rechazo. No afecta a la proyección ni a `inlineScripts`.

- Se admiten selectores compuestos simples: `tag`, `#id`, `.clase` y `[attr=valor]`, combinados sin espacios ni combinadores. Nada de `:has`, `:not`, descendientes ni comas.
- Un elemento que coincide con un selector eximido produce `WARN (ALLOWED_ELEMENT)`, no `OK`.
- La lista vive en `integrity.config.json`, no en el manifiesto: es una decisión del auditor. Un verificador sin esa lista dará `FAIL`.
- El build no rellena `allowedElements` automáticamente. Si un elemento legítimo dispara una regla, el humano lo añade con una justificación en el README o en el commit.
- Un selector demasiado amplio (`iframe`, `[onclick]`) puede eximir una inyección; se revisa en el PR.

## 9. Chequeos en `verify`

| Chequeo | Comparación |
| --- | --- |
| `HTML_PROJECTION` | `htmlProjection` calculado en vivo = `htmlProjection` del manifiesto |
| `HTML_INLINE` | Cada script inline ejecutable está en `inlineScripts` (`OK`) o en `allowedInlineHashes` (`WARN`) |
| `HTML_EXTERNAL` | Cada `script`/`link` externo está en `allowedExternalOrigins` del manifiesto (`OK`) o en el de la configuración (`WARN`) |
| `HTML_DENY_RULE` | Ninguna regla de §7 se cumple; si se cumple y hay `allowedElements`, `WARN` |

La tabla de decisión completa está en `cli-output.md` §3.

## 10. Fixtures y vectores

Fixtures mínimos en `fixtures/`:

- Cloudflare con Rocket Loader y Auto Minify apagados (el caso esperado).
- Cloudflare con Rocket Loader encendido. Rocket Loader debe permanecer **desactivado**: reescribe `<script src="/assets/app.js">` como `<script type="text/rocketscript" data-rocketsrc="/assets/app.js">` e inyecta su propio loader externo, por lo que altera dinámicamente la ejecución y cambia la proyección (`htmlProjection`/`inlineScripts`). El fixture debe fallar con `HTML_PROJECTION`/`HTML_INLINE`; no se admite `data-rocketsrc` como sustituto de `src`.
- Cloudflare con Web Analytics/Insights (inyecta un script externo; debe estar en `allowedExternalOrigins`).
- Netlify y Cloudflare Pages sin inyecciones.
- Un fixture por cada regla de rechazo de §7.
- Un fixture con `script` duplicado, uno con inline `module`, uno con JSON-LD y uno con script en SVG.
- Rutas con unicode y con porcentaje en mayúsculas.

Vectores en `core/test-vectors.json` bajo `htmlProjection`:

```json
{
  "htmlProjection": [
    {
      "fixture": "cloudflare-clean.html",
      "expected": ["{...entrada 1...}", "{...entrada 2...}"],
      "hash": "sha384-..."
    }
  ]
}
```

Los valores de `hash` se generan con una herramienta independiente (Node con SHA-384 y una implementación JCS de referencia) y se contrastan con el fixture; no se copian de la salida de `core`.

## 11. Decisiones abiertas

- **`rel` en la proyección:** sí, decidido. Cambiar `stylesheet` por `modulepreload` altera el comportamiento.
- **Scripts en SVG/MathML:** rechazados en v1. Si un dApp real lo necesita, se abre un ADR con una allowlist por hash.
- **`srcdoc`:** rechazado siempre en v1.
- **`allowedElements` con selectores:** suficiente para v1. Una allowlist por hash de elemento sería más estricta, pero más incómoda de mantener; se evalúa si aparece un caso real.
- **Multipágina:** v1 solo `/`; v2 exige un mapa de proyecciones por ruta.
- **Atributos `async`/`defer`:** no se proyectan. No ejecutan código nuevo; solo cambian el orden. Se documenta como limitación.
