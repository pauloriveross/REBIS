# Plan de Implementación: REBIS (Web Integrity Anchor)

Nov 23, 2026 · @paulo

## Problema que resuelve

Los contratos on-chain son inmutables y se auditan, pero el front con el que la gente firma es un sitio estático cualquiera: quien lo altera consigue que el usuario firme una transacción maliciosa contra un contrato perfectamente sano. Los incidentes siguen el mismo patrón (cifras aproximadas):

- **BadgerDAO (2021):** un script inyectado a través de una API key de Cloudflare filtrada drenó del orden de US$120 millones.
- **Curve (2022) y varias DeFi tras la migración de Squarespace Domains (2024):** secuestro de DNS y front falso servido bajo el dominio legítimo.
- **Ledger Connect Kit (2023):** una librería comprometida inyectó un drainer en muchas dApps a la vez.
- **Polyfill.io (2024):** un CDN adquirido y convertido en vector de malware en más de cien mil sitios.

En todos, el contrato estaba bien y cayó el front. Este sistema no impide el ataque, pero reduce el tiempo de detección de horas o días a minutos y le da al dueño un mecanismo inmediato de revocación.

## 1. Alcance, principios y supuestos

REBIS es un sistema de **detección** de manipulación de frontends estáticos y dApps: ancla on-chain un manifiesto de integridad por release y deja que cualquiera verifique el sitio en vivo contra él. No previene que un origen comprometido sirva contenido malicioso; lo hace detectable y revocable rápido. El plan completo cubre **\~6 semanas** (supuesto: \~17 h/semana, unas 104 h con la plataforma web).

**Decisiones de diseño clave:**

- El TXT DNS publica el **`projectId`**, no el admin, así que rotar el admin no rompe la verificación.
- **Sin Worker:** el propio sitio emite CORS en `_headers` y la plataforma consulta directo.
- `watch` ejecuta **`verify` contra el sitio en vivo**, además de leer eventos on-chain.
- La proyección del HTML se limita a `script[src]` y `link[href]` del mismo origen y los scripts inline se registran por hash; se prueba con fixtures reales de Cloudflare.
- Dominio normalizado (minúsculas, IDNA, sin punto final) y manifiesto con `builtAt`.
- CSP en modo `Report-Only` por defecto y configurable por directiva.
- Storage empaquetado en el contrato y `revokeRange` para revocaciones en lote.

**Defensa en profundidad incluida:** confirmación opcional de los releases del deployer, Service Worker verificador en el cliente, verificación desde varias redes contra cloaking, análisis estático del contrato (Slither, Echidna), dogfooding y un informe de revisión de seguridad propio.

**Principios:**

1. Un solo núcleo de lógica (`core/`) compartido por CLI, plataforma web y Service Worker.
2. Ningún tercero con autoridad de verificación.
3. El anclaje es post-deploy y no bloqueante: nunca rompe un despliegue.
4. Cada límite del sistema se documenta y, donde es posible, se reproduce con una demo.

**Criterios de éxito:** un sitio real con dominio propio anclado y verificado cada 15 minutos; una demo reproducible por cada fila "Detectada" del modelo de amenazas; la plataforma web muestra el mismo veredicto que el CLI y permite revisar hash, release e historial; un informe de revisión con hallazgos propios y su corrección.

## 2. Arquitectura del monorepo

Un monorepo `pnpm` en TypeScript con un paquete `core` compartido; sin servidores propios, así que no hay nada que mantener en producción.

```text
rebis/
├── contracts/            # Foundry: Registry + tests, fuzz, invariantes, Slither, Echidna
├── packages/
│   ├── core/             # JCS, hashing, normalización de dominio, proyección HTML, ABI, tipos
│   ├── cli/              # comandos: build · anchor · verify · watch
│   └── sw-verifier/      # Service Worker que verifica assets en runtime
├── apps/
│   └── web/              # plataforma estática: verificar, revisar y administrar
├── action/               # Composite GitHub Action (pin por SHA)
├── fixtures/             # HTML real servido por Cloudflare, Netlify y Pages
├── demo-site/            # sitio de ejemplo con dominio real (dogfooding)
├── spec/                 # contrato, manifiesto, DNS, configuración y artefactos
├── docs/                 # prerrequisitos, toolchain y ADR
├── THREAT_MODEL.md
├── RUNBOOK.md
└── README.md
```

Flujo de un release:

1. `build`: procesa `dist/`, inyecta SRI, genera `sri-manifest.json` y `_headers`.
2. **Deploy** del sitio (fuera de este proyecto).
3. `verify --live`: confirma que el sitio ya sirve el manifiesto nuevo.
4. `anchor`: envía `anchorRelease` a Base, con timeout y sin bloquear el pipeline.
5. `watch` (workflow programado): lee eventos **y** ejecuta `verify` contra el sitio; avisa por webhook ante cualquier divergencia.

