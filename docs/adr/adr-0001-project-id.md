# ADR 0001: `projectId` derivado con el admin original

Destino en el repo: `docs/adr/adr-0001-project-id.md` · Estado: aceptada

## Contexto

Cada proyecto necesita un identificador estable que el TXT DNS pueda publicar. Si el id dependiera del admin vigente, rotar el admin rompería la verificación. Si dependiera solo del dominio, cualquiera podría registrar el dominio de otro antes que su dueño (domain squatting).

## Decisión

`projectId = keccak256(abi.encode(domain, adminOriginal))`, con `adminOriginal = msg.sender` en `registerProject`. El admin original se emite en `ProjectRegistered` y no se guarda en storage. El TXT publica el `projectId`, no el admin. El verificador usa el `projectId` del TXT; el chequeo de derivación es opcional (`adminOriginal` en la configuración o `--deep`) y no es una defensa contra DNS comprometido: la mitigación real es que `watch` fije `projectId` y `adminPinned`.

## Consecuencias

- Rotar el admin no cambia el id ni rompe la verificación.
- Registrar el dominio de otro crea un id distinto: el atacante no puede ocupar el id legítimo. Solo el dueño del DNS puede publicar un TXT que lo apunte.
- Se usa `abi.encode` y no `abi.encodePacked` para evitar colisiones por concatenación ambigua.
- Hay que mantener idéntica la derivación en Solidity y en TypeScript; los vectores de prueba se generan con `cast` (ver `manifest-v2.md` §9).
- Un atacante con control del DNS puede publicar un TXT con **su** proyecto. Mitigación: `watch` fija `project` y `admin` en su configuración.

## Alternativas descartadas

- Id solo por dominio: permite squatting.
- Id con el admin vigente: se rompe al rotar.
- Contador secuencial: no es determinista ni derivable del TXT.
