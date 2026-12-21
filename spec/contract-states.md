# Especificación del contrato: estados y transiciones

Destino en el repo: `spec/contract-states.md` · Versión 0.1 (borrador para revisar antes de la semana 1)

Este documento fija el comportamiento exacto de `WebIntegrityRegistry`. Los tests unitarios, el fuzz y los invariantes se escriben contra él. Si el código y este documento discrepan, se corrige uno de los dos en el mismo commit.

## 1. Convenciones

- `id` es el `projectId` (`bytes32`).
- Los `index` de la API externa son **0-based**. Los punteros guardados en storage (`latest`, `latestConfirmed`) son **índice + 1**, y `0` significa "ninguno".
- "Admin vigente" es `Project.admin`. "Admin original" es el que firmó `registerProject`; solo viaja en el evento `ProjectRegistered` y no se guarda en storage.
- Derivación exacta del id, idéntica en Solidity y en JavaScript:
  - Solidity: `keccak256(abi.encode(domain, msg.sender))` con `domain` como `string`.
  - viem: `keccak256(encodeAbiParameters([{type:'string'},{type:'address'}], [domain, adminOriginal]))`, con el `adminOriginal` obtenido del evento `ProjectRegistered` o de la configuración (no de storage).
  - Se usa `abi.encode` y no `abi.encodePacked`, para evitar colisiones por concatenación ambigua.
- El contrato **no puede normalizar IDNA**. Sí aplica una validación barata del dominio (ver `registerProject`). La normalización completa es responsabilidad de `core`.

## 2. Estados de un release

Un release tiene dos banderas, `confirmed` y `revoked`, y de ellas se derivan tres estados:

| Estado | `confirmed` | `revoked` | Significado |
| --- | --- | --- | --- |
| `SIN_CONFIRMAR` | false | false | Anclado por el deployer con `requireConfirmation` activo |
| `ACTIVO` | true | false | Anclado por el admin, o confirmado, o anclado sin exigir confirmación |
| `REVOCADO` | cualquiera | true | Terminal: nunca vuelve a otro estado |

```text
anchor (admin)                         ─────────────► ACTIVO ──revoke──► REVOCADO
anchor (deployer, requireConfirmation) ─► SIN_CONFIRMAR ──confirm──► ACTIVO
anchor (deployer, sin requireConfirmation) ───────────► ACTIVO
SIN_CONFIRMAR ──revoke──► REVOCADO
```

## 3. Quién ancla y con qué estado inicial

| Llamante | `requireConfirmation` | Estado inicial |
| --- | --- | --- |
| admin | cualquiera | `ACTIVO` |
| deployer | false | `ACTIVO` |
| deployer | true | `SIN_CONFIRMAR` |
| cualquier otro | cualquiera | revierte `NotAuthorized` |

## 4. Punteros `latest` y `latestConfirmed`

Definiciones:

- `latest`: índice + 1 del release **no revocado** más reciente, esté o no confirmado.
- `latestConfirmed`: índice + 1 del release **confirmado y no revocado** más reciente.

Decisión clave: un release `SIN_CONFIRMAR` **sí** cuenta para `latest`. Consecuencias:

- `verify` normal compara contra `latest`. Si ese release está sin confirmar, el resultado es `PENDING` (o `FAIL` si el sitio no lo sirve).
- `verify --strict` y el Service Worker en modo strict usan `latestConfirmed` y nunca ven un release sin confirmar.
- Si un CI comprometido ancla un manifiesto malicioso, `latest` apunta a él y el sitio legítimo deja de coincidir: `watch` alerta. Es un falso positivo con efecto útil, porque avisa del anclaje inesperado.

Reglas de actualización:

- `anchorRelease`: el nuevo release es el más reciente, así que `latest = index + 1`. Si queda confirmado, también `latestConfirmed = index + 1`.
- `confirmRelease(index)`: si `index + 1 > latestConfirmed`, entonces `latestConfirmed = index + 1`. Confirmar un release antiguo no baja el puntero.
- Revocación: solo se recalcula un puntero si apuntaba al release revocado.
  - `latest`: retrocede hasta el siguiente release no revocado, o `0` si no queda ninguno.
  - `latestConfirmed`: retrocede hasta el siguiente release confirmado y no revocado, o `0`.

Costo de gas: el retroceso de `latest` es O(1) por paso al revocar de más nuevo a más antiguo. El de `latestConfirmed` también salta los release sin confirmar, así que su peor caso es lineal en la racha de releases sin confirmar. Por eso existe `revokeRange`, que recalcula los punteros **una sola vez** al final.

