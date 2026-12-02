# ADR 0003: Proyección acotada del HTML en lugar de hashear el HTML crudo

Destino en el repo: `docs/adr/adr-0003-proyeccion-html.md` · Estado: aceptada

## Contexto

El `index.html` es el punto de entrada de la app y el vector más probable de inyección. Hashearlo crudo se rompe ante cualquier modificación legítima de un CDN (minificado, scripts de analítica, ofuscación de correos). Ignorarlo deja el mayor agujero del sistema.

## Decisión

Se hashea una **proyección** extraída con `parse5`: los `script[src]` y `link[href]` del mismo origen, con sus atributos relevantes y ordenados. Los `<script>` inline se registran por hash en el build. Los orígenes externos se limitan a una lista permitida. Se agregan reglas de rechazo para vectores que la proyección no cubre (`<base>`, `meta refresh`, atributos `on*`, URLs `javascript:`). El detalle está en `html-projection.md`.

## Consecuencias

- Las inyecciones legítimas que no tocan scripts ni enlaces del mismo origen no rompen la verificación.
- Un script nuevo, un `integrity` retirado o un origen externo no declarado dan `FAIL`.
- La proyección depende del comportamiento real de cada CDN: por eso hay fixtures versionados de Cloudflare, Netlify y Pages, y el README exige desactivar Rocket Loader y Auto Minify.
- La proyección no protege contra contenido visible alterado (texto, enlaces `<a>`). Es una decisión de alcance: el sistema protege contra la ejecución de código.

## Alternativas descartadas

- Hash del HTML crudo: frágil ante cualquier inyección legítima.
- No verificar el HTML: deja el mayor agujero abierto.
- Comparar el DOM renderizado: depende del navegador y es inestable.
