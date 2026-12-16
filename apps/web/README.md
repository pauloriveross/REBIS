# Plataforma web

Aplicación estática (sin backend) en Vite, React y TypeScript. La primera versión consulta el TXT de REBIS con Cloudflare y Google. `/report?domain=…` vuelve a consultar el dominio y permite descargar un JSON de alcance DNS. El reporte de verificación completa todavía requiere `@rebis/core` y lecturas del contrato.

Desde la raíz del repositorio, con Node.js 24 o posterior:

```sh
npx --yes pnpm@11.5.3 install
npx --yes pnpm@11.5.3 --filter @rebis/web dev
```

Abre la URL que imprime Vite (normalmente `http://localhost:5173`). Para generar el build de producción, ejecuta `npx --yes pnpm@11.5.3 --filter @rebis/web build`.

## Rutas previstas

| Ruta                                     | Función                                                                 | Wallet |
| ---------------------------------------- | ----------------------------------------------------------------------- | ------ |
| `/`                                      | Verificador de un dominio con los cinco chequeos                        | No     |
| `/p/:chainId/:projectId`                 | Ficha del proyecto: release vigente, historial, assets, HTML y timeline | No     |
| `/p/:chainId/:projectId/releases/:index` | Detalle de un release y enlaces a Basescan                              | No     |
| `/p/:chainId/:projectId/admin`           | Consola: registrar, anclar, confirmar y revocar                         | Sí     |
| `/report?domain=…`                       | Informe JSON descargable y enlace compartible                           | No     |

## Datos

- DNS por DoH contra dos resolutores.
- Lecturas del registry por dos RPC.
- Eventos por `getLogs` con caché en IndexedDB; no hay indexador propio.
- Manifiesto y assets con `cache: "no-store"` y los límites de `verify`.

Los estados (`OK`, `WARN`, `PENDING`, `ERROR`, `FAIL`) y el JSON de salida son los de `spec/cli-output.md`. Las rutas y cabeceras que consume están en `spec/artifacts.md`.

El build estático queda en `apps/web/dist`. El archivo `_redirects` permite abrir enlaces directos a `/report` en Cloudflare Pages.
