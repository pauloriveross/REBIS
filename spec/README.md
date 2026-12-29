# Especificaciones de REBIS

Destino en el repo: `spec/README.md` · Versión 0.1

Este directorio define el comportamiento observable del sistema. Los tests se escriben contra estos documentos. Si el código y un spec discrepan, se corrige uno de los dos en el mismo commit.

## 1. Orden de autoridad

1. `spec/` define **qué** hace el sistema y con qué formatos exactos.
2. `docs/adr/` explica **por qué** se tomó cada decisión y qué alternativas se descartaron.
3. `Plan de Implementación REBIS.md` define **cuándo** y **con qué alcance**.

Si el plan y un spec se contradicen, gana el spec y el plan se actualiza en el mismo commit. Las decisiones todavía no cerradas viven en la sección 6 de este documento y en la sección "Decisiones abiertas" de cada spec.

## 2. Nombre y convenciones canónicas

| Elemento | Valor |
| --- | --- |
| Nombre del proyecto | **REBIS** |
| Repositorio | `rebis` |
| Binario del CLI | `rebis` |
| Paquetes npm | `@rebis/core`, `@rebis/cli`, `@rebis/sw-verifier` |
| GitHub Action | `rebis-action` |
| Configuración | `integrity.config.json` |
| Manifiesto | `sri-manifest.json` |
| Registro DNS | `_webintegrity.<dominio>` |
| Variable de la llave del deployer | `REBIS_DEPLOYER_PRIVATE_KEY` |

Los nombres `_webintegrity`, `sri-manifest.json` e `integrity.config.json` son nombres de **protocolo y artefacto**, no del producto: se mantienen estables aunque el proyecto se llame REBIS. El binario, los paquetes y la Action usan REBIS.

Referencias antiguas del plan a `wia`, `@wia/*`, `WIA_*` y `web-integrity-anchor` se consideran renombradas al binario `rebis`, a los paquetes `@rebis/*`, a las variables `REBIS_*` y al repo `rebis`.

## 3. Índice

| Documento | Versión | Estado | Cubre |
| --- | --- | --- | --- |
| [`contract-states.md`](contract-states.md) | 0.1 | borrador | Estados, transiciones, funciones y errores de `WebIntegrityRegistry` |
| [`read-api.md`](read-api.md) | 0.1 | nuevo | Vistas de lectura, chequeo de derivación opcional, eventos y cursor de `watch` |
| [`manifest-v2.md`](manifest-v2.md) | 0.1 | borrador | Manifiesto v2, canonicalización, rutas y proyección HTML |
| [`html-projection.md`](html-projection.md) | 0.1 | nuevo | Serialización exacta de `htmlProjection`, inline scripts y reglas de rechazo |
| [`dns-txt.md`](dns-txt.md) | 0.1 | nuevo | Gramática y resolución del TXT `_webintegrity` |
| [`config.md`](config.md) | 0.1 | nuevo | `integrity.config.json`, RPC, DoH, límites y perfiles |
| [`artifacts.md`](artifacts.md) | 0.1 | nuevo | Salidas de `build`, rutas canónicas, cabeceras e idempotencia |
| [`cli-output.md`](cli-output.md) | 0.1 | borrador | Estados, códigos de salida, JSON y alertas |
| [`schemas/manifest.schema.json`](schemas/manifest.schema.json) | 0.1 | nuevo | JSON Schema del manifiesto |
| [`schemas/config.schema.json`](schemas/config.schema.json) | 0.1 | nuevo | JSON Schema de la configuración |
| [`schemas/verify-output.schema.json`](schemas/verify-output.schema.json) | 0.1 | nuevo | JSON Schema de `verify --json` |

Documentos de apoyo fuera de `spec/`:

| Documento | Cubre |
| --- | --- |
| [`../docs/TOOLCHAIN.md`](../docs/TOOLCHAIN.md) | Versiones, workspace, comandos y CI base |
| [`../docs/prerrequisitos.md`](../docs/prerrequisitos.md) | Logística, spikes y corte vertical |
| [`../docs/adr/`](../docs/adr/) | Decisiones de arquitectura |

## 4. Convenciones normativas

