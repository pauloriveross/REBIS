# Graph Report - REBIS  (2026-12-18)

## Corpus Check
- 51 files · ~35,307 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: (none) 11, .woff2 3, .css 1)

## Summary
- 590 nodes · 912 edges · 40 communities (33 shown, 7 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `226bcdca`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- main.jsx
- WebIntegrityRegistryStorageLayoutTest
- compilerOptions
- package.json
- WebIntegrityRegistryFuzzTest
- sw-verifier/tsconfig.json
- 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)
- ProjectView
- spec/README.md
- 3. Campos
- WebIntegrityRegistry
- cli/tsconfig.json
- WebIntegrityRegistry.invariant.t.sol
- cli/package.json
- Proyección de seguridad del HTML
- core/tsconfig.json
- sw-verifier/package.json
- Artefactos de build y rutas canónicas
- ADR 0004: Confirmación de releases opcional y desactivada por defecto
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- WebIntegrityRegistry
- Project
- PRODUCT.md
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- DESIGN.md

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `WebIntegrityRegistry` - 45 edges
3. `getProject()` - 45 edges
4. `anchorRelease()` - 27 edges
5. `revokeRelease()` - 27 edges
6. `_registerDefault()` - 27 edges
7. `registerProject()` - 24 edges
8. `confirmRelease()` - 23 edges
9. `getRelease()` - 23 edges
10. `WebIntegrityRegistryFuzzTest` - 17 edges

## Surprising Connections (you probably didn't know these)
- `7. Casos borde y decisiones` --references--> `acceptAdmin()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `Comandos` --references--> `anchorRelease()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `4. Punteros `latest` y `latestConfirmed`` --references--> `anchorRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `Decisión` --references--> `confirmRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `Alternativas descartadas` --references--> `revokeRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (40 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.08
Nodes (61): NoRelease, getLatest(), getLatestConfirmed(), getProject(), getRelease(), WebIntegrityRegistryTest, ProjectRegistered, ReleaseAnchored (+53 more)

### Community 1 - "main.jsx"
Cohesion: 0.10
Nodes (20): dependencies, react@^19.2.0, react-dom@^19.2.0, devDependencies, vite@^7.3.0, name, private, scripts (+12 more)

### Community 2 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.07
Nodes (30): WebIntegrityRegistryInvariantTest, invariant_LatestConfirmedNeverExceedsLatest(), invariant_LatestConfirmedPointsToConfirmedRelease(), invariant_LatestPointsToNonRevokedRelease(), invariant_PointersStayInRange(), invariant_ReleaseCountEqualsSuccessfulAnchors(), setUp(), admin (+22 more)

### Community 3 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, declaration, declarationMap, esModuleInterop, exactOptionalPropertyTypes, forceConsistentCasingInFileNames, lib, module (+7 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (30): description, devDependencies, prettier@^3.0.0, tsup@^8.0.0, @types/node@^24.0.0, typescript@^5.9.0, vitest@^3.0.0, engines (+22 more)

### Community 5 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.08
Nodes (15): Deploy, WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest() (+7 more)

### Community 6 - "sw-verifier/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, lib, outDir, rootDir, extends, include, ../../tsconfig.base.json

### Community 7 - "4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)"
Cohesion: 0.18
Nodes (10): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 7. Fase 5: defensa en profundidad, Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada), Service Worker verificador (`packages/sw-verifier`) (+2 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "spec/README.md"
Cohesion: 0.06
Nodes (26): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan) (+18 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.05
Nodes (80): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidDomain, InvalidVersion, NoPendingAdmin, NotAuthorized (+72 more)

### Community 12 - "cli/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, extends, include, ../../tsconfig.base.json

### Community 13 - "WebIntegrityRegistry.invariant.t.sol"
Cohesion: 0.12
Nodes (14): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), confirm(), revoke(), revokeRange(), _version(), admin (+6 more)

### Community 14 - "cli/package.json"
Cohesion: 0.15
Nodes (13): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+5 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "core/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, extends, include, ../../tsconfig.base.json

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.17
Nodes (12): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+4 more)

### Community 18 - "Artefactos de build y rutas canónicas"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 19 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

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
Cohesion: 0.08
Nodes (21): Portada web de REBIS, 1. Versiones, 2.1 Paquetes, 2.2 `pnpm-workspace.yaml`, 2. Estructura del monorepo, 3. TypeScript, 4. Foundry, 5. CI base (+13 more)

### Community 26 - "WebIntegrityRegistry"
Cohesion: 0.08
Nodes (24): ProjectExists, ProjectRegistered, registerProject(), testRegisterProjectRejectsDuplicate(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain(), ADR 0001: `projectId` derivado con el admin original (+16 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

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

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.18
Nodes (11): 10. Decisiones abiertas, 1. Problema, 2. Storage, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución, 7.3 Concurrencia y ejecuciones perdidas (+3 more)

## Knowledge Gaps
- **3 isolated node(s):** `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 322 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryFuzzTest`, `ProjectView`, `WebIntegrityRegistry`, `Project`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.08408249603384453 - nodes in this community are weakly interconnected._
- **Why does `API de lectura del contrato y resolución del proyecto` connect `API de lectura del contrato y resolución del proyecto` to `WebIntegrityRegistryTest`, `spec/README.md`, `WebIntegrityRegistry`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `anchorRelease()` (e.g. with `3. Spikes técnicos` and `4. Corte vertical mínimo (de punta a punta)`) actually correct?**
  _`anchorRelease()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `main.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10153846153846154 - nodes in this community are weakly interconnected._