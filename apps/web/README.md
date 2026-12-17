# Plataforma web

Aplicación estática (sin backend) en Vite, React y TypeScript. La primera versión consulta el TXT de REBIS con Cloudflare y Google. `/resultado?domain=…` vuelve a consultar el dominio y permite descargar un JSON de alcance DNS. El reporte de verificación completa todavía requiere `@rebis/core` y lecturas del contrato.

Desde la raíz del repositorio, con Node.js 24 o posterior:

```sh
npx --yes pnpm@11.5.3 install
npx --yes pnpm@11.5.3 --filter @rebis/web dev
```

Abre la URL que imprime Vite (normalmente `http://localhost:5173`). Para generar el build de producción, ejecuta `npx --yes pnpm@11.5.3 --filter @rebis/web build`.

## Rutas

| Ruta                                     | Función                                                              | Wallet |
| ---------------------------------------- | -------------------------------------------------------------------- | ------ |
| `/` y `/inicio`                          | Página principal y formulario de consulta DNS                        | No     |
| `/como-funciona`                         | Acceso directo a la ruta de verificación                             | No     |
| `/resultado?domain=…`                    | Resultado DNS descargable y enlace compartible                       | No     |
| `/p/:chainId/:projectId`                 | Ficha del proyecto y acceso por índice de versión                    | No     |
| `/p/:chainId/:projectId/releases/:index` | Referencia a una versión (el índice comienza en cero)                | No     |
| `/p/:chainId/:projectId/admin`           | Entrada de administración; conexión y operaciones aún no disponibles | No     |
| `/report?domain=…`                       | Compatible con informes DNS compartidos anteriormente                | No     |

## Datos

- DNS por DoH contra dos resolutores.
- Lecturas del registry por dos RPC.
- Eventos por `getLogs` con caché en IndexedDB; no hay indexador propio.
- Manifiesto y assets con `cache: "no-store"` y los límites de `verify`.

Los estados (`OK`, `WARN`, `PENDING`, `ERROR`, `FAIL`) y el JSON de salida son los de `spec/cli-output.md`. Las rutas y cabeceras que consume están en `spec/artifacts.md`.

Las fichas de proyecto y de versión todavía no leen el contrato. El dominio y la dirección de contrato en su enlace son valores de referencia; el informe DNS permite volver a consultar su registro.

Mientras `@rebis/core` no exista, `src/dns.ts` implementa la normalización y el parseo DNS dentro de la web. Al crear `core`, esa lógica debe moverse allí para que CLI, web y Service Worker compartan un único núcleo.

El build estático queda en `apps/web/dist`. El archivo `_redirects` permite abrir las rutas internas directamente en Cloudflare Pages.