**Cómo se resuelve el proyecto:** el TXT `_webintegrity.<dominio>` contiene `v=1; chain=8453; registry=0x…; project=0x<projectId>`. El verificador usa ese `projectId` y lo contrasta con la configuración; `watch` lo fija para no depender del TXT. El chequeo de derivación `projectId == keccak256(abi.encode(domain, adminOriginal))` es **opcional**: se ejecuta si `adminOriginal` está fijado en la configuración o con `--deep`, que lee el evento `ProjectRegistered`. No se guarda en storage.

## 3. Fase 1: contrato `WebIntegrityRegistry`

Un contrato de \~200 líneas en Base, con namespace por admin, admin en dos pasos, confirmación opcional de releases del deployer y eventos como fuente de verdad off-chain.

### Modelo de datos (3 slots por proyecto, 2 por release)

```solidity
struct Release {
    bytes32 manifestHash;        // slot 0
    uint64  timestamp;           // slot 1: timestamp + revoked + confirmed
    bool    revoked;
    bool    confirmed;           // true siempre que ancla el admin o el proyecto no exige confirmación
}

struct Project {
    address admin;               // slot 0: admin (20) + releaseCount + latest + latestConfirmed (12)
    uint32  releaseCount;
    uint32  latest;              // índice+1 del último release no revocado; 0 = ninguno
    uint32  latestConfirmed;     // índice+1 del último release confirmado y no revocado
    address deployer;            // slot 1: deployer (20) + requireConfirmation (1)
    bool    requireConfirmation;
    address pendingAdmin;        // slot 2
}
```

No se guardan `domain` ni `version`: viajan en los eventos. `projectId = keccak256(abi.encode(domain, msg.sender))` con el admin **original**, que se emite en `ProjectRegistered`; así el id no cambia al rotar el admin. Un test en CI ejecuta `forge inspect storage-layout` y falla si el layout deja de ser 3 + 2 slots.

### Funciones

| Función | Quién | Qué hace |
| --- | --- | --- |
| `registerProject(domain, deployer, requireConfirmation)` | cualquiera | Crea el proyecto; revierte si el id ya existe |
| `setDeployer(id, newDeployer)` / `setRequireConfirmation(id, bool)` | admin | Rota la llave de CI o cambia el modo |
| `proposeAdmin(id, newAdmin)` / `acceptAdmin(id)` | admin / nuevo admin | Transferencia en dos pasos |
| `anchorRelease(id, manifestHash, version)` | admin o deployer | Agrega el release; si ancla el deployer con `requireConfirmation`, queda sin confirmar |
| `confirmRelease(id, index)` | admin | Marca el release como confirmado |
| `revokeRelease(id, index)` / `revokeRange(id, from, to)` | admin | Revoca y retrocede `latest` y `latestConfirmed` si hace falta |
| `getProject(id)` | vista | Devuelve admin, deployer, requireConfirmation y punteros |
| `getRelease(id, index)` | vista | Devuelve un release por índice |
| `getLatest(id)` / `getLatestConfirmed(id)` | vista | Devuelven índice y release en O(1) |

**Gas de la revocación:** retroceder el puntero recorre hacia atrás solo hasta el siguiente release no revocado. Revocando del más nuevo al más antiguo cada paso cuesta O(1), y `revokeRange` lo hace en lote; el README lo documenta como parte del runbook.

**Confirmación opcional:** con `requireConfirmation`, un CI comprometido puede anclar un release pero queda marcado como **no confirmado** hasta que el admin lo apruebe. Los consumidores estrictos (el Service Worker, la Action en modo `--strict`) solo aceptan releases confirmados. El costo es fricción en cada deploy, por eso es opcional y queda desactivado por defecto.

### Eventos

`ProjectRegistered(id indexed, admin, domain, deployer, requireConfirmation)`, `ReleaseAnchored(id indexed, index, manifestHash, version, confirmed)`, `ReleaseConfirmed`, `ReleaseRevoked`, `DeployerChanged`, `AdminProposed`, `AdminAccepted` y `ConfirmationModeChanged`.

### Pruebas y análisis