- **Obligatorio** equivale a MUST; **recomendado** a SHOULD; **opcional** a MAY.
- Los índices de la API externa son **0-based**. Los punteros de storage (`latest`, `latestConfirmed`) son **índice + 1**; `0` significa "ninguno".
- Direcciones: `0x` + 40 hex en minúsculas. Hashes: `0x` + 64 hex en minúsculas.
- Timestamps: ISO 8601 UTC, con segundos y sufijo `Z`, sin milisegundos.
- Hashes SRI: SHA-384, `sha384-` + base64 estándar.
- Todos los documentos usan español; los identificadores de código y los nombres de campos van en inglés.
- Un cambio de comportamiento sin vector de prueba o test que lo cubra no se considera terminado.

## 5. Estados de un spec

| Estado | Significado |
| --- | --- |
| `borrador` | Se puede implementar, pero hay decisiones abiertas |
| `congelado` | Es la fuente de verdad; un cambio exige ADR y actualización de vectores |
| `obsoleto` | Reemplazado por otro spec; se conserva para historial |

Objetivo: congelar `contract-states.md`, `read-api.md`, `dns-txt.md`, `config.md` y `artifacts.md` al final de la semana 1, y `manifest-v2.md` al final de la semana 2.

## 6. Decisiones abiertas consolidadas

| Decisión | Propuesta | Depende de | Spec |
| --- | --- | --- | --- |
| `graceWindowSeconds` por defecto | 1800 s | Spike S3 (puntualidad del cron) | `manifest-v2.md` §7, `config.md` |
| `--finality safe` por defecto en `--strict` | Sí, si la latencia es aceptable | Spike S4 | `cli-output.md` §5 |
| Incluir `rel` en `htmlProjection` | Sí | — | `html-projection.md` §2 |
| Adoptar las reglas de rechazo del HTML | Sí, semana 2 | — | `html-projection.md` §7 |
| `--include-media` | Experimental, fuera del corte del bootcamp | — | `manifest-v2.md` §10 |
| CNAME en `_webintegrity` | Rechazar (delegación) | — | `dns-txt.md` §3 |
| Ruta canónica del manifiesto | `/sri-manifest.json` | — | `artifacts.md` §2 |
| `adminOriginal` en storage (4.º slot) | No; rechazada, queda solo en el evento | ADR 0007 | `read-api.md` §2 |
| Cabeceras para Vercel/GitHub Pages | Fuera de v1 | — | `artifacts.md` §6 |

Decisiones ya cerradas en la implementación del contrato: `version` vacía permitida (es informativa y está cubierta por tests; ver `contract-states.md` §10.2); `revokeRange` con límite operativo de 100 releases por llamada, sin tope on-chain (spike S4; ver `contract-states.md` §10.1).

## 7. Cómo cambiar un spec

1. Abrir un issue con el caso que el spec actual no cubre.
2. Editar el spec afectado y, si cambia una decisión de arquitectura, añadir un ADR en `docs/adr/`.
3. Añadir o actualizar los vectores de `core/test-vectors.json` y los tests correspondientes.
4. Actualizar este índice si el cambio afecta a más de un documento.
5. Un solo commit: spec, ADR y tests juntos.

## 8. Estado de implementación

El contrato `WebIntegrityRegistry` está implementado y cubierto con 54 tests (unitarios, layout 3 + 2, fuzz e invariantes); cobertura del contrato: 98.48% de líneas y 100% de ramas. `@rebis/core` está implementado y auditado hasta la Parte 3 más el parser/validador DNS TXT (dominio, `projectId`, JCS, SRI, manifiesto v2, `manifestHash`, proyección HTML con `projectHtml` y registros TXT `_webintegrity` con `parseDnsTxt`/`parseDnsTxtRecords`/`validateDnsTxt`), con 223 tests y 194 checks de vectores. La proyección HTML está cubierta por 10 vectores y 20 fixtures en `fixtures/`; los registros TXT están cubiertos por vectores `dnsTxt` para gramática, múltiples RRs, CNAME y errores. El CLI (incluida la consulta DoH y la comparación de resolutores) y el Service Worker siguen pendientes, al igual que la verificación completa en la web. `apps/web` tiene una primera versión estática (consulta DNS por DoH y rutas SPA) que todavía no lee el contrato. Los specs están en `0.1`; el siguiente paso es el CLI y el corte vertical de un asset descrito en `docs/prerrequisitos.md` §4.
