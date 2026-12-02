# ADR 0005: Estado `ERROR` separado y política de alertas

Destino en el repo: `docs/adr/adr-0005-estado-error.md` · Estado: propuesta (validar en la semana 3)

## Contexto

El plan define cuatro estados (`OK`, `PENDING`, `WARN`, `FAIL`). Un verificador que corre cada 15 minutos contra RPC, DNS y un sitio remoto tendrá fallos de infraestructura. Si esos fallos se reportan como `FAIL`, generan falsas alarmas y la gente aprende a ignorarlas. Si se reportan como `OK` o se omiten, un ataque podría pasar desapercibido mientras el RPC está caído.

## Decisión

Se agrega el estado `ERROR`, con severidad entre `PENDING` y `FAIL`, y código de salida 30. Significa "no pude comprobarlo". La tabla de decisión de cada chequeo está en `cli-output.md` §3. `watch` alerta tras 3 `ERROR` seguidos, reconfirma un `FAIL` una vez tras 60 s y alerta de inmediato ante eventos on-chain inesperados.

## Consecuencias

- Se distingue "el sitio está mal" de "no pude comprobarlo".
- Hay que decidir cuándo un `ERROR` es sospechoso por sí mismo. Por ejemplo, dos RPC que discrepan es `ERROR (RPC_DISAGREEMENT)` y puede indicar un RPC manipulado.
- El retraso de alerta por `ERROR` (unos 45 minutos) es un compromiso consciente. Si preocupa, se baja el umbral.
- El CLI y el JSON ganan un valor más que documentar y probar.

## Alternativas descartadas

- Tratar los errores de infraestructura como `FAIL`: fatiga de alertas.
- Reintentos silenciosos hasta tener éxito: ocultan caídas prolongadas.