- **Unitarios:** el deployer no puede llamar a `setDeployer`, `proposeAdmin`, `confirmRelease` ni `revokeRelease`; un tercero no ancla; `registerProject` duplicado revierte; tras rotar el admin, el `projectId` sigue resolviendo.
- **Fuzz e invariantes (Foundry):** `latest` y `latestConfirmed` nunca apuntan a un release revocado; `latestConfirmed` siempre apunta a uno confirmado; `releaseCount` solo crece; el deployer nunca cambia `admin` ni `pendingAdmin`.
- **Análisis estático y propiedades:** Slither sin hallazgos altos o medios sin justificar, y propiedades equivalentes en Echidna corridas en CI. Opcional: pruebas simbólicas con Halmos para el control de acceso.
- **Despliegue:** script determinista, verificación en Basescan con `forge verify-contract`, primero en Base Sepolia y luego en mainnet. El admin de producción es una hardware wallet.
- **Entregables:** `forge coverage` con ≥ 95 % de líneas y ramas, y el ABI exportado a `packages/core`.

## 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)

Toda la lógica crítica vive en `packages/core`, probada contra fixtures reales; el CLI es una capa fina encima.

### Manifiesto v2

Solo se hashean los archivos que el navegador ejecuta o interpreta como parte de la app: `.js`, `.mjs`, `.css`, `.wasm`, `.webmanifest`, el service worker y `index.html` (vía su proyección). Se excluyen `.map`, `.DS_Store` y los archivos que el hosting no sirve (`_headers`, `_redirects`, `_worker.js`). Imágenes y fuentes quedan fuera por defecto y se activan con `--include-media`; así una app Next o una Vite con muchos recursos no revienta el límite de assets.

```json
{
  "allowedExternalOrigins": ["https://static.cloudflareinsights.com"],
  "assets": { "/assets/index-D8x9kL.js": "sha384-...", "/sw.js": "sha384-..." },
  "builtAt": "2026-11-23T20:00:00Z",
  "chainId": 8453,
  "domain": "tudominio.cl",
  "htmlProjection": "sha384-...",
  "inlineScripts": ["sha384-..."],
  "registry": "0x...",
  "schema": 2,
  "version": "a1b2c3d"
}
```

- **Canonicalización:** RFC 8785 (JCS) con `canonicalize`; `manifestHash = keccak256(utf8(canonical))`.
- **Normalización de dominio:** minúsculas, IDNA/punycode y sin punto final, aplicada en `core` antes de calcular el `projectId`. `TuDominio.cl`, `tudominio.cl.` y su versión punycode producen el mismo id.
- **Vectores de prueba:** `test-vectors.json` en `core/`, ejecutado por el CLI, la plataforma web y el Service Worker.

### Proyección de seguridad del HTML (acotada)

Hashear el HTML crudo rompe la firma ante cualquier inyección legítima del CDN, e ignorarlo deja el mayor agujero del sistema. Por eso se hashea una proyección acotada, extraída con `parse5`:

- Se proyectan solo `script[src]` y `link[href]` **del mismo origen**, con `tag`, `src`/`href`, `integrity`, `crossorigin` y `type`, ordenados.
- Los `<script>` inline presentes en `dist/index.html` al hacer el build se **registran por hash** en `inlineScripts`. En vivo, un inline cuyo hash no esté en esa lista ni en `allowedInlineHashes` (de `integrity.config.json`) es un `FAIL`; un origen externo fuera de `allowedExternalOrigins` también. Los atributos `data-cf-*` se ignoran.
- Un `<script src>` same-origin sin `integrity`, o con un hash distinto al manifiesto, es siempre un `FAIL`.
- **Fixtures:** HTML real servido por Cloudflare (con y sin Rocket Loader, Auto Minify e Insights), Netlify y Pages, versionado en `fixtures/`. El README exige desactivar Rocket Loader y Auto Minify, que rompen SRI por sí solos.

### Comandos

| Comando | Qué hace |
| --- | --- |
| `build <dist>` | Escanea `dist/`, inyecta SRI con `parse5`, escribe `sri-manifest.json` y `_headers` (con CORS para el manifiesto y los assets) |
| `anchor` | Calcula `manifestHash` y envía `anchorRelease` con `REBIS_DEPLOYER_PRIVATE_KEY`; timeout de 60 s y salida con warning si falla; sin llave, imprime el hash |
| `verify <dominio>` | Resuelve el TXT, lee el release del contrato, descarga el manifiesto en vivo y compara hash, assets y proyección; con `--strict` exige release confirmado |
| `verify --live` | Solo comprueba que el sitio ya sirve el manifiesto recién generado (paso previo a `anchor`) |

La salida de `verify` distingue cinco estados: `OK`, `WARN` (elementos permitidos explícitamente por configuración), `PENDING` (el sitio sirve un release anclado hace menos de la ventana de gracia, o aún sin confirmar), `ERROR` (no se pudo comprobar por infraestructura) y `FAIL`. La ventana de gracia usa `builtAt` y es configurable; un atacante puede falsificar `builtAt`, pero solo gana esa ventana, y queda documentado. El detalle está en `spec/cli-output.md`.

### Límites de `verify`

Como corre en la máquina del auditor, los límites protegen al auditor: máximo 500 assets, 20 MB por asset, `redirect: "manual"` con hasta 3 saltos al mismo origen, timeout por petición, y rutas del manifiesto restringidas al mismo origen (cualquier asset con otro origen se rechaza).

### CSP generada

`_headers` emite la política en `Content-Security-Policy-Report-Only` por defecto y pasa a `Content-Security-Policy` con `--enforce`. `integrity.config.json` acepta directivas por tipo (`connect-src` para RPC y WalletConnect, `img-src`, `font-src`), porque `default-src 'self'` rompe una dApp. `style-src 'unsafe-inline'` solo se emite con `--allow-inline-styles`, con el riesgo explicado en el README.

## 5. Fase 3: verificación continua, Action y runbook

La detección solo sirve si se ejecuta `verify` sin intervención; esta fase hace que el sistema lo ejecute cada 15 minutos y que, ante una alerta, haya un procedimiento escrito.

### Comando `watch` y workflow programado

`rebis watch` hace dos cosas en cada ejecución:

1. **Eventos:** lee `ReleaseAnchored`, `ReleaseRevoked`, `DeployerChanged` y `AdminProposed` del `projectId` desde el último bloque revisado (guardado en el caché de Actions). Cualquier evento inesperado, como un anclaje fuera de horario o un cambio de admin, dispara una alerta.
2. **Sitio en vivo:** ejecuta `verify` completo y alerta si el estado es `FAIL`, o `PENDING` más tiempo que la ventana de gracia.

La alerta sale por webhook (Telegram o Slack) con el estado, el hash esperado y el obtenido, y un enlace a Basescan. Los workflows programados de repos públicos se desactivan tras 60 días sin actividad: el workflow incluye un commit automático mensual de "keepalive", o se documenta un cron externo (por ejemplo, Cloudflare Cron Triggers que dispara el workflow con `workflow_dispatch`).

### GitHub Action (`action/`)

Composite Action que corre **después** del deploy y no bloquea el pipeline:

```yaml
- name: Build manifest
  run: pnpm dlx @rebis/cli@1.0.0 build dist --domain tudominio.cl
- name: Deploy
  run: # tu paso de deploy habitual
- name: Verify live and anchor
  continue-on-error: true
  uses: tu-usuario/rebis-action@<sha-completo>
  with:
    domain: tudominio.cl
    deployer-key: ${{ secrets.REBIS_DEPLOYER_KEY }}
```

La Action se referencia por SHA de commit, no por tag mutable. La hot wallet del deployer tiene saldo ínfimo, y su rotación (`setDeployer` desde el admin) está documentada.

### Runbook de incidente (`RUNBOOK.md`)

Una página con los pasos, en orden, cuando llega una alerta:

1. **Confirmar:** ejecutar `rebis verify` a mano desde otra red y comparar el release anclado contra el sitio.
2. **Contener:** revocar el release afectado (`revokeRelease`, del más nuevo al más antiguo) y, si se sospecha del CI, rotar el deployer (`setDeployer`).
3. **Erradicar:** restaurar el origen y el CI a un estado limpio, rotar secretos y tokens del hosting y de DNS.
4. **Recuperar:** redeploy desde un commit verificado, `anchor` desde el admin y `verify --strict`.
5. **Cerrar:** registrar la línea de tiempo en el repo (sin secretos) y actualizar el modelo de amenazas si el incidente reveló un hueco.

## 6. Fase 4: plataforma web de verificación y revisión

Una aplicación estática en Cloudflare Pages, sin backend, que reutiliza `@rebis/core` y `viem`. Tiene dos caras: **verificar** un dominio en vivo y **revisar** todo lo que el contrato y los artefactos dicen de un proyecto. La consola de administración con wallet es opcional y solo firma; no añade autoridad nueva ni guarda llaves.

### Rutas

| Ruta | Qué hace | Requiere wallet |
| --- | --- | --- |
| `/` | Verificador: input de dominio, estado global y los cinco chequeos | No |
| `/p/:chainId/:projectId` | Ficha del proyecto: identidad, release vigente, historial, assets, HTML y timeline | No |
| `/p/:chainId/:projectId/releases/:index` | Detalle de un release: manifiesto, hashes, confirmación/revocación y TX | No |
| `/p/:chainId/:projectId/admin` | Consola: `registerProject`, `anchorRelease`, `confirmRelease`, `revokeRelease`/`revokeRange`, `setDeployer`, `setRequireConfirmation`, `proposeAdmin`/`acceptAdmin` | Sí |
| `/report?domain=…` | Informe JSON descargable y enlace compartible del último chequeo | No |

