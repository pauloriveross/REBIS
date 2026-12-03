# Artefactos de build y rutas canónicas

Destino en el repo: `spec/artifacts.md` · Versión 0.1 (borrador para revisar antes de la semana 3)

Define qué escribe `rebis build`, dónde se sirve cada artefacto, con qué cabeceras y cómo se descubre el manifiesto. Sin una ruta canónica, el CLI, la plataforma web y el Service Worker no pueden encontrar el manifiesto de forma independiente.

## 1. Salidas de `rebis build`

`rebis build <dist>` trabaja sobre el directorio que produce el build de la app (Vite, Next, Astro, etc.) y escribe:

| Artefacto | Ruta | Contenido | ¿Entra en el manifiesto? |
| --- | --- | --- | --- |
| HTML | `<dist>/index.html` | HTML con SRI inyectado | No; se cubre con `htmlProjection` |
| Manifiesto | `<dist>/sri-manifest.json` | Manifiesto v2 (`manifest-v2.md`) | No |
| Cabeceras | `<dist>/_headers` | Configuración para Cloudflare Pages/Netlify | No |
| Assets | `<dist>/…` | JS, CSS, wasm, webmanifest y service worker | Sí, cada uno con su SRI |

No se genera ningún otro archivo. En particular, no se genera `integrity.config.json` (lo escribe el humano) ni un archivo de metadatos aparte.

### 1.1 Orden de operaciones

1. Leer `integrity.config.json` y validarlo (`config.md` §5).
2. Escanear `<dist>/` y seleccionar los assets (`manifest-v2.md` §3).
3. Calcular el SRI SHA-384 de cada asset.
4. Inyectar `integrity` en los tags same-origin de `index.html` (§4).
5. Calcular `htmlProjection` sobre el HTML **ya inyectado**.
6. Calcular `inlineScripts` sobre los `<script>` sin `src`.
7. Escribir `sri-manifest.json` y `_headers`.
8. Verificar que el manifiesto cumple su JSON Schema y que todos los assets referenciados existen.

El paso 5 depende del 4: la proyección incluye el atributo `integrity` que se acaba de inyectar. Si se invierte el orden, `htmlProjection` no coincide con el HTML servido.

## 2. Rutas canónicas

| Recurso | URL canónica | Regla |
| --- | --- | --- |
| Página | `https://<dominio>/` | `/index.html` se considera la misma página |
| Manifiesto | `https://<dominio>/sri-manifest.json` | Ruta fija; no se descubre por TXT |
| Assets | Las rutas del manifiesto | Empiezan por `/`; sin query ni fragmento |
| `_headers` | No se descarga | La consume el hosting |

- La ruta del manifiesto es **fija** y forma parte del protocolo. Cambiarla exige subir `schema` y un ADR.
- No se usa `/.well-known/` en v1. Si en v2 se migra, se publicarán ambas rutas durante una ventana de transición.
- El manifiesto se sirve desde el mismo origen que el sitio. Un manifiesto en otro origen se rechaza.
- Las rutas de los assets se resuelven contra el origen del dominio verificado, nunca contra el origen del verificador.
- El manifiesto no se sirve con query string. `--bust` solo se aplica a assets, no al manifiesto (un manifiesto distinto por query sería una forma de eludir la caché).

## 3. Cabeceras

`_headers` usa la sintaxis de Cloudflare Pages y Netlify. El contenido mínimo que emite `build` es:

```text
/sri-manifest.json
  Access-Control-Allow-Origin: *
  Cache-Control: no-cache
  Content-Type: application/json; charset=utf-8
  X-Content-Type-Options: nosniff

/index.html
  Cache-Control: no-cache
  X-Content-Type-Options: nosniff

/
  Cache-Control: no-cache
  X-Content-Type-Options: nosniff

/*
  Access-Control-Allow-Origin: *
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' 'sha384-…'; style-src 'self'; connect-src 'self' https://mainnet.base.org; img-src 'self' data:; font-src 'self'; worker-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'
  X-Content-Type-Options: nosniff
```

Reglas:

