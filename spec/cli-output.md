# Especificación de la salida del CLI y de los estados de `verify`

Destino en el repo: `spec/cli-output.md` · Versión 0.1 (borrador para revisar antes de la semana 3)

Define los estados, los códigos de salida, la tabla de decisión de cada chequeo, el formato JSON y la política de alertas de `watch`.

## 1. Estados

El plan original define cuatro estados. Esta especificación **agrega un quinto**, `ERROR`, para separar "el sitio está mal" de "no pude comprobarlo":

| Estado | Significado |
| --- | --- |
| `OK` | Todo coincide con el release anclado |
| `WARN` | Hay elementos permitidos explícitamente por la configuración local |
| `PENDING` | El sitio o la cadena están en transición (ventana de gracia) o el release aún no está confirmado |
| `ERROR` | No se pudo completar el chequeo por un problema de infraestructura (RPC, DNS, red, límites) |
| `FAIL` | Hay evidencia de divergencia o manipulación |

Severidad de agregación, de mayor a menor: `FAIL` > `ERROR` > `PENDING` > `WARN` > `OK`. El estado global es el peor de los chequeos individuales.

Sin el estado `ERROR`, una caída del RPC se confundiría con un ataque (falsa alarma) o, peor, se ocultaría como `OK`.

## 2. Códigos de salida

| Código | Estado |
| --- | --- |
| 0 | `OK` |
| 10 | `WARN` |
| 20 | `PENDING` |
| 30 | `ERROR` |
| 40 | `FAIL` |
| 64 | Uso incorrecto del comando |
| 65 | Configuración inválida |
| 70 | Error de build o de ejecución interna (no es un estado del sitio) |

`anchor` usa 0 si ancló, 0 con warning impreso si hubo timeout o no hay llave (nunca rompe el pipeline), y 65 solo si la configuración es inválida.

## 3. Tabla de decisión por chequeo

| Chequeo (`id`) | Condición | Estado |
| --- | --- | --- |
| `DNS_TXT` | TXT presente y coherente | `OK` |
| | TXT ausente, o con `project` distinto del fijado en la configuración | `FAIL` |
| | Timeout o error del resolutor | `ERROR` |
| | Los dos resolutores difieren y ninguna respuesta contradice la configuración fijada | `ERROR` (`DNS_INCONSISTENT`) |
| `PROJECT_ID` | (opcional) `adminOriginal` fijado o `--deep`, y el hash derivado ≠ `project` del TXT | `FAIL` |
| | (opcional) `--deep` sin `adminOriginal` y el rango de logs no se puede leer | `ERROR` (`DEEP_UNAVAILABLE`) |
| `ADMIN_PIN` | Admin vigente ≠ `adminPinned` (cuando hay pin) | `FAIL` |
| | Sin pin, `adminOriginal` resuelto (config o `--deep`) y admin vigente ≠ `adminOriginal` | `WARN` (admin rotado) |
| `RELEASE_LOOKUP` | No hay release no revocado (`latest == 0`) | `FAIL` (`ALL_REVOKED` o `NO_RELEASE`) |
| | Con `--strict`, `latestConfirmed == 0` | `FAIL` |
| | Sin `--strict`, el último release está sin confirmar | `PENDING` |
| | RPC caído o los dos RPC discrepan | `ERROR` (`RPC_UNAVAILABLE` / `RPC_DISAGREEMENT`) |
| `MANIFEST_HASH` | Hash del manifiesto en vivo = hash on-chain | `OK` |
| | Distinto, y `now − max(builtAt, timestamp del release) < graceWindowSeconds` | `PENDING` |
| | Distinto, fuera de la ventana | `FAIL` (`HASH_MISMATCH`) |
| | Coincide con el release **inmediatamente anterior** no revocado | `FAIL` (`STALE_RELEASE`) |
| | `builtAt > now + clockSkewSeconds`, o `builtAt > timestamp del release + clockSkewSeconds` | `ERROR` (`BUILT_AT_IN_FUTURE` / `BUILT_AT_AFTER_ANCHOR`) |
| | Manifiesto ilegible o con esquema inválido, pero con hash que coincide | `ERROR` (`INVALID_MANIFEST`) |
| `ASSET_HASH` | Hash de cada asset = manifiesto | `OK` |
| | Asset con hash distinto o respuesta 404 | `FAIL` |
| | Se superan los límites (500 assets, 20 MB, 3 redirecciones) | `ERROR` (`LIMIT_EXCEEDED`) |
| `HTML_PROJECTION` | Proyección = `htmlProjection` | `OK` |
| | Distinta | `FAIL` |
| `HTML_INLINE` | Hash en `inlineScripts` | `OK` |
| | Solo en `allowedInlineHashes` (configuración local) | `WARN` |
| | En ninguna de las dos | `FAIL` |
| `HTML_EXTERNAL` | Origen en `allowedExternalOrigins` del manifiesto | `OK` |
| | Solo en la lista de la configuración local | `WARN` |
| | En ninguna | `FAIL` |
| `HTML_DENY_RULE` | Se cumple una regla de rechazo (ver `html-projection.md` §7) | `FAIL` |
| `BROWSER_UNDECLARED` | (`--browser`) El navegador cargó un ejecutable same-origin que el manifiesto no declara | `FAIL` |

