# Configuración `integrity.config.json`

Destino en el repo: `spec/config.md` · Versión 0.1 (borrador para revisar antes de la semana 2)

Define el archivo que comparten `build`, `anchor`, `verify`, `watch`, la plataforma web y el Service Worker. Reemplaza y amplía el bloque de `manifest-v2.md` §7.

## 1. Nombre, ubicación y precedencia

- Nombre: `integrity.config.json`.
- Ubicación por defecto: el directorio de trabajo actual. `--config <ruta>` permite otra.
- El archivo se versiona en el repo. **Nunca contiene secretos.**
- Precedencia, de mayor a menor:
  1. Flags del CLI.
  2. Variables de entorno (solo secretos: llave del deployer, webhook).
  3. `integrity.config.json`.
  4. Valores por defecto de este documento.
- `schema` es obligatorio y vale `1`. Un `schema` distinto produce `CONFIG_SCHEMA` (código de salida 65).
- Los campos desconocidos se rechazan (`additionalProperties: false`). Un typo en la configuración debe fallar, no ignorarse.
- El JSON Schema está en [`schemas/config.schema.json`](schemas/config.schema.json).

## 2. Ejemplo completo

```json
{
  "schema": 1,
  "domain": "tudominio.cl",
  "chainId": 8453,
  "registry": "0x1111111111111111111111111111111111111111",
  "projectId": "0x2222222222222222222222222222222222222222222222222222222222222222",
  "adminOriginal": "0x3333333333333333333333333333333333333333",
  "adminPinned": "0x3333333333333333333333333333333333333333",
  "deploymentBlock": 12345678,
  "rpc": {
    "urls": [
      "https://base-rpc-1.example.org",
      "https://base-rpc-2.example.org"
    ],
    "timeoutMs": 10000,
    "retries": 2,
    "finality": "safe",
    "eventConfirmations": 64,
    "maxLogRange": 10000,
    "maxLogs": 10000,
    "allowSingleRpc": false
  },
  "dns": {
    "resolvers": [
      { "name": "cloudflare", "url": "https://cloudflare-dns.com/dns-query" },
      { "name": "google", "url": "https://dns.google/resolve" }
    ],
    "timeoutMs": 5000,
    "requireTwo": true
  },
  "graceWindowSeconds": 1800,
  "clockSkewSeconds": 300,
  "allowedExternalOrigins": ["https://static.cloudflareinsights.com"],
  "allowedInlineHashes": [],
  "allowedElements": [],
  "includeMedia": false,
  "limits": {
    "maxAssets": 500,
    "maxAssetBytes": 20971520,
    "maxManifestBytes": 2097152,
    "maxRedirects": 3,
    "requestTimeoutMs": 15000,
    "maxTotalBytes": 2147483648
  },
  "csp": {
    "mode": "report-only",
    "allowInlineStyles": false,
    "directives": {
      "connect-src": ["https://mainnet.base.org"],
      "img-src": [],
      "font-src": []
    }
  },
  "watch": {
    "statePath": ".rebis/watch-state.json",
    "errorAlertThreshold": 3,
    "failRecheckSeconds": 60,
    "reorgWindow": 64,
    "maxCatchupBlocks": 5000000
  },
  "profiles": {
    "desktop-chrome": {
      "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "acceptLanguage": "es-CL,es;q=0.9,en;q=0.8"
    }
  }
}
```

## 3. Campos

### 3.1 Identidad

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `schema` | entero | sí | — | `1` |
| `domain` | string | sí | — | Host canónico normalizado (`manifest-v2.md` §2) |
| `chainId` | entero | sí | — | `8453` (Base) o `84532` (Base Sepolia) en v1 |
| `registry` | string | sí | — | `0x` + 40 hex en minúsculas |
| `projectId` | string | no | — | Si está, se compara con el TXT; si no, se usa el del TXT |
| `adminOriginal` | string | no | — | Si está, activa el chequeo de derivación `keccak256(abi.encode(domain, adminOriginal)) == projectId`; si no, el chequeo se omite |
| `adminPinned` | string | no | — | Si está, el admin vigente debe coincidir; si no, un admin rotado es `WARN` |
| `deploymentBlock` | entero | no | — | Bloque de despliegue del registry; obligatorio para `watch` y para `--deep` |

`projectId` y `adminPinned` son los valores que `watch` fija para no depender del TXT. `adminOriginal` no se guarda en el contrato: se obtiene del evento `ProjectRegistered` o se fija aquí. Si está fijado y el id no se deriva de él, el resultado es `FAIL (PROJECT_ID)`. Sin `adminOriginal`, el chequeo de derivación no se ejecuta; la defensa contra un TXT manipulado es `projectId` + `adminPinned`.

