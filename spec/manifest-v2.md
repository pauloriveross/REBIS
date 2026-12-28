# Especificación del manifiesto v2 y de `integrity.config.json`

Destino en el repo: `spec/manifest-v2.md` · Versión 0.1 (borrador para revisar antes de la semana 2)

Este documento define qué contiene el manifiesto, cómo se canonicaliza y se hashea, y qué reglas aplica la proyección del HTML. `packages/core` lo implementa, y `core/test-vectors.json` lo ejecutan el CLI, la plataforma web y el Service Worker.

## 1. Campos del manifiesto

| Campo | Tipo | Regla |
| --- | --- | --- |
| `schema` | entero | Siempre `2` |
| `chainId` | entero | `8453` (Base) o `84532` (Base Sepolia) |
| `registry` | string | Dirección en minúsculas, `0x` + 40 hex |
| `domain` | string | Dominio normalizado (ver §2) |
| `version` | string | Identificador del release, por ejemplo el hash corto del commit; ≤ 64 bytes |
| `builtAt` | string | ISO 8601 en UTC, con segundos y sufijo `Z`, **sin milisegundos**: `2026-11-23T20:00:00Z`; no puede ser futuro más allá de `clockSkewSeconds` |
| `assets` | objeto | Clave: ruta (ver §4). Valor: `sha384-` + base64 estándar con relleno |
| `htmlProjection` | string | SRI SHA-384 de la proyección canonicalizada del HTML |
| `inlineScripts` | arreglo | Hashes SRI de los `<script>` inline presentes en el build; ordenado y sin duplicados |
| `allowedExternalOrigins` | arreglo | Orígenes `https://host` permitidos; ordenado y sin duplicados |

No hay números de punto flotante en el manifiesto, así que la serialización numérica de JCS no entra en juego.

## 2. Normalización de dominio

1. Quitar espacios y el punto final.
2. Pasar a minúsculas.
3. Convertir a punycode (IDNA 2008 en modo estricto, sin transitional).
4. Rechazar dominios que contengan puerto, esquema, ruta o `*`.

Resultados esperados (se convierten en vectores):

| Entrada | Salida |
| --- | --- |
| `TuDominio.cl` | `tudominio.cl` |
| `tudominio.cl.` | `tudominio.cl` |
| `MÜNCHEN.de` | `xn--mnchen-3ya.de` |
| `xn--mnchen-3ya.de` | `xn--mnchen-3ya.de` |

No se exige TLD: se acepta un dominio de una sola etiqueta (p. ej. `localhost` para desarrollo o tests). El patrón ASCII de `core`, el de `spec/schemas/manifest.schema.json` y `_validateDomain` en `contracts/src/WebIntegrityRegistry.sol` son coherentes en esto (`*` final en lugar de `+`). Si se decidiera exigir TLD obligatorio, debe cambiarse a la vez esta sección, el JSON Schema y el contrato.

El dominio es el **host canónico** verificado. `www.tudominio.cl` y `tudominio.cl` son dos proyectos distintos. Se registra el canónico, y la redirección del otro no se sigue (ver §8).

## 3. Archivos que entran en `assets`

Entran los archivos que el navegador ejecuta o interpreta como parte de la app: `.js`, `.mjs`, `.css`, `.wasm`, `.webmanifest` y el service worker. `index.html` no va en `assets`: se cubre con `htmlProjection`.

Quedan fuera: `.map`, `.DS_Store`, `_headers`, `_redirects`, `_worker.js`, imágenes y fuentes. Estos dos últimos se activan con `--include-media`, y entonces el verificador necesita decidir cómo tratar las respuestas parciales (ver §10).

Se hashean los **bytes ya decodificados**: el verificador descarga con `fetch`, que descomprime `Content-Encoding` automáticamente. Nunca se hashean los bytes comprimidos.

## 4. Rutas