- `Access-Control-Allow-Origin: *` se emite para el manifiesto, el HTML y los assets. Son archivos estáticos públicos; abrir su lectura no expone nada que el navegador no pueda descargar ya. Se puede desactivar con `--no-cors`, y entonces la plataforma web no funciona contra ese sitio (el CLI sí).
- `Cache-Control: no-cache` es el valor por defecto para HTML y manifiesto. Los assets pueden usar `public, max-age=31536000, immutable` solo con `--immutable-assets`; el verificador usa `cache: "no-store"` de todos modos.
- `X-Content-Type-Options: nosniff` se emite siempre.
- La CSP se emite en `Content-Security-Policy-Report-Only` por defecto y en `Content-Security-Policy` con `--enforce` (`config.md` §3.6).
- La CSP se aplica a `/*` para cubrir rutas SPA que devuelven el mismo `index.html`. Aplicarla también a JSON y assets es inocuo.
- `script-src` incluye un `'sha384-…'` por cada script inline y cada origen de `allowedExternalOrigins`; sin eso, la CSP bloquearía scripts que el manifiesto permite.
- `Content-Type` explícito para el manifiesto evita que un hosting lo sirva como `text/plain`.

El orden y la fusión exacta de reglas de `_headers` dependen del hosting. El spike S1 valida Cloudflare; Netlify se valida con un fixture. Si un hosting no respeta una regla, se documenta en la matriz de §6.

## 4. Inyección de SRI

Se inyecta `integrity` en:

- `script[src]` cuyo `src` resuelve al mismo origen y está en `assets`.
- `link[href]` con `rel` en `stylesheet`, `modulepreload`, o `preload` con `as` en `script` o `style`, mismo origen y en `assets`.

No se inyecta en:

- Tags de otro origen. Si el origen no está en `allowedExternalOrigins`, el `verify` dará `FAIL`; si está, se deja tal cual.
- `link` con `rel` `icon`, `manifest`, `canonical`, `alternate`, `prefetch` o `dns-prefetch`.
- `<script>` inline: se hashean y se registran en `inlineScripts`, pero no se modifican.
- Tags dentro de comentarios o de `<template>`.

Detalles:

- Se **reemplaza** un `integrity` existente en un tag same-origin. No se concatena.
- No se añade `crossorigin` automáticamente. Si el tag ya lo tiene, se conserva. SRI funciona en same-origin sin `crossorigin`.
- Un `integrity` existente en un tag externo se conserva y no se valida.
- Si un tag same-origin apunta a un archivo que no está en `assets`, el build falla (`ASSET_NOT_FOUND`); no se inventa un hash.
- Si un asset del manifiesto no está referenciado en el HTML, es válido: puede ser un `import()` dinámico.
- El HTML se modifica en sitio. No se conserva una copia del original.

## 5. Idempotencia y `--force`

- Si `<dist>/sri-manifest.json` ya existe, `build` sale con 70 y `ALREADY_BUILT`, salvo `--force`.
- Con `--force`, se recalcula todo: se reemplazan los `integrity` same-origin, se reescribe el manifiesto y se reescribe `_headers`. El resultado debe ser idéntico byte a byte si el input no cambió y `builtAt`/`version` se fijan con flags.
- `--built-at <ISO>` y `--version <string>` permiten builds reproducibles en tests.
- Sin `--version`, se usa `git rev-parse --short=12 HEAD`. Si el repo está sucio o no es git, `build` falla con `VERSION_UNAVAILABLE` salvo `--allow-dirty`, que añade `-dirty` al valor.
- Sin `--built-at`, se usa el reloj UTC. Un `builtAt` futuro se rechaza (`BUILT_AT_IN_FUTURE`).

## 6. Matriz de hosts

| Host | `_headers` | CORS | CSP | Plataforma web | CLI `verify` |
| --- | --- | --- | --- | --- | --- |
| Cloudflare Pages | Sí | Sí | Sí | Sí | Sí |
| Netlify | Sí | Sí | Sí | Sí | Sí |
| Vercel | No (requiere `vercel.json`) | Manual | Manual | Solo si se configura CORS | Sí |
| GitHub Pages | No | No | No | No | Sí |
| S3 + CloudFront | No | Manual | Manual | Solo si se configura CORS | Sí |
| nginx propio | No | Manual | Manual | Solo si se configura CORS | Sí |

