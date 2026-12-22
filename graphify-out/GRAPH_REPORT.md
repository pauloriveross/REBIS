# Graph Report - REBIS  (2026-12-22)

## Corpus Check
- 75 files · ~47,616 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 17 file(s) not represented in the graph (top: (none) 11, .woff2 3, .glb 2)

## Summary
- 684 nodes · 1237 edges · 50 communities (41 shown, 9 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 146 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8bc0a411`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistryTest
- Especificación del contrato: estados y transiciones
- spec/README.md
- WebIntegrityRegistry.sol
- package.json
- Despliegue en Base Sepolia
- WebIntegrityRegistryStorageLayoutTest
- WebIntegrityRegistryInvariantTest
- ProjectView
- SeedGas
- 3. Campos
- WebIntegrityRegistry
- Artefactos de build y rutas canónicas
- Plan de Implementación: REBIS (Web Integrity Anchor)
- cli/package.json
- Proyección de seguridad del HTML
- RegistryHandler
- sw-verifier/package.json
- WebIntegrityRegistryStorageLayoutTest
- Release
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- manifest.js
- WebIntegrityRegistryFuzzTest
- Especificación del contrato: estados y transiciones
- Project
- Product
- 3. Fase 1: contrato `WebIntegrityRegistry`
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- 7. Fase 5: defensa en profundidad
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- Especificaciones de REBIS
- Prerrequisitos y riesgos (sección nueva para el plan)
- pnpm-workspace.yaml
- .prettierrc.json
- API de lectura del contrato y resolución del proyecto
- action/README.md
- AGENTS.md
- Design System: REBIS
- README.md
- SeedGas
- projectId

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistryTest` - 63 edges
2. `projectId()` - 50 edges
3. `getProject()` - 48 edges
4. `WebIntegrityRegistry` - 45 edges
5. `anchorRelease()` - 33 edges
6. `revokeRelease()` - 29 edges
7. `registerProject()` - 27 edges
8. `_registerDefault()` - 27 edges
9. `confirmRelease()` - 25 edges
10. `getRelease()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `GitHub Action (`action/`)` --references--> `setDeployer()`  [INFERRED]
  Plan de Implementación REBIS.md → contracts/src/WebIntegrityRegistry.sol
- `4. Punteros `latest` y `latestConfirmed`` --references--> `anchorRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `10.1 Límite de `revokeRange`` --references--> `revokeRelease()`  [INFERRED]
  spec/contract-states.md → contracts/src/WebIntegrityRegistry.sol
- `11. Comandos de consulta` --references--> `getProject()`  [INFERRED]
  docs/despliegue-base-sepolia18-12-2026.md → contracts/src/WebIntegrityRegistry.sol
- `10. Decisiones abiertas` --references--> `getProject()`  [INFERRED]
  spec/read-api.md → contracts/src/WebIntegrityRegistry.sol

## Import Cycles
- None detected.

## Communities (50 total, 9 thin omitted)

### Community 0 - "WebIntegrityRegistryTest"
Cohesion: 0.06
Nodes (86): NoRelease, ProjectExists, ProjectRegistered, getLatest(), getLatestConfirmed(), getProject(), getRelease(), registerProject() (+78 more)

### Community 1 - "Especificación del contrato: estados y transiciones"
Cohesion: 0.06
Nodes (45): dependencies, react@^19.2.0, react-dom@^19.2.0, three@^0.187.0, devDependencies, vite@^7.3.0, name, private (+37 more)

### Community 2 - "spec/README.md"
Cohesion: 0.20
Nodes (10): Cómo funciona, Desarrollo, Despliegue en Base Sepolia, Documentación, El contrato, El problema, Estado actual, Estados de `verify` (+2 more)

### Community 3 - "WebIntegrityRegistry.sol"
Cohesion: 0.33
Nodes (5): ADR 0001: `projectId` derivado con el admin original, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, devDependencies, esbuild@^0.27.0, prettier@^3.0.0, vitest@^3.0.0, engines, node, pnpm (+17 more)

### Community 5 - "Despliegue en Base Sepolia"
Cohesion: 0.11
Nodes (19): 10. Próximos pasos, 11. Comandos de consulta, 13. Cronología, 14. Referencias, 1. Decisiones de red, 2.1 Configuración de Foundry, 2.2 Variables de entorno, 2.3 Script de deploy (+11 more)

### Community 6 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.33
Nodes (6): 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), Comandos, CSP generada, Límites de `verify`, Manifiesto v2, Proyección de seguridad del HTML (acotada)

