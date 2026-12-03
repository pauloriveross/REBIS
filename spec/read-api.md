# API de lectura del contrato y resolución del proyecto

Destino en el repo: `spec/read-api.md` · Versión 0.1 (borrador para revisar antes de la semana 1)

Define cómo un verificador pasa de un dominio a un proyecto, un release y un manifiesto, y qué chequeos son obligatorios y cuáles opcionales. Complementa `contract-states.md`, que define las funciones de escritura.

## 1. Problema

`verify` recibe un dominio, no un `projectId`. El TXT `_webintegrity` le da el `projectId`, y `watch` lo fija en su configuración para no depender del TXT. Con eso basta para resolver el proyecto: no hace falta recalcular el id en cada verificación.

El chequeo de derivación `keccak256(abi.encode(domain, adminOriginal)) == project` se evaluó como requisito y se descartó como obligatorio. No es una defensa: quien controla el DNS puede publicar un proyecto propio registrado con su propio `adminOriginal`, y el hash coincide. La mitigación real es que `watch` fije `projectId` y `adminPinned`. El chequeo queda como modo opcional para detectar un cruce de proyectos, con `adminOriginal` de la configuración o de `--deep`.

Sí faltaban vistas para leer `admin`, `deployer`, `requireConfirmation`, `releaseCount` y un release por índice, necesarias para `ADMIN_PIN`, `PENDING`, `--strict` y `watch`. Esas vistas se añaden.

La decisión y las alternativas están en [`docs/adr/adr-0007-read-api-storage.md`](../docs/adr/adr-0007-read-api-storage.md), que quedó **rechazada** en su propuesta de cuarto slot.

## 2. Storage

`Project` sigue con **3 slots**; `Release` sigue con 2. No se añade `adminOriginal`.

```text
Project  slot 0: admin (20) + releaseCount (4) + latest (4) + latestConfirmed (4) = 32 bytes
         slot 1: deployer (20) + requireConfirmation (1)
         slot 2: pendingAdmin (20)
Release  slot 0: manifestHash (32)
         slot 1: timestamp (8) + revoked (1) + confirmed (1)
```

- `adminOriginal` no se guarda. Se emite en `ProjectRegistered` para auditoría y puede fijarse en `integrity.config.json` si se quiere activar el chequeo de derivación.
- `domain` no se guarda: el verificador ya lo tiene. El `projectId` se toma del TXT y, en `watch`, de la configuración.
- El test de layout de `contract-states.md` §9 exige **3 + 2 slots**.

```solidity
struct ProjectView {
    address admin;
    address deployer;
    address pendingAdmin;
    bool    requireConfirmation;
    uint32  releaseCount;
    uint32  latest;          // índice + 1; 0 = ninguno
    uint32  latestConfirmed; // índice + 1; 0 = ninguno
}
```

## 3. Vistas

Todas son `view` y no modifican estado. El ABI se exporta a `@rebis/core`.

| Vista | Devuelve | Revierte |
| --- | --- | --- |
| `getProject(bytes32 id)` | `ProjectView` | `ProjectNotFound` |
| `getRelease(bytes32 id, uint32 index)` | `Release` | `ProjectNotFound`, `IndexOutOfRange` |
| `getLatest(bytes32 id)` | `(uint32 index, Release release)` | `ProjectNotFound`, `NoRelease` |
| `getLatestConfirmed(bytes32 id)` | `(uint32 index, Release release)` | `ProjectNotFound`, `NoRelease` |

Notas:

- `getProject` incluye `latest` y `latestConfirmed`. Si `latest == 0`, `verify` no llama a `getLatest`: evita depender de un revert para el caso "sin releases".
- `getRelease` permite leer el release inmediatamente anterior (índice `latest - 2`, si `latest >= 2`) para distinguir un `STALE_RELEASE` de un `HASH_MISMATCH`. No se pagina: v1 no escanea la historia completa.
- `getLatest` y `getLatestConfirmed` mantienen el revert `NoRelease` para comodidad del CLI y del Service Worker.
- `pendingAdmin` se expone para `watch` y para una UI de administración; no se usa en `verify`.

## 4. Resolución paso a paso

El siguiente es el orden de `verify`. Cada paso produce un chequeo de `cli-output.md` §3; los marcados como opcionales se omiten si no se cumplen sus condiciones.

