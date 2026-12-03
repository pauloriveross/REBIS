# Prerrequisitos y riesgos (sección nueva para el plan)

Destino en el repo: `docs/prerrequisitos.md`, y enlazada desde la sección 1 del plan.

Esta sección va **antes** de la semana 1. Reúne lo que conviene resolver antes de escribir código: la logística que bloquea, los riesgos técnicos que se validan con un spike y un corte vertical que descubre los problemas de integración temprano.

## 1. Semana 0 (unas 10 horas)

Se descuenta del colchón de la semana 6. Contiene los puntos 2, 3 y 4 de este documento.

## 2. Logística que bloquea el avance

| Tarea | Por qué ahora | Hecho |
| --- | --- | --- |
| Confirmar el nombre definitivo (**REBIS**, paquetes `@rebis/*`) y comprobar la disponibilidad del scope en npm y del repo en GitHub | Cambiarlo después toca paquetes, Action y README | ☐ |
| Comprar el dominio del dogfooding y publicar un TXT de prueba | El registro y la propagación de DNS pueden tardar | ☐ |
| Crear cuenta en Cloudflare y un proyecto de Pages de prueba | El spike S1 depende de ello | ☐ |
| Wallets: admin en hardware wallet, deployer en hot wallet, y una wallet de pruebas | El admin de producción no debe tocar CI | ☐ |
| ETH de faucet en Base Sepolia | El spike S4 y todos los despliegues de prueba | ☐ |
| Dos proveedores de RPC distintos para Base y Base Sepolia, con sus límites de uso | La verificación exige dos RPC independientes | ☐ |
| API key de Basescan | Para `forge verify-contract` | ☐ |
| Bot de Telegram o webhook de Slack | Para la alerta de prueba de la semana 4 | ☐ |
| Repo con *environment* de GitHub protegido para la llave del deployer | La llave nunca debe estar en secretos de repo sin protección | ☐ |
| Fijar versiones de Node, pnpm y Foundry (`.nvmrc`, `packageManager`, `foundry.toml`) | Reproducibilidad en CI | ☐ |
| Revisar los requisitos vigentes del proyecto final del bootcamp | El plan ya lo pide; puede mover el corte | ☐ |

## 3. Spikes técnicos

Cada spike tiene un objetivo, un tiempo acotado, un criterio de éxito y un plan B.

| Spike | Objetivo | Tiempo | Éxito | Plan B |
| --- | --- | --- | --- | --- |
| S1: HTML real de Cloudflare | Publicar una página en Cloudflare con y sin Rocket Loader, Auto Minify, Web Analytics (Insights) y ofuscación de correos, y guardar el HTML resultante | 2 h | Se identifican **todas** las modificaciones que Cloudflare inyecta y se confirma que la proyección es estable | Ampliar `allowedExternalOrigins` y las reglas de `data-cf-*`, o exigir desactivar la función conflictiva |
| S2: Service Worker | Interceptar un script, un módulo ES, un `import()` dinámico y un wasm; hashear en el SW; medir latencia con un bundle de unos 5 MB; revisar respuestas opacas (`no-cors`) y de rango (206) | 3 h | Se hashean los recursos same-origin sin romper la carga y con un costo medible y aceptable | Limitar el SW a scripts y estilos, y documentar qué no cubre |
| S3: puntualidad del cron de Actions | Programar un workflow cada 15 minutos durante 48 horas y registrar los retrasos | 1 h de montaje, medición pasiva | Se conoce el retraso real y se fija `graceWindowSeconds` con datos | Cron externo (por ejemplo Cloudflare Cron Triggers) que dispara `workflow_dispatch` |
| S4: gas en Base Sepolia | Medir `anchorRelease`, `confirmRelease`, `revokeRelease` y `revokeRange` para N = 10, 50 y 100 | 2 h | Se fija el límite máximo de `revokeRange` | Reducir el tamaño máximo del lote |
| S5: paridad Solidity y TypeScript | Comprobar que `projectId` y `manifestHash` coinciden entre Foundry (`cast`) y viem/`canonicalize`, con dominios en minúsculas, con punto final, en punycode y con unicode | 1 h | Todos los vectores coinciden byte a byte | Corregir la normalización o la codificación hasta que coincidan |
| S6: DoH desde el navegador | Consultar el TXT desde una página estática contra Cloudflare y Google, comprobando CORS y el formato de respuesta | 1 h | Ambas consultas funcionan desde el navegador | Si alguno no permite CORS, usar un resolutor alternativo o dejar la plataforma con un solo resolutor y avisarlo |

El resultado de cada spike se registra en un ADR o en el propio documento, aunque sea con una línea.

## 4. Corte vertical mínimo (de punta a punta)

Antes de pulir cada pieza, se construye lo mínimo que atraviesa todo el sistema:

