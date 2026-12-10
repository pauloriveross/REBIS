# REBIS

Ancla de integridad para frontends estáticos y dApps. Publica un manifiesto firmado y verificable, lo ancla on-chain y detecta cuando el sitio servido deja de coincidir.

> Estado: contrato implementado con 46 tests y layout 3 + 2 verificado. CLI y plataforma web pendientes.

## Documentación

- [`spec/README.md`](spec/README.md): índice normativo de especificaciones.
- [`spec/contract-states.md`](spec/contract-states.md): contrato `WebIntegrityRegistry`.
- [`spec/read-api.md`](spec/read-api.md): resolución de proyecto y release.
- [`docs/adr/`](docs/adr/): decisiones de arquitectura.
- [`docs/TOOLCHAIN.md`](docs/TOOLCHAIN.md): versiones, workspace y CI.
- [`docs/prerrequisitos.md`](docs/prerrequisitos.md): logística y orden de implementación.
- [`apps/web/README.md`](apps/web/README.md): plataforma web de verificación y revisión.
- [`Plan de Implementación Web Integrity Anchor (1).md`](<Plan de Implementación Web Integrity Anchor (1).md>): plan de 6 semanas.

## Estructura

```text
contracts/          Foundry: WebIntegrityRegistry
packages/core/      @rebis/core
packages/cli/       @rebis/cli
packages/sw-verifier/
apps/web/
action/
spec/
docs/
```

## Requisitos

- Node `24.14.0` (`.nvmrc`)
- pnpm `11.5.3`
- Foundry `1.10.1` (`forge`, `cast`, `anvil` en el `PATH`)
- solc `0.8.28` (lo descarga Foundry)

## Comandos

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm forge:test
```

## Grafo de conocimiento (Graphify)

El repo incluye una integración project-scoped de [Graphify](https://github.com/Graphify-Labs/graphify) para OpenCode: el skill en `.opencode/skills/graphify`, el plugin en `.opencode/plugins/graphify.js`, las reglas en `AGENTS.md` y el grafo en `graphify-out/`.

```bash
# Instalación (Python 3.14 + uv). El extra de Solidity indexa contracts/.
uv tool install "graphifyy[solidity]"
graphify install --project --platform opencode

# Uso diario
graphify update .                     # AST-only, sin coste de API
graphify query "¿cómo se calcula el projectId?"
graphify path "build" "manifestHash"
graphify explain "WebIntegrityRegistry"
```

`.graphifyignore` excluye dependencias y artefactos (`contracts/lib`, `contracts/out`, `node_modules`, `dist`). `graphify-out/graph.json`, `graph.html`, `GRAPH_REPORT.md` y `manifest.json` se versionan; la caché y el estado de build se ignoran. La versión usada es Graphify `0.9.125`.

## Instalación de Foundry en Windows

El repo usa el binario nativo de Foundry. Si `forge --version` falla:

```powershell
# Descargar el release oficial y verificar el SHA-256 antes de extraer.
# https://github.com/foundry-rs/foundry/releases
```

La instalación usada en este equipo quedó en `%USERPROFILE%\.foundry\bin`.