1. **Normalizar el dominio** con `manifest-v2.md` §2. Si no es normalizable, `FAIL (INVALID_DOMAIN)`.
2. **Leer el TXT** `_webintegrity.<dominio>` por DoH contra dos resolutores (`dns-txt.md`). Obtener `{ v, chain, registry, project }`.
3. **Contrastar con la configuración**: `chain` vs `chainId`, `registry` vs `registry`, `project` vs `projectId` si está fijado. Cualquier discrepancia es `FAIL`.
4. **Leer el proyecto** con `getProject(project)` en el bloque fijado y desde dos RPC (`§5`). Si el proyecto no existe, `FAIL (PROJECT_NOT_FOUND)`.
5. **Resolver `adminOriginal` (opcional)**:
   - Si está en la configuración, se usa ese valor.
   - Si no está y se pasa `--deep`, se lee `ProjectRegistered` una vez, en `[deploymentBlock, bloque de lectura]`, filtrando por `topics[1] = project`, para recuperar el admin original del evento. Si el rango supera los límites del RPC o de la configuración, `ERROR (DEEP_UNAVAILABLE)`.
   - Si no está en la configuración ni se pasa `--deep`, queda desconocido y los chequeos que dependen de él se omiten.
6. **Validar el admin**:
   - Si `adminPinned` está fijado y `admin != adminPinned`, `FAIL (ADMIN_PIN)`.
   - Si no hay pin, `adminOriginal` se resolvió y `admin != adminOriginal`, `WARN (ADMIN_ROTATED)`.
   - Si no hay pin ni `adminOriginal`, no se compara: no hay valor de referencia y no se inventa uno.
7. **Chequeo de derivación (opcional)**: si `adminOriginal` se resolvió, `keccak256(abi.encode(domain, adminOriginal)) == project`; si no coincide, `FAIL (PROJECT_ID)`. Si no se resolvió, el chequeo se omite y no afecta al estado.
8. **Elegir el release**:
   - `--strict`: `latestConfirmed`; si es `0`, `FAIL (NO_CONFIRMED_RELEASE)`.
   - Normal: `latest`; si es `0`, `FAIL (NO_RELEASE)`.
9. **Leer el release** con `getLatest`/`getLatestConfirmed` o con `getRelease`. Si `revoked == true`, `FAIL (RELEASE_REVOKED)` (no debería ocurrir por invariante, pero se comprueba).
10. **Descargar el manifiesto** desde `/sri-manifest.json` (`artifacts.md` §2), validarlo con el JSON Schema y calcular `manifestHash`.
11. **Comparar hashes**:
    - Si coincide con el release vigente, continuar con assets y HTML.
    - Si `latest >= 2` y coincide con el release **no revocado inmediatamente anterior** (índice `latest - 2`), `FAIL (STALE_RELEASE)`.
    - Si no coincide con ninguno de los dos:
      - Dentro de la ventana de gracia (`graceWindowSeconds`), `PENDING`.
      - Fuera de la ventana, `FAIL (HASH_MISMATCH)`.
12. **Verificar assets y HTML** según `html-projection.md` §9 y `cli-output.md` §3.
13. **Agregar** los estados con la severidad de `cli-output.md` §1.

### Alcance de `STALE_RELEASE`

`STALE_RELEASE` se detecta solo contra el release inmediatamente anterior, con una llamada `getRelease(latest - 2)` cuando `latest >= 2`. No se escanea la historia completa en v1: un hash que coincide con un release más antiguo se reporta como `HASH_MISMATCH`. La diferencia es de diagnóstico, no de veredicto: ambos son `FAIL`. La detección exhaustiva, incluida la de un release revocado, se evaluó en el ADR 0007 y quedó fuera de v1 porque exigía una vista paginada y un escaneo acotado sin cambiar el modelo de amenazas.

### `builtAt` y reloj

Sea `reference = max(builtAt, release.timestamp)`. Antes de calcular la ventana:

- Si `builtAt > now + clockSkewSeconds`, `ERROR (BUILT_AT_IN_FUTURE)`.
- Si `builtAt > release.timestamp + clockSkewSeconds`, `ERROR (BUILT_AT_AFTER_ANCHOR)`.
- Si `reference > now + clockSkewSeconds`, `ERROR (BUILT_AT_IN_FUTURE)`.
- En otro caso, `age = now - min(now, reference)`. Si `age < graceWindowSeconds`, `PENDING`; si no, `FAIL`.

Recortar `reference` a `now` evita que un `builtAt` futuro congele el estado en `PENDING` para siempre. El `build` ya rechaza un `builtAt` futuro; esta regla protege contra un manifiesto anclado por otra herramienta.

## 5. Lectura consistente entre dos RPC

`verify` no elige un RPC "bueno": exige que los dos coincidan.

