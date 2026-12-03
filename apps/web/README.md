# Plataforma web

Aplicación estática (sin backend) que reutiliza `@rebis/core` y `viem` para verificar un dominio y revisar el estado de integridad de un proyecto.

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

Pendiente: implementación con Vite + React + TypeScript y despliegue en Cloudflare Pages. Ver la fase 4 del plan.