### 3.2 RPC

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `rpc.urls` | string[] | sí | — | 1 a 4 URLs `https://`; `verify` exige 2 salvo `allowSingleRpc` |
| `rpc.timeoutMs` | entero | no | `10000` | Timeout por petición |
| `rpc.retries` | entero | no | `2` | Reintentos con backoff exponencial |
| `rpc.finality` | enum | no | `safe` | `safe` o `latest` |
| `rpc.eventConfirmations` | entero | no | `64` | Confirmaciones usadas si el RPC no soporta `safe` |
| `rpc.maxLogRange` | entero | no | `10000` | Bloques por `eth_getLogs` |
| `rpc.maxLogs` | entero | no | `10000` | Logs por respuesta |
| `rpc.allowSingleRpc` | booleano | no | `false` | Solo para desarrollo; `verify` emite `WARN (SINGLE_RPC)` |

Reglas de independencia:

- Los dos RPC deben ser de **operadores distintos**. Dos URLs del mismo proveedor o del mismo host no cuentan como dos puntos de vista.
- Si dos URLs comparten host, se emite `CONFIG_RPC_SAME_HOST` (código 65) salvo `allowSingleRpc`.
- Las URLs pueden contener una API key. Se tratan como secreto: nunca se imprimen completas; se redactan usuario, contraseña y los parámetros `key`, `apikey`, `api-key`, `token` y `secret`.
- Un RPC que no soporta el tag `safe` cae a `latest - eventConfirmations`, no a `latest` directo.

### 3.3 DNS

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `dns.resolvers` | objeto[] | sí | — | 1 a 4; `verify` exige 2 salvo `requireTwo: false` |
| `dns.resolvers[].name` | string | sí | — | Etiqueta para reportes (`cloudflare`, `google`, …) |
| `dns.resolvers[].url` | string | sí | — | Endpoint DoH JSON `https://` |
| `dns.timeoutMs` | entero | no | `5000` | Timeout por consulta |
| `dns.requireTwo` | booleano | no | `true` | Si es `false`, un solo resolutor produce `WARN (SINGLE_RESOLVER)` |

Los endpoints de referencia son Cloudflare (`https://cloudflare-dns.com/dns-query`) y Google (`https://dns.google/resolve`). El formato y la comparación están en `dns-txt.md` §4.

### 3.4 Verificación

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `graceWindowSeconds` | entero | no | `1800` | Ventana de gracia para un manifiesto distinto; se ajusta con el spike S3 |
| `clockSkewSeconds` | entero | no | `300` | Tolerancia de reloj para `builtAt` y timestamps |
| `allowedExternalOrigins` | string[] | no | `[]` | Orígenes externos permitidos localmente; producen `WARN`, no `OK` |
| `allowedInlineHashes` | string[] | no | `[]` | Hashes SRI de inline scripts permitidos localmente; producen `WARN` |
| `allowedElements` | string[] | no | `[]` | Selectores de elementos con reglas de rechazo que ya existían en el build |
| `includeMedia` | booleano | no | `false` | Incluye imágenes y fuentes en `assets`; experimental |

`allowedExternalOrigins` y `allowedInlineHashes` son una lista local del auditor: permiten un elemento sin cambiar el manifiesto, pero el resultado es `WARN` y se ve en el reporte. Nunca convierten un `FAIL` del manifiesto en `OK`.

### 3.5 Límites

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `limits.maxAssets` | entero | no | `500` | Assets máximos del manifiesto |
| `limits.maxAssetBytes` | entero | no | `20971520` | 20 MB por asset |
| `limits.maxManifestBytes` | entero | no | `2097152` | 2 MB para el manifiesto |
| `limits.maxRedirects` | entero | no | `3` | Saltos permitidos, siempre al mismo origen |
| `limits.requestTimeoutMs` | entero | no | `15000` | Timeout por descarga |
| `limits.maxTotalBytes` | entero | no | `2147483648` | 2 GiB por verificación |

Superar un límite produce `ERROR (LIMIT_EXCEEDED)`; no se trunca en silencio.

### 3.6 CSP

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `csp.mode` | enum | no | `report-only` | `report-only` o `enforce` |
| `csp.allowInlineStyles` | booleano | no | `false` | Emite `style-src 'unsafe-inline'`; se documenta el riesgo |
| `csp.directives` | objeto | no | `{}` | Directivas adicionales; los valores se **añaden** a los defaults |

Directivas por defecto que emite `build` en `_headers`:

| Directiva | Valor por defecto |
| --- | --- |
| `default-src` | `'self'` |
| `script-src` | `'self'` + un `'sha384-…'` por cada `inlineScripts` |
| `style-src` | `'self'` (+ `'unsafe-inline'` solo con `allowInlineStyles`) |
| `connect-src` | `'self'` + las de `csp.directives` |
| `img-src` | `'self' data:` + las de `csp.directives` |
| `font-src` | `'self'` + las de `csp.directives` |
| `worker-src` | `'self'` |
| `base-uri` | `'none'` |
| `object-src` | `'none'` |
| `frame-ancestors` | `'none'` |
| `form-action` | `'self'` |

