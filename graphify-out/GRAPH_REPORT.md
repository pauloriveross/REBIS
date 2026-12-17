<<<<<<< HEAD
# Graph Report - REBIS  (2026-12-16)

## Corpus Check
- 54 files · ~35,402 words
=======
# Graph Report - REBIS  (2026-12-17)

## Corpus Check
- 44 files · ~32,218 words
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 15, .css 1, .toml 1)

## Summary
<<<<<<< HEAD
- 613 nodes · 956 edges · 49 communities (42 shown, 7 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2f5fdece`
=======
- 553 nodes · 806 edges · 38 communities (33 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `86a530bd`
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- web/package.json
- WebIntegrityRegistryFuzzTest
- compilerOptions
- package.json
- setDeployer
- main.tsx
- compilerOptions
- ProjectView
- spec/README.md
- 3. Campos
<<<<<<< HEAD
- WebIntegrityRegistry
- sw-verifier/tsconfig.json
=======
- API de lectura del contrato y resolución del proyecto
- Especificación de la salida del CLI y de los estados de `verify`
- RegistryHandler
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)
- cli/package.json
- Proyección de seguridad del HTML
- Release
- sw-verifier/package.json
- Artefactos de build y rutas canónicas
<<<<<<< HEAD
- cli/tsconfig.json
=======
- WebIntegrityRegistryFuzzTest
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- core/tsconfig.json
- proposeAdmin
- revokeRelease
- Project
- Product
- anchorRelease
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- ADR 0001: `projectId` derivado con el admin original
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)
- registerProject
- Consulta de dominio e informe
- ADR 0004: Confirmación de releases opcional y desactivada por defecto
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- Design System: REBIS
- 6. Fase 4: plataforma web de verificación y revisión

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `WebIntegrityRegistry` - 45 edges
<<<<<<< HEAD
3. `getProject()` - 35 edges
4. `_registerDefault()` - 27 edges
5. `revokeRelease()` - 26 edges
6. `anchorRelease()` - 25 edges
7. `revokeRange()` - 24 edges
8. `registerProject()` - 23 edges
9. `confirmRelease()` - 22 edges
10. `getRelease()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `10. Decisiones abiertas` --references--> `getProject()`  [INFERRED]
  spec/read-api.md → contracts/src/WebIntegrityRegistry.sol
- `Decisión` --references--> `registerProject()`  [INFERRED]
  docs/adr/adr-0001-project-id.md → contracts/src/WebIntegrityRegistry.sol
- `7. Casos borde y decisiones` --references--> `acceptAdmin()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `Comandos` --references--> `anchorRelease()`  [INFERRED]
  Plan de Implementación Web Integrity Anchor (1).md → contracts/src/WebIntegrityRegistry.sol
- `Decisión` --references--> `confirmRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
=======
3. `getProject()` - 38 edges
4. `_registerDefault()` - 27 edges
5. `anchorRelease()` - 20 edges
6. `revokeRelease()` - 18 edges
7. `RegistryHandler` - 17 edges
8. `WebIntegrityRegistryFuzzTest` - 17 edges
9. `WebIntegrityRegistryStorageLayoutTest` - 17 edges
10. `confirmRelease()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `rotateDeployer()` --calls--> `setDeployer()`  [EXTRACTED]
  contracts/test/invariant/WebIntegrityRegistry.invariant.t.sol → contracts/src/WebIntegrityRegistry.sol
- `setUp()` --calls--> `registerProject()`  [EXTRACTED]
  contracts/test/invariant/WebIntegrityRegistry.invariant.t.sol → contracts/src/WebIntegrityRegistry.sol
- `invariant_LatestConfirmedNeverExceedsLatest()` --calls--> `getProject()`  [EXTRACTED]
  contracts/test/invariant/WebIntegrityRegistry.invariant.t.sol → contracts/src/WebIntegrityRegistry.sol
- `invariant_ReleaseCountEqualsSuccessfulAnchors()` --calls--> `getProject()`  [EXTRACTED]
  contracts/test/invariant/WebIntegrityRegistry.invariant.t.sol → contracts/src/WebIntegrityRegistry.sol
- `invariant_PointersStayInRange()` --calls--> `getProject()`  [EXTRACTED]
  contracts/test/invariant/WebIntegrityRegistry.invariant.t.sol → contracts/src/WebIntegrityRegistry.sol
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

## Import Cycles
- None detected.

<<<<<<< HEAD
## Communities (49 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.08
Nodes (61): getLatest(), getProject(), getRelease(), _assertSameState(), WebIntegrityRegistryTest, ProjectRegistered, ReleaseAnchored, _anchor() (+53 more)
=======
## Communities (38 total, 5 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.08
Nodes (66): ProjectExists, ProjectRegistered, getLatest(), getProject(), getRelease(), registerProject(), setUp(), confirm() (+58 more)
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

### Community 1 - "web/package.json"
Cohesion: 0.12
Nodes (19): dependencies, react@^19.2.0, react-dom@^19.2.0, devDependencies, @types/react@^19.2.0, @types/react-dom@^19.2.0, vite@^7.3.0, name (+11 more)

<<<<<<< HEAD
### Community 2 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.06
Nodes (30): WebIntegrityRegistryFuzzTest, _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed(), admin (+22 more)
=======
### Community 2 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.06
Nodes (26): WebIntegrityRegistryInvariantTest, invariant_LatestConfirmedNeverExceedsLatest(), invariant_PointersStayInRange(), invariant_ReleaseCountEqualsSuccessfulAnchors(), setUp(), admin, altDeployer, deployer (+18 more)
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

### Community 3 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, declaration, declarationMap, esModuleInterop, exactOptionalPropertyTypes, forceConsistentCasingInFileNames, lib, module (+7 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (30): description, devDependencies, prettier@^3.0.0, tsup@^8.0.0, @types/node@^24.0.0, typescript@^5.9.0, vitest@^3.0.0, engines (+22 more)

### Community 5 - "setDeployer"
Cohesion: 0.12
Nodes (19): DeployerChanged, setDeployer(), testOnlyAdminCanSetDeployer(), 10. Cronograma de 6 semanas, 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 3. Fase 1: contrato `WebIntegrityRegistry`, 5. Fase 3: verificación continua, Action y runbook (+11 more)

### Community 6 - "main.tsx"
Cohesion: 0.10
Nodes (34): checkDns(), DnsReport, normalizeDomain(), parseRecord(), ProjectRecord, ResolverResult, resolvers, resolveTxt() (+26 more)

### Community 7 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, jsx, lib, module, moduleResolution, types, extends, include (+1 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

<<<<<<< HEAD
### Community 9 - "spec/README.md"
Cohesion: 0.05
Nodes (30): Datos, Plataforma web, Rutas, Cómo funciona, Desarrollo, Documentación, El contrato, El problema (+22 more)
=======
### Community 9 - "WebIntegrityRegistry"
Cohesion: 0.09
Nodes (47): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidDomain, InvalidVersion, NoPendingAdmin, NoRelease (+39 more)
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.17
Nodes (18): WebIntegrityRegistry, AlreadyConfirmed, IndexOutOfRange, InvalidDomain, NoPendingAdmin, NoRelease, ProjectNotFound, ReleaseRevokedError (+10 more)

### Community 12 - "sw-verifier/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, lib, outDir, rootDir, extends, include, ../../tsconfig.base.json

### Community 13 - "RegistryHandler"
Cohesion: 0.15
Nodes (13): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), rotateDeployer(), toggleConfirmation(), _version(), admin, altDeployer (+5 more)

### Community 14 - "cli/package.json"
Cohesion: 0.15
Nodes (13): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+5 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "Release"
Cohesion: 0.40
Nodes (5): Release, confirmed, manifestHash, revoked, timestamp

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.17
Nodes (12): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+4 more)

### Community 18 - "Artefactos de build y rutas canónicas"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

<<<<<<< HEAD
### Community 19 - "cli/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, extends, include, ../../tsconfig.base.json
=======
### Community 19 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.17
Nodes (13): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), admin, deployer (+5 more)
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

### Community 20 - "core/package.json"
Cohesion: 0.17
Nodes (11): exports, main, name, private, scripts, build, test, typecheck (+3 more)

### Community 21 - "Registro TXT `_webintegrity`"
Cohesion: 0.17
Nodes (11): 1. Nombre y tipo, 2. Gramática, 3. Múltiples strings, múltiples registros y CNAME, 4. Consulta por DoH, 5. Validación contra la configuración, 6. Cambios y propagación, 7. Vectores de prueba, 8. Decisiones abiertas (+3 more)

### Community 22 - "Especificación del manifiesto v2 y de `integrity.config.json`"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1. Campos del manifiesto, 2. Normalización de dominio, 3. Archivos que entran en `assets`, 4. Rutas, 5. Canonicalización y hash, 6. Proyección del HTML, 7. `integrity.config.json` (+4 more)

### Community 23 - "Toolchain y workspace de REBIS"
Cohesion: 0.18
Nodes (11): 1. Versiones, 2.1 Paquetes, 2.2 `pnpm-workspace.yaml`, 2. Estructura del monorepo, 3. TypeScript, 4. Foundry, 5. CI base, 6. Comandos (+3 more)

### Community 24 - "core/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, extends, include, ../../tsconfig.base.json

### Community 25 - "proposeAdmin"
Cohesion: 0.24
Nodes (14): NotAuthorized, ConfirmationModeChanged, acceptAdmin(), proposeAdmin(), _requireAdmin(), setRequireConfirmation(), testFuzzDeployerCannotMutateAdmin(), testAcceptAdminRequiresPendingAdmin() (+6 more)

### Community 26 - "revokeRelease"
Cohesion: 0.15
Nodes (18): AlreadyRevoked, ReleaseRevoked, _latestActiveBefore(), _latestConfirmedBefore(), _pointerInRange(), revokeRange(), revokeRelease(), testRevokeReleaseRejectsOutOfRange() (+10 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 28 - "Product"
Cohesion: 0.29
Nodes (6): Brand Commitments, Capabilities and Constraints, Platform, Product, Product Purpose, Users

### Community 29 - "anchorRelease"
Cohesion: 0.17
Nodes (13): InvalidVersion, ZeroHash, ReleaseAnchored, anchorRelease(), testAnchorReleaseRejectsUnauthorized(), 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos (+5 more)

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 32 - "ADR 0001: `projectId` derivado con el admin original"
Cohesion: 0.33
Nodes (5): ADR 0001: `projectId` derivado con el admin original, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 33 - "ADR 0005: Estado `ERROR` separado y política de alertas"
Cohesion: 0.33
Nodes (5): ADR 0005: Estado `ERROR` separado y política de alertas, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 34 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 35 - "4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)"
Cohesion: 0.18
Nodes (10): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 7. Fase 5: defensa en profundidad, Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada), Service Worker verificador (`packages/sw-verifier`) (+2 more)

### Community 36 - "registerProject"
Cohesion: 0.25
Nodes (8): ProjectExists, ProjectRegistered, registerProject(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain(), Contexto, 1. Convenciones

### Community 38 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.13
Nodes (15): 10. Decisiones abiertas, 1. Problema, 2. Storage, 4. Resolución paso a paso, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución (+7 more)

### Community 44 - "Design System: REBIS"
Cohesion: 0.22
Nodes (8): Colors, Components, Design System: REBIS, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 48 - "6. Fase 4: plataforma web de verificación y revisión"
Cohesion: 0.33
Nodes (6): 6. Fase 4: plataforma web de verificación y revisión, Chequeos, Cómo evita el Worker, Entrega, Fuentes de datos y límites, Qué muestra la ficha del proyecto

## Knowledge Gaps
<<<<<<< HEAD
- **4 isolated node(s):** `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 328 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.
=======
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

<<<<<<< HEAD
- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryFuzzTest`, `registerProject`, `setDeployer`, `ProjectView`, `Release`, `proposeAdmin`, `revokeRelease`, `Project`, `anchorRelease`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.08408249603384453 - nodes in this community are weakly interconnected._
- **Why does `revokeRange()` connect `revokeRelease` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryFuzzTest`, `setDeployer`, `spec/README.md`, `WebIntegrityRegistry`, `proposeAdmin`, `anchorRelease`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `revokeRelease()` (e.g. with `Alternativas descartadas` and `3. Spikes técnicos`) actually correct?**
  _`revokeRelease()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.12105263157894737 - nodes in this community are weakly interconnected._
=======
- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryStorageLayoutTest`, `Project`, `ProjectView`, `Release`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.07688828584350972 - nodes in this community are weakly interconnected._
- **Why does `Plan de Implementación: REBIS (Web Integrity Anchor)` connect `Plan de Implementación: REBIS (Web Integrity Anchor)` to `spec/README.md`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `WebIntegrityRegistryStorageLayoutTest` be split into smaller, more focused modules?**
  _Cohesion score 0.06006006006006006 - nodes in this community are weakly interconnected._
- **Why does `WebIntegrityRegistryTest` connect `WebIntegrityRegistryTest` to `WebIntegrityRegistry`, `WebIntegrityRegistryStorageLayoutTest`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07526881720430108 - nodes in this community are weakly interconnected._
>>>>>>> d693e41 (.gitattributes para mantener formato LF (necesario para evitarechazo del verificador automatico de forge)
