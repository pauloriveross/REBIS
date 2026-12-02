# REBIS

Ancla de integridad para frontends estáticos y dApps. Publica un manifiesto firmado y verificable, lo ancla on-chain y detecta cuando el sitio servido deja de coincidir.

> Estado: esqueleto del monorepo. No hay contrato ni CLI implementados todavía.

## Documentación

- [`spec/README.md`](spec/README.md): índice normativo de especificaciones.
- [`spec/contract-states.md`](spec/contract-states.md): contrato `WebIntegrityRegistry`.
- [`spec/read-api.md`](spec/read-api.md): resolución de proyecto y release.
- [`docs/adr/`](docs/adr/): decisiones de arquitectura.
- [`docs/TOOLCHAIN.md`](docs/TOOLCHAIN.md): versiones, workspace y CI.
- [`docs/prerrequisitos.md`](docs/prerrequisitos.md): logística y orden de implementación.
- [`Plan de Implementación Web Integrity Anchor (1).md`](<Plan de Implementación Web Integrity Anchor (1).md>): plan de 6 semanas.

## Estructura

```text
contracts/          Foundry: WebIntegrityRegistry
packages/core/      @rebis/core
packages/cli/       @rebis/cli
packages/sw-verifier/
apps/scanner/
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
pnpm typecheck
pnpm test
pnpm forge:test
```

## Instalación de Foundry en Windows

El repo usa el binario nativo de Foundry. Si `forge --version` falla:

```powershell
# Descargar el release oficial y verificar el SHA-256 antes de extraer.
# https://github.com/foundry-rs/foundry/releases
```

La instalación usada en este equipo quedó en `%USERPROFILE%\.foundry\bin`.
