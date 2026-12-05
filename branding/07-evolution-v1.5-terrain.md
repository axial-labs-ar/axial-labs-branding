# Axial Labs · Evolución v1.5 — "Terrain"

*Propuesta · 2026-12-05 · estado: borrador para revisión*

> Documento visual: [`/branding/evolution-v1.5/brand-evolution-v1.5.html`](evolution-v1.5/brand-evolution-v1.5.html)
> Mockup aplicado: [`/mockups/landing-terrain-hero.html`](../mockups/landing-terrain-hero.html)
> Tokens propuestos: [`/branding/evolution-v1.5/tokens/`](evolution-v1.5/tokens/)
> Generador y assets: [`/branding/evolution-v1.5/scripts/`](evolution-v1.5/scripts/), [`/branding/evolution-v1.5/assets/`](evolution-v1.5/assets/)
> Logo en contexto (avatares en Instagram, X y LinkedIn; wordmarks): [`/branding/evolution-v1.5/avatar-containers.html`](evolution-v1.5/avatar-containers.html)
> Siguiente paso (en pausa): [v2 "Terrain & lens"](07-evolution-v2-terrain-lens.md), que suma vidrio esmerilado sobre esta base.

---

## 1. Qué es la v1.5

La v1.0 es precisa y disciplinada, pero en pantalla se lee plana: todo vive en un solo plano y la marca depende del texto para generar impacto.

La v1.5 agrega **una sola capa nueva**, el terreno, y deja el material de vidrio para la v2. Es el paso más chico que hace la marca más audaz sin cambiar cómo se construyen las superficies.

| Capa | Rol en la metáfora | Qué aporta |
|------|--------------------|------------|
| **Terrain** (líneas topográficas) | El problema del cliente: un territorio con relieve que hay que medir | Textura orgánica, profundidad, movimiento lento |
| **Axis** (v1, se mantiene) | El método: la estructura que mide el terreno | Retícula, ticks, crosshair y Mono siguen siendo el esqueleto |

**La frase interna:** *read the terrain, then ship the system.*

## 2. Qué se mantiene, qué cambia

| Elemento | v1.0 | v1.5 |
|----------|------|------|
| Paleta | Black, Bone, Voltage, Ion, Plasma, Graphite | **Igual.** Tokens `terrain-*` derivados del ramp Graphite |
| Regla Voltage ≤ 5% | Sí | **Sí.** En terreno, solo una curva datum puede ser Voltage |
| Tipografía | Inter + JetBrains Mono, display hasta 160 | Igual familias. **Display 200 y 240**, tracking -4% en ≥ 160 |
| Geometría | Ángulos rectos y 45° | Estructura igual. **Excepción:** la capa terrain (z-0) puede ser curva |
| Elemento axial | Eje, ticks, crosshair, label Mono | + **Curva índice con cota** (`ELEV 0240`) y **retícula survey** |
| Superficies | Bordes, sin sombras | **Igual.** Sobre terreno se usan *paneles sólidos*: Axial Black + borde 1px graphite-700 |
| Radio | 0 en cards, 4px en inputs/chips | Sin cambios |
| Logo | Cruz sólida + wordmark con regla de ticks | Cruz intacta. + **Benchmark mark** y **avatar topográfico** |
| Motion | 240 / 600 / 1200ms, curva axial | + **Drift** del terreno (lineal, 48s) y retícula survey que sigue al cursor |

## 3. Terrain: reglas de la capa topográfica

1. **Siempre de fondo (z-0).** Nunca compite con el contenido.
2. **Trazo 1px**, sin relleno. `--terrain-line` para curvas normales, `--terrain-index` cada 5ª curva.
3. **Curva datum:** como máximo una curva Voltage por composición. Cuenta dentro del 5%.
4. **Siempre con estructura ortogonal encima:** un eje, una retícula survey o ticks. Terreno sin eje no es Axial.
5. **Cotas en Mono** sobre curvas índice, con un hueco en la línea detrás del número.
6. **Generado, no dibujado.** Las curvas salen de un campo procedural con seed (`scripts/terrain.mjs`). Cada pieza registra su seed: `TERRAIN · SEED 0412`.
7. **Densidad:** intervalo entre curvas ≥ 12px (`--terrain-interval`). Si se empasta, subir el intervalo, no bajar el contraste.
8. **Nunca texto directo sobre curvas.** El texto largo va sobre un panel sólido; los titulares display pueden ir sobre terreno porque su escala los separa del fondo.