### Community 7 - "WebIntegrityRegistryInvariantTest"
Cohesion: 0.33
Nodes (6): 6. Fase 4: plataforma web de verificación y revisión, Chequeos, Cómo evita el Worker, Entrega, Fuentes de datos y límites, Qué muestra la ficha del proyecto

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "SeedGas"
Cohesion: 0.22
Nodes (9): 1. Estados, 2. Códigos de salida, 3. Tabla de decisión por chequeo, 4. Formato JSON (`--json`), 5. Finalidad y lectura de la cadena, 6. Política de alertas de `watch`, 7. Códigos de `build`, `anchor` y `watch`, 8. Decisiones abiertas (+1 more)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "WebIntegrityRegistry"
Cohesion: 0.08
Nodes (58): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidVersion, NoPendingAdmin, NotAuthorized, ProjectNotFound (+50 more)

### Community 12 - "Artefactos de build y rutas canónicas"
Cohesion: 0.15
Nodes (12): 10. Decisiones abiertas, 1.1 Orden de operaciones, 1. Salidas de `rebis build`, 2. Rutas canónicas, 3. Cabeceras, 4. Inyección de SRI, 5. Idempotencia y `--force`, 6. Matriz de hosts (+4 more)

### Community 13 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.20
Nodes (10): 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 5. Fase 3: verificación continua, Action y runbook, 8. Fase 6: seguridad del propio proyecto, 9. `THREAT_MODEL.md`, Comando `watch` y workflow programado, GitHub Action (`action/`) (+2 more)

### Community 14 - "cli/package.json"
Cohesion: 0.17
Nodes (12): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+4 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 16 - "RegistryHandler"
Cohesion: 0.12
Nodes (16): RegistryHandler, anchorAsAdmin(), anchorAsDeployer(), confirm(), revoke(), revokeRange(), rotateDeployer(), toggleConfirmation() (+8 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.18
Nodes (11): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+3 more)

### Community 18 - "WebIntegrityRegistryStorageLayoutTest"
Cohesion: 0.14
Nodes (13): WebIntegrityRegistryStorageLayoutTest, _releaseArraySlot(), setUp(), admin, deployer, DOMAIN, HASH_0, HASH_1 (+5 more)

### Community 19 - "Release"
Cohesion: 0.40
Nodes (5): Release, confirmed, manifestHash, revoked, timestamp