1. Resolver el bloque de lectura: `safe` si `rpc.finality = safe` y el RPC lo soporta; si no, `latest - eventConfirmations`.
2. Obtener el número de bloque y el `blockHash` en el RPC A.
3. Leer el mismo número de bloque en el RPC B. Si B está atrasado, reintentar hasta `timeoutMs`; si sigue atrasado, `ERROR (RPC_UNAVAILABLE)`.
4. Comparar `blockHash`. Si difieren, `ERROR (RPC_DISAGREEMENT)`.
5. Ejecutar cada vista en ambos RPC y comparar la codificación ABI del resultado (`keccak256(abi.encode(result))`). Cualquier diferencia es `ERROR (RPC_DISAGREEMENT)`.
6. Si un RPC devuelve un revert conocido y el otro no, `ERROR (RPC_DISAGREEMENT)`; no se asume que el que revierte está mal.
7. Si solo hay un RPC y `allowSingleRpc: true`, se emite `WARN (SINGLE_RPC)` y se continúa. En CI y producción esto no se permite.

No se acepta una diferencia de bloque "pequeña": o ambos leen el mismo bloque, o es `ERROR`. La alternativa (comparar estados de bloques distintos) produciría falsos `FAIL` durante la propagación.

## 6. Eventos

Los eventos son la fuente de `watch` y de la reconstrucción histórica. El ABI se exporta a `@rebis/core`.

```solidity
event ProjectRegistered(
    bytes32 indexed id,
    address indexed admin,
    string domain,
    address deployer,
    bool requireConfirmation
);
event ReleaseAnchored(
    bytes32 indexed id,
    uint32 indexed index,
    bytes32 manifestHash,
    string version,
    bool confirmed
);
event ReleaseConfirmed(bytes32 indexed id, uint32 indexed index);
event ReleaseRevoked(bytes32 indexed id, uint32 indexed index);
event DeployerChanged(bytes32 indexed id, address indexed oldDeployer, address indexed newDeployer);
event AdminProposed(bytes32 indexed id, address indexed currentAdmin, address indexed pendingAdmin);
event AdminAccepted(bytes32 indexed id, address indexed oldAdmin, address indexed newAdmin);
event ConfirmationModeChanged(bytes32 indexed id, bool requireConfirmation);
```

- `id` e `index` son `indexed`; `manifestHash` y `version` no lo son.
- `ProjectRegistered` incluye `deployer` y `requireConfirmation` para reconstruir la configuración inicial sin llamadas extra. Es un cambio respecto del plan original, aprobado en `docs/prerrequisitos.md` §5.
- `AdminAccepted` incluye el admin anterior y el nuevo; sin eso, `watch` no puede reconstruir la rotación solo con eventos.
- `version` no se guarda en storage: viaja en `ReleaseAnchored` y se usa para mostrar, no para verificar.
- Un evento `ReleaseAnchored` con `confirmed = false` es un release `SIN_CONFIRMAR`; `confirmed = true` es `ACTIVO`.

## 7. Cursor y estado de `watch`

`watch` procesa eventos desde el último bloque seguro y ejecuta `verify` contra el sitio. Su estado permite no repetir alertas y contar `ERROR` consecutivos.

### 7.1 Archivo de estado

Ruta: `watch.statePath` (por defecto `.rebis/watch-state.json`). En GitHub Actions se cachea con la clave `rebis-watch-<chainId>-<projectId>`.

```json
{
  "schema": 1,
  "projectId": "0x2222222222222222222222222222222222222222222222222222222222222222",
  "lastSafeBlock": 12345678,
  "lastBlockHash": "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "recentEvents": [
    { "txHash": "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "logIndex": 3 }
  ],
  "lastVerify": {
    "status": "OK",
    "checkedAt": "2026-12-02T20:15:00Z"
  },
  "consecutiveErrors": 0,
  "pendingSince": null
}
```

- La escritura es atómica: archivo temporal + `rename`.
- Si el archivo no existe o su `schema` es distinto, se trata como primera ejecución.
- `recentEvents` solo guarda los eventos de la ventana de reorg (por defecto 64 bloques).

### 7.2 Algoritmo por ejecución

1. Resolver `safe`; si no está disponible, `latest - eventConfirmations`. Sea `toBlock`.
2. Si `deploymentBlock` no está configurado, `ERROR (MISSING_DEPLOYMENT_BLOCK)`.
3. `fromBlock = max(deploymentBlock, lastSafeBlock - reorgWindow + 1)`. En la primera ejecución, `fromBlock = deploymentBlock`.
4. Si `toBlock - fromBlock > maxCatchupBlocks`, `ERROR (CURSOR_TOO_OLD)`; se exige un reset manual del estado.
5. Leer logs en trozos de `maxLogRange` bloques, con `address = registry` y `topics[1] = projectId`. Respetar `maxLogs`; si se supera, reducir el rango y reintentar.
6. Descartar los eventos ya presentes en `recentEvents` por `(txHash, logIndex)`.
7. Si el `blockHash` de `lastSafeBlock` cambió, re-escanear desde `lastSafeBlock - reorgWindow + 1` y vaciar `recentEvents` fuera de la ventana.
8. Procesar los eventos nuevos: cualquier evento distinto de `ReleaseAnchored` en horario normal, `DeployerChanged`, `AdminProposed`, `AdminAccepted` o `ConfirmationModeChanged` dispara alerta inmediata (`cli-output.md` §6).
9. Ejecutar `verify` y aplicar la política de alertas.
10. Guardar `lastSafeBlock = toBlock`, `lastBlockHash` del bloque `toBlock`, `recentEvents` de la ventana y los contadores.