## 4. Paneles y retícula survey

- **Panel:** recorte sólido sobre el terreno. `background: var(--axial-black)` + borde inset 1px `graphite-700`. Sin blur, sin sombra, sin radio. Se usa en nav, cards, slabs de métricas y citas.
- **Botón secundario:** ghost, fondo Black con borde 1px graphite-500 (Bone al hover).
- **Retícula survey:** cuatro esquinas graphite-300 de 12px y un crosshair Voltage de 20px. En el hero sigue al cursor (solo en dispositivos con hover) y muestra `X · Y · ELEV` leídos del terreno real. Los chips de texto van fuera del marco, sobre fondo Black. Con `prefers-reduced-motion` queda fija.
- **Implementación:** `data-survey` en el runtime (`scripts/terrain-runtime.js`). No pinta nada: solo sigue y lee.

## 5. Evolución por elemento

### Logo
- **Icono (cruz):** sin cambios.
- **Benchmark mark (nuevo):** la cruz sobre un recorte de terreno que llega hasta los bordes. Las curvas pasan por detrás de la cruz (con un margen limpio alrededor) y una curva a tinta plena marca la cumbre entre los brazos. Para tamaños ≥ 64px, en `currentColor`.
- **Avatar topográfico (nuevo):** el mismo recorte del benchmark mark, diseñado para los contenedores de redes. Instagram, X y los perfiles de LinkedIn recortan en círculo; las páginas de empresa de LinkedIn muestran el cuadrado. El terreno es textura de fondo a sangre, y lo importante (la cruz y la curva de la cumbre) vive dentro del círculo inscrito: el generador falla si esa curva se acerca al borde del recorte. **Monocromo, sin Voltage**: curva de la cumbre a tinta plena, curvas índice al 50%, el resto al 30%.
  - `axial-avatar-topo.svg` (Bone sobre Black, default) y `axial-avatar-topo-light.svg` (Black sobre Bone): 14 curvas, para 96px o más.
  - `axial-avatar-topo-sm.svg` y `axial-avatar-topo-sm-light.svg`: ocho curvas de trazo grueso y cruz más grande, para 32 a 64px.
  - Vista en contexto: [`evolution-v1.5/avatar-containers.html`](evolution-v1.5/avatar-containers.html).
- **Wordmark:** el v1 con regla de ticks sigue siendo el default. Para hero y portadas, **hoja de curvas** (`axial-wordmark-terrain.svg`): las letras sobre una hoja de levantamiento, el terreno fluye alrededor de cada letra, marcas de registro en las esquinas y la regla de ticks debajo. Monocromo en `currentColor`, sin Voltage.

### Patrones
`pattern-terrain-contours.svg` y `pattern-terrain-survey.svg` (terreno + retícula de levantamiento).

### Aplicaciones
Hero web, post de Instagram y slide de pitch deck: ver documento visual (§ 08).

## 6. QA checklist v1.5 (12 → 13 puntos)

Los 12 puntos v1 siguen vigentes, con estas enmiendas:

- **#5 Geometría:** ángulos rectos y 45° para estructura; curvas solo en la capa terrain (z-0).
- **#10 Contraste:** el texto de cuerpo nunca va directo sobre curvas; va en panel sólido.
- **#13 (nuevo) Terreno:** 1px, ≤ 1 curva Voltage, acompañado de estructura ortogonal, seed registrado, intervalo ≥ 12px.

## 7. Versionado

Solo tokens nuevos (`terrain-*`, `size-200/240`, `track-display-xl`) → **v1.5.0 (minor)**. La excepción de geometría y el punto #13 se publican en la misma versión junto con la actualización de `/prompts/system-prompt.md`.

El vidrio esmerilado (`lens-*`) queda fuera de esta versión. Se retoma en la v2 cuando se itere más.

## 8. Próximos pasos sugeridos

1. Revisar y aprobar dirección (este documento + documento visual).
2. Mover `evolution-v1.5/tokens/terrain.json` a `tokens/core/` y regenerar build.
3. Actualizar `prompts/system-prompt.md` con las reglas Terrain y el punto #13.
4. Migrar componentes (nav y card como panel, botón ghost).
5. Regenerar la suite social con seeds documentados y el avatar topográfico.
