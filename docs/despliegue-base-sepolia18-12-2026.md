# Despliegue en Base Sepolia

Registro de lo ejecutado desde el deploy de `WebIntegrityRegistry` en Base Sepolia hasta la lectura del primer release anclado.

| Dato | Valor |
| --- | --- |
| Red | Base Sepolia (`chainId = 84532`) |
| Contrato | `0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7` |
| Deployer / admin | `0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2` |
| Compilador | solc `0.8.28`, optimizer `200` runs, `evm_version = cancun` |
| Verificación | Sourcify `exact_match` |
| Fecha | 2026-12-18 (UTC) |
| Estado | Desplegado, registrado y con un release anclado |

## 1. Decisiones de red

- **Base en lugar de Arbitrum.** El plan, los specs y la web ya fijaban Base; el contrato es Solidity puro y no depende de la red, así que migrar después es un cambio de configuración y documentación, no de contrato. Base Sepolia además tiene faucet accesible y bloques de ~2 s, suficiente para `watch`.
- **Base Sepolia para el despliegue de prueba.** Chain ID `84532`.
- **Basescan se omite.** Etherscan V2 exige plan pagado para Base y Base Sepolia; con la key free tier la verificación responde `Paid tier only`. Se aceptó Sourcify como verificación pública.
- **Deployer de prueba separado del admin de producción.** La llave vive solo en `contracts/.env`, nunca en el repo.

## 2. Preparación

### 2.1 Configuración de Foundry

`contracts/foundry.toml` resuelve los RPC y el explorador desde variables de entorno, para no versionar secretos:

```toml
[rpc_endpoints]
base_sepolia = "${BASE_SEPOLIA_RPC_URL}"
base = "${BASE_MAINNET_RPC_URL}"

[etherscan]
base_sepolia = { key = "${BASESCAN_API_KEY}", chain = 84532 }
base = { key = "${BASESCAN_API_KEY}", chain = 8453 }
```

### 2.2 Variables de entorno

`contracts/.env.example` queda versionado como plantilla; `contracts/.env` está en `.gitignore`.

```dotenv
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
BASE_MAINNET_RPC_URL=https://mainnet.base.org
REBIS_DEPLOYER_PRIVATE_KEY=
BASESCAN_API_KEY=
```

Verificación de que el alias y la llave resuelven:

```powershell
cd contracts
cast chain-id --rpc-url base_sepolia   # 84532
```

Foundry solo carga `contracts/.env` si el directorio de trabajo es `contracts/`. Ejecutar `forge` desde la raíz deja los alias `base`/`base_sepolia` sin resolver.

### 2.3 Script de deploy

`contracts/script/Deploy.s.sol` toma la llave desde el entorno y solo despliega el registro; el alta de proyectos es una acción de admin separada.

```solidity
function run() external returns (WebIntegrityRegistry registry) {
    uint256 deployerKey = vm.envUint("REBIS_DEPLOYER_PRIVATE_KEY");
    vm.startBroadcast(deployerKey);
    registry = new WebIntegrityRegistry();
    vm.stopBroadcast();

    console2.log("WebIntegrityRegistry deployed at", address(registry));
}
```

Así el comando de deploy no lleva `--private-key` y la llave no queda en el historial de PowerShell.

### 2.4 ABI exportado

El ABI se copió a `packages/core/abi/WebIntegrityRegistry.json` (33 entradas) para que `@rebis/core` y el CLI no dependan del directorio `out/` de Foundry.

## 3. Deploy

```powershell
forge script script/Deploy.s.sol:Deploy --rpc-url base_sepolia --broadcast
```

Resultado:

```text
Chain 84532
Estimated max fee per gas: 0.010000001 gwei
Estimated total gas used for script: 1,731,585
Estimated amount required: 0.000017315851731585 ETH

ONCHAIN EXECUTION COMPLETE & SUCCESSFUL.
WebIntegrityRegistry  0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7
```

| Campo | Valor |
| --- | --- |
| Tx hash | `0x365088366296af654a94d83e58bd30fd4a2c56e3ccde227bcb6a5bc5be9afbed` |
| Bloque | `73164912` |
| Timestamp | `1797554851` (`2026-12-18 00:47:31 UTC`, `2026-12-17 21:47:31 -03`) |
| Gas usado | `1,331,989` |
| Precio efectivo | `0.005000001 gwei` |
| Costo | `0.000006659946331989 ETH` |

Comprobaciones posteriores:

```text
codesize = 5913 bytes
nonce del deployer = 1
```

El contrato tiene código en esa dirección. El nonce del deployer pasó de `0` a `1`.

> Nota: antes del broadcast se había ejecutado el mismo script sin `--rpc-url`, lo que corre en una EVM local. Como el deployer tenía nonce `0`, la dirección simulada coincidió con la real. El mensaje `If you wish to simulate on-chain transactions pass a RPC URL.` es la señal de que no hubo transacción.

Enlaces:

- Contrato: https://sepolia.basescan.org/address/0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7
- Transacción: https://sepolia.basescan.org/tx/0x365088366296af654a94d83e58bd30fd4a2c56e3ccde227bcb6a5bc5be9afbed
- Blockscout (alternativa): https://base-sepolia.blockscout.com/address/0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7

## 4. Verificación en Sourcify

Basescan quedó descartado por el tier de Etherscan V2. La verificación se hizo contra Sourcify:

```powershell
forge verify-contract `
  0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7 `
  src/WebIntegrityRegistry.sol:WebIntegrityRegistry `
  --verifier sourcify `
  --chain base-sepolia `
  --watch
```

| Campo | Valor |
| --- | --- |
| Job ID | `3ed2717e-42b1-4450-990e-a3eedf85ff41` |
| Resultado | `exact_match` |

`exact_match` significa que Sourcify recompiló el contrato con el código y la configuración del repo y el bytecode coincide exactamente, metadata incluida.

- Job: https://sourcify.dev/server/verify-ui/jobs/3ed2717e-42b1-4450-990e-a3eedf85ff41
- Repositorio: https://repo.sourcify.dev/contracts/full_match/84532/0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7/

Por qué Basescan no se usó:

| Red | Chain ID | Tier en Etherscan V2 |
| --- | --- | --- |
| Base | 8453 | Solo plan pagado |
| Base Sepolia | 84532 | Solo plan pagado |
| Arbitrum Sepolia | 421614 | Free tier |

La key free tier no habilita esas cadenas. No es un problema de Foundry ni del contrato: es cobertura del plan. El check verde en Basescan queda como pendiente opcional (plan Lite) y no bloquea el resto.

## 5. Registro del proyecto `randoribjj.cl`

Se usó el dominio real del demo, con admin y deployer en la misma dirección y `requireConfirmation = true`.

```powershell
$line = Get-Content .env | Where-Object { $_ -match '^REBIS_DEPLOYER_PRIVATE_KEY=' }
$pk = ($line -split '=',2)[1].Trim()

cast send 0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7 `
  "registerProject(string,address,bool)" `
  "randoribjj.cl" `
  0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2 `
  true `
  --rpc-url base_sepolia `
  --private-key $pk
```

| Campo | Valor |
| --- | --- |
| Tx hash | `0xbc4c768befeb13990e9fb5218e8912aa54c64d7620b4d0fc9831dff58035cba6` |
| Bloque | `73581232` |
| Timestamp | `1797638115` (`2026-12-18 23:55:15 UTC`, `20:55:15 -03`) |
| Gas usado | `76,311` |
| Precio efectivo | `0.006 gwei` |
| Costo | `0.000000457866 ETH` |

El `projectId` se deriva del dominio y del admin original:

```solidity
projectId = keccak256(abi.encode(domain, msg.sender))
```

```powershell
cast keccak (cast abi-encode "f(string,address)" "randoribjj.cl" 0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2)
```

```text
0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e
```

Coincide con el segundo topic del evento `ProjectRegistered`.

### Estado tras el registro

```powershell
cast call 0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7 `
  "getProject(bytes32)" `
  0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e `
  --rpc-url base_sepolia
```

`getProject` devuelve, en orden: `admin`, `deployer`, `pendingAdmin`, `requireConfirmation`, `releaseCount`, `latest`, `latestConfirmed`.

```text
admin:               0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2
deployer:            0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2
pendingAdmin:        0x0000000000000000000000000000000000000000
requireConfirmation: true
releaseCount:        0
latest:              0
latestConfirmed:     0
```