## 5. Funciones

Todas las funciones, salvo `registerProject` y las vistas, revierten `ProjectNotFound` si el proyecto no existe.

| Función | Llamante | Precondiciones | Efectos | Evento |
| --- | --- | --- | --- | --- |
| `registerProject(domain, deployer, requireConfirmation)` | cualquiera | dominio no vacío, ≤ 253 bytes, sin bytes `A-Z` ni punto final; el id no existe. No exige TLD: acepta una sola etiqueta (p. ej. `localhost`), coherente con `manifest-v2.md` §2 | Crea el proyecto con `admin = msg.sender` | `ProjectRegistered` |
| `setDeployer(id, newDeployer)` | admin | ninguna (`address(0)` desactiva al deployer) | Reemplaza el deployer | `DeployerChanged` |
| `setRequireConfirmation(id, bool)` | admin | ninguna | Cambia el modo; **no** altera releases ya anclados | `ConfirmationModeChanged` |
| `proposeAdmin(id, newAdmin)` | admin | ninguna (`address(0)` cancela la propuesta) | Fija `pendingAdmin`; una propuesta nueva reemplaza a la anterior | `AdminProposed` |
| `acceptAdmin(id)` | `pendingAdmin` | `pendingAdmin != 0` | `admin = pendingAdmin`, `pendingAdmin = 0` | `AdminAccepted` |
| `anchorRelease(id, manifestHash, version)` | admin o deployer | `manifestHash != 0`; `version` ≤ 64 bytes | Agrega release; actualiza punteros según §3 y §4 | `ReleaseAnchored` |
| `confirmRelease(id, index)` | admin | `index < releaseCount`; release no revocado y no confirmado | `confirmed = true`; actualiza `latestConfirmed` | `ReleaseConfirmed` |
| `revokeRelease(id, index)` | admin | `index < releaseCount`; release no revocado | `revoked = true`; retrocede punteros si hace falta | `ReleaseRevoked` |
| `revokeRange(id, from, to)` | admin | `from <= to < releaseCount`; límite operativo de 100 por llamada (§10.1) | Revoca todo el rango inclusivo, **omitiendo** los ya revocados; recalcula punteros una vez | un `ReleaseRevoked` por release revocado |
| `getProject(id)` | vista | | Devuelve `admin`, `deployer`, `pendingAdmin`, `requireConfirmation`, `releaseCount`, `latest` y `latestConfirmed` | |
| `getRelease(id, index)` | vista | `index < releaseCount` | Devuelve el release; revierte `IndexOutOfRange` | |
| `getLatest(id)` | vista | | Devuelve índice y release, o revierte `NoRelease` si `latest == 0` | |
| `getLatestConfirmed(id)` | vista | | Igual, con `latestConfirmed` | |

Notas de diseño:

- `revokeRelease` sobre un release ya revocado revierte (`AlreadyRevoked`). `revokeRange` es idempotente y no revierte por eso.
- El deployer jamás modifica `admin`, `pendingAdmin`, `deployer` ni `requireConfirmation`.
- Anclar el mismo `manifestHash` dos veces está permitido y crea un release nuevo (ver §7, rollback).
- `ConfirmationModeChanged` es un evento nuevo respecto del plan original: sin él, `watch` no podría ver que alguien apagó el modo de confirmación.

## 6. Errores personalizados

`NotAuthorized`, `ProjectNotFound`, `ProjectExists`, `InvalidDomain`, `InvalidVersion`, `ZeroHash`, `IndexOutOfRange`, `AlreadyRevoked`, `AlreadyConfirmed`, `ReleaseRevokedError`, `NoPendingAdmin`, `NoRelease`.

Cada error tiene al menos un test que lo provoca.

## 7. Casos borde y decisiones