### Community 20 - "core/package.json"
Cohesion: 0.11
Nodes (20): dependencies, canonicalize@^2.1.0, @noble/hashes@^2.5.1, parse5@^7.3.0, tr46@^7.0.0, exports, ./abi/*, ./test-vectors.json (+12 more)

### Community 21 - "Registro TXT `_webintegrity`"
Cohesion: 0.17
Nodes (11): 1. Nombre y tipo, 2. Gramática, 3. Múltiples strings, múltiples registros y CNAME, 4. Consulta por DoH, 5. Validación contra la configuración, 6. Cambios y propagación, 7. Vectores de prueba, 8. Decisiones abiertas (+3 more)

### Community 22 - "Especificación del manifiesto v2 y de `integrity.config.json`"
Cohesion: 0.14
Nodes (14): InvalidDomain, _validateDomain(), 10. Decisiones abiertas, 1. Campos del manifiesto, 2. Normalización de dominio, 3. Archivos que entran en `assets`, 4. Rutas, 5. Canonicalización y hash (+6 more)

### Community 23 - "Toolchain y workspace de REBIS"
Cohesion: 0.18
Nodes (11): 1. Versiones, 2.1 Paquetes, 2.2 `pnpm-workspace.yaml`, 2. Estructura del monorepo, 3. JavaScript, 4. Foundry, 5. CI base, 6. Comandos (+3 more)

### Community 24 - "manifest.js"
Cohesion: 0.11
Nodes (33): RFC-1035, RFC-4648, RFC-8785, cast(), projectIdWithCast(), vectors, isValidEip55(), normalizeAddress() (+25 more)

### Community 25 - "WebIntegrityRegistryFuzzTest"
Cohesion: 0.15
Nodes (14): WebIntegrityRegistryFuzzTest, _assertSameState(), _preRevoke(), _seedReleases(), setUp(), _stringOfLength(), testFuzzAnchorAdvancesLatest(), admin (+6 more)

### Community 26 - "Especificación del contrato: estados y transiciones"
Cohesion: 0.14
Nodes (13): 10.1 Límite de `revokeRange`, 10.2 Otras decisiones cerradas, 10. Decisiones cerradas, 1. Convenciones, 2. Estados de un release, 3. Quién ancla y con qué estado inicial, 4. Punteros `latest` y `latestConfirmed`, 5. Funciones (+5 more)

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
Cohesion: 0.33
Nodes (5): ADR 0006: Rollback por reanclaje y semántica de `latest`, Alternativas descartadas, Consecuencias, Contexto, Decisión

### Community 35 - "Especificaciones de REBIS"
Cohesion: 0.22
Nodes (9): 1. Orden de autoridad, 2. Nombre y convenciones canónicas, 3. Índice, 4. Convenciones normativas, 5. Estados de un spec, 6. Decisiones abiertas consolidadas, 7. Cómo cambiar un spec, 8. Estado de implementación (+1 more)

### Community 37 - "Prerrequisitos y riesgos (sección nueva para el plan)"
Cohesion: 0.25
Nodes (7): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan)

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 41 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.17
Nodes (12): 10. Decisiones abiertas, 1. Problema, 2. Storage, 3. Vistas, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado, 7.2 Algoritmo por ejecución (+4 more)

### Community 48 - "SeedGas"
Cohesion: 0.20
Nodes (6): Deploy, SeedGas, run(), PROGRESS_EVERY, RELEASE_COUNT, VERSION

### Community 49 - "projectId"
Cohesion: 0.48
Nodes (7): ADR 0007: `adminOriginal` en storage (rechazada), Alternativas, Consecuencias, Contexto, Decisión, Por qué se rechaza, projectId()

## Knowledge Gaps
- **3 isolated node(s):** `RFC-4648`, `RFC-8785`, `RFC-1035`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 299 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `projectId()` connect `projectId` to `WebIntegrityRegistryTest`, `spec/README.md`, `WebIntegrityRegistry.sol`, `Despliegue en Base Sepolia`, `Prerrequisitos y riesgos (sección nueva para el plan)`, `WebIntegrityRegistryInvariantTest`, `WebIntegrityRegistryStorageLayoutTest`, `API de lectura del contrato y resolución del proyecto`, `3. Campos`, `WebIntegrityRegistry`, `Plan de Implementación: REBIS (Web Integrity Anchor)`, `Registro TXT `_webintegrity``, `Especificación del manifiesto v2 y de `integrity.config.json``, `Toolchain y workspace de REBIS`, `manifest.js`, `Especificación del contrato: estados y transiciones`?**
  _High betweenness centrality (0.268) - this node is a cross-community bridge._
- **Are the 44 inferred relationships involving `projectId()` (e.g. with `ADR 0001: `projectId` derivado con el admin original` and `Decisión`) actually correct?**
  _`projectId()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-4648`, `RFC-8785`, `RFC-1035` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `WebIntegrityRegistryTest` be split into smaller, more focused modules?**
  _Cohesion score 0.05533279871692061 - nodes in this community are weakly interconnected._
- **Why does `WebIntegrityRegistry` connect `WebIntegrityRegistry` to `WebIntegrityRegistryTest`, `WebIntegrityRegistry.sol`, `ProjectView`, `Release`, `Especificación del manifiesto v2 y de `integrity.config.json``, `Project`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `getProject()` (e.g. with `Consecuencias` and `Decisión`) actually correct?**
  _`getProject()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `Especificación del contrato: estados y transiciones` be split into smaller, more focused modules?**
  _Cohesion score 0.056692242114237 - nodes in this community are weakly interconnected._