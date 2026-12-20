# Graph Report - REBIS  (2026-12-20)

## Corpus Check
- 59 files · ~39,245 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 11, .woff2 3, .glb 1)

## Summary
- 607 nodes · 995 edges · 44 communities (37 shown, 7 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 87 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c2977d6b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- main.jsx
- WebIntegrityRegistryFuzzTest
- WebIntegrityRegistry.sol
- package.json
- WebIntegrityRegistryFuzzTest
- confirmRelease
- anchorRelease
- ProjectView
- spec/README.md
- 3. Campos
- WebIntegrityRegistry
- Artefactos de build y rutas canónicas
- Plan de Implementación: REBIS (Web Integrity Anchor)
- cli/package.json
- Proyección de seguridad del HTML
- getProject
- sw-verifier/package.json
- proposeAdmin
- Release
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- setDeployer
- WebIntegrityRegistryFuzzTest
- registerProject
- Project
- PRODUCT.md
- 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- 6. Fase 4: plataforma web de verificación y revisión
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- pnpm-workspace.yaml
- .prettierrc.json
- getLatest
- action/README.md
- AGENTS.md
- DESIGN.md

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `getProject()` - 48 edges
3. `WebIntegrityRegistry` - 45 edges
4. `anchorRelease()` - 33 edges
5. `revokeRelease()` - 29 edges
6. `_registerDefault()` - 27 edges
7. `registerProject()` - 27 edges
8. `confirmRelease()` - 25 edges
9. `getRelease()` - 23 edges
10. `RegistryHandler` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Alternativas descartadas` --references--> `revokeRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `11. Fuera de alcance y decisiones descartadas` --references--> `revokeRelease()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `10.1 Límite de `revokeRange`` --references--> `revokeRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `11. Comandos de consulta` --references--> `getProject()`  [INFERRED]
  docs/despliegue-base-sepolia18-12-2026.md → contracts/src/WebIntegrityRegistry.sol
- `10. Decisiones abiertas` --references--> `getProject()`  [INFERRED]
  spec/read-api.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (44 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.10
Nodes (46): NoRelease, getLatestConfirmed(), WebIntegrityRegistryTest, ProjectRegistered, ReleaseAnchored, _anchor(), _anchorAs(), _countReleaseRevoked() (+38 more)

### Community 1 - "main.jsx"
Cohesion: 0.07
Nodes (35): dependencies, react@^19.2.0, react-dom@^19.2.0, three@^0.187.0, devDependencies, vite@^7.3.0, name, private (+27 more)

### Community 2 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.14
Nodes (16): WebIntegrityRegistryStorageLayoutTest, _projectBase(), _releaseArraySlot(), setUp(), testProjectPacksIntoThreeSlots(), testReleasePacksIntoTwoSlots(), admin, deployer (+8 more)

### Community 3 - "WebIntegrityRegistry.sol"
Cohesion: 0.13
Nodes (6): Deploy, SeedGas, run(), PROGRESS_EVERY, RELEASE_COUNT, VERSION

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, devDependencies, esbuild@^0.27.0, prettier@^3.0.0, vitest@^3.0.0, engines, node, pnpm (+17 more)

### Community 5 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.11
Nodes (19): 10. Próximos pasos, 11. Comandos de consulta, 13. Cronología, 14. Referencias, 1. Decisiones de red, 2.1 Configuración de Foundry, 2.2 Variables de entorno, 2.3 Script de deploy (+11 more)

### Community 6 - "confirmRelease"
Cohesion: 0.17
Nodes (11): AlreadyConfirmed, ReleaseRevokedError, ReleaseConfirmed, confirmRelease(), confirm(), testConfirmReleaseRejectsOutOfRange(), ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas (+3 more)

### Community 7 - "anchorRelease"
Cohesion: 0.22
Nodes (11): InvalidVersion, ZeroHash, ReleaseAnchored, anchorRelease(), 9.1 Proyecto de medición, 9.2 Resultados, 9.3 Lectura, 9.4 Corrección de `anchorRelease` (+3 more)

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
Cohesion: 0.22
Nodes (18): WebIntegrityRegistry, AlreadyRevoked, IndexOutOfRange, InvalidDomain, NotAuthorized, ProjectNotFound, ReleaseRevoked, _latestActiveBefore() (+10 more)

### Community 12 - "Artefactos de build y rutas canónicas"
Cohesion: 0.15
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 13 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.17
Nodes (12): 10. Cronograma de 6 semanas, 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 3. Fase 1: contrato `WebIntegrityRegistry`, 8. Fase 6: seguridad del propio proyecto, Eventos, Funciones (+4 more)

### Community 14 - "cli/package.json"
Cohesion: 0.17
Nodes (12): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+4 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "getProject"
Cohesion: 0.06
Nodes (42): ConfirmationModeChanged, getProject(), getRelease(), setRequireConfirmation(), RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), revoke() (+34 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.18
Nodes (11): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+3 more)

### Community 18 - "proposeAdmin"
Cohesion: 0.25
Nodes (11): NoPendingAdmin, AdminAccepted, AdminProposed, acceptAdmin(), proposeAdmin(), testFuzzDeployerCannotMutateAdmin(), testAcceptAdminRequiresPendingAdmin(), testNewProposalReplacesPrevious() (+3 more)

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

### Community 24 - "setDeployer"
Cohesion: 0.22
Nodes (10): DeployerChanged, setDeployer(), rotateDeployer(), testDisabledDeployerCannotAnchor(), testOnlyAdminCanSetDeployer(), 5. Fase 3: verificación continua, Action y runbook, 9. `THREAT_MODEL.md`, Comando `watch` y workflow programado (+2 more)

### Community 25 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.14
Nodes (15): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed() (+7 more)

### Community 26 - "registerProject"
Cohesion: 0.07
Nodes (26): ProjectExists, ProjectRegistered, registerProject(), setUp(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain(), ADR 0001: `projectId` derivado con el admin original (+18 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 29 - "4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)"
Cohesion: 0.18
Nodes (10): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 7. Fase 5: defensa en profundidad, Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada), Service Worker verificador (`packages/sw-verifier`) (+2 more)

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 32 - "6. Fase 4: plataforma web de verificación y revisión"
Cohesion: 0.29
Nodes (7): 6. Fase 4: plataforma web de verificación y revisión, Chequeos, Consola de administración, Cómo evita el Worker, Entrega, Fuentes de datos y límites, Qué muestra la ficha del proyecto

### Community 33 - "ADR 0005: Estado `ERROR` separado y política de alertas"
Cohesion: 0.33
Nodes (5): ADR 0005: Estado `ERROR` separado y política de alertas, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 34 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "getLatest"
Cohesion: 0.08
Nodes (27): getLatest(), testGetLatestRevertsWithoutReleases(), 12. Lecciones operativas, 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan (+19 more)

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistry.sol`, `confirmRelease`, `anchorRelease`, `ProjectView`, `getLatest`, `getProject`, `proposeAdmin`, `Release`, `setDeployer`, `registerProject`, `Project`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.0971322849213691 - nodes in this community are weakly interconnected._
- **Why does `getProject()` connect `getProject` to `WebIntegrityRegistryTest`, `WebIntegrityRegistry.sol`, `WebIntegrityRegistryFuzzTest`, `confirmRelease`, `getLatest`, `WebIntegrityRegistry`, `proposeAdmin`, `setDeployer`, `WebIntegrityRegistryFuzzTest`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `anchorRelease()` (e.g. with `8. Costo acumulado` and `9.2 Resultados`) actually correct?**
  _`anchorRelease()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `main.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07402031930333818 - nodes in this community are weakly interconnected._
- **Why does `API de lectura del contrato y resolución del proyecto` connect `getLatest` to `spec/README.md`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._