Las rutas son deep links: `chainId`, `registry` y `projectId` viajan en la URL para que un informe se comparta sin estado local. Si falta el `registry`, se resuelve por el TXT del dominio o por `integrity.config.json`; si hay discrepancia, se muestra `FAIL` con la fuente de cada valor.

### Qué muestra la ficha del proyecto

- **Identidad:** dominio normalizado, `projectId`, red, dirección del registry, admin, deployer y `requireConfirmation`.
- **Release vigente:** índice, `version`, `manifestHash` (completo, abreviado y con botón de copiar), `builtAt`, `timestamp`, `confirmed`, `revoked`, y los punteros `latest` / `latestConfirmed`.
- **Historial:** tabla de releases con estado, confirmación, revocación, antigüedad y enlaces a Basescan. Se construye con los eventos `ReleaseAnchored`, `ReleaseConfirmed` y `ReleaseRevoked`, leídos por `getLogs` filtrado por el topic del `projectId`; `getRelease(id, index)` completa el detalle. No se asume `getReleases`, que no existe en v1.
- **Assets:** tabla `path`, `sha384` esperado, `sha384` obtenido, tamaño, `status` (`OK`/`FAIL`/`ERROR`) y origen, con filtros por estado y búsqueda por ruta.
- **HTML:** `htmlProjection` con scripts inline permitidos, orígenes externos y hallazgos; cada diferencia explica si es `WARN` o `FAIL`.
- **Timeline:** `ProjectRegistered`, `ReleaseAnchored`, `ReleaseConfirmed`, `ReleaseRevoked`, `DeployerChanged`, `AdminProposed` y `AdminAccepted`, con bloque, TX y enlace a Basescan.
- **Diagnóstico:** los cinco chequeos con el mismo JSON de `verify` (`spec/cli-output.md`) y un botón para descargar el informe.

### Fuentes de datos y límites

- **DNS:** DoH contra Cloudflare y Google; se muestran ambos resultados y el bit `AD` como afirmación del resolutor, nunca como prueba.
- **Cadena:** dos RPC públicos por red; las lecturas se contrastan y una discrepancia se marca `ERROR`, no `OK`.
- **Eventos:** `getLogs` por rangos de bloques, porque los RPC limitan el rango, desde el bloque de despliegue configurado; caché en IndexedDB con el último bloque revisado y botón de refresco. Sin indexador propio: la plataforma no promete listar proyectos que no reciba por URL o dominio.
- **Manifiesto y assets:** `fetch` con `cache: "no-store"`, mismo origen y los límites de `verify`; si el sitio no emite CORS, se explica y se sugiere el CLI.
- **Privacidad:** todo ocurre en el navegador; no hay analytics ni subida de datos. La wallet solo se conecta en `/admin`.
- **Reproducibilidad:** el informe JSON incluye versión de la plataforma, bloque, timestamp, RPCs y resolutores usados.

### Cómo evita el Worker

- `rebis build` añade a `_headers` `Access-Control-Allow-Origin: *` para el manifiesto, el HTML y los assets. Son archivos estáticos públicos, así que abrir su lectura a otros orígenes no expone nada nuevo; igualmente se documenta como una decisión explícita (flag `--no-cors` para desactivarlo).
- El navegador descarga el sitio directamente, con `cache: "no-store"`, y hashea con `crypto.subtle` en paralelo, con los mismos límites de `verify`.
- El TXT se consulta por DoH contra **dos resolutores** (Cloudflare y Google) y se compara; si difieren, la plataforma lo marca como inconsistente. Las lecturas del contrato usan `viem` contra dos RPC distintos.
- Si el sitio no emite CORS, la plataforma lo dice y sugiere `rebis verify` en el CLI; no hay proxy de respaldo.

### Chequeos

1. **DNS:** el TXT `_webintegrity.<dominio>` existe, sus dos resolutores coinciden y, si es posible, el bit `AD` está activo.
2. **Proyecto:** el `projectId` del TXT coincide con el fijado en la configuración y el admin vigente es el esperado; el chequeo de derivación con `adminOriginal` es opcional (`adminOriginal` en config o `--deep`).
3. **Release:** el último release no revocado (y si está confirmado).
4. **Manifiesto y assets:** hash del manifiesto contra el contrato, y bytes de cada asset contra el manifiesto.
5. **HTML:** proyección de seguridad contra `htmlProjection`, con advertencias por inline y orígenes externos.

Cada resultado usa los estados de `verify` (`OK`, `WARN`, `PENDING`, `ERROR`, `FAIL`) y enlaza a la transacción de Basescan.

### Consola de administración

