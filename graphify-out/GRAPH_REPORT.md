# Graph Report - REBIS  (2026-12-20)

## Corpus Check
- 59 files · ~39,452 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 11, .woff2 3, .glb 1)

## Summary
- 607 nodes · 997 edges · 49 communities (42 shown, 7 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8b431c5d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- main.jsx
- WebIntegrityRegistryFuzzTest
- WebIntegrityRegistry.sol
- package.json
- WebIntegrityRegistryFuzzTest
- ADR 0004: Confirmación de releases opcional y desactivada por defecto
- WebIntegrityRegistryInvariantTest
- ProjectView
- spec/README.md
- 3. Campos
- WebIntegrityRegistry
- Artefactos de build y rutas canónicas
- Plan de Implementación: REBIS (Web Integrity Anchor)
- cli/package.json
- Proyección de seguridad del HTML
- RegistryHandler
- sw-verifier/package.json
- proposeAdmin
- Release
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- getLatest
- WebIntegrityRegistryFuzzTest
- registerProject
- Project
- PRODUCT.md
- _registerDefault
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- confirmRelease
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- anchorRelease
- getRelease
- setDeployer
- Prerrequisitos y riesgos (sección nueva para el plan)
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- DESIGN.md
- 7. Fase 5: defensa en profundidad

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `getProject()` - 48 edges
3. `WebIntegrityRegistry` - 45 edges
4. `anchorRelease()` - 33 edges
5. `revokeRelease()` - 29 edges
6. `registerProject()` - 27 edges
7. `_registerDefault()` - 27 edges
8. `confirmRelease()` - 25 edges
9. `getRelease()` - 23 edges
10. `RegistryHandler` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Alternativas descartadas` --references--> `revokeRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `10.1 Límite de `revokeRange`` --references--> `revokeRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `7. Casos borde y decisiones` --references--> `acceptAdmin()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `9.1 Proyecto de medición` --references--> `registerProject()`  [INFERRED]
  docs/despliegue-base-sepolia18-12-2026.md → contracts/src/WebIntegrityRegistry.sol
- `Decisión` --references--> `confirmRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (49 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.16
Nodes (17): WebIntegrityRegistryTest, ProjectRegistered, _deriveId(), _stringOfLength(), testAnchorReleaseRejectsTooLongVersion(), testGetProjectRevertsForUnknownProject(), testProjectIdUsesOriginalAdminAndSurvivesRotation(), testRegisterProject() (+9 more)

### Community 1 - "main.jsx"
Cohesion: 0.08
Nodes (35): dependencies, react@^19.2.0, react-dom@^19.2.0, three@^0.187.0, devDependencies, vite@^7.3.0, name, private (+27 more)

### Community 2 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.14
Nodes (16): WebIntegrityRegistryStorageLayoutTest, _projectBase(), _releaseArraySlot(), setUp(), testProjectPacksIntoThreeSlots(), testReleasePacksIntoTwoSlots(), admin, deployer (+8 more)

### Community 3 - "WebIntegrityRegistry.sol"
Cohesion: 0.11
Nodes (6): Deploy, SeedGas, run(), PROGRESS_EVERY, RELEASE_COUNT, VERSION

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, devDependencies, esbuild@^0.27.0, prettier@^3.0.0, vitest@^3.0.0, engines, node, pnpm (+17 more)

### Community 5 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.11
Nodes (19): 10. Próximos pasos, 11. Comandos de consulta, 13. Cronología, 14. Referencias, 1. Decisiones de red, 2.1 Configuración de Foundry, 2.2 Variables de entorno, 2.3 Script de deploy (+11 more)

### Community 6 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 7 - "WebIntegrityRegistryInvariantTest"
Cohesion: 0.14
Nodes (19): ConfirmationModeChanged, getProject(), setRequireConfirmation(), toggleConfirmation(), WebIntegrityRegistryInvariantTest, invariant_LatestConfirmedNeverExceedsLatest(), invariant_LatestConfirmedPointsToConfirmedRelease(), invariant_LatestPointsToNonRevokedRelease() (+11 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "spec/README.md"
Cohesion: 0.05
Nodes (29): Portada web de REBIS, Cómo funciona, Desarrollo, Despliegue en Base Sepolia, Documentación, El contrato, El problema, Estado actual (+21 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.20
Nodes (19): WebIntegrityRegistry, AlreadyRevoked, IndexOutOfRange, InvalidDomain, NotAuthorized, ProjectNotFound, ReleaseRevoked, _latestActiveBefore() (+11 more)

### Community 12 - "Artefactos de build y rutas canónicas"
Cohesion: 0.15
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 13 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.15
Nodes (13): 10. Cronograma de 6 semanas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 8. Fase 6: seguridad del propio proyecto, 9. `THREAT_MODEL.md`, Comandos, CSP generada (+5 more)

### Community 14 - "cli/package.json"
Cohesion: 0.17
Nodes (12): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+4 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "RegistryHandler"
Cohesion: 0.15
Nodes (13): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), revoke(), revokeRange(), _version(), admin, altDeployer (+5 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.18
Nodes (11): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+3 more)

### Community 18 - "proposeAdmin"
Cohesion: 0.15
Nodes (18): NoPendingAdmin, AdminAccepted, AdminProposed, acceptAdmin(), proposeAdmin(), testFuzzDeployerCannotMutateAdmin(), testAcceptAdminRequiresPendingAdmin(), testNewProposalReplacesPrevious() (+10 more)

### Community 19 - "Release"
Cohesion: 0.40
Nodes (5): Release, confirmed, manifestHash, revoked, timestamp

### Community 20 - "core/package.json"
Cohesion: 0.20
Nodes (9): exports, main, name, private, scripts, build, test, type (+1 more)

### Community 21 - "Registro TXT `_webintegrity`"
Cohesion: 0.17
Nodes (11): 1. Nombre y tipo, 2. Gramática, 3. Múltiples strings, múltiples registros y CNAME, 4. Consulta por DoH, 5. Validación contra la configuración, 6. Cambios y propagación, 7. Vectores de prueba, 8. Decisiones abiertas (+3 more)

### Community 22 - "Especificación del manifiesto v2 y de `integrity.config.json`"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1. Campos del manifiesto, 2. Normalización de dominio, 3. Archivos que entran en `assets`, 4. Rutas, 5. Canonicalización y hash, 6. Proyección del HTML, 7. `integrity.config.json` (+4 more)

### Community 23 - "Toolchain y workspace de REBIS"
Cohesion: 0.18
Nodes (11): 1. Versiones, 2.1 Paquetes, 2.2 `pnpm-workspace.yaml`, 2. Estructura del monorepo, 3. JavaScript, 4. Foundry, 5. CI base, 6. Comandos (+3 more)

### Community 24 - "getLatest"
Cohesion: 0.20
Nodes (17): NoRelease, getLatest(), getLatestConfirmed(), _anchorAs(), _register(), testConfirmReleaseUpdatesLatestConfirmed(), testDeployerAnchorWithConfirmationIsPending(), testDeployerAnchorWithoutConfirmationIsConfirmed() (+9 more)

### Community 25 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.14
Nodes (15): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed() (+7 more)

### Community 26 - "registerProject"
Cohesion: 0.07
Nodes (26): ProjectExists, ProjectRegistered, registerProject(), setUp(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain(), ADR 0001: `projectId` derivado con el admin original (+18 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 29 - "_registerDefault"
Cohesion: 0.22
Nodes (14): ReleaseAnchored, _anchor(), _countReleaseRevoked(), _registerDefault(), testAdminAnchorIsConfirmed(), testAnchorReleaseAllowsEmptyVersion(), testAnchorReleaseRejectsUnauthorized(), testAnchorReleaseRejectsZeroHash() (+6 more)

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 32 - "confirmRelease"
Cohesion: 0.18
Nodes (11): AlreadyConfirmed, ReleaseRevokedError, ReleaseConfirmed, confirmRelease(), confirm(), testConfirmReleaseRejectsOutOfRange(), 3. Fase 1: contrato `WebIntegrityRegistry`, Eventos (+3 more)

### Community 33 - "ADR 0005: Estado `ERROR` separado y política de alertas"
Cohesion: 0.33
Nodes (5): ADR 0005: Estado `ERROR` separado y política de alertas, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 34 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 35 - "anchorRelease"
Cohesion: 0.22
Nodes (11): InvalidVersion, ZeroHash, ReleaseAnchored, anchorRelease(), 9.1 Proyecto de medición, 9.2 Resultados, 9.3 Lectura, 9.4 Corrección de `anchorRelease` (+3 more)

### Community 36 - "getRelease"
Cohesion: 0.24
Nodes (11): getRelease(), testAnchorReleaseAllowsSameHashTwice(), testGetReleaseRejectsOutOfRange(), testGetReleaseRevertsForUnknownProject(), testRevokeMiddleReleaseKeepsPointers(), ADR 0007: `adminOriginal` en storage (rechazada), Alternativas, Consecuencias (+3 more)

### Community 37 - "setDeployer"
Cohesion: 0.25
Nodes (9): DeployerChanged, setDeployer(), rotateDeployer(), testDisabledDeployerCannotAnchor(), testOnlyAdminCanSetDeployer(), 5. Fase 3: verificación continua, Action y runbook, Comando `watch` y workflow programado, GitHub Action (`action/`) (+1 more)

### Community 38 - "Prerrequisitos y riesgos (sección nueva para el plan)"
Cohesion: 0.22
Nodes (8): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan)

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.12
Nodes (16): 10. Decisiones abiertas, 1. Problema, 2. Storage, 3. Vistas, 4. Resolución paso a paso, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado (+8 more)

### Community 48 - "7. Fase 5: defensa en profundidad"
Cohesion: 0.50
Nodes (4): 7. Fase 5: defensa en profundidad, Service Worker verificador (`packages/sw-verifier`), Verificación con navegador real (`verify --browser`), Verificación multi-vantage

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `confirmRelease`, `anchorRelease`, `WebIntegrityRegistry.sol`, `setDeployer`, `getRelease`, `WebIntegrityRegistryInvariantTest`, `ProjectView`, `proposeAdmin`, `Release`, `getLatest`, `registerProject`, `Project`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `main.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07547169811320754 - nodes in this community are weakly interconnected._
- **Why does `getProject()` connect `WebIntegrityRegistryInvariantTest` to `confirmRelease`, `WebIntegrityRegistryTest`, `WebIntegrityRegistry.sol`, `getRelease`, `setDeployer`, `WebIntegrityRegistryFuzzTest`, `Prerrequisitos y riesgos (sección nueva para el plan)`, `API de lectura del contrato y resolución del proyecto`, `WebIntegrityRegistry`, `RegistryHandler`, `proposeAdmin`, `getLatest`, `WebIntegrityRegistryFuzzTest`, `_registerDefault`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `anchorRelease()` (e.g. with `8. Costo acumulado` and `9.2 Resultados`) actually correct?**
  _`anchorRelease()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `WebIntegrityRegistryFuzzTest` be split into smaller, more focused modules?**
  _Cohesion score 0.13970588235294118 - nodes in this community are weakly interconnected._
- **Why does `API de lectura del contrato y resolución del proyecto` connect `API de lectura del contrato y resolución del proyecto` to `spec/README.md`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._