# Graph Report - REBIS  (2026-12-16)

## Corpus Check
- 52 files · ~34,321 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 15, .css 1, .toml 1)

## Summary
- 596 nodes · 916 edges · 50 communities (43 shown, 7 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 77 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8c1f8016`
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
- WebIntegrityRegistry
- 3. Campos
- Rutas
- sw-verifier/tsconfig.json
- cli/package.json
- Proyección de seguridad del HTML
- Release
- sw-verifier/package.json
- Artefactos de build y rutas canónicas
- cli/tsconfig.json
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- core/tsconfig.json
- proposeAdmin
- revokeRange
- Project
- Product
- Prerrequisitos y riesgos (sección nueva para el plan)
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- ADR 0004: Confirmación de releases opcional y desactivada por defecto
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- ADR 0001: `projectId` derivado con el admin original
- 7. Fase 5: defensa en profundidad
- Consulta de dominio e informe
- anchorRelease
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- Design System: REBIS
- 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)
- spec/README.md

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `WebIntegrityRegistry` - 45 edges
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
- `1. Alcance, principios y supuestos` --references--> `revokeRange()`  [INFERRED]
  Plan de Implementación Web Integrity Anchor (1).md → contracts/src/WebIntegrityRegistry.sol
- `Funciones` --references--> `revokeRange()`  [INFERRED]
  Plan de Implementación Web Integrity Anchor (1).md → contracts/src/WebIntegrityRegistry.sol
- `6. Decisiones abiertas consolidadas` --references--> `revokeRange()`  [INFERRED]
  spec/README.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (50 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.07
Nodes (70): ProjectExists, ProjectRegistered, getLatest(), getLatestConfirmed(), getProject(), getRelease(), registerProject(), WebIntegrityRegistryTest (+62 more)

### Community 1 - "web/package.json"
Cohesion: 0.12
Nodes (20): dependencies, react@^19.2.0, react-dom@^19.2.0, devDependencies, @types/react@^19.2.0, @types/react-dom@^19.2.0, vite@^7.3.0, name (+12 more)

### Community 2 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.06
Nodes (31): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed() (+23 more)

### Community 3 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, declaration, declarationMap, esModuleInterop, exactOptionalPropertyTypes, forceConsistentCasingInFileNames, lib, module (+7 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (30): description, devDependencies, prettier@^3.0.0, tsup@^8.0.0, @types/node@^24.0.0, typescript@^5.9.0, vitest@^3.0.0, engines (+22 more)

### Community 5 - "setDeployer"
Cohesion: 0.17
Nodes (13): DeployerChanged, setDeployer(), testOnlyAdminCanSetDeployer(), 3. Fase 1: contrato `WebIntegrityRegistry`, 5. Fase 3: verificación continua, Action y runbook, Comando `watch` y workflow programado, Eventos, Funciones (+5 more)

### Community 6 - "main.tsx"
Cohesion: 0.15
Nodes (20): checkDns(), DnsReport, normalizeDomain(), parseRecord(), ProjectRecord, ResolverResult, resolvers, resolveTxt() (+12 more)

### Community 7 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, jsx, lib, module, moduleResolution, types, extends, include (+1 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "WebIntegrityRegistry"
Cohesion: 0.22
Nodes (14): WebIntegrityRegistry, AlreadyConfirmed, IndexOutOfRange, InvalidDomain, NoRelease, NotAuthorized, ReleaseRevokedError, ReleaseConfirmed (+6 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "Rutas"
Cohesion: 0.29
Nodes (7): 6. Fase 4: plataforma web de verificación y revisión, Chequeos, Consola de administración, Cómo evita el Worker, Entrega, Fuentes de datos y límites, Qué muestra la ficha del proyecto

### Community 12 - "sw-verifier/tsconfig.json"
Cohesion: 0.25
Nodes (7): compilerOptions, lib, outDir, rootDir, extends, include, ../../tsconfig.base.json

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

### Community 19 - "cli/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, outDir, rootDir, extends, include, ../../tsconfig.base.json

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
Cohesion: 0.17
Nodes (16): NoPendingAdmin, ProjectNotFound, AdminAccepted, AdminProposed, ConfirmationModeChanged, acceptAdmin(), _project(), proposeAdmin() (+8 more)

### Community 26 - "revokeRange"
Cohesion: 0.17
Nodes (16): AlreadyRevoked, ReleaseRevoked, _latestActiveBefore(), _latestConfirmedBefore(), revokeRange(), revokeRelease(), testRevokeReleaseRejectsOutOfRange(), 10. Decisiones abiertas (+8 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 28 - "Product"
Cohesion: 0.29
Nodes (6): Brand Commitments, Capabilities and Constraints, Platform, Product, Product Purpose, Users

### Community 29 - "Prerrequisitos y riesgos (sección nueva para el plan)"
Cohesion: 0.25
Nodes (8): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan)

### Community 30 - "ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo"
Cohesion: 0.33
Nodes (5): ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 31 - "ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo"
Cohesion: 0.33
Nodes (5): ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 32 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 33 - "ADR 0005: Estado `ERROR` separado y política de alertas"
Cohesion: 0.33
Nodes (5): ADR 0005: Estado `ERROR` separado y política de alertas, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 34 - "ADR 0006: Rollback por reanclaje y semántica de `latest`"
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 35 - "ADR 0001: `projectId` derivado con el admin original"
Cohesion: 0.33
Nodes (5): ADR 0001: `projectId` derivado con el admin original, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 36 - "7. Fase 5: defensa en profundidad"
Cohesion: 0.50
Nodes (4): 7. Fase 5: defensa en profundidad, Service Worker verificador (`packages/sw-verifier`), Verificación con navegador real (`verify --browser`), Verificación multi-vantage

### Community 38 - "anchorRelease"
Cohesion: 0.14
Nodes (15): InvalidVersion, ZeroHash, ReleaseAnchored, anchorRelease(), testAnchorReleaseRejectsUnauthorized(), testAnchorReleaseRejectsZeroHash(), testDisabledDeployerCannotAnchor(), 10. Cronograma de 6 semanas (+7 more)

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1. Problema, 2. Storage, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución, 7.3 Concurrencia y ejecuciones perdidas (+4 more)

### Community 44 - "Design System: REBIS"
Cohesion: 0.22
Nodes (8): Colors, Components, Design System: REBIS, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 48 - "4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`)"
Cohesion: 0.33
Nodes (6): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada)

### Community 114 - "spec/README.md"
Cohesion: 0.05
Nodes (30): Datos, Plataforma web, Rutas previstas, Cómo funciona, Desarrollo, Documentación, El contrato, El problema (+22 more)

## Knowledge Gaps
- **4 isolated node(s):** `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 323 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryFuzzTest`, `setDeployer`, `anchorRelease`, `ProjectView`, `Release`, `proposeAdmin`, `revokeRange`, `Project`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `../../tsconfig.base.json`, `../../tsconfig.base.json`, `../../tsconfig.base.json` to the rest of the system?**
  _4 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.07243460764587525 - nodes in this community are weakly interconnected._
- **Why does `revokeRange()` connect `revokeRange` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryFuzzTest`, `setDeployer`, `anchorRelease`, `WebIntegrityRegistry`, `Rutas`, `spec/README.md`, `proposeAdmin`, `Prerrequisitos y riesgos (sección nueva para el plan)`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `revokeRelease()` (e.g. with `Alternativas descartadas` and `3. Spikes técnicos`) actually correct?**
  _`revokeRelease()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11904761904761904 - nodes in this community are weakly interconnected._