| Caso | Decisión |
| --- | --- |
| Confirmar un release ya revocado | Revierte `ReleaseRevokedError` |
| Confirmar un release ya confirmado | Revierte `AlreadyConfirmed` |
| Revocar un release del medio | Los punteros no cambian si no apuntaban a él |
| Revocar todos los releases | `latest = 0` y `latestConfirmed = 0`; las vistas revierten `NoRelease`; `verify` da `FAIL` |
| Rollback legítimo a una versión antigua | Se **reancla** el manifiesto antiguo: crea un release nuevo y pasa a ser `latest`. No se "des-revoca" nada |
| Anclar el mismo hash dos veces | Permitido; `version` y `timestamp` distinguen los releases |
| Apagar `requireConfirmation` con releases sin confirmar | Siguen sin confirmar hasta que el admin los confirme o revoque |
| `setDeployer(address(0))` | Desactiva al deployer; solo el admin puede anclar |
| `acceptAdmin` tras una propuesta cancelada | Revierte `NoPendingAdmin` |
| Dominio con mayúsculas o punto final | Revierte `InvalidDomain` (validación barata on-chain) |
| Dominio no normalizado de otra forma (por ejemplo unicode sin punycode) | Lo acepta el contrato, pero genera otro `projectId`; los verificadores lo rechazan. Documentado en el README |

## 8. Invariantes y su cobertura

| Invariante | Cómo se prueba |
| --- | --- |
| `latest` y `latestConfirmed` nunca apuntan a un release revocado | Invariante de Foundry con handler que ancla, confirma y revoca al azar |
| `latestConfirmed` siempre apunta a un release confirmado | Ídem |
| `latestConfirmed <= latest` | Ídem |
| `releaseCount` solo crece | Ídem |
| El deployer nunca cambia `admin` ni `pendingAdmin` | Fuzz con el deployer como llamante |
| `revokeRange` equivale a revocar uno a uno | Fuzz diferencial: mismo estado final que la secuencia individual |
| Rotar el admin no cambia el `projectId` | Unitario |
| Layout de storage: 3 slots por proyecto y 2 por release | Test en CI con `forge inspect storage-layout` |

## 9. Layout de storage

```text
Project  slot 0: admin (20) + releaseCount (4) + latest (4) + latestConfirmed (4) = 32 bytes
         slot 1: deployer (20) + requireConfirmation (1)
         slot 2: pendingAdmin (20)
Release  slot 0: manifestHash (32)
         slot 1: timestamp (8) + revoked (1) + confirmed (1)
```

`adminOriginal` no se guarda: se emite en `ProjectRegistered` y, si se quiere el chequeo de derivación, se fija en `integrity.config.json`. El detalle está en `read-api.md` §2 y en el ADR 0007, que rechaza el cuarto slot.

`releaseCount` como `uint32` admite unos 4.29 mil millones de releases, de sobra.

## 10. Decisiones cerradas

### 10.1 Límite de `revokeRange`

**No hay tope on-chain.** El límite es operativo: **100 releases por llamada**, y lo respeta el admin o el script que invoca la función. El contrato acepta cualquier rango válido (`from <= to < releaseCount`).

Medido en Base Sepolia el 2026-12-19, con 161 releases sembrados y cada rango terminando bajo el puntero vigente (peor caso, con recálculo de `latest` y `latestConfirmed`):

| N | Gas | Gas / release |
| --- | --- | --- |
| 1 (`revokeRelease`) | 40,943 | 40,943 |
| 10 | 106,382 | 10,638 |
| 50 | 394,022 | 7,880 |
| 100 | 750,210 | 7,502 |

Ajuste: `gas ≈ 35,000 + 7,150 × N`. No hay comportamiento cuadrático: el escaneo de punteros recorre slots que el mismo bucle ya escribió, así que son *warm* (~100 gas) y no *cold* (~2,100).

Fundamento de la decisión:

- El costo es lineal y predecible, así que no hay sorpresa de gas dentro del rango razonable.
- Revocar más de 100 releases de una vez no corresponde a ningún flujo real: una respuesta a incidente revoca el último release o un puñado, y una limpieza se trocea.
- Un rango desmesurado no corrompe estado ni pierde fondos: revierte por gas y se repite en lotes. Con 100.000 releases harían falta ~715M gas, muy por encima de un bloque.
- El único que llama es el admin, que además es quien elige el rango.

Se descartó agregar `MAX_RANGE` con `RangeTooLarge` al contrato: obliga a redesplegar, reverificar y volver a registrar los proyectos, y la guarda protege contra un error que el propio admin controla. Si en el futuro se despliega en mainnet con un bytecode distinto, esta decisión se revisa antes, asumiendo que el artefacto de mainnet diferiría del de testnet.

### 10.2 Otras decisiones cerradas

`version` vacía permitida (es informativa y está cubierta por tests); `ProjectRegistered` emite también `deployer` y `requireConfirmation` (`read-api.md` §6); `adminOriginal` queda solo en el evento y no en storage (`read-api.md` §2).
