# Toolchain y workspace de REBIS

Destino en el repo: `docs/TOOLCHAIN.md` · Versión 0.1

Fija las versiones, la estructura del monorepo y los comandos que usa CI. Sin esto, el plan de "fijar versiones de Node, pnpm y Foundry" queda como intención y la reproducibilidad se pierde en la primera semana.

## 1. Versiones

Versiones observadas en la máquina de desarrollo al escribir este documento:

| Herramienta | Versión | Dónde se fija |
| --- | --- | --- |
| Node | `24.14.0` | `.nvmrc`, `engines.node` |
| pnpm | `11.5.3` | `packageManager` |
| git | `2.53.0` | — |
| Foundry | `1.10.1` (binario nativo de Windows; en CI se fija por versión) | `foundry-toolchain` en CI |
| solc | `0.8.28` | `foundry.toml` |
| vitest | `3.x` | `package.json` |
| esbuild | `0.27.x` | `package.json` |
| viem | `2.x` | `package.json` |
| parse5 | `7.x` | `package.json` |
| canonicalize | `2.x` | `package.json` |
| Vite + React | última estable al crear `apps/web` | `apps/web/package.json` |
| Python | `3.14.3` | Graphify (herramienta local, no runtime) |
| uv | `0.12.23` | `uv tool install "graphifyy[solidity]"` |
| Graphify | `0.9.125` | `.opencode/`, `graphify-out/` |

Reglas:

- Las versiones exactas de las dependencias se fijan en `pnpm-lock.yaml`; el rango de `package.json` no sustituye al lock.
- `pnpm install --frozen-lockfile` es obligatorio en CI.
- Foundry se fija por versión o commit en el workflow, no con "latest".
- En Windows se usa el binario nativo del release oficial (`foundry_vX.Y.Z_win32_amd64.zip`), verificado por SHA-256, e instalado en `%USERPROFILE%\.foundry\bin`. `foundryup` no es necesario en este equipo.
- Si una versión de solc cambia, se anota en un ADR y se actualiza `foundry.toml`; el layout de storage y los vectores se vuelven a probar.

## 2. Estructura del monorepo

```text
rebis/
├── contracts/                     # Foundry
│   ├── src/WebIntegrityRegistry.sol
│   ├── test/
│   │   ├── unit/
│   │   ├── fuzz/
│   │   └── invariant/
│   ├── script/Deploy.s.sol
│   ├── foundry.toml
│   └── remappings.txt
├── packages/
│   ├── core/                      # ABI; lógica compartida pendiente
│   ├── cli/                       # binario `rebis` (placeholder)
│   └── sw-verifier/               # Service Worker (placeholder)
├── apps/
│   └── web/                       # portada estática en React
├── action/                        # Composite GitHub Action (pendiente: action.yml)
├── fixtures/                      # vacío; HTML real de Cloudflare, Netlify y Pages
├── demo-site/                     # vacío; dogfooding
├── spec/                          # specs y JSON Schemas
├── docs/                          # prerrequisitos, toolchain, ADR
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── .opencode/                     # skill + plugin de Graphify para OpenCode
├── graphify-out/                  # grafo versionado (graph.json, graph.html, reporte)
├── .nvmrc
├── .editorconfig
├── .gitignore
├── .graphifyignore
├── AGENTS.md
└── README.md
```

### 2.1 Paquetes

| Paquete | Nombre | Responsabilidad |
| --- | --- | --- |
| `packages/core` | `@rebis/core` | JCS, SHA-384, normalización de dominio, `projectId`, proyección HTML, ABI y vectores |
| `packages/cli` | `@rebis/cli` | `rebis build`, `rebis anchor`, `rebis verify`, `rebis watch` |
| `packages/sw-verifier` | `@rebis/sw-verifier` | Service Worker report/strict |
| `apps/web` | `@rebis/web` | Plataforma estática: verificador, ficha de proyecto, historial y consola de administración |
| `action` | — | Composite Action; no es un paquete npm |

`core` no depende de `viem` para la lógica pura de hashing; `viem` se usa en la capa de lectura de cadena y en el ABI. El Service Worker y la plataforma web importan `core`, nunca duplican la lógica.

Estado actual: `packages/core`, `packages/cli` y `packages/sw-verifier` tienen puntos de entrada `src/index.js`; `core` también contiene el ABI del registro. `viem`, `parse5` y `canonicalize` todavía no están instalados. `apps/web` contiene la portada pública en React. `action/action.yml`, `.github/workflows/`, `fixtures/` y `demo-site/` están pendientes o vacíos.

### 2.2 `pnpm-workspace.yaml`

```yaml
packages:
  - packages/*
  - apps/*
```

La Action no se incluye: es un composite action con su propio `action.yml`.

## 3. JavaScript

