# REBIS

Ancla de integridad para frontends estáticos y dApps. Publica un manifiesto verificable de cada release, lo ancla on-chain y permite detectar cuándo el sitio servido deja de coincidir con lo que se publicó.

No impide que un atacante comprometa el front: hace que la manipulación sea **detectable en minutos** y **revocable** de inmediato.

## El problema

Los contratos on-chain son inmutables y se auditan, pero el front con el que la gente firma es un sitio estático cualquiera. Quien lo altera consigue que el usuario firme una transacción maliciosa contra un contrato sano: BadgerDAO, Curve, Ledger Connect Kit y Polyfill.io siguieron ese patrón. En todos, el contrato estaba bien y cayó el front.

## Cómo funciona

```text
build ──► deploy ──► anchor ──► verify / watch
  │                     │              │
genera el           registra el     compara el sitio
manifiesto + SRI    hash on-chain   vivo contra el hash
```

1. **`build`** procesa `dist/`, inyecta SRI (SHA-384) y genera `sri-manifest.json`.
2. **Deploy** del sitio (fuera de este proyecto).
3. **`anchor`** registra el `manifestHash` en `WebIntegrityRegistry` (Base). Es no bloqueante: nunca rompe el pipeline.
4. **`verify`** descarga el sitio vivo y compara hashes contra el release anclado.
5. **`watch`** repite la verificación cada pocos minutos y alerta ante divergencias.

El registro DNS **TXT `_webintegrity.<dominio>`** publica el `projectId` (no la wallet admin), así que rotar el admin no rompe la verificación.

### Requisitos del hosting

- **Cloudflare Rocket Loader y Auto Minify deben estar desactivados**: reescriben scripts/HTML y alteran la ejecución respecto al build, por lo que la proyección y el SRI dejan de coincidir.
- **Web Analytics/Insights** solo se acepta si su origen figura en `allowedExternalOrigins`.

## Piezas

| Pieza                   | Rol                                                                    |
| ----------------------- | ---------------------------------------------------------------------- |
| `contracts/`            | `WebIntegrityRegistry`: anclaje, confirmación y revocación de releases |
| `packages/core/`        | JCS, SHA-384, dominio, `projectId`, manifiesto y proyección HTML       |
| `packages/cli/`         | `build`, `anchor`, `verify` y `watch` (pendiente)                      |
| `packages/sw-verifier/` | Service Worker que verifica assets en runtime (pendiente)              |
| `apps/web/`             | Portada pública del proyecto                                           |
| `action/`               | GitHub Action que envuelve el CLI (pendiente)                          |

## `@rebis/core`

Lógica pura compartida por CLI, Service Worker y web. No depende de `viem` ni de la red; su API pública se exporta desde `packages/core/src/index.js`:

| Export                                                               | Responsabilidad                                                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `RebisError`                                                         | Error con `code` estable (`INVALID_DOMAIN`, `INVALID_JSON`, `INVALID_SRI`, `INVALID_MANIFEST`, etc.)        |
| `normalizeDomain(input)`                                             | Normalización IDNA2008 / UTS #46 a Punycode ASCII en minúsculas                                             |
| `canonicalizeJson(value)`                                            | JCS RFC 8785 con validación estricta del modelo JSON                                                        |
| `sha384Sri(data)`, `isValidSri(value)`                               | Cálculo y validación de SRI SHA-384                                                                         |
| `canonicalizeManifest(manifest)`, `manifestHash(manifest)`           | Validación, normalización y hash canónico del manifiesto v2                                                 |
| `encodeProjectIdPreimage(domain, admin)`, `projectId(domain, admin)` | Preimagen ABI y `projectId` equivalente a `keccak256(abi.encode(domain, adminOriginal))`                    |
| `projectHtml(html, options)`                                         | Proyección de seguridad del HTML, scripts inline, recursos externos y hallazgos (`spec/html-projection.md`) |
| `dnsTxtName(domain)`                                                 | Nombre DNS `_webintegrity.<dominio>` con el dominio canónico normalizado                                    |
| `parseDnsTxt(input)`                                                 | Parsea un RR TXT `_webintegrity` según `spec/dns-txt.md` y devuelve `{ v, chain, registry, project }`       |
| `parseDnsTxtRecords(records, options)`                               | Selecciona el objeto canónico de varios RRs TXT y rechaza ambigüedad, CNAME o ausencia                      |
| `validateDnsTxt(record, expected)`                                   | Contrasta el TXT contra `chainId`, `registry`, `projectId` y la derivación opcional con `adminOriginal`     |

```js
import {
  canonicalizeJson,
  canonicalizeManifest,
  manifestHash,
  normalizeDomain,
  projectHtml,
  projectId,
  sha384Sri,
} from '@rebis/core';
```

`projectHtml` acepta un `string` o bytes (`Uint8Array`, `ArrayBuffer`, `DataView`) y las opciones `{ domain, allowedExternalOrigins, localAllowedExternalOrigins, allowedElements }`. Devuelve `{ projection, inlineScripts, htmlProjection, externalResources, findings }`. La proyección, los scripts inline y los hallazgos se calculan sobre el árbol de `parse5`; los fixtures usados por tests y vectores viven en [`fixtures/`](fixtures/).

