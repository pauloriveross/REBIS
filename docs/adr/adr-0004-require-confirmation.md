# ADR 0004: Confirmación de releases opcional y desactivada por defecto

Destino en el repo: `docs/adr/adr-0004-require-confirmation.md` · Estado: aceptada

## Contexto

El deployer es una hot wallet en CI. Si el CI se compromete, el atacante puede anclar un manifiesto malicioso y el contrato lo legitimaría. Exigir que el admin (hardware wallet) apruebe cada release lo evitaría, a costa de fricción en cada deploy.

## Decisión

Cada proyecto tiene una bandera `requireConfirmation`, apagada por defecto. Con ella activa, un release anclado por el deployer queda `SIN_CONFIRMAR` hasta que el admin llama a `confirmRelease`. Los consumidores estrictos (`verify --strict`, Service Worker en modo strict) solo aceptan releases confirmados. Un release sin confirmar sí cuenta para `latest`, de modo que el sitio legítimo deja de coincidir y `watch` alerta (ver `contract-states.md` §4).

## Consecuencias

- Un CI comprometido ya no basta para engañar a los consumidores estrictos.
- Cada deploy exige una firma manual del admin: por eso es opcional.
- Cambiar el modo emite `ConfirmationModeChanged` para que `watch` detecte que alguien lo apagó.
- Sin este modo, el contrato legitima el build malicioso y solo `watch` acorta la ventana de exposición. Se documenta como riesgo residual en el modelo de amenazas.

## Alternativas descartadas

- OIDC con firmador aislado para el deployer: sobreingeniería para este alcance.
- Timelock en `revokeRelease`: la revocación debe ser instantánea.
- Multisig obligatorio: se documenta como opción para el admin, no como requisito.