Solo firma transacciones; no guarda llaves ni crea un backend. Usa `viem` con el conector inyectado (EIP-1193), muestra el resultado de cada TX con enlace a Basescan y pide confirmación explícita antes de revocar o rotar el admin. Cubre:

- `registerProject(domain, deployer, requireConfirmation)` con vista previa del `projectId` derivado.
- `anchorRelease(id, manifestHash, version)` leyendo el `sri-manifest.json` por URL o archivo local.
- `confirmRelease`, `revokeRelease` y `revokeRange`, indicando el efecto sobre `latest` y `latestConfirmed`.
- `setDeployer`, `setRequireConfirmation`, `proposeAdmin` y `acceptAdmin`.

Sin wallet, la ficha sigue siendo de solo lectura. Si el tiempo aprieta, la consola se recorta primero y se mantiene la vista de revisión.

### Entrega

- Vite + React + TypeScript + `viem`; sin framework de UI pesado ni estado global más allá de la URL y una caché local.
- Se despliega en Cloudflare Pages y **se verifica a sí misma**: un banner muestra el estado de su propio release anclado.
- `pnpm --filter @rebis/web build` y `pnpm --filter @rebis/web test`; los chequeos comparten los vectores de `core`, no se reimplementan.
- El informe de la plataforma alimenta la demo y el `RUNBOOK.md`.

**Esfuerzo:** \~14 h dentro de la semana 4 (verificador 4 h, ficha e historial 5 h, assets y HTML 2 h, consola 3 h). Si no cabe, se recorta la consola y se conserva la vista de revisión.

## 7. Fase 5: defensa en profundidad

Esta fase ataca los tres límites estructurales de un sistema de detección: los chunks dinámicos, la falta de verificación en el cliente y el cloaking.

### Verificación con navegador real (`verify --browser`)

Playwright carga la página, registra **todas** las respuestas de red (incluidos `import()` dinámicos, workers y wasm) y compara el hash de cada recurso ejecutable same-origin contra el manifiesto. Un recurso que el navegador cargó pero el manifiesto no declara es un `FAIL`. Cierra desde el lado del auditor el hueco de SRI en imports dinámicos. Es pesado, así que corre en un workflow diario y no cada 15 minutos.

### Service Worker verificador (`packages/sw-verifier`)

Un Service Worker opcional que protege a los usuarios en runtime:

- Al instalarse y cada pocas horas, obtiene el release vigente con `eth_call` a dos RPC públicos, descarga el manifiesto y comprueba su `keccak256` contra el hash on-chain.
- Intercepta las cargas de scripts, estilos, workers y wasm same-origin; calcula SHA-384 de cada respuesta y la compara con el manifiesto. Cachea los resultados por URL y ETag para no hashear dos veces.
- Dos modos: **report** (avisa a la página y envía un beacon) y **strict** (bloquea la respuesta con `Response.error()`; con `requireConfirmation` en el contrato, además exige release confirmado).
- Funciona sin conexión con el último manifiesto verificado en caché.

**Límites que se documentan:** el primer acceso no está protegido (confianza en el primer uso), y un origen comprometido puede publicar un Service Worker nuevo, porque la actualización del SW no pasa por su propio manejador `fetch`. Protege contra la alteración de assets individuales, el envenenamiento de caché del CDN o un chunk manipulado mientras el SW legítimo sigue instalado; no contra el reemplazo del propio SW. El `sw.js` va en el manifiesto, así que `verify` sí detecta ese reemplazo.

### Verificación multi-vantage

Un origen malicioso puede servir contenido limpio a los rangos de IP conocidos de los auditores. Para encarecer ese ataque, `watch` corre desde varios puntos y compara los resultados:

- **Perfiles de cliente:** `verify --profile` envía distintos `User-Agent`, `Accept-Language` y cabeceras de un navegador real.
- **Puntos de vista:** el runner de GitHub, una VM pequeña en otra región (plan gratuito o barato) y tu propia máquina; cada uno escribe su resultado, y una divergencia entre ellos emite `CLOAKING_SUSPECTED`.
- Se documenta que esto sube el costo para el atacante, no lo elimina.

## 8. Fase 6: seguridad del propio proyecto

Una herramienta de integridad con una cadena de suministro débil es una contradicción; esta fase la cierra y deja evidencia.

