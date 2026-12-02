---
name: SensConverter
description: Conversor de sensibilidad con voz de ficha técnica.
theme: Terrazzo (Hallmark, deal 3/3) · genre modern-minimal · posture restrained
colorways:
  black (por defecto):
    paper: "oklch(14% 0.005 60)"
    paper-2: "oklch(18.5% 0.006 60)"
    paper-3: "oklch(26% 0.007 60)"
    plate: "oklch(17% 0.005 60)"
    ink: "oklch(96% 0.01 80)"
    muted: "oklch(74% 0.012 80)"
    rule: "oklch(33% 0.008 70)"
    accent: "oklch(68% 0.14 40)"
  off-white (claro):
    paper: "oklch(96% 0.009 82)"
    paper-2: "oklch(92% 0.012 82)"
    paper-3: "oklch(87.5% 0.014 80)"
    plate: "oklch(99.5% 0.003 82)"
    ink: "oklch(16% 0.006 60)"
    muted: "oklch(46% 0.01 60)"
    rule: "oklch(81% 0.012 80)"
    accent: "oklch(53% 0.15 38)"
typography:
  display: Syne 700
  body: Onest 400/500
  figures: JetBrains Mono 500
radii: 0
---

# Design: SensConverter

El sistema bloqueado. Cualquier rediseño o página nueva lo lee primero y las
páginas lo comparten. Se cambia a propósito: este archivo es la regla.

## Sistema

- Género: modern-minimal. Forma de la home: Stat-Led con hero Counter.
- Tema: Terrazzo. Papel y tinta, un único óxido, reglas de 2 px y esquinas a 0.
  Se lee como una ficha técnica: el juego, la constante, la medida.
- Ejes: light/geometric-sans/warm · postura: restrained.
- Sustituye al sistema índigo (aurora, cristal, pastillas). No reintroducir el
  índigo de Tailwind, degradados, desenfoques ni la "hoja de retransmisión".

## Tokens

`src/app/tokens.css` (generado por Hallmark) es la fuente de los valores del
tema y de las escalas de espacio, texto, duraciones y curvas.
`src/app/globals.css` los traduce a los nombres del proyecto (`--bg`, `--fg`,
`--accent`, `--line`…) y define el colorway negro en `[data-theme="dark"]`.
Ningún componente usa colores sueltos: siempre `var(--…)`.

- Negro por defecto; el claro es el off-white. El selector de la cabecera los
  alterna (`sensconverter.theme.v1`).
- El óxido (`--accent`) solo marca: el foco, la marca del dial, la cifra
  destacada, el subrayado al pasar el ratón y la selección. Nunca un botón.
- `.band` invierte los tokens: tinta con papel en claro, hueso con tinta en
  negro. Una banda por página como máximo (en la home, la biblioteca).

## Superficies

- `.plate`: la única superficie que proyecta. Borde de 2 px de `--fg` y
  sombra dura `14px 14px 0 var(--color-paper-3)`, sin desenfoque. La usan la
  calculadora y la referencia global.
- Dentro de una plate no hay otra caja con borde: el resultado
  (`.result-surface`) es un paso de color (`--accent-soft`).
- Tablas (`.data-table`): regla de 2 px arriba, filas separadas por 1 px,
  constantes en mono, la fila bajo el ratón en `--accent-soft`.

## Controles

- Primario: relleno de tinta (`--fg`) con texto de papel, cuadrado, 48 px.
- Secundario: contorno interior de 2 px del color del texto, mismo alto.
- Ghost y enlaces: tinta con subrayado fino que pasa a óxido.
- Inputs: cuadrados, 48 px, borde de 1 px de tinta y foco con anillo óxido.
- Segmentados y pares de la mira: celdas cuadradas juntas; la activa en
  tinta con texto de papel.
- Badges: texto del estado con borde de 1 px del mismo color, sin punto.
- Desactivado: cambia relleno, tinta y cursor, nunca solo la opacidad.

## Tipografía

- Syne 700 en titulares (`h1` a `h3`, `.hero-title`, `.display`), tracking
  -0.025em, frases cortas en caja de oración.
- Onest para todo el texto y las etiquetas, en caja normal y sin tracking.
- JetBrains Mono solo para cifras y medidas (sensibilidades, cm/360, yaw).
- Nada en mayúsculas forzadas, nada de etiquetas encima de los titulares.

## Movimiento

- Carácter: quieto. Las cifras ruedan al cambiar, el dial gira 45° al elegir
  un ejemplo y las páginas funden. Nada rota ni se repite solo.
- Solo `transform` y `opacity`; con `prefers-reduced-motion` todo termina al
  instante.

## Exports

`src/app/tokens.css` en este proyecto. Bloques DTCG o shadcn bajo petición.