No se emite `report-uri` por defecto: no hay backend. Si se quiere reporte, se añade en `csp.directives`. `mode: report-only` emite `Content-Security-Policy-Report-Only`; `enforce` emite `Content-Security-Policy`.

### 3.7 `watch`

| Campo | Tipo | Obligatorio | Por defecto | Regla |
| --- | --- | --- | --- | --- |
| `watch.statePath` | string | no | `.rebis/watch-state.json` | Estado local; en Actions se cachea con otra clave |
| `watch.errorAlertThreshold` | entero | no | `3` | `ERROR` seguidos antes de alertar |
| `watch.failRecheckSeconds` | entero | no | `60` | Reconfirmación de un `FAIL` |
| `watch.reorgWindow` | entero | no | `64` | Bloques que se re-escanean por reorg |
| `watch.maxCatchupBlocks` | entero | no | `5000000` | Si el cursor queda más atrás, `ERROR (CURSOR_TOO_OLD)` |

El formato del estado y el algoritmo están en `read-api.md` §7.

### 3.8 Perfiles de cliente

`profiles` es un mapa de nombre a perfil. `verify --profile <nombre>` usa ese `User-Agent`, `Accept-Language` y cabeceras extra. Sirve para la verificación multi-vantage (`verify --profile`).

| Campo | Tipo | Obligatorio | Regla |
| --- | --- | --- | --- |
| `userAgent` | string | no | Se envía tal cual |
| `acceptLanguage` | string | no | Se envía tal cual |
| `headers` | objeto | no | Cabeceras adicionales; no se permiten `Host`, `Content-Length` ni `Cookie` |

## 4. Secretos

| Secreto | Variable | Uso |
| --- | --- | --- |
| Llave del deployer | `REBIS_DEPLOYER_PRIVATE_KEY` | Solo `anchor`; nunca se escribe en config, logs ni JSON |
| Webhook | `REBIS_WEBHOOK_URL` | Solo `watch` |
| Tipo de webhook | `REBIS_WEBHOOK_KIND` | `telegram` o `slack` |

Reglas:

- `anchor` lee la llave de la variable de entorno, nunca de `integrity.config.json`.
- Si la variable no existe, `anchor` imprime el `manifestHash` y sale con 0 y un warning; no rompe el pipeline.
- Los logs redactan cualquier URL con credenciales o parámetros sensibles.
- El JSON de `verify` nunca incluye secretos ni llaves.

## 5. Validación y errores

Códigos de configuración (código de salida 65):

| Código | Condición |
| --- | --- |
| `CONFIG_SCHEMA` | JSON inválido, `schema` distinto de `1` o campo desconocido |
| `CONFIG_MISSING` | Falta un campo obligatorio |
| `CONFIG_DOMAIN_INVALID` | Dominio no normalizable o con esquema, puerto, ruta o `*` |
| `CONFIG_REGISTRY_INVALID` | `registry` no es `0x` + 40 hex |
| `CONFIG_PROJECT_INVALID` | `projectId` no es `0x` + 64 hex |
| `CONFIG_RPC_COUNT` | `verify` con menos de 2 RPC y sin `allowSingleRpc` |
| `CONFIG_RPC_SAME_HOST` | Dos RPC con el mismo host |
| `CONFIG_DNS_COUNT` | `verify` con menos de 2 resolutores y `requireTwo: true` |
| `CONFIG_LIMITS` | Límite fuera de rango o incoherente |
| `CONFIG_CSP_DIRECTIVE` | Directiva CSP desconocida o valor inválido |
| `CONFIG_CHAIN_MISMATCH` | `chainId` del config distinto del que espera el manifiesto o el TXT |

## 6. Ejemplo mínimo

Para el corte vertical y los tests, el mínimo es:

```json
{
  "schema": 1,
  "domain": "tudominio.cl",
  "chainId": 84532,
  "registry": "0x1111111111111111111111111111111111111111",
  "deploymentBlock": 0,
  "rpc": {
    "urls": [
      "http://127.0.0.1:8545",
      "http://127.0.0.1:8546"
    ],
    "allowSingleRpc": true
  },
  "dns": {
    "resolvers": [
      { "name": "cloudflare", "url": "https://cloudflare-dns.com/dns-query" },
      { "name": "google", "url": "https://dns.google/resolve" }
    ],
    "requireTwo": false
  }
}
```

`http://` se acepta solo con `allowSingleRpc: true` y para desarrollo local. En producción las URLs deben ser `https://`.

## 7. Decisiones abiertas

- **Campos desconocidos:** se rechazan en v1. Si se quiere compatibilidad hacia adelante, se sube `schema`.
- **Un solo RPC / un solo resolutor:** permitido explícitamente para desarrollo, con `WARN`. En CI y producción es obligatorio usar dos.
- **Overlays por entorno:** no hay `integrity.config.staging.json` en v1; se usa `--config` o un repo distinto. Documentado.
- **Secretos en URLs de RPC:** se aceptan, pero se redactan. Una alternativa es un proxy local que inyecte la key; queda para v2.
