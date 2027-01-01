# Graph Report - REBIS  (2027-01-01)

## Corpus Check
- 82 files · ~63,944 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 18 file(s) not represented in the graph (top: (none) 11, .woff2 3, .glb 2)

## Summary
- 790 nodes · 1581 edges · 58 communities (51 shown, 7 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 177 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `67b0f50c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- app.jsx
- WebIntegrityRegistryStorageLayoutTest
- ADR 0001: `projectId` derivado con el admin original
- package.json
- Despliegue en Base Sepolia
- 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)
- 6. Fase 4: plataforma web de verificación y revisión
- ProjectView
- spec/README.md
- 3. Campos
- proposeAdmin
- Artefactos de build y rutas canónicas
- projectId
- cli/package.json
- Proyección de seguridad del HTML
- RegistryHandler
- sw-verifier/package.json
- web/package.json
- Release
- core/src/index.js
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- WebIntegrityRegistryInvariantTest
- WebIntegrityRegistry.sol
- Project
- PRODUCT.md
- 3. Fase 1: contrato `WebIntegrityRegistry`
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- 7. Fase 5: defensa en profundidad
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- SeedGas
- WebIntegrityRegistry.sol
- 9. Spike S4 (gas)
- anchorRelease
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- DESIGN.md
- WebIntegrityRegistry
- README.md
- WebIntegrityRegistry.sol
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- 2. Preparación
- registerProject
- getLatest
- _register
- testProjectIdUsesOriginalAdminAndSurvivesRotation
- Prerrequisitos y riesgos (sección nueva para el plan)
- getRelease
- ADR 0004: Confirmación de releases opcional y desactivada por defecto

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `projectId()` - 55 edges
3. `getProject()` - 48 edges
4. `WebIntegrityRegistry` - 45 edges
5. `RebisError` - 41 edges
6. `anchorRelease()` - 33 edges
7. `projectHtml()` - 30 edges
8. `revokeRelease()` - 29 edges
9. `registerProject()` - 27 edges
10. `_registerDefault()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `GitHub Action (`action/`)` --references--> `setDeployer()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `4. Punteros `latest` y `latestConfirmed`` --references--> `anchorRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `Decisión` --references--> `confirmRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `Alternativas descartadas` --references--> `revokeRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `10.1 Límite de `revokeRange`` --references--> `revokeRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (58 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.14
Nodes (28): WebIntegrityRegistryTest, ReleaseAnchored, _anchor(), _countReleaseRevoked(), _registerDefault(), testAcceptAdminRequiresPendingAdmin(), testAdminAnchorIsConfirmed(), testAnchorReleaseAllowsEmptyVersion() (+20 more)

### Community 1 - "app.jsx"
Cohesion: 0.06
Nodes (45): dependencies, react@^19.2.0, react-dom@^19.2.0, three@^0.187.0, devDependencies, vite@^7.3.0, name, private (+37 more)

### Community 2 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.11
Nodes (45): asByteView(), assertNoNul(), attributeLocalName(), canonicalSameOriginPath(), collectText(), compareProjectionEntries(), dangerousSchemeCode(), decodeHtml() (+37 more)

### Community 3 - "ADR 0001: `projectId` derivado con el admin original"
Cohesion: 0.33
Nodes (5): ADR 0001: `projectId` derivado con el admin original, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (24): description, devDependencies, esbuild@^0.27.0, prettier@^3.0.0, vitest@^3.0.0, engines, node, pnpm (+16 more)

### Community 5 - "Despliegue en Base Sepolia"
Cohesion: 0.13
Nodes (15): 10. Próximos pasos, 11. Comandos de consulta, 12. Lecciones operativas, 13. Cronología, 14. Referencias, 1. Decisiones de red, 3. Deploy, 4. Verificación en Sourcify (+7 more)

### Community 6 - "4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)"
Cohesion: 0.33
Nodes (6): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada)

### Community 7 - "6. Fase 4: plataforma web de verificación y revisión"
Cohesion: 0.17
Nodes (12): WebIntegrityRegistryFuzzTest, _assertSameState(), _seedReleases(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), admin, deployer, DOMAIN (+4 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "spec/README.md"
Cohesion: 0.33
Nodes (6): 6. Fase 4: plataforma web de verificación y revisión, Chequeos, Cómo evita el Worker, Entrega, Fuentes de datos y límites, Qué muestra la ficha del proyecto

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "proposeAdmin"
Cohesion: 0.18
Nodes (18): NoPendingAdmin, ProjectNotFound, AdminAccepted, AdminProposed, ConfirmationModeChanged, DeployerChanged, acceptAdmin(), _project() (+10 more)

### Community 12 - "Artefactos de build y rutas canónicas"
Cohesion: 0.13
Nodes (19): getProject(), WebIntegrityRegistryInvariantTest, invariant_LatestConfirmedNeverExceedsLatest(), invariant_LatestConfirmedPointsToConfirmedRelease(), invariant_LatestPointsToNonRevokedRelease(), invariant_PointersStayInRange(), invariant_ReleaseCountEqualsSuccessfulAnchors(), setUp() (+11 more)

### Community 13 - "projectId"
Cohesion: 0.17
Nodes (18): ADR 0007: `adminOriginal` en storage (rechazada), Alternativas, Consecuencias, Contexto, Decisión, Por qué se rechaza, projectId(), 11. Fuera de alcance y decisiones descartadas (+10 more)

### Community 14 - "cli/package.json"
Cohesion: 0.14
Nodes (16): bin, rebis, dependencies, ajv@^8.17.1, ajv-formats@^3.0.1, @rebis/core@workspace:*, @rebis/core, name (+8 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "RegistryHandler"
Cohesion: 0.13
Nodes (15): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), confirm(), revokeRange(), rotateDeployer(), toggleConfirmation(), _version() (+7 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.18
Nodes (11): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+3 more)

### Community 18 - "web/package.json"
Cohesion: 0.16
Nodes (15): WebIntegrityRegistryStorageLayoutTest, _projectBase(), _releaseArraySlot(), testProjectPacksIntoThreeSlots(), testReleasePacksIntoTwoSlots(), admin, deployer, DOMAIN (+7 more)

### Community 19 - "Release"
Cohesion: 0.40
Nodes (5): Release, confirmed, manifestHash, revoked, timestamp

### Community 20 - "core/src/index.js"
Cohesion: 0.11
Nodes (20): dependencies, canonicalize@^2.1.0, @noble/hashes@^2.5.1, parse5@^7.3.0, tr46@^7.0.0, exports, ./abi/*, ./test-vectors.json (+12 more)

### Community 21 - "Registro TXT `_webintegrity`"
Cohesion: 0.20
Nodes (9): 1. Nombre y tipo, 2. Gramática, 3. Múltiples strings, múltiples registros y CNAME, 5. Validación contra la configuración, 6. Cambios y propagación, 7. Vectores de prueba, 8. Decisiones abiertas, Ejemplo (+1 more)

### Community 22 - "Especificación del manifiesto v2 y de `integrity.config.json`"
Cohesion: 0.18
Nodes (11): 10. Decisiones abiertas, 1. Campos del manifiesto, 3. Archivos que entran en `assets`, 4. Rutas, 5. Canonicalización y hash, 6. Proyección del HTML, 7. `integrity.config.json`, 8. Casos del mundo real (+3 more)

### Community 23 - "Toolchain y workspace de REBIS"
Cohesion: 0.15
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 24 - "WebIntegrityRegistryInvariantTest"
Cohesion: 0.05
Nodes (77): RFC-1035, RFC-4648, assetExtensions, buildSite(), collectAssets(), scan(), fileExists(), getVersion() (+69 more)

### Community 26 - "WebIntegrityRegistry.sol"
Cohesion: 0.11
Nodes (6): Deploy, SeedGas, run(), PROGRESS_EVERY, RELEASE_COUNT, VERSION

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 29 - "3. Fase 1: contrato `WebIntegrityRegistry`"
Cohesion: 0.50
Nodes (4): 3. Fase 1: contrato `WebIntegrityRegistry`, Eventos, Funciones, Modelo de datos (3 slots por proyecto, 2 por release)

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 32 - "7. Fase 5: defensa en profundidad"
Cohesion: 0.50
Nodes (4): 7. Fase 5: defensa en profundidad, Service Worker verificador (`packages/sw-verifier`), Verificación con navegador real (`verify --browser`), Verificación multi-vantage

### Community 33 - "ADR 0005: Estado `ERROR` separado y política de alertas"
Cohesion: 0.33
Nodes (5): ADR 0005: Estado `ERROR` separado y política de alertas, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 34 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.22
Nodes (9): 1. Estados, 2. Códigos de salida, 3. Tabla de decisión por chequeo, 4. Formato JSON (`--json`), 5. Finalidad y lectura de la cadena, 6. Política de alertas de `watch`, 7. Códigos de `build`, `anchor` y `watch`, 8. Decisiones abiertas (+1 more)

### Community 35 - "SeedGas"
Cohesion: 0.25
Nodes (8): 1. Orden de autoridad, 2. Nombre y convenciones canónicas, 3. Índice, 4. Convenciones normativas, 5. Estados de un spec, 6. Decisiones abiertas consolidadas, 7. Cómo cambiar un spec, Especificaciones de REBIS

### Community 36 - "WebIntegrityRegistry.sol"
Cohesion: 0.14
Nodes (13): 10.1 Límite de `revokeRange`, 10.2 Otras decisiones cerradas, 10. Decisiones cerradas, 1. Convenciones, 2. Estados de un release, 3. Quién ancla y con qué estado inicial, 4. Punteros `latest` y `latestConfirmed`, 5. Funciones (+5 more)

### Community 37 - "9. Spike S4 (gas)"
Cohesion: 0.18
Nodes (11): 1. Versiones, 2.1 Paquetes, 2.2 `pnpm-workspace.yaml`, 2. Estructura del monorepo, 3. JavaScript, 4. Foundry, 5. CI base, 6. Comandos (+3 more)

### Community 38 - "anchorRelease"
Cohesion: 0.15
Nodes (17): AlreadyConfirmed, InvalidVersion, ReleaseRevokedError, ZeroHash, ReleaseAnchored, ReleaseConfirmed, anchorRelease(), confirmRelease() (+9 more)

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.18
Nodes (11): 10. Decisiones abiertas, 1. Problema, 2. Storage, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución, 7.3 Concurrencia y ejecuciones perdidas (+3 more)

### Community 45 - "WebIntegrityRegistry"
Cohesion: 0.26
Nodes (15): WebIntegrityRegistry, AlreadyRevoked, IndexOutOfRange, NotAuthorized, ReleaseRevoked, _latestActiveBefore(), _latestConfirmedBefore(), _pointerInRange() (+7 more)

### Community 48 - "WebIntegrityRegistry.sol"
Cohesion: 0.22
Nodes (9): Cómo funciona, Desarrollo, Documentación, El contrato, El problema, Estados de `verify`, Piezas, REBIS (+1 more)

### Community 49 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 50 - "2. Preparación"
Cohesion: 0.40
Nodes (5): 2.1 Configuración de Foundry, 2.2 Variables de entorno, 2.3 Script de deploy, 2.4 ABI exportado, 2. Preparación

### Community 51 - "registerProject"
Cohesion: 0.17
Nodes (12): InvalidDomain, ProjectExists, ProjectRegistered, registerProject(), _validateDomain(), setUp(), setUp(), testRegisterProjectRejectsDuplicate() (+4 more)

### Community 52 - "getLatest"
Cohesion: 0.29
Nodes (10): NoRelease, getLatest(), getLatestConfirmed(), testDeployerAnchorWithConfirmationIsPending(), testGetLatestRevertsWithoutReleases(), testRevokeReleaseMovesPointers(), 3. Vistas, 4. Resolución paso a paso (+2 more)

### Community 53 - "_register"
Cohesion: 0.39
Nodes (9): _anchorAs(), _register(), testConfirmationModeOnlyAffectsFutureReleases(), testConfirmReleaseUpdatesLatestConfirmed(), testDeployerAnchorWithoutConfirmationIsConfirmed(), testGetLatestConfirmedRevertsWithoutConfirmedReleases(), testLatestConfirmedSkipsUnconfirmedOnRevoke(), testOnlyAdminCanConfirm() (+1 more)

### Community 54 - "testProjectIdUsesOriginalAdminAndSurvivesRotation"
Cohesion: 0.25
Nodes (8): ProjectRegistered, _deriveId(), _stringOfLength(), testAnchorReleaseRejectsTooLongVersion(), testProjectIdUsesOriginalAdminAndSurvivesRotation(), testRegisterProject(), testRegisterProjectAcceptsMaxLengthDomain(), testRegisterProjectRejectsTooLongDomain()

### Community 55 - "Prerrequisitos y riesgos (sección nueva para el plan)"
Cohesion: 0.25
Nodes (7): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan)

### Community 56 - "getRelease"
Cohesion: 0.29
Nodes (7): getRelease(), revoke(), testAnchorReleaseAllowsSameHashTwice(), testGetReleaseRejectsOutOfRange(), testGetReleaseRevertsForUnknownProject(), testRevokeMiddleReleaseKeepsPointers(), Propuesta rechazada

### Community 57 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

## Knowledge Gaps
- **5 isolated node(s):** `RFC-8785`, `RFC-4648`, `RFC-8785`, `RFC-1035`, `RFC-8785`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 315 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `projectId()` connect `projectId` to `ADR 0001: `projectId` derivado con el admin original`, `WebIntegrityRegistry.sol`, `9. Spike S4 (gas)`, `Despliegue en Base Sepolia`, `anchorRelease`, `4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)`, `spec/README.md`, `3. Campos`, `proposeAdmin`, `API de lectura del contrato y resolución del proyecto`, `WebIntegrityRegistry.sol`, `getLatest`, `Registro TXT `_webintegrity``, `Especificación del manifiesto v2 y de `integrity.config.json``, `Prerrequisitos y riesgos (sección nueva para el plan)`, `WebIntegrityRegistryInvariantTest`?**
  _High betweenness centrality (0.286) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `projectId()` (e.g. with `ADR 0001: `projectId` derivado con el admin original` and `Decisión`) actually correct?**
  _`projectId()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-8785`, `RFC-4648`, `RFC-8785` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.1354679802955665 - nodes in this community are weakly interconnected._
- **Why does `manifestHash()` connect `WebIntegrityRegistryInvariantTest` to `WebIntegrityRegistry.sol`, `anchorRelease`, `4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)`, `spec/README.md`, `3. Campos`, `API de lectura del contrato y resolución del proyecto`, `WebIntegrityRegistry.sol`, `ADR 0006: Rollback por reanclaje y semántica de `latest``, `getLatest`, `Especificación del manifiesto v2 y de `integrity.config.json``?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `app.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.056692242114237 - nodes in this community are weakly interconnected._