`getLatest` revertía con `NoRelease`, lo esperado cuando `latest == 0`.

> El contrato solo valida el formato del dominio: no vacío, hasta 253 caracteres, sin punto final y sin mayúsculas. No consulta DNS ni prueba propiedad. La prueba de propiedad es el TXT `_webintegrity.<dominio>`.

> `requireConfirmation` queda guardado pero no cambia el comportamiento cuando `admin == deployer`: en `anchorRelease` la condición es `confirmed = isAdmin || !project.requireConfirmation`, y el admin siempre crea releases confirmados. Para ejercitar el flujo de confirmación hace falta una segunda cuenta como deployer.

## 6. Primer release: `v1`

El hash es de prueba, no de un manifiesto real:

```powershell
$hash = cast keccak "randoribjj.cl/release-1"
# 0x6000a1b7923bba07a00d8575a17cb4d1bd6eda227cc170d5ee56ce2e340775fe
```

```powershell
cast send 0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7 `
  "anchorRelease(bytes32,bytes32,string)" `
  0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e `
  0x6000a1b7923bba07a00d8575a17cb4d1bd6eda227cc170d5ee56ce2e340775fe `
  "v1" `
  --rpc-url base_sepolia `
  --private-key $pk
```

| Campo | Valor |
| --- | --- |
| Tx hash | `0x73ca0d64b4d1bb34321ae8f8b3b4a3c64929129798c6cfc6657697495bfd0e98` |
| Bloque | `73582494` |
| Timestamp | `1797638367` (`2026-12-18 23:59:27 UTC`, `20:59:27 -03`) |
| Gas usado | `101,694` |
| Precio efectivo | `0.006 gwei` |
| Costo | `0.000000610164 ETH` |

Evento `ReleaseAnchored`:

```text
projectId:    0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e
index:        0
manifestHash: 0x6000a1b7923bba07a00d8575a17cb4d1bd6eda227cc170d5ee56ce2e340775fe
version:      v1
```

## 7. Último comando ejecutado

```powershell
cast call 0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7 `
  "getLatest(bytes32)" `
  0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e `
  --rpc-url base_sepolia
```

Salida cruda:

```text
0x
0000000000000000000000000000000000000000000000000000000000000000
6000a1b7923bba07a00d8575a17cb4d1bd6eda227cc170d5ee56ce2e340775fe
000000000000000000000000000000000000000000000000000000006b25c8df
0000000000000000000000000000000000000000000000000000000000000000
0000000000000000000000000000000000000000000000000000000000000001
```

Decodificado:

```text
index:         0
manifestHash:  0x6000a1b7923bba07a00d8575a17cb4d1bd6eda227cc170d5ee56ce2e340775fe
timestamp:     0x6b25c8df  (1797638367, 2026-12-18 23:59:27 UTC)
revoked:       false
confirmed:     true
```

### Estado on-chain tras el anclaje

```text
releaseCount:    1
latest:          1
latestConfirmed: 1
nonce deployer:  3   (deploy, registerProject, anchorRelease)
balance registry: 0 ETH
```

## 8. Costo acumulado

Flujo del demo:

| Operación | Gas | Costo (ETH) |
| --- | --- | --- |
| Deploy del contrato | 1,331,989 | 0.000006659946331989 |
| `registerProject` (`randoribjj.cl`) | 76,311 | 0.000000457866 |
| `anchorRelease` (`v1`) | 101,694 | 0.000000610164 |

Experimento de gas (§9):

| Operación | Gas | Costo (ETH) |
| --- | --- | --- |
| `registerProject` (`gas.randoribjj.cl`) | 77,011 | 0.000000462066 |
| 161 × `anchorRelease` | 13,642,350 | 0.000081854100 |
| 4 × revocaciones | 1,291,557 | 0.000007749342 |

Sub-flujo de confirmación (§9.5):

| Operación | Gas | Costo (ETH) |
| --- | --- | --- |
| `registerProject` (`confirm.randoribjj.cl`) | 77,755 | 0.000000466530 |
| `anchorRelease` (por el deployer) | 101,499 | 0.000000608994 |
| `confirmRelease(0)` | 37,237 | 0.000000223422 |

**Total: ≈ 0.0000991 ETH.** Todo el flujo de prueba, incluida la siembra de 161 releases y el sub-flujo de confirmación, costó menos de una décima de milésima de ETH.

## 9. Spike S4 (gas)

### 9.1 Proyecto de medición

Las pruebas destructivas van en un proyecto aparte para no revocar el release del demo.

| Campo | Valor |
| --- | --- |
| Dominio | `gas.randoribjj.cl` |
| `projectId` | `0xbcb6bfb40d3fb790d9918e3dceaca542cb365df07cd2f359689344975b3967e6` |
| Tx de registro | `0xc0d9b9cbeb0c0197c2c07df42745b6c157c2f1f020b4a1604230bff9016acb2a` |
| Bloque | `73592807` |
| Gas de `registerProject` | `77,011` |
| `requireConfirmation` | `false` |

Los `77,011` gas frente a los `76,311` de `randoribjj.cl` son los cuatro caracteres extra del subdominio, que van en calldata y en el evento.

La siembra se hizo con `contracts/script/SeedGas.s.sol`, que lee `releaseCount` y ancla hasta el objetivo, así que se puede reanudar sin duplicar índices:

```powershell
forge script script/SeedGas.s.sol:SeedGas --rpc-url base_sepolia --broadcast --slow
```

| Dato | Valor |
| --- | --- |
| Releases sembrados | 161 |
| Transacciones | 161 |
| Gas total | `13,642,350` |
| Costo | ≈ `0.0000819 ETH` |

### 9.2 Resultados

Cada rango termina justo bajo el puntero vigente, así que todos pagan el recálculo de `latest` y `latestConfirmed`. Es el peor caso, no el camino barato.

| Operación | N | Gas | Gas por release |
| --- | --- | --- | --- |
| `registerProject` | — | 76,311 | — |
| `anchorRelease` (índice 0) | 1 | 101,730 | — |
| `anchorRelease` (append) | 1 | ~84,620 | — |
| `revokeRelease` (el más nuevo) | 1 | 40,943 | 40,943 |
| `revokeRange(150,159)` | 10 | 106,382 | 10,638 |
| `revokeRange(100,149)` | 50 | 394,022 | 7,880 |
| `revokeRange(0,99)` | 100 | 750,210 | 7,502 |
| `confirmRelease` (sub-flujo §9.5) | 1 | 37,237 | — |

Transacciones:

| Llamada | Tx | Bloque |
| --- | --- | --- |
| `revokeRelease(160)` | `0x8923ed5029b4b3570ed00a8c3480794724d633f155108bedc1f3b97c0c33fe0b` | `73597342` |
| `revokeRange(150,159)` | `0x706d3482af1e2df1a3f9bdc6f179d038d9df710d52740580d9a886bd568b4fc1` | `73597348` |
| `revokeRange(100,149)` | `0xe629feb40ea07eeb6deecc7f5909b138815acde1dda0f4487d61f0a852c4b48d` | `73597355` |
| `revokeRange(0,99)` | `0x3a836dec5a7212887db385abb61ffb2e2a39480c6dc0e346d5a5f2587881a074` | `73597361` |

### 9.3 Lectura

Ajuste lineal: `gas ≈ 35,000 + 7,150 × N`.

| N | Medido | Modelo | Error |
| --- | --- | --- | --- |
| 10 | 106,382 | 106,500 | −0.1% |
| 50 | 394,022 | 392,500 | +0.4% |
| 100 | 750,210 | 750,000 | +0.03% |

No hay comportamiento cuadrático. El recálculo de punteros escanea hacia atrás, pero los slots que recorre ya fueron escritos por el mismo bucle, así que son **warm** (~100 gas) y no cold (~2,100). Ese era el riesgo del diseño y no se materializó.

Comparación con revocar de a uno:

```text
100 × revokeRelease  = 4,094,300 gas
revokeRange(0,99)    =   750,210 gas
```

El lote es **5.5× más barato** que 100 transacciones individuales.

### 9.4 Corrección de `anchorRelease`

El `101,694` medido en el primer anclaje no es el costo de régimen. Del broadcast de la siembra:

```text
índice 0:      101,730 gas   (punteros 0 → 1, SSTORE de cero a distinto de cero)
índice 1..160: ~84,620 gas   (SSTORE de distinto de cero a distinto de cero)
```

El anclaje normal es ~**84.6k**, un 17% menos que el primer release del proyecto.

### 9.5 Sub-flujo de confirmación (`requireConfirmation = true`)

Ejercita el camino donde el **deployer** ancla y el **admin** confirma (ADR 0004). Hasta este punto nunca se había ejecutado, porque en `randoribjj.cl` y en `gas.randoribjj.cl` el admin y el deployer eran la misma cuenta y `requireConfirmation = true` era un no-op.

Cuentas:

| Rol | Dirección |
| --- | --- |
| Admin | `0x97dD653fFBdEA4e48A14d16B78eB26555f620BB2` |
| Deployer | `0xED2711863e2eAbAB270739Ee54bc83E85aD8Fe7A` (fondeada con `0.001 ETH` por el admin) |

Proyecto:

| Campo | Valor |
| --- | --- |
| Dominio | `confirm.randoribjj.cl` |
| `projectId` | `0x53e9883a016f30658e8c32060bee4143f8b998072cd797c4fdd97c620eaaf4b1` |
| `requireConfirmation` | `true` |

Secuencia, con gas y transacciones:

| Paso | Firmante | Gas | Tx | Bloque (UTC) |
| --- | --- | --- | --- | --- |
| `registerProject("confirm.randoribjj.cl", deployer, true)` | admin | 77,755 | `0xaa2ed8abf42b8e6e770daee845f99fc25a7da39bd73e41ce6ac02904abd29d9c` | `74057330` (2026-12-20 02:22:14) |
| `anchorRelease(id, hash, "v1")` | deployer | 101,499 | `0xdc9aaf8e47d60d8fc4496bbbcef8f9d50e6fe8d7bad5ac8103d83406d24a8b3b` | `74059003` (2026-12-20 02:27:49) |
| `confirmRelease(id, 0)` | admin | 37,237 | `0x0e0b866db46265308334a4d2f4325df659a3a2fd2d54ac2586b1ae1ef1de5482` | `74059087` (2026-12-20 02:28:06) |

Estado verificado tras el flujo:

```text
getProject:  admin 0x97dD…BB2, deployer 0xED27…Fe7A, pendingAdmin 0x0, requireConfirmation true, releaseCount 1, latest 1, latestConfirmed 1
getRelease(0): manifestHash 0x9cbf0517…db22, revoked false, confirmed true
getLatest:           índice 0, confirmed true
getLatestConfirmed:  índice 0
```

El estado intermedio (entre `anchorRelease` y `confirmRelease`) no se consultó on-chain; por el contrato, antes de confirmar el release queda con `confirmed = false`, `latest = 1`, `latestConfirmed = 0` y `getLatestConfirmed` revierte `NoRelease`.

Los `101,499` gas del `anchorRelease` por el deployer confirman la corrección de §9.4: es el primer release del proyecto y paga los SSTORE de punteros `0 → 1`, igual que los `101,730` de `gas.randoribjj.cl`.

### 9.6 Estado tras las pruebas

```text
releaseCount:    161
latest:          0
latestConfirmed: 0
getLatest:       revierte NoRelease
```

Los 161 releases quedaron revocados. Para volver a medir hay que registrar otro proyecto o sembrar de nuevo.

El límite máximo de `revokeRange` quedó cerrado en `spec/contract-states.md` §10.1: **sin tope on-chain**; límite operativo de **100 releases por llamada**. El contrato no se toca y todo lo desplegado sigue válido.

## 10. Próximos pasos

1. **Corte vertical.** `@rebis/core` con JCS, SHA-384, normalización de dominio y `projectId`, más `build`/`anchor`/`verify` sobre un asset real de `randoribjj.cl`.

## 11. Comandos de consulta

Todos desde `contracts/`:

```powershell
$registry = "0xcEBc836226d5DDa5706F07eE47024402bEa60Fd7"
$id       = "0x275506b0d04af450c4c0d22b71b606acbfbe17da0d14c5e63a6269e1567e235e"