## 4. Formato JSON (`--json`)

```json
{
  "schemaVersion": 1,
  "status": "FAIL",
  "domain": "tudominio.cl",
  "projectId": "0x...",
  "chainId": 8453,
  "vantage": "github-runner",
  "checkedAt": "2026-11-28T20:15:00Z",
  "release": { "index": 7, "manifestHash": "0x...", "confirmed": true, "anchoredAt": "2026-11-28T19:40:12Z", "blockNumber": 12345678 },
  "observed": { "manifestHash": "0x..." },
  "checks": [
    {
      "id": "ASSET_HASH",
      "status": "FAIL",
      "code": "HASH_MISMATCH",
      "message": "El hash de /assets/index-D8x9kL.js no coincide con el manifiesto",
      "expected": "sha384-...",
      "observed": "sha384-...",
      "subject": "/assets/index-D8x9kL.js"
    }
  ]
}
```

- `schemaVersion` cambia solo con modificaciones incompatibles.
- `vantage` identifica el punto de vista (`github-runner`, `vm`, `local`) para la verificación multi-vantage.
- Nunca se incluyen secretos ni llaves en la salida.
- El JSON Schema está en [`schemas/verify-output.schema.json`](schemas/verify-output.schema.json).

## 5. Finalidad y lectura de la cadena

- `verify` lee en el bloque `latest` de **dos RPC distintos** y exige que coincidan; si no, `ERROR (RPC_DISAGREEMENT)`.
- `anchor` espera el recibo con 2 confirmaciones antes de informar éxito.
- Opción `--finality safe`: lee con la etiqueta `safe`. Es más lenta y más resistente a reorgs del secuenciador. Se evalúa en el spike de Base Sepolia si hace falta como valor por defecto en `--strict`.
- Los RPC, el bloque de lectura y los reintentos se configuran en [`config.md`](config.md) §3.2. La comparación exacta entre RPC está en [`read-api.md`](read-api.md) §5.

## 6. Política de alertas de `watch`

| Situación | Acción |
| --- | --- |
| `FAIL` | Se **reconfirma una vez tras 60 s** (para descartar carreras de propagación de CDN); si persiste, alerta inmediata |
| Evento on-chain inesperado (anclaje fuera de horario, `DeployerChanged`, `AdminProposed`, `ConfirmationModeChanged`) | Alerta inmediata |
| `PENDING` por más de `graceWindowSeconds` | Alerta |
| `ERROR` | Alerta solo tras **3 ejecuciones seguidas** (unos 45 minutos) para evitar fatiga |
| `WARN` | Sin alerta; queda en el reporte |
| Divergencia entre puntos de vista | `CLOAKING_SUSPECTED`, alerta inmediata |

El mensaje de alerta incluye estado, hash esperado, hash obtenido, punto de vista y enlace a Basescan.

El estado persistente de `watch` (cursor, eventos recientes, contador de `ERROR`, `pendingSince`) y la ventana de reorg están en [`read-api.md`](read-api.md) §7.

## 7. Códigos de `build`, `anchor` y `watch`

`verify` usa los códigos de §2. Los demás comandos siguen esta tabla:

| Comando | 0 | 64 | 65 | 70 | Otros |
| --- | --- | --- | --- | --- | --- |
| `build` | Build correcto | Uso incorrecto | Configuración inválida | `ALREADY_BUILT`, `ASSET_NOT_FOUND`, `VERSION_UNAVAILABLE`, `BUILT_AT_IN_FUTURE` | — |
| `anchor` | Ancló, o no hay llave/timeout con warning (no rompe el pipeline) | Uso incorrecto | Configuración inválida | RPC o recibo inválido | — |
| `watch` | Ejecución completa, aunque haya alerta | Uso incorrecto | Configuración inválida | Estado bloqueado o error interno | Con `--fail-on-alert`: 40 si el estado es `FAIL`, 30 si es `ERROR` |

- `build` nunca devuelve 10/20/30/40: no verifica el sitio, solo genera artefactos.
- `anchor` no devuelve `FAIL`: un anclaje fallido se reporta como warning y el pipeline sigue, salvo error de configuración.
- `watch` devuelve 0 por defecto para no romper el cron; `--fail-on-alert` existe para quien quiera usarlo como gate.
- Un `ERROR` de infraestructura en `watch` no debe convertirse en un `FAIL` del sitio. La distinción está en §1 y §3.

## 8. Decisiones abiertas

- ¿Es aceptable la reconfirmación de 60 s? Retrasa una alerta real un minuto; evita falsas alarmas durante un deploy. Propuesta: sí.
- ¿Debe `ERROR` persistente escalar a un canal distinto? Propuesta: no en v1.
- ¿`--finality safe` por defecto en `--strict`? Decidir tras medir latencias en Base Sepolia.