1. Contrato reducido a `registerProject`, `anchorRelease` y `getLatest`, desplegado en Base Sepolia.
2. En `core`: JCS, hash, normalización de dominio y derivación del `projectId`, con los primeros vectores.
3. `build` sobre **un solo asset**, `anchor` y `verify` mostrando `OK`; luego se altera el asset y `verify` muestra `FAIL`.

Criterio de salida: el ciclo completo funciona con un asset y un release real en Sepolia. Así los problemas de integración (ABI, codificación, RPC, DNS) aparecen en la semana 0 y no en la 4.

## 5. Cambios propuestos al plan

Resumen de las decisiones que estos documentos proponen y que **modifican** el plan original. Conviene aprobarlas o rechazarlas antes de empezar.

| Cambio | Dónde se define | Por qué |
| --- | --- | --- |
| Nuevo evento `ConfirmationModeChanged` | `contract-states.md` §5 | Sin él, `watch` no ve que se apagó el modo de confirmación |
| `ProjectRegistered` emite también `deployer` y `requireConfirmation` | `read-api.md` §6 | Reconstruir la configuración inicial solo con eventos |
| Vistas `getProject`/`getRelease` **sin** `adminOriginal` en storage | `read-api.md` §2–3, ADR 0007 (rechazada) | Leer admin y releases sin escanear logs ni añadir un cuarto slot |
| Chequeo de derivación opcional (`adminOriginal` en config o `--deep`) | `read-api.md` §4 | No es una defensa; se ofrece como diagnóstico sin coste por defecto |
| Gramática, resolución y comparación del TXT | `dns-txt.md` | El ejemplo del plan no alcanza para implementar el parser |
| Ruta canónica `/sri-manifest.json` y cabeceras | `artifacts.md` §2–3 | Sin ruta fija, el manifiesto no se descubre |
| Configuración de RPC, DoH, límites y perfiles | `config.md` | `verify` no sabía contra qué red ni DNS correr |
| `builtAt` futuro es `ERROR` y la ventana se recorta a `now` | `read-api.md` §4 | Evita un `PENDING` indefinido |
| Validación barata del dominio on-chain (sin mayúsculas ni punto final) | `contract-states.md` §5 | Evita ids que ningún verificador resolvería |
| `latest` cuenta los releases sin confirmar | `contract-states.md` §4, ADR 0006 | Que un CI comprometido no pase desapercibido en `verify` normal |
| `rel` incluido en la proyección del HTML | `html-projection.md` §2, §11 | Cambiar `rel` altera el comportamiento del navegador |
| Reglas de rechazo (`<base>`, `meta refresh`, `on*`, `javascript:`) | `html-projection.md` §7 | La proyección solo mira `script` y `link` |
| Quinto estado `ERROR` | `cli-output.md`, ADR 0005 | Separar "sitio mal" de "no pude comprobarlo" |
| Reconfirmar `FAIL` una vez tras 60 s | `cli-output.md` §6 | Evitar falsas alarmas durante la propagación de un deploy |
| `graceWindowSeconds` por defecto en 1800 | `manifest-v2.md` §7 | El cron de Actions puede retrasarse; se ajusta con el spike S3 |
| El host canónico es el dominio verificado; la redirección a otro host es `FAIL` | `manifest-v2.md` §8 | El plan permite solo saltos al mismo origen |

## 6. Estructura de carpetas actualizada

Agregar al árbol de la sección 2 del plan:

```text
rebis/
├── spec/
│   ├── contract-states.md
│   ├── read-api.md
│   ├── manifest-v2.md
│   ├── html-projection.md
│   ├── dns-txt.md
│   ├── config.md
│   ├── artifacts.md
│   ├── cli-output.md
│   └── schemas/
│       ├── manifest.schema.json
│       ├── config.schema.json
│       └── verify-output.schema.json
├── docs/
│   ├── prerrequisitos.md
│   ├── TOOLCHAIN.md
│   └── adr/
│       ├── adr-0001-project-id.md
│       ├── adr-0002-sin-worker-cors.md
│       ├── adr-0003-proyeccion-html.md
│       ├── adr-0004-require-confirmation.md
│       ├── adr-0005-estado-error.md
│       ├── adr-0006-rollback-reanclar.md
│       └── adr-0007-read-api-storage.md
└── ...
```

## 7. Gestión del alcance

- Cada semana termina con su criterio de salida, y la semana 0 con el corte vertical funcionando.
- Los ADR se escriben en el momento de decidir, no al final: cada uno es corto y deja constancia del porqué.
- El orden de recorte del plan se mantiene: primero Halmos, luego la VM de multi-vantage, luego el modo strict del Service Worker y luego la consola de administración de la plataforma web.