cast call $registry "getProject(bytes32)" $id --rpc-url base_sepolia
cast call $registry "getRelease(bytes32,uint32)" $id 0 --rpc-url base_sepolia
cast call $registry "getLatest(bytes32)" $id --rpc-url base_sepolia
cast call $registry "getLatestConfirmed(bytes32)" $id --rpc-url base_sepolia
```

Decodificar una salida de `getProject` sin ABI:

```powershell
cast abi-decode "getProject(bytes32)((address,address,address,bool,uint32,uint32,uint32))" <salida>
```

## 12. Lecciones operativas

- **`--rpc-url` no es opcional.** Sin él, `forge script` simula en local y la dirección que imprime no existe en la red.
- **Ejecutar Foundry desde `contracts/`.** Los alias de `rpc_endpoints` y el `.env` se resuelven contra el directorio del proyecto.
- **`--private-key` vs `.env`.** Con `vm.envUint` la llave no aparece en el historial del shell.
- **Verificar el contrato no es verificar el proyecto.** Sourcify publica el bytecode; la propiedad del dominio se demuestra con el TXT.
- **`requireConfirmation` con admin == deployer es un no-op.** No sirve para probar el flujo de confirmación. Para ejercitarlo, el `deployer` debe ser una cuenta distinta del admin; registrar el proyecto con esa dirección es parte del flujo.
- **El `projectId` depende de `(domain, admin)`**, no del deployer: cambiar la cuenta deployer no cambia el `projectId`.
- **`getLatest` revierte `NoRelease`** cuando no hay releases; es un revert esperado, no un fallo de red.
- **`broadcast/` y `cache/` están ignorados por git.** El registro del deploy no se versiona; por eso este documento guarda los hashes.

## 13. Cronología

| Hora (UTC) | Acción | Resultado |
| --- | --- | --- |
| 2026-12-18 00:47:31 | Deploy en Base Sepolia | `0xcEBc...0Fd7`, 1,331,989 gas |
| 2026-12-18 ~00:55 | Verificación Sourcify | `exact_match` |
| 2026-12-18 23:55:15 | `registerProject("randoribjj.cl", …)` | `projectId` `0x2755...235e`, 76,311 gas |
| 2026-12-18 23:59:27 | `anchorRelease(…, "v1")` | índice `0`, confirmado, 101,694 gas |
| 2026-12-19 ~00:00 | `getLatest(projectId)` | índice `0`, `revoked=false`, `confirmed=true` |
| 2026-12-19 00:33:50 | `registerProject("gas.randoribjj.cl", …)` | `projectId` `0xbcb6...67e6`, 77,011 gas |
| 2026-12-19 ~00:40 | `SeedGas` | 161 releases, 13,642,350 gas |
| 2026-12-19 00:48:57 | `revokeRelease(160)` | 40,943 gas |
| 2026-12-19 00:48:58 | `revokeRange(150,159)` | N=10, 106,382 gas |
| 2026-12-19 00:48:59 | `revokeRange(100,149)` | N=50, 394,022 gas |
| 2026-12-19 00:49:01 | `revokeRange(0,99)` | N=100, 750,210 gas |
| 2026-12-20 02:22:14 | `registerProject("confirm.randoribjj.cl", deployer, true)` | `projectId` `0x53e9...4b1`, deployer `0xED27…Fe7A`, 77,755 gas |
| 2026-12-20 02:27:49 | `anchorRelease(…, "v1")` por el deployer | índice `0`, 101,499 gas, aún sin confirmar |
| 2026-12-20 02:28:06 | `confirmRelease(id, 0)` por el admin | 37,237 gas, `latestConfirmed = 1` |

## 14. Referencias

- `contracts/src/WebIntegrityRegistry.sol`: contrato desplegado.
- `contracts/script/Deploy.s.sol`: script de deploy.
- `contracts/script/SeedGas.s.sol`: siembra reanudable para el spike S4.
- `contracts/foundry.toml`: RPC, Etherscan, solc y perfiles de test.
- `contracts/.env.example`: plantilla de variables.
- `packages/core/abi/WebIntegrityRegistry.json`: ABI exportado.
- `spec/contract-states.md`: estados, funciones y decisión del límite de `revokeRange` (§10.1).
- `docs/prerrequisitos.md`: spike S4 y corte vertical.
- `docs/TOOLCHAIN.md`: versiones y estructura del repo.