- **Cadena de suministro:** `pnpm-lock.yaml` versionado, `pnpm install --frozen-lockfile` en CI, dependencias mínimas y revisadas (`viem`, `parse5`, `canonicalize`, `playwright`), Dependabot con revisión manual, y todas las Actions de terceros fijadas por SHA.
- **Publicación verificable:** el paquete `@rebis/cli` se publica en npm con **provenance** (atestación SLSA desde GitHub Actions) y la Action se versiona con tags firmados; el README documenta cómo verificar ambos.
- **Secretos:** la llave del deployer vive en un *environment* de GitHub con protección de rama; el admin nunca toca CI. Se documenta la rotación y un simulacro de rotación se ejecuta una vez.
- **Dogfooding:** `demo-site/` y `apps/web/` se despliegan con la propia herramienta en un dominio real; el CI del proyecto falla si su propio `verify` falla.
- **Informe de revisión (`SECURITY_REVIEW.md`):** una revisión propia del contrato y del CLI con metodología, hallazgos (con severidad), corrección y prueba que los cubre. Registra los hallazgos propios que aparezcan durante el desarrollo, por ejemplo errores en la derivación del `projectId` o en el layout de storage; son material real para una entrevista.
- **Divulgación:** un `SECURITY.md` con contacto y política, aunque sea un proyecto personal.

## 9. `THREAT_MODEL.md`

El sistema detecta y permite revocar rápido; solo protege a usuarios finales si instalan el Service Worker, y aun así con límites. Cada fila "Detectada" tiene una demo reproducible en el repo.

| Amenaza | ¿Cubierta? | Qué pasa realmente |
| --- | --- | --- |
| Hosting o CDN comprometido, CI intacto | Detectada | `watch` ejecuta `verify` cada 15 minutos y alerta ante `FAIL` |
| `index.html` manipulado (quitar `integrity`, script externo, script inline nuevo) | Detectada | La proyección cambia; un inline no registrado en build es `FAIL` salvo que su hash esté en `allowedInlineHashes` |
| Service worker o asset modificado | Detectada | Están en el manifiesto y `verify` compara cada hash |
| Chunk con `import()` dinámico alterado | Detectada | `verify --browser` (auditor) y el SW verificador (usuarios con SW instalado); el navegador no aplica SRI a imports dinámicos |
| Domain squatting en el registry | Mitigada | El `projectId` incluye al admin original y lo fija el TXT |
| Llave de CI robada | Parcial | Rotación con `setDeployer` y revocación; con `requireConfirmation` los releases del deployer quedan sin confirmar |
| **CI comprometido** | **Parcial** | Con `requireConfirmation`, los consumidores estrictos rechazan el release; sin ese modo, el contrato legitima el build malicioso y solo `watch` acorta la ventana |
| **Cuenta DNS comprometida** | **Parcial** | El atacante controla el TXT, así que `watch` fija `project` y `admin` en su configuración y alerta si el TXT cambia; un verificador sin esa fijación sigue confiando en el TXT |
| **Cloaking** (contenido limpio para el auditor) | **Parcial** | La verificación multi-vantage encarece el ataque pero no lo elimina |
| **Usuarios finales sin SW** | **No** | Es auditoría a posteriori, como Certificate Transparency |
| **Primer acceso y reemplazo del propio SW** | **No** | El SW no puede verificar su propia actualización; `verify` detecta el reemplazo después |
| **CSP frente a origen comprometido** | **No** | `_headers` lo sirve el mismo origen; la CSP defiende contra XSS |
| **Llave de admin comprometida** | **No** | Fuera de alcance; se mitiga con hardware wallet y, opcionalmente, un Safe multisig como admin |

**Precisión sobre DNSSEC:** el bit `AD` que devuelve un resolutor DoH es una afirmación de ese resolutor, no una prueba criptográfica que el proyecto valide, y muchos dominios no están firmados. La plataforma lo muestra como `AD: sí / no / desconocido` y nunca lo trata como prueba. Validar la cadena DNSSEC localmente queda para v2.

**Supuestos de confianza:** la llave del admin está en hardware wallet; al menos uno de dos RPC es honesto; el verificador corre en una máquina no comprometida; el hosting sirve los bytes que el navegador ejecuta sin reescribirlos (Rocket Loader y Auto Minify desactivados).

**Procedimiento ante una alerta:** `RUNBOOK.md`.

## 10. Cronograma de 6 semanas

Son unas 90 horas a \~15 h/semana; cada semana termina con un criterio de salida verificable y la semana 6 deja un 30 % de colchón.

