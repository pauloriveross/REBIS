# Graph Report - REBIS  (2026-12-04)

## Corpus Check
- 41 files · ~29,111 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: (none) 14, .toml 1)

## Summary
- 431 nodes · 477 edges · 36 communities (31 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3d7be1b8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebIntegrityRegistry
- Especificación del contrato: estados y transiciones
- WebIntegrityRegistry
- compilerOptions
- package.json
- Plan de Implementación: REBIS (Web Integrity Anchor)
- Especificación de la salida del CLI y de los estados de `verify`
- Project
- ProjectView
- Prerrequisitos y riesgos (sección nueva para el plan)
- 3. Campos
- API de lectura del contrato y resolución del proyecto
- Release
- cli/package.json
- Proyección de seguridad del HTML
- sw-verifier/package.json
- Artefactos de build y rutas canónicas
- core/package.json
- Registro TXT `_webintegrity`
- Especificación del manifiesto v2 y de `integrity.config.json`
- Toolchain y workspace de REBIS
- ADR 0001: `projectId` derivado con el admin original
- ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo
- ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo
- ADR 0004: Confirmación de releases opcional y desactivada por defecto
- ADR 0005: Estado `ERROR` separado y política de alertas
- ADR 0006: Rollback por reanclaje y semántica de `latest`
- pnpm-workspace.yaml
- .prettierrc.json
- action/README.md
- AGENTS.md
- ADR 0007: `adminOriginal` en storage (rechazada)
- spec/README.md

## God Nodes (most connected - your core abstractions)
1. `WebIntegrityRegistry` - 45 edges
2. `compilerOptions` - 15 edges
3. `_project()` - 14 edges
4. `Plan de Implementación: REBIS (Web Integrity Anchor)` - 13 edges
5. `WebIntegrityRegistry` - 12 edges
6. `Proyección de seguridad del HTML` - 12 edges
7. `Especificación del contrato: estados y transiciones` - 11 edges
8. `API de lectura del contrato y resolución del proyecto` - 11 edges
9. `Artefactos de build y rutas canónicas` - 11 edges
10. `Especificación del manifiesto v2 y de `integrity.config.json`` - 11 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (36 total, 5 thin omitted)

### Community 0 - "WebIntegrityRegistry"
Cohesion: 0.11
Nodes (42): WebIntegrityRegistry, AlreadyConfirmed, AlreadyRevoked, IndexOutOfRange, InvalidDomain, InvalidVersion, NoPendingAdmin, NoRelease (+34 more)

### Community 1 - "Especificación del contrato: estados y transiciones"
Cohesion: 0.18
Nodes (11): 10. Decisiones abiertas, 1. Convenciones, 2. Estados de un release, 3. Quién ancla y con qué estado inicial, 4. Punteros `latest` y `latestConfirmed`, 5. Funciones, 6. Errores personalizados, 7. Casos borde y decisiones (+3 more)

### Community 2 - "WebIntegrityRegistry"
Cohesion: 0.12
Nodes (10): WebIntegrityRegistry, ProjectRegistered, ReleasedAnchored, admin, deployer, DOMAIN, MANIFEST_HASH, nextAdmin (+2 more)

### Community 3 - "compilerOptions"
Cohesion: 0.06
Nodes (31): compilerOptions, outDir, rootDir, extends, include, compilerOptions, outDir, rootDir (+23 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (30): description, devDependencies, prettier@^3.0.0, tsup@^8.0.0, @types/node@^24.0.0, typescript@^5.9.0, vitest@^3.0.0, engines (+22 more)

### Community 5 - "Plan de Implementación: REBIS (Web Integrity Anchor)"
Cohesion: 0.06
Nodes (35): 10. Cronograma de 6 semanas, 11. Fuera de alcance y decisiones descartadas, 1. Alcance, principios y supuestos, 2. Arquitectura del monorepo, 3. Fase 1: contrato `WebIntegrityRegistry`, 4. Fase 2: `core` y CLI (`build`, `anchor`, `verify`), 5. Fase 3: verificación continua, Action y runbook, 6. Fase 4: plataforma web de verificación y revisión (+27 more)

### Community 6 - "Especificación de la salida del CLI y de los estados de `verify`"
Cohesion: 0.22
Nodes (9): 1. Estados, 2. Códigos de salida, 3. Tabla de decisión por chequeo, 4. Formato JSON (`--json`), 5. Finalidad y lectura de la cadena, 6. Política de alertas de `watch`, 7. Códigos de `build`, `anchor` y `watch`, 8. Decisiones abiertas (+1 more)

### Community 7 - "Project"
Cohesion: 0.25
Nodes (8): Project, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 8 - "ProjectView"
Cohesion: 0.25
Nodes (8): ProjectView, admin, deployer, latest, latestConfirmed, pendingAdmin, releaseCount, requireConfirmation

### Community 9 - "Prerrequisitos y riesgos (sección nueva para el plan)"
Cohesion: 0.25
Nodes (8): 1. Semana 0 (unas 10 horas), 2. Logística que bloquea el avance, 3. Spikes técnicos, 4. Corte vertical mínimo (de punta a punta), 5. Cambios propuestos al plan, 6. Estructura de carpetas actualizada, 7. Gestión del alcance, Prerrequisitos y riesgos (sección nueva para el plan)

### Community 10 - "3. Campos"
Cohesion: 0.12
Nodes (16): 1. Nombre, ubicación y precedencia, 2. Ejemplo completo, 3.1 Identidad, 3.2 RPC, 3.3 DNS, 3.4 Verificación, 3.5 Límites, 3.6 CSP (+8 more)

### Community 11 - "API de lectura del contrato y resolución del proyecto"
Cohesion: 0.12
Nodes (16): 10. Decisiones abiertas, 1. Problema, 2. Storage, 3. Vistas, 4. Resolución paso a paso, 5. Lectura consistente entre dos RPC, 6. Eventos, 7.1 Archivo de estado (+8 more)

### Community 12 - "Release"
Cohesion: 0.40
Nodes (5): Release, confirmed, manifestHash, revoked, timestamp

### Community 14 - "cli/package.json"
Cohesion: 0.15
Nodes (13): bin, rebis, dependencies, @rebis/core@workspace:*, @rebis/core, name, private, scripts (+5 more)

### Community 15 - "Proyección de seguridad del HTML"
Cohesion: 0.14
Nodes (14): 10. Fixtures y vectores, 11. Decisiones abiertas, 1. Entrada, 2.1 Qué queda fuera, 2. Entradas de la proyección, 3. Normalización de URL, 4. Normalización de atributos, 5.1 Scripts en SVG y MathML (+6 more)

### Community 17 - "sw-verifier/package.json"
Cohesion: 0.17
Nodes (12): dependencies, @rebis/core@workspace:*, @rebis/core, main, name, private, scripts, build (+4 more)

### Community 18 - "Artefactos de build y rutas canónicas"
Cohesion: 0.15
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

### Community 29 - "ADR 0001: `projectId` derivado con el admin original"
Cohesion: 0.33
Nodes (5): ADR 0001: `projectId` derivado con el admin original, Alternativas descartadas, Consecuencias, Contexto, Decisión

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

### Community 39 - "pnpm-workspace.yaml"
Cohesion: 0.50
Nodes (3): allowBuilds, esbuild, packages

### Community 40 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 105 - "ADR 0007: `adminOriginal` en storage (rechazada)"
Cohesion: 0.25
Nodes (7): ADR 0007: `adminOriginal` en storage (rechazada), Alternativas, Consecuencias, Contexto, Decisión, Por qué se rechaza, Propuesta rechazada

### Community 114 - "spec/README.md"
Cohesion: 0.09
Nodes (19): Datos, Plataforma web, Rutas previstas, Comandos, Documentación, Estructura, Grafo de conocimiento (Graphify), Instalación de Foundry en Windows (+11 more)

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `API de lectura del contrato y resolución del proyecto` connect `API de lectura del contrato y resolución del proyecto` to `spec/README.md`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `WebIntegrityRegistry` be split into smaller, more focused modules?**
  _Cohesion score 0.10685249709639953 - nodes in this community are weakly interconnected._
- **Why does `Configuración `integrity.config.json`` connect `3. Campos` to `spec/README.md`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `WebIntegrityRegistry` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07526881720430108 - nodes in this community are weakly interconnected._
- **Should `Plan de Implementación: REBIS (Web Integrity Anchor)` be split into smaller, more focused modules?**
  _Cohesion score 0.05555555555555555 - nodes in this community are weakly interconnected._