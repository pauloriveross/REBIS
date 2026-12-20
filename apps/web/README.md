# Portada web de REBIS

Portada estática en React, JavaScript y Vite, basada en `Design.jpeg`. Incluye el hero, la sección «El problema» y el pie de página con suscripción al boletín.

Desde la raíz del repositorio, con Node.js 24 o posterior:

```sh
npx --yes pnpm@11.5.3 install
npx --yes pnpm@11.5.3 --filter @rebis/web dev
npx --yes pnpm@11.5.3 --filter @rebis/web build
```

`/` y `/inicio` muestran la misma portada. Las demás direcciones muestran «Página no encontrada». El build estático queda en `apps/web/dist`; `_redirects` permite abrir `/inicio` directamente en Cloudflare Pages.

La portada enlaza al código público del registro. No ejecuta consultas DNS ni operaciones en cadena.

Para habilitar el boletín, configura `VITE_NEWSLETTER_URL` en el entorno de Vite antes de compilar. Debe apuntar a un endpoint público del proveedor que acepte un formulario `POST` con el campo `email` y gestione la confirmación. Sin esa variable, el formulario permanece deshabilitado.

Cuando se implemente el verificador web, la normalización de dominios y el parseo del registro DNS se compartirán con el CLI y el Service Worker mediante `@rebis/core`.
