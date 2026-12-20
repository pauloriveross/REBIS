# Graph Report - REBIS  (2026-12-19)

## Corpus Check
- 51 files · ~38,604 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 11, .woff2 3, .glb 1)

## Summary
- 591 nodes · 942 edges · 40 communities (33 shown, 7 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 84 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6d761074`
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
- Plan de Implementación: REBIS (Web Integrity Anchor)
- ProjectView
- spec/README.md
- 3. Campos
- WebIntegrityRegistry
- Artefactos de build y rutas canónicas
- WebIntegrityRegistry.invariant.t.sol
- cli/package.json
- Proyección de seguridad del HTML
- sw-verifier/package.json
- Release
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- WebIntegrityRegistryInvariantTest
- WebIntegrityRegistryFuzzTest
- registerProject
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
2. `getProject()` - 48 edges
3. `WebIntegrityRegistry` - 45 edges
4. `anchorRelease()` - 32 edges
5. `revokeRelease()` - 29 edges
6. `_registerDefault()` - 27 edges
7. `registerProject()` - 27 edges
8. `confirmRelease()` - 24 edges
9. `getRelease()` - 23 edges
10. `RegistryHandler` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Alternativas descartadas` --references--> `revokeRelease()`  [INFERRED]
  docs/adr/adr-0004-require-confirmation.md → contracts/src/WebIntegrityRegistry.sol
- `11. Fuera de alcance y decisiones descartadas` --references--> `revokeRelease()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `10.1 Límite de `revokeRange`` --references--> `revokeRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `7. Casos borde y decisiones` --references--> `acceptAdmin()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `11. Comandos de consulta` --references--> `getProject()`  [INFERRED]
  docs/despliegue-base-sepolia18-12-2026.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (40 total, 7 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.07
Nodes (70): NoRelease, getLatest(), getLatestConfirmed(), getProject(), getRelease(), WebIntegrityRegistryTest, ProjectRegistered, ReleaseAnchored (+62 more)

### Community 1 - "main.jsx"
Cohesion: 0.07
Nodes (29): dependencies, react@^19.2.0, react-dom@^19.2.0, three@^0.187.0, devDependencies, vite@^7.3.0, name, private (+21 more)

### Community 2 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.15
Nodes (16): WebIntegrityRegistryStorageLayoutTest, _projectBase(), _releaseArraySlot(), setUp(), testProjectPacksIntoThreeSlots(), testReleasePacksIntoTwoSlots(), admin, deployer (+8 more)

### Community 3 - "WebIntegrityRegistry.sol"
Cohesion: 0.13
Nodes (6): Deploy, SeedGas, run(), PROGRESS_EVERY, RELEASE_COUNT, VERSION

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, devDependencies, esbuild@^0.27.0, prettier@^3.0.0, vitest@^3.0.0, engines, node, pnpm (+17 more)

### Community 5 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.10
Nodes (19): 10. Próximos pasos, 11. Comandos de consulta, 13. Cronología, 14. Referencias, 1. Decisiones de red, 2.1 Configuración de Foundry, 2.2 Variables de entorno, 2.3 Script de deploy (+11 more)

### Community 6 - "ADR 0004: Confirmación de releases opcional y desactivada por defecto"
Cohesion: 0.33
Nodes (5): ADR 0004: Confirmación de releases opcional y desactivada por defecto, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 7 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.07
Nodes (27): 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 3. Fase 1: contrato `WebIntegrityRegistry`, 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 6. Fase 4: plataforma web de verificación y revisión, 7. Fase 5: defensa en profundidad, 8. Fase 6: seguridad del propio proyecto (+19 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "spec/README.md"
Cohesion: 0.05
Nodes (35): Portada web de REBIS, 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan) (+27 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.11
Nodes (47): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidDomain, InvalidVersion, NoPendingAdmin, NotAuthorized (+39 more)

### Community 12 - "Artefactos de build y rutas canónicas"
Cohesion: 0.15
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 13 - "WebIntegrityRegistry.invariant.t.sol"
Cohesion: 0.12
Nodes (16): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), confirm(), revoke(), revokeRange(), rotateDeployer(), toggleConfirmation() (+8 more)

### Community 14 - "cli/package.json"
Cohesion: 0.17
Nodes (12): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+4 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.18
Nodes (11): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+3 more)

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

### Community 24 - "WebIntegrityRegistryInvariantTest"
Cohesion: 0.11
Nodes (14): WebIntegrityRegistryInvariantTest, invariant_LatestConfirmedNeverExceedsLatest(), invariant_LatestConfirmedPointsToConfirmedRelease(), invariant_LatestPointsToNonRevokedRelease(), invariant_PointersStayInRange(), invariant_ReleaseCountEqualsSuccessfulAnchors(), setUp(), admin (+6 more)

### Community 25 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.14
Nodes (15): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed() (+7 more)

### Community 26 - "registerProject"
Cohesion: 0.06
Nodes (32): ProjectExists, ProjectRegistered, registerProject(), testRegisterProjectRejectsDuplicate(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain(), ADR 0001: `projectId` derivado con el admin original (+24 more)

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
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1. Problema, 2. Storage, 3. Vistas, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución (+4 more)

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistry.sol`, `ProjectView`, `Release`, `registerProject`, `Project`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.07283702213279677 - nodes in this community are weakly interconnected._
- **Why does `getProject()` connect `WebIntegrityRegistryTest` to `WebIntegrityRegistry.sol`, `WebIntegrityRegistryFuzzTest`, `spec/README.md`, `API de lectura del contrato y resolución del proyecto`, `WebIntegrityRegistry`, `WebIntegrityRegistry.invariant.t.sol`, `WebIntegrityRegistryInvariantTest`, `WebIntegrityRegistryFuzzTest`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `anchorRelease()` (e.g. with `8. Costo acumulado` and `9.2 Resultados`) actually correct?**
  _`anchorRelease()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Should `main.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07422402159244265 - nodes in this community are weakly interconnected._
- **Why does `API de lectura del contrato y resolución del proyecto` connect `API de lectura del contrato y resolución del proyecto` to `WebIntegrityRegistryTest`, `spec/README.md`, `WebIntegrityRegistry`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._