- v1 emite `_headers` para Cloudflare Pages y Netlify.
- Un sitio sin CORS sigue siendo verificable con el CLI; la plataforma muestra un mensaje claro y sugiere `rebis verify`.
- Un sitio sin CSP sigue siendo verificable; la CSP es defensa en profundidad, no parte de la integridad.
- Vercel y GitHub Pages quedan fuera de v1. Si se añaden, será con un generador por host, no con un `_headers` que el host ignora.

## 7. Descubrimiento y validación del manifiesto

1. El verificador construye `https://<dominio>/sri-manifest.json`.
2. Sigue como máximo **un** redirect, siempre al mismo origen. Más de uno o un redirect a otro host es `ERROR (MANIFEST_REDIRECT)`.
3. Exige `200`. Un `404` es `FAIL (MANIFEST_MISSING)`; un `5xx` es `ERROR (MANIFEST_UNAVAILABLE)`.
4. Exige `Content-Type: application/json` (se aceptan parámetros como `charset=utf-8`). Otro tipo es `ERROR (MANIFEST_CONTENT_TYPE)`.
5. Limita el cuerpo a `limits.maxManifestBytes` (2 MB). Superarlo es `ERROR (LIMIT_EXCEEDED)`.
6. Valida contra `schemas/manifest.schema.json`. Un fallo de esquema es `ERROR (INVALID_MANIFEST)`, salvo que el hash coincida con el release on-chain, en cuyo caso sigue siendo `ERROR` pero se reporta como un manifiesto anclado inválido.
7. El manifiesto se descarga con `cache: "no-store"` y `Cache-Control: no-cache`. No se usa `ETag` en el CLI; el Service Worker sí puede usarlo para cachear hashes de assets.
8. El `ETag` y el `Last-Modified` no se usan como prueba de integridad. Solo el hash.

## 8. `version` y `builtAt`

| Campo | Origen | Regla |
| --- | --- | --- |
| `version` | `--version` o `git rev-parse --short=12 HEAD` | ≤ 64 bytes; informativo; no se usa para verificar |
| `builtAt` | `--built-at` o reloj UTC | ISO 8601 sin milisegundos; no futuro; ≤ anchor + skew |
| `chainId` | config | Debe coincidir con el TXT y el contrato |
| `registry` | config | Debe coincidir con el TXT |
| `domain` | config | Normalizado; debe coincidir con el dominio verificado |

`builtAt` no es una prueba de cuándo se construyó el sitio: un atacante con control del build puede falsificarlo. Solo sirve para la ventana de gracia, y esa ventana está acotada por `clockSkewSeconds` y por el timestamp del release (`read-api.md` §4).

## 9. Ejemplo de `sri-manifest.json`

```json
{
  "schema": 2,
  "chainId": 8453,
  "registry": "0x1111111111111111111111111111111111111111",
  "domain": "tudominio.cl",
  "version": "a1b2c3d4e5f6",
  "builtAt": "2026-12-02T20:00:00Z",
  "assets": {
    "/assets/index-D8x9kL.js": "sha384-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    "/assets/index-D8x9kL.css": "sha384-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
    "/sw.js": "sha384-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
  },
  "htmlProjection": "sha384-DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD",
  "inlineScripts": [],
  "allowedExternalOrigins": ["https://static.cloudflareinsights.com"]
}
```

Los valores SRI del ejemplo son de relleno; los reales los calcula `build`.

## 10. Decisiones abiertas

- **Assets inmutables:** `--immutable-assets` queda como opción; por defecto `no-cache` para no cachear un asset alterado. Se puede revisar tras el spike S1.
- **`/.well-known`:** se evalúa en v2. En v1 la ruta fija `/sri-manifest.json` es suficiente y no añade un redirect.
- **Vercel/GitHub Pages:** fuera de v1. La matriz de §6 es la referencia.
- **Content-Type del manifiesto:** si un host no permite fijarlo, el verificador puede aceptar `application/json` inferido por la extensión; se documentará como excepción del host.