- Los paquetes usan módulos ES (`"type": "module"`) con entradas en `src/index.js`. esbuild genera `dist/index.js` en cada paquete.
- El build del CLI apunta a Node y conserva el ejecutable `rebis`. El del Service Worker apunta al navegador y agrupa sus dependencias.
- La portada usa JavaScript y JSX con Vite. Los tests de los paquetes usan Vitest.

## 4. Foundry

`contracts/foundry.toml`:

```toml
[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc = "0.8.28"
evm_version = "cancun"
optimizer = true
optimizer_runs = 200
via_ir = false

[fuzz]
runs = 1000

[invariant]
runs = 256
depth = 64

[fmt]
line_length = 100
tab_width = 4
```

- El test de layout usa `forge inspect WebIntegrityRegistry storage-layout` y falla si el proyecto deja de tener 3 slots o el release 2.
- La cobertura mínima es 95 % de líneas y ramas (`forge coverage`).
- Slither corre en CI sin hallazgos altos o medios sin justificar.
- Echidna y Halmos quedan para la semana 6; no bloquean el corte del bootcamp.

## 5. CI base

Estado actual: los workflows de `.github/workflows/` todavía no están creados; lo siguiente describe el CI objetivo.

Tres jobs en GitHub Actions:

| Job | Comandos | Criterio |
| --- | --- | --- |
| `web` | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm build`, `pnpm test` | Verde |
| `contracts` | `forge fmt --check`, `forge test`, `forge coverage`, `slither` | Verde y cobertura ≥ 95 % |
| `vectors` | `pnpm vectors` (compara `core` con `cast`) | Todos los vectores coinciden |

Reglas:

- Todas las Actions de terceros se fijan por SHA completo.
- `pnpm` se cachea por `pnpm-lock.yaml`; Foundry por `foundry.toml`.
- `concurrency.group` por rama para cancelar ejecuciones viejas.
- El workflow de `watch` es aparte: programado cada 15 minutos, con `concurrency.group: rebis-watch-<projectId>` y `cancel-in-progress: false`.
- El workflow de `watch` no comparte secretos con el de PRs. La llave del deployer vive en un *environment* protegido.

## 6. Comandos

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala el workspace |
| `pnpm build` | Compila `@rebis/web`, `core`, `cli` y `sw-verifier` |
| `pnpm test` | Tests de JavaScript (hoy sin tests; los paquetes usan `--passWithNoTests`) |
| `pnpm lint` | Prettier en modo check (sin ESLint por ahora) |
| `pnpm format` | Prettier en modo write |
| `pnpm forge:test` | `forge test` en `contracts/` |
| `pnpm forge:coverage` | `forge coverage` |
| `pnpm vectors` | Ejecuta los vectores de `core` contra `cast` |
| `pnpm rebis --help` | CLI en desarrollo |
| `pnpm --filter @rebis/web dev` | Servidor de desarrollo de la plataforma |
| `pnpm --filter @rebis/web build` | Build estático de la plataforma |

## 7. Graphify

Graphify construye un grafo de conocimiento del repo y lo expone a OpenCode mediante el skill y el plugin project-scoped. La instalación vive en `.opencode/` y las reglas de uso en `AGENTS.md`.

```bash
uv tool install "graphifyy[solidity]"          # incluye tree-sitter-solidity
graphify install --project --platform opencode # regenera .opencode/ y AGENTS.md
graphify update .                              # AST-only, sin coste de API
graphify query "¿cómo se calcula el projectId?"
graphify path "build" "manifestHash"
graphify explain "WebIntegrityRegistry"
```

Reglas:

- `graphify-out/graph.json`, `graph.html`, `GRAPH_REPORT.md` y `manifest.json` se versionan; `graphify-out/cache/` y el estado de build se ignoran.
- `.graphifyignore` excluye `node_modules`, `contracts/lib`, `contracts/out`, `dist`, `coverage`, `pnpm-lock.yaml` y el propio `graphify-out/`.
- Después de cambiar código se ejecuta `graphify update .`; es incremental y no consume API.
- La extracción semántica de documentos e imágenes (`/graphify --update` en el asistente) es opcional y sí consume API; para el día a día basta el grafo AST.
- En CI no se reconstruye el grafo: se versiona para que el agente lo encuentre ya construido.

## 8. Decisiones abiertas

- **Versión exacta de solc:** `0.8.28` es la objetivo; si Foundry recomienda otra estable al iniciar, se actualiza con un ADR y se revalidan los vectores.
- **Runner de tests:** vitest. Si el Service Worker necesita un entorno de navegador, se añade Playwright solo para `sw-verifier`, no para `core`.
- **Versionado de paquetes:** sin Changesets en v1; se publica `@rebis/cli` con provenance y versión manual.
- **Cobertura de JavaScript:** no se fija un umbral global en v1; se exige cobertura de `core` y de los caminos de decisión de `verify`.
