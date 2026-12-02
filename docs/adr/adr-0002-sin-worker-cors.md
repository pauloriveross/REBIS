# ADR 0002: Sin Worker; el sitio emite CORS y el escáner consulta directo

Destino en el repo: `docs/adr/adr-0002-sin-worker-cors.md` · Estado: aceptada

## Contexto

El escáner web corre en el navegador y necesita leer el HTML, el manifiesto y los assets del sitio auditado. El navegador bloquea esas lecturas sin CORS. La salida habitual es un Worker o proxy que lea el sitio y lo reenvíe.

## Decisión

`rebis build` añade a `_headers` la cabecera `Access-Control-Allow-Origin: *` para el manifiesto, el HTML y los assets. El escáner descarga directo, con `cache: "no-store"`. Si el sitio no emite CORS, el escáner lo dice y sugiere `rebis verify` en el CLI. No hay proxy de respaldo. Se puede desactivar con `--no-cors`.

## Consecuencias

- No hay tercero con autoridad de verificación ni servidor que mantener.
- Se elimina la superficie SSRF que tendría un proxy abierto.
- Abrir CORS en archivos estáticos públicos no expone nada nuevo, pero queda documentado como decisión explícita.
- El escáner solo funciona con sitios que adoptaron la herramienta. Para el resto, el CLI.
- Un origen comprometido también controla sus cabeceras CORS. Esto no es una nueva debilidad: ya controlaba el contenido.

## Alternativas descartadas

- Worker con autoridad de verificación: reintroduce un tercero de confianza.
- Proxy abierto: superficie SSRF y costo operativo.
- Subida manual del manifiesto desde la web: es una cuarta forma de hacer lo mismo que el CLI.
