# ADR 0007: `adminOriginal` en storage (rechazada)

Destino en el repo: `docs/adr/adr-0007-read-api-storage.md` · Estado: **rechazada** (revisada al cerrar la semana 1)

## Contexto

`verify` recibe un dominio y obtiene el `projectId` del TXT `_webintegrity`. El diseño original define `projectId = keccak256(abi.encode(domain, adminOriginal))`, donde `adminOriginal` es quien firmó `registerProject`. Ese dato no se guarda en storage: solo viaja en el evento `ProjectRegistered`.

En una primera versión de este ADR se propuso guardar `adminOriginal` como cuarto slot para que `verify` pudiera recalcular el id sin escanear logs. La propuesta se aceptó y luego se revisó. Este documento registra la decisión final y por qué la propuesta anterior se rechaza.

## Propuesta rechazada

1. Guardar `adminOriginal` en `Project` como cuarto slot.
2. Añadir `getProject`, `getRelease` y `getReleases`.
3. Validar en cada `verify` que `keccak256(abi.encode(domain, adminOriginal)) == project`.
4. Detectar `SERVING_REVOKED` leyendo todos los releases con `getReleases`.

## Por qué se rechaza

**El chequeo de derivación no es una defensa.** Si un atacante controla el DNS, publica un TXT con **su** `projectId`, registrado on-chain con **su** `adminOriginal`. El verificador lee ese `adminOriginal` del contrato y el hash coincide: el chequeo pasa. Lo único que detecta es un TXT que apunta a un proyecto registrado para **otro** dominio, es decir, un error de configuración o un cruce de proyectos, no un ataque. Es una comprobación de consistencia, no de seguridad.

La mitigación real contra un DNS comprometido ya existía: `watch` fija `projectId` y `adminPinned` en su configuración y alerta cuando el TXT cambia. El cuarto slot no añade nada a eso.

**El coste no es el gas.** 20 000 gas por `registerProject` es despreciable. El coste real es cambiar el layout de 3 a 4 slots, romper la propiedad "3 slots por proyecto" que el plan usa como argumento de simplicidad, ampliar el ABI y mantener una vista más para un chequeo que no cambia el modelo de amenazas.

**`getReleases` y `SERVING_REVOKED` son diagnóstico, no seguridad.** Si el sitio sirve un manifiesto que no coincide con el release vigente, el resultado ya es `PENDING`, `STALE_RELEASE` o `HASH_MISMATCH`. Distinguir "es un release revocado" de "es otro hash" es útil para el reporte, pero no justifica una vista paginada ni un escaneo acotado en v1. La comparación contra el release inmediatamente anterior con `getRelease` cubre el caso más común: un rollback a la versión previa.

## Decisión

1. **Mantener 3 slots por proyecto y 2 por release.** `adminOriginal` no se guarda.
2. **Añadir `getProject` sin `adminOriginal` y `getRelease`.** Sin estas vistas, `verify` no puede leer `admin`, `deployer`, `requireConfirmation`, `releaseCount` ni un release por índice. Eso sí es necesario.
3. **El chequeo de derivación es opcional.** Se ejecuta solo si `adminOriginal` está fijado en `integrity.config.json` o si se pasa `--deep`. En ese caso el valor viene de la configuración o del evento `ProjectRegistered`, no de storage; el evento sigue siendo la fuente de auditoría.
4. **`watch` fija `projectId` y `adminPinned`.** Es la defensa real contra un TXT manipulado.
5. **No se añade `getReleases` ni el escaneo `SERVING_REVOKED` en v1.** Se reporta `STALE_RELEASE` si el hash coincide con el release inmediatamente anterior, y `HASH_MISMATCH` en el resto de los casos.

El detalle está en `spec/read-api.md`; el layout sigue en 3 slots por proyecto y 2 por release en `spec/contract-states.md` §9.

## Consecuencias

- `verify` resuelve un proyecto con una llamada `getProject` y, si hace falta, `getRelease`; la derivación del id es opcional y no requiere `eth_getLogs`.
- El chequeo `PROJECT_ID` no aparece en el camino por defecto. Cuando se activa, usa `adminOriginal` de la configuración o del evento `ProjectRegistered`.
- `ProjectRegistered` conserva `admin` (el original en el momento del registro) y el `projectId` sigue siendo estable al rotar el admin.
- El test de layout de CI se mantiene en "3 + 2 slots".
- No hay `InvalidRange` en el contrato; `getRelease` solo revierte `IndexOutOfRange`.
- `ADMIN_ROTATED` se detecta solo si `adminOriginal` se resuelve (configuración o `--deep`); si no, no hay con qué comparar. Es una limitación aceptada.

## Alternativas

- **No hacer el chequeo de derivación (elegida).** El TXT da el `projectId`; `watch` lo fija y detecta cambios. No se necesita `adminOriginal` ni storage extra. Es la opción con menos superficie y cubre el modelo de amenazas real.
- **Hacer el chequeo con `adminOriginal` de la configuración (elegida como modo opcional).** No requiere storage y sigue detectando un cruce de proyectos. Es útil para el escáner web cuando el operador conoce el admin original.
- **Guardar `adminOriginal` en storage (rechazada).** Evita configurar el valor, pero no aporta seguridad y cambia el layout.
- **Escanear `ProjectRegistered` desde el bloque de despliegue.** Viable en un indexador propio, no en el escáner web ni en un RPC público con límites. Depende de logs para un dato inmutable.
- **Publicar `adminOriginal` en el TXT.** No aporta seguridad: quien controla el DNS publica el par que quiera. Además agranda el registro.
- **`projectId = keccak256(domain)` sin admin.** Permite domain squatting y obliga a confiar en el primero que registra.
- **Indexador off-chain con autoridad de verificación.** Reintroduce un tercero de confianza y un servidor que mantener.
- **Mapping `manifestHash → índice`.** Más storage y más superficie; se deja para v2 si el diagnóstico de releases antiguos resulta necesario.
