---
name: REBIS
description: Interfaz pública para consultar el registro de integridad web.
colors:
  ice-blue: '#eaf7fc'
  ice-surface: '#d7eef8'
  ocean: '#075378'
  ocean-deep: '#053b57'
  aqua-green: '#77e5c3'
  aqua-ink: '#075b4a'
  ink: '#082f47'
  muted: '#365b6d'
  rule: '#b5d5e3'
  failure: '#982940'
  uncertain: '#844400'
typography:
  display:
    fontFamily: 'Avenir Next, Avenir, Segoe UI, sans-serif'
    fontSize: 'clamp(3rem, 6.1vw, 5.75rem)'
    fontWeight: 750
    lineHeight: 0.98
    letterSpacing: '-0.04em'
  heading:
    fontSize: 'clamp(1.75rem, 3.2vw, 2.75rem)'
    lineHeight: 1.06
    letterSpacing: '-0.035em'
  data:
    fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace'
rounded:
  control: '0.3rem'
  data: '0.2rem'
components:
  lookup-button:
    backgroundColor: '{colors.aqua-green}'
    textColor: '{colors.ink}'
    rounded: '{rounded.control}'
    height: '3rem'
  report-button:
    backgroundColor: '{colors.ocean}'
    textColor: '{colors.ice-blue}'
    rounded: '{rounded.control}'
    height: '3rem'
  domain-input:
    backgroundColor: '{colors.ice-blue}'
    textColor: '{colors.ink}'
    rounded: '{rounded.control}'
    padding: '0.85rem 1rem'
---

# Design System: REBIS

## Overview

**Creative North Star: “Mesa de cotejo”**

Una franja azul océano concentra la consulta. Su ficha clara alinea lo publicado y lo servido para mostrar qué significa que coincidan las huellas.

## Colors

El azul océano identifica el área de trabajo; el azul hielo sostiene la lectura y el verde agua destaca la consulta y las huellas alineadas. Los estados usan texto explícito, acompañado del verde oscuro, rojo o ámbar cuando corresponde.

## Typography

La misma familia sans serif sirve a titulares, etiquetas y texto continuo. Los valores de huella, identificadores y números de paso usan monoespaciada.

## Layout

El contenido tiene un máximo de `76rem` y márgenes fluidos. La consulta y la ficha comparten la primera fila en pantallas amplias; a `45rem` pasan a una columna, con el formulario primero. A `25rem` el botón se coloca debajo del campo.

## Elevation & Depth

Superficies planas. El contraste tonal separa formulario, ficha y resultados; los filetes ordenan los datos.

## Shapes

Radios de `0.3rem` para controles y superficies, y de `0.2rem` para las huellas en texto.

## Components

- **Consulta DNS:** etiqueta visible, entrada clara y acción verde. El foco usa verde agua sobre azul océano.
- **Ficha de cotejo:** dos columnas separadas por un filete; los valores coincidentes comparten el mismo tratamiento. La leyenda «Ejemplo ilustrativo» abre la ficha.
- **Informe:** el estado y el alcance preceden a las acciones de descarga y enlace.
- **Ruta de verificación:** los pasos se leen de arriba abajo, con título, detalle y estado alineados por fila.