| Semana | Foco | Entregables | Criterio de salida |
| --- | --- | --- | --- |
| 1 | Contrato | `WebIntegrityRegistry.sol`, eventos, admin en dos pasos, `requireConfirmation`; pruebas unitarias, fuzz e invariantes; Slither | `forge test` verde, cobertura ≥ 95 %, test de layout de storage, desplegado y verificado en Base Sepolia |
| 2 | `core` y fixtures | JCS, normalización de dominio, hashing, proyección HTML, ABI, `test-vectors.json`; fixtures de Cloudflare, Netlify y Pages; `demo-site` con dominio y TXT | Tests de `core` pasan con los fixtures reales; el TXT del demo resuelve |
| 3 | CLI | `build`, `anchor`, `verify`, `verify --live`; `_headers` con CORS y CSP `Report-Only` | Un build del demo ancla un release real en Sepolia; `verify` da `OK` y da `FAIL` al alterar un asset o el HTML |
| 4 | Verificación continua y plataforma web | `watch`, Action fijada por SHA, `RUNBOOK.md`; plataforma web con verificador, ficha de proyecto, historial, assets, HTML y consola de administración | Llega una alerta de prueba por webhook; la plataforma audita el demo, coincide con el CLI y se verifica a sí misma |
| 5 | Defensa en profundidad | `verify --browser`, `sw-verifier` (modos report y strict), `watch` multi-vantage | Un chunk dinámico alterado se detecta con `--browser`; el SW en strict bloquea un asset alterado; una divergencia entre puntos emite `CLOAKING_SUSPECTED` |
| 6 | Seguridad y cierre | Echidna (y Halmos si hay tiempo), provenance en npm, despliegue en mainnet, `SECURITY_REVIEW.md`, `THREAT_MODEL.md` final, README | El demo corre en mainnet con dogfooding; el informe lista hallazgos propios con su corrección y prueba |

**Corte bootcamp: semanas 1 a 4 más un frontend mínimo (\~60 h).** Es un entregable completo y presentable para el proyecto final del Ethereum Developer Bootcamp de Alchemy University; las semanas 5 y 6 quedan como mejora posterior.

- **Incluye:** contrato con fuzz e invariantes desplegado en testnet, `core`, CLI (`build`, `anchor`, `verify`), `watch` con Action y la plataforma web (verificador, ficha de proyecto, historial, assets, HTML y consola wagmi para `registerProject`, `anchorRelease`, `confirmRelease` y `revokeRelease`).
- **Se pospone:** `verify --browser`, Service Worker verificador, multi-vantage, Echidna y Halmos, provenance en npm y mainnet.
- **Para el envío:** README con el problema que resuelve, `THREAT_MODEL.md` con las filas de las semanas 5 y 6 marcadas como "planificado", y la demo de 10 minutos sin el paso del chunk dinámico.
- **Antes de empezar:** revisar en el curso los requisitos vigentes del proyecto final y ajustar este corte si piden algo distinto.

**Orden de recorte si hay atraso:** primero Halmos, luego la VM de multi-vantage, luego el modo strict del Service Worker, luego la consola de administración de la plataforma (la vista de revisión se mantiene). No se recorta contrato, `core`, CLI, `watch` ni modelo de amenazas.

**Demo para entrevista (10 minutos):** desplegar el demo y anclar el release; alterar a mano un asset, el `index.html` y un chunk dinámico y mostrar el `FAIL` de cada uno; mostrar la alerta de `watch`; revocar el release y mostrar el fallback; activar `requireConfirmation` y mostrar que un anclaje del deployer queda sin confirmar. Cierra con las filas "No" del modelo de amenazas, dichas en voz alta.

## 11. Fuera de alcance y decisiones descartadas

Lo que sigue queda fuera a propósito, aun con 6 semanas; cada punto tiene su razón.

**Para una v2:**

- **Validación DNSSEC local:** implica validar la cadena de firmas dentro de `core`; el bit `AD` del resolutor se documenta como afirmación, no como prueba.
- **Indexación global de proyectos:** un sitio estático no puede enumerar todos los proyectos ni buscar por admin; eso exige un indexador que escuche `ProjectRegistered`. En v1 la plataforma trabaja por dominio o por URL con `chainId` + `registry` + `projectId`.
- **Extensión de navegador verificadora:** extiende el Service Worker a sitios que no lo instalaron, pero es otro producto.
- **Soporte multi-cadena o L2 adicional:** el diseño ya incluye `chainId` en el manifiesto, pero el costo de pruebas se multiplica.
- **Admin multisig por defecto (Safe):** se documenta como opción; el flujo de dos pasos y la hardware wallet bastan para el proyecto.

**Descartado:**

- **Worker con autoridad de verificación o proxy abierto:** reintroduce un tercero de confianza y una superficie SSRF; el sitio emite CORS en su lugar.
- **Hashear el HTML crudo:** frágil ante inyecciones del CDN; se usa la proyección de seguridad.
- **Subida manual de manifiesto desde la web:** es una cuarta forma de hacer lo mismo que el CLI.
- **OIDC + firmador aislado para el deployer:** sobreingeniería para este alcance; se documenta la rotación de la hot wallet.
- **OpenZeppelin `AccessControl`:** dos roles no justifican la dependencia.
- **Timelock en `revokeRelease`:** la revocación debe ser instantánea.
