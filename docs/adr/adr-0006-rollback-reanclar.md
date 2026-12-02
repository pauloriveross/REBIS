# ADR 0006: Rollback por reanclaje y semántica de `latest`

Destino en el repo: `docs/adr/adr-0006-rollback-reanclar.md` · Estado: aceptada

## Contexto

Al revocar un release comprometido, el equipo vuelve a una versión anterior. Hay que decidir cómo representa el contrato esa vuelta atrás, y qué release se considera "el vigente" cuando conviven releases confirmados y sin confirmar.

## Decisión

- **Revocar es terminal.** Un release revocado nunca vuelve a otro estado.
- **Rollback = reanclar** el manifiesto antiguo. Se crea un release nuevo (con la misma `manifestHash`) que pasa a ser `latest`. Anclar dos veces el mismo hash está permitido.
- `latest` apunta al release **no revocado más reciente**, confirmado o no. `latestConfirmed` apunta al más reciente confirmado y no revocado.

## Consecuencias

- No existe "des-revocar", lo que mantiene simple la máquina de estados y la auditoría: el historial on-chain es append-only salvo por la bandera de revocación.
- Cada rollback cuesta un anclaje (gas), y deja un rastro claro de la secuencia: ancla, revoca, reancla.
- Con `requireConfirmation`, el reanclaje del rollback también debe confirmarse, salvo que lo ancle el admin.
- Los verificadores ven el estado actual y no necesitan reconstruir historia.

## Alternativas descartadas

- Permitir "des-revocar": reabre releases que se declararon comprometidos y complica los invariantes.
- Que `latest` ignore releases sin confirmar: un CI comprometido podría anclar sin que `verify` normal lo note.