- Empiezan con `/`; son el `pathname` ya serializado por el parser WHATWG del sitio; sin query ni fragmento y sin caracteres que el parser recodificaría (por ejemplo `"`, `<`, `^`, `` ` ``, `{` o `}`).
- Distinguen mayúsculas y minúsculas.
- Los caracteres no ASCII van codificados en porcentaje, con hex en mayúsculas.
- No pueden contener segmentos `.` ni `..`, tampoco en sus formas percent-encoded (`%2E`, `%2E%2E`, `.%2E`, `%2E.`).
- Una ruta que resuelva a otro origen se rechaza.
- El verificador no añade query de cache-busting. Usa `cache: "no-store"` y `Cache-Control: no-cache`. La opción `--bust` añade un parámetro aleatorio y avisa de que puede evadir la caché real de los usuarios.

## 5. Canonicalización y hash

1. Ordenar y deduplicar `inlineScripts` y `allowedExternalOrigins` (JCS ordena las claves de los objetos, **no** los arreglos).
2. Serializar con RFC 8785 (JCS) usando `canonicalize`.
3. `manifestHash = keccak256(utf8(canonical))`, en `0x` + 64 hex minúsculas.
4. Los SRI se calculan con SHA-384, por ejemplo `openssl dgst -sha384 -binary archivo | openssl base64 -A`.
5. El manifiesto se sirve en `/sri-manifest.json`; la ruta es fija y no se descubre por TXT (`artifacts.md` §2).

JCS ordena las claves por unidades de código UTF-16. Con rutas unicode eso difiere del orden por bytes UTF-8, y es un caso que los vectores deben cubrir.

`registry` forma parte del string exacto que se canonicaliza y hashea: debe venir en minúsculas (`0x` + 40 hex) y no se normaliza en silencio. El CLI que genere manifiestos debe emitirlo con `.toLowerCase()`.

## 6. Proyección del HTML

Se parsea `index.html` con `parse5`. La proyección es un arreglo de entradas, una por cada `script[src]` y `link[href]` del mismo origen. La serialización exacta, el orden, los scripts inline y las reglas de rechazo están en [`html-projection.md`](html-projection.md).

```json
{ "tag": "script", "url": "/assets/index-D8x9kL.js", "integrity": "sha384-...", "crossorigin": "anonymous", "type": "module", "rel": null }
```

- Orden: por `tag`, luego `url`, luego el resto de campos.
- `rel` solo aplica a `link`. **Propuesta de cambio al plan:** incluir `rel`, porque cambiar `stylesheet` por `modulepreload` o por otra relación altera el comportamiento del navegador.
- Se considera "mismo origen" a una URL relativa o absoluta con el mismo host canónico. Se normaliza a `pathname`.
- Se ignoran los atributos `data-cf-*`.
- Los `<script>` inline se hashean con SHA-384 sobre los bytes exactos entre las etiquetas, igual que en una CSP.

### Reglas de rechazo (propuesta, no estaba en el plan)

La proyección actual solo mira `script` y `link`. Una inyección típica usaría otros vectores, así que además se aplican reglas de rechazo que no hashean nada y dan `FAIL` si se cumplen:

- Cualquier elemento `<base>`.
- `<meta http-equiv="refresh">`.
- `<iframe>`, `<object>` o `<embed>` hacia un origen no permitido.
- Atributos `on*` (`onclick`, `onerror`, etc.) que no existieran en el build.
- URLs `javascript:` en cualquier atributo `href` o `src`.
- Un `<form action>` hacia un origen no permitido.

Para que no den falsos positivos, el build registra los que ya existían legítimamente en `allowedInlineHashes` o en una lista `allowedElements` de la configuración.

## 7. `integrity.config.json`

```json
{
  "schema": 1,
  "domain": "tudominio.cl",
  "chainId": 8453,
  "registry": "0x...",
  "projectId": "0x...",
  "adminOriginal": "0x...",
  "adminPinned": "0x...",
  "graceWindowSeconds": 1800,
  "allowedExternalOrigins": ["https://static.cloudflareinsights.com"],
  "allowedInlineHashes": [],
  "allowedElements": [],
  "includeMedia": false,
  "limits": { "maxAssets": 500, "maxAssetBytes": 20971520, "maxRedirects": 3 },
  "csp": {
    "mode": "report-only",
    "allowInlineStyles": false,
    "directives": {
      "connect-src": ["https://mainnet.base.org"],
      "img-src": [],
      "font-src": []
    }
  }
}
```

- `adminPinned` y `projectId` son lo que `watch` fija para no confiar en el TXT.
- `graceWindowSeconds` por defecto es 1800 (30 minutos): el doble del intervalo de `watch`, para tolerar un cron retrasado.

Este bloque es el subconjunto de identidad y límites. Los campos de red (`rpc`, `dns`), `watch`, `profiles`, los límites nuevos y las reglas de validación están en [`config.md`](config.md); el JSON Schema es [`schemas/config.schema.json`](schemas/config.schema.json).

## 8. Casos del mundo real

| Caso | Tratamiento |
| --- | --- |
| SPA con fallback a `index.html` en rutas internas | Solo se verifica `/`; las otras rutas devuelven el mismo HTML. Limitación documentada |
| Sitio multipágina | v1 solo cubre `/`. Cubrir más páginas exige ampliar `htmlProjection` a un mapa por ruta: va a v2 |
| `/` y `/index.html` | Se consideran la misma página; se verifica `/` |
| Slash final en rutas de assets | No se normaliza: la ruta es la que referencia el HTML |
| `www` → apex (o al revés) | La redirección a otro host es `FAIL` con mensaje claro. Se verifica el host canónico por separado |
| Staging vs producción | Dominios distintos, proyectos distintos. Para ensayos se usa Base Sepolia |
| Rollback legítimo | Se reancla el manifiesto antiguo (ver contrato §7) |
| `Content-Encoding` | Se hashea el cuerpo decodificado |
| Respuestas `206` (rangos) | El verificador siempre pide el recurso completo |
| `builtAt` futuro o posterior al release | `ERROR` (`BUILT_AT_IN_FUTURE` / `BUILT_AT_AFTER_ANCHOR`); para la ventana de gracia, `reference` se recorta a `now` |

## 9. Vectores de prueba (`core/test-vectors.json`)

Formato propuesto:

```json
{
  "domain": [{ "input": "MÜNCHEN.de", "expected": "xn--mnchen-3ya.de" }],
  "projectId": [{ "domain": "tudominio.cl", "admin": "0x...", "expected": "0x..." }],
  "jcs": [{ "input": { "...": "..." }, "expected": "..." }],
  "manifestHash": [
    { "manifest": { "...": "..." }, "expectedCanonical": "{...}", "expected": "0x..." }
  ],
  "htmlProjection": [{ "fixture": "cloudflare-rocket-off.html", "expected": ["..."] }]
}
```

Reglas para generarlos:

- Los valores de `projectId` y de `manifestHash` **no se calculan a mano ni con el propio `core`**. Se generan con la herramienta independiente `cast` de Foundry (`cast abi-encode` y `cast keccak`), para que Solidity sea la fuente de verdad.
- Casos mínimos de `jcs`: rutas con unicode que cambian el orden entre UTF-16 y UTF-8, escapes de comillas y de barras invertidas, caracteres de control, y los ejemplos del apéndice del RFC 8785.
- Casos mínimos de `projectId`: dominio con mayúsculas, con punto final, en punycode, y un mismo dominio con dos admins distintos.
- Casos mínimos de `htmlProjection`: un fixture por cada variante de Cloudflare, Netlify y Pages, más uno con cada regla de rechazo del §6.
- Casos de DNS TXT: ver `dns-txt.md` §7; se añaden bajo la clave `dnsTxt`.

## 10. Decisiones abiertas

- ¿Se incluye `rel` en la proyección? Propuesta: sí.
- ¿Se adoptan las reglas de rechazo del §6? Propuesta: sí, como parte de la semana 2.
- Con `--include-media`, ¿cómo se manejan archivos grandes o servidos por rangos? Propuesta: mantenerlo experimental y fuera del corte del bootcamp.
- ¿Valor por defecto de `graceWindowSeconds`: 1800 o 900? Propuesta: 1800 hasta medir la puntualidad real del cron (spike S3).
