---
name: SensConverter
description: Conversor de sensibilidad con aspecto de instrumento de precisión.
theme: Retícula (rediseño desde cero, diciembre de 2026)
colorways:
  dark (por defecto):
    bg: "oklch(14.5% 0.012 258)"
    surface: "oklch(18.5% 0.014 258)"
    fg: "oklch(96.5% 0.006 258)"
    muted: "oklch(74% 0.014 258)"
    line: "oklch(27.5% 0.014 258)"
    accent: "oklch(90% 0.19 127)"
  light:
    bg: "oklch(97.4% 0.004 100)"
    surface: "oklch(99.6% 0.002 100)"
    fg: "oklch(18% 0.014 258)"
    muted: "oklch(44% 0.014 258)"
    line: "oklch(90% 0.006 258)"
    accent: "oklch(88% 0.19 127)"  # relleno; el texto de acento usa accent-fg oklch(45% 0.13 135)
typography:
  display: Unbounded 500/600 (titulares y la cifra del resultado)
  body: Instrument Sans 400/500/600
  figures: Geist Mono 400/500
radii: 8 / 12 / 18 / 26 px y pastilla (999px) en botones y chips
---

# Design: SensConverter

Este archivo es la regla. Cualquier página nueva o rediseño lo lee primero.

## Idea

Un instrumento de precisión, no una web de gaming. Fondo obsidiana, tinta
fría y un único acento lima: el color de una mira. Poca información a la vista:
la pregunta ("de qué juego a qué juego") y la respuesta (un número grande).
Todo lo demás está plegado en "Ajustes avanzados".

## Reglas

- Un solo acento. La lima se usa en rellenos (botón primario, marca, opción
  elegida) con texto oscuro `--on-accent`. Como texto sobre fondo claro se usa
  `--accent-fg`, que es más oscuro para cumplir contraste.
- Unbounded solo en titulares y en la cifra del resultado. Las cifras y medidas
  van en Geist Mono; el texto, en Instrument Sans.
- Superficies: `.plate` (tarjeta principal, radio 26 px y sombra suave), fondo
  `--bg-subtle` con retícula de puntos (`.calc-grid-bg`) para el panel de
  resultado. Sin cristal, sin desenfoques, sin degradados de colores.
- Etiquetas en mayúsculas pequeñas (`.label`, Geist Mono) para nombrar zonas.
- La calculadora: entrada a la izquierda (juegos apilados con el botón de
  intercambio entre ellos, sensibilidad y DPI), resultado a la derecha (cifra,
  copiar, nota de precisión, anillo 3D y métricas). En móvil todo se apila.
- La nota de precisión siempre dice cuánto se desvía el valor redondeado, en
  µm o mm por vuelta. Es la promesa del producto: no esconder el redondeo.

## Movimiento

- GSAP para todo lo que se mueve. `Reveal` (`src/components/motion/reveal.tsx`)
  hace subir los bloques marcados con `data-reveal` al entrar en pantalla.
- Lenis para el scroll suave (`smooth-scroll.tsx`), conducido por el ticker de
  GSAP y sincronizado con ScrollTrigger. Las listas con scroll propio llevan
  `data-lenis-prevent`.
- El anillo de 360° (`aim-ring.tsx`) es Three.js: gira exactamente una vuelta
  cada vez que cambia el resultado y debajo muestra los cm de esa vuelta.
  Renderiza bajo demanda, sigue los colores del tema y se carga en diferido.
  Sin WebGL muestra un anillo plano en CSS.
- Las cifras del resultado ruedan (`RollingNumber`).
- Con `prefers-reduced-motion` no hay Lenis, ni subida de bloques, ni giro: el
  contenido aparece quieto.

## Anti-referencias

El tema Terrazzo anterior (papel, óxido, esquinas a 0), el índigo con aurora y
cristal, y cualquier estética de "web de gaming" con neones y degradados.