### 7.3 Concurrencia y ejecuciones perdidas

- En GitHub Actions: `concurrency.group: rebis-watch-<projectId>` y `cancel-in-progress: false`. Dos ejecuciones simultáneas sobre el mismo estado producirían alertas duplicadas.
- En local: un lock file junto al estado; si está tomado, `ERROR (STATE_LOCKED)`.
- Una ejecución perdida no rompe nada: el siguiente `watch` recupera desde el cursor. Si el salto es mayor que `maxCatchupBlocks`, se pide reset manual.
- Un cron retrasado se absorbe con `graceWindowSeconds` (`cli-output.md` §6); el cursor no depende de la puntualidad.

## 8. Decodificación de errores

El CLI distingue un revert de contrato de un fallo de transporte. Un revert conocido se traduce a un chequeo; uno desconocido es `ERROR`.

| Error | En `verify` | Código |
| --- | --- | --- |
| `ProjectNotFound` | El TXT apunta a un proyecto inexistente | `FAIL (PROJECT_NOT_FOUND)` |
| `NoRelease` | No hay release no revocado | `FAIL (NO_RELEASE)` |
| `NoPendingAdmin` | Solo en escritura; no aplica a `verify` | — |
| `IndexOutOfRange` | Bug o índice inválido | `ERROR (INDEX_OUT_OF_RANGE)` |
| Selector desconocido | ABI distinto o contrato equivocado | `ERROR (UNKNOWN_CONTRACT_ERROR)` |
| `HttpRequestError`, timeout | RPC caído | `ERROR (RPC_UNAVAILABLE)` |
| `ContractFunctionExecutionError` sin revert decodificable | RPC o contrato inconsistente | `ERROR (RPC_UNAVAILABLE)` |

Los errores personalizados están definidos en `contract-states.md` §6. La decodificación usa el ABI exportado, no selectores escritos a mano.

## 9. Pruebas

- **Unitario:** tras `proposeAdmin`/`acceptAdmin`, `getProject` devuelve el nuevo `admin` y `releaseCount` no cambia.
- **Unitario:** `getProject` con `latest = 0` no revierte; `getLatest` sí revierte `NoRelease`.
- **Evento:** `ProjectRegistered` emite el `admin` original; una rotación posterior no lo reescribe.
- **Integración:** `verify` resuelve un proyecto real sin una sola llamada a `eth_getLogs`.
- **Integración:** con `adminOriginal` en la configuración, un `projectId` cruzado da `FAIL (PROJECT_ID)`; sin `adminOriginal`, el mismo caso pasa el paso de derivación y solo lo detecta `adminPinned` o el TXT fijado.
- **Integración:** `--deep` recupera `adminOriginal` del evento y detecta el cruce; si el rango no se puede leer, da `ERROR (DEEP_UNAVAILABLE)`.
- **ABI:** la codificación de `ProjectView` y `Release` con viem coincide byte a byte con Foundry (`cast abi-encode`).
- **Cursor:** un reorg simulado de la ventana de 64 bloques no duplica ni pierde eventos.
- **Dos RPC:** un RPC con un bloque distinto produce `RPC_DISAGREEMENT`, no un `FAIL` del sitio.

## 10. Decisiones abiertas

- **Chequeo de derivación opcional:** por defecto no se ejecuta. Se activa con `adminOriginal` en la configuración (sin coste de logs) o con `--deep` (una lectura de eventos). Si en el futuro la plataforma web necesita el chequeo sin configuración, se reevalúa el cuarto slot o un indexador.
- **`STALE_RELEASE` acotado:** solo contra `latest - 1`. La detección de releases revocados o de versiones más antiguas queda para v2.
- **`projectExists`:** no se añade; `getProject` que revierte es suficiente.
- **`domain` en storage:** no se guarda. El dominio vive en el TXT, en el manifiesto y en el evento.
- **`index` indexed:** sí, para filtrar por release en `watch` y en Basescan.
- **Confirmaciones de `watch`:** 64 bloques por defecto; se ajusta con el spike S3 si Base cambia el tiempo de bloque.