`parseDnsTxt` acepta el contenido de un RR TXT como `string` o como arreglo de character-strings DNS ya desentrecomillados por el adaptador DoH (`spec/dns-txt.md` §4.9) y devuelve el objeto canónico o lanza `RebisError` con un código `TXT_*`. `parseDnsTxtRecords` resuelve varios RRs del mismo nombre (`NO_TXT`, `TXT_AMBIGUOUS`, `TXT_CNAME_DELEGATION`) y falla cerrado si hay RR ajenos al protocolo en `_webintegrity.<dominio>`. `validateDnsTxt` exige un objeto canónico (si no, `TXT_INVALID_FORMAT`), devuelve los hallazgos `FAIL` contra la configuración (`CHAIN_MISMATCH`, `REGISTRY_MISMATCH`, `PROJECT_MISMATCH`, `PROJECT_ID`) y, si se usa `adminOriginal`, requiere `expected.domain`. La consulta DoH y la comparación de resolutores quedan para el CLI y los clientes de verificación; estas funciones son lógica pura compartida.

## El contrato

`WebIntegrityRegistry` guarda solo lo necesario: **3 slots por proyecto** y **2 por release**.

- `projectId = keccak256(abi.encode(domain, adminOriginal))`; se emite en `ProjectRegistered` y no se guarda, así el id sobrevive a la rotación del admin.
- Cada release guarda `manifestHash`, timestamp y las banderas `confirmed`/`revoked`.
- El **admin** ancla, confirma, revoca y rota el deployer; el **deployer** (llave de CI) solo ancla.
- Con `requireConfirmation`, un release del deployer queda **sin confirmar** hasta que el admin lo apruebe.

## Estados de `verify`

| Estado    | Significado                                           |
| --------- | ----------------------------------------------------- |
| `OK`      | Todo coincide con el release anclado                  |
| `WARN`    | Hay elementos permitidos por la configuración local   |
| `PENDING` | Transición: ventana de gracia o release sin confirmar |
| `ERROR`   | No se pudo comprobar (RPC, DNS, red, límites)         |
| `FAIL`    | Evidencia de divergencia o manipulación               |

El estado global es el peor de los chequeos (`FAIL` > `ERROR` > `PENDING` > `WARN` > `OK`).

## Estado actual

- **Contrato**: implementado con **54 tests** (0 fallos): unitarios, layout, fuzz e invariantes. Cobertura del contrato: **98.48% de líneas** y **100% de ramas**; layout 3 + 2 verificado. Los invariantes corren **256 runs × 64 llamadas (16,384)** sin reverts. Slither 0.11.6 analizó el contrato sin hallazgos (102 detectores, 0 resultados). El historial registra un despliegue del contrato en testnet.
- **`@rebis/core`**: implementado y auditado hasta la Parte 3 más el parser/validador DNS TXT, con **223 tests** y **194 checks de vectores**. Cubre dominio, `projectId`, JCS, SRI, manifiesto v2, `manifestHash`, proyección HTML (`projectHtml`) y registros TXT `_webintegrity` (`parseDnsTxt`, `parseDnsTxtRecords`, `validateDnsTxt`, `dnsTxtName`). Los vectores positivos de `projectId` y `manifestHash` se contrastan contra `cast` de Foundry; los de la proyección se contrastan contra un JCS de referencia y SHA-384 de `node:crypto`, usando los 20 fixtures de [`fixtures/`](fixtures/); los de `dnsTxt` se contrastan contra la gramática y los códigos de error de `spec/dns-txt.md`. Los negativos exigen el `code` de error esperado.
- **`apps/web`**: portada estática en React y JavaScript.
- **Pendientes**: CLI (incluida la consulta DoH y la comparación de los dos resolutores), Service Worker, verificación desde la web y GitHub Action.

### Despliegue en Base Sepolia

| Dato           | Valor                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------- |
| Red            | Base Sepolia (`chainId 84532`)                                                                                   |
| Contrato       | `0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7`                                                                     |
| Verificación   | Sourcify `exact_match` (`sourcify.dev/#/lookup/0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7`)                      |
| Proyecto demo  | `randoribjj.cl` registrado, release `v1` anclado                                                                 |
| Spike S4 (gas) | `revokeRange` medido hasta N=100; límite operativo de 100 releases por llamada (`spec/contract-states.md` §10.1) |

El detalle del deploy, el registro, el anclaje y las mediciones está en [`docs/despliegue-base-sepolia18-12-2026.md`](docs/despliegue-base-sepolia18-12-2026.md).

## Documentación

- [`spec/`](spec/README.md): contrato, manifiesto, DNS, configuración y salida del CLI.
- [`docs/despliegue-base-sepolia18-12-2026.md`](docs/despliegue-base-sepolia18-12-2026.md): deploy en Base Sepolia, registro del demo y spike S4.
- [`docs/adr/`](docs/adr/): decisiones de arquitectura.
- [`docs/TOOLCHAIN.md`](docs/TOOLCHAIN.md): versiones, workspace y CI.
- [`apps/web/README.md`](apps/web/README.md): alcance de la plataforma web.
- [`Plan de Implementación REBIS.md`](<Plan de Implementación REBIS.md>): plan de 6 semanas.

## Desarrollo

Requisitos: Node `24.14.0`, pnpm `11.5.3`, Foundry `1.10.1` y solc `0.8.28`.

```bash
pnpm install
pnpm lint
pnpm test
pnpm vectors
pnpm build
pnpm forge:test
```

`pnpm vectors` requiere `cast` de Foundry en `PATH`. Para trabajar solo en core: `pnpm --filter @rebis/core test`, `pnpm --filter @rebis/core build` y `pnpm vectors`.

El repo incluye [Graphify](https://github.com/Graphify-Labs/graphify) project-scoped para OpenCode, con el grafo en `graphify-out/` y las reglas en `AGENTS.md`.
