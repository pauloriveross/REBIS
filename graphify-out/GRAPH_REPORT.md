# Graph Report - REBIS  (2026-12-17)

## Corpus Check
- 55 files · ~37,627 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 11, .toml 1)

## Summary
- 642 nodes · 1004 edges · 39 communities (33 shown, 6 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0b01aff8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- Especificación del contrato: estados y transiciones
- WebIntegrityRegistryStorageLayoutTest
- compilerOptions
- package.json
- WebIntegrityRegistryFuzzTest
- REBIS
- Plan de Implementación: REBIS (Web Integrity Anchor)
- ProjectView
- WebIntegrityRegistry
- 3. Campos
- WebIntegrityRegistry
- RegistryHandler
- cli/package.json
- Proyección de seguridad del HTML
- Release
- sw-verifier/package.json
- Artefactos de build y rutas canónicas
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- registerProject
- Project
- Product
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- Consulta de dominio e informe
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- Design System: REBIS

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
- `9. `THREAT_MODEL.md`` --references--> `setDeployer()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `7. Casos borde y decisiones` --references--> `acceptAdmin()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `2. Arquitectura del monorepo` --references--> `anchorRelease()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `Comandos` --references--> `anchorRelease()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `4. Punteros `latest` y `latestConfirmed`` --references--> `anchorRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (39 total, 6 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.07
Nodes (70): NoRelease, getLatest(), getLatestConfirmed(), getProject(), getRelease(), WebIntegrityRegistryTest, ProjectRegistered, ReleaseAnchored (+62 more)

### Community 1 - "Especificación del contrato: estados y transiciones"
Cohesion: 0.12
Nodes (19): dependencies, react@^19.2.0, react-dom@^19.2.0, devDependencies, @types/react@^19.2.0, @types/react-dom@^19.2.0, vite@^7.3.0, name (+11 more)

### Community 2 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.11
Nodes (15): WebIntegrityRegistryStorageLayoutTest, _projectBase(), _releaseArraySlot(), testProjectPacksIntoThreeSlots(), testReleasePacksIntoTwoSlots(), admin, deployer, DOMAIN (+7 more)

### Community 3 - "compilerOptions"
Cohesion: 0.05
Nodes (39): compilerOptions, jsx, lib, module, moduleResolution, types, extends, include (+31 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (30): description, devDependencies, prettier@^3.0.0, tsup@^8.0.0, @types/node@^24.0.0, typescript@^5.9.0, vitest@^3.0.0, engines (+22 more)

### Community 5 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.07
Nodes (28): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), testFuzzConfirmNeverLowersLatestConfirmed(), admin (+20 more)

### Community 6 - "REBIS"
Cohesion: 0.10
Nodes (34): checkDns(), DnsReport, normalizeDomain(), parseRecord(), ProjectRecord, ResolverResult, resolvers, resolveTxt() (+26 more)

### Community 7 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.07
Nodes (27): 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 3. Fase 1: contrato `WebIntegrityRegistry`, 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 6. Fase 4: plataforma web de verificación y revisión, 7. Fase 5: defensa en profundidad, 8. Fase 6: seguridad del propio proyecto (+19 more)

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "WebIntegrityRegistry"
Cohesion: 0.05
Nodes (30): Datos, Plataforma web, Rutas, Cómo funciona, Desarrollo, Documentación, El contrato, El problema (+22 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.08
Nodes (54): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidDomain, InvalidVersion, NoPendingAdmin, NotAuthorized (+46 more)

### Community 13 - "RegistryHandler"
Cohesion: 0.11
Nodes (15): RegistryHandler, anchorAsAdmin(), confirm(), revoke(), revokeRange(), rotateDeployer(), toggleConfirmation(), _version() (+7 more)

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

### Community 26 - "registerProject"
Cohesion: 0.06
Nodes (32): ProjectExists, ProjectRegistered, registerProject(), setUp(), testRegisterProjectRejectsDuplicate(), testRegisterProjectRejectsEmptyDomain(), testRegisterProjectRejectsTrailingDot(), testRegisterProjectRejectsUppercaseDomain() (+24 more)

### Community 27 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 28 - "Product"
Cohesion: 0.29
Nodes (6): Brand Commitments, Capabilities and Constraints, Platform, Product, Product Purpose, Users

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

### Community 44 - "Design System: REBIS"
Cohesion: 0.22
Nodes (8): Colors, Components, Design System: REBIS, Elevation & Depth, Layout, Overview, Shapes, Typography

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistryStorageLayoutTest`, `ProjectView`, `Release`, `registerProject`, `Project`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.07404426559356136 - nodes in this community are weakly interconnected._
- **Why does `API de lectura del contrato y resolución del proyecto` connect `API de lectura del contrato y resolución del proyecto` to `WebIntegrityRegistryTest`, `WebIntegrityRegistry`, `WebIntegrityRegistry`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `anchorRelease()` (e.g. with `3. Spikes técnicos` and `4. Corte vertical mínimo (de punta a punta)`) actually correct?**
  _`anchorRelease()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `Especificación del contrato: estados y transiciones` be split into smaller, more focused modules?**
  _Cohesion score 0.12105263157894737 - nodes in this community are weakly interconnected._
- **Why does `getProject()` connect `WebIntegrityRegistryTest` to `WebIntegrityRegistryFuzzTest`, `API de lectura del contrato y resolución del proyecto`, `WebIntegrityRegistry`, `RegistryHandler`, `registerProject`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._