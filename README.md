# Reason V1

DAW modular inspirado en Reason 10. La implementación se organiza por áreas y dispositivos, manteniendo una separación entre la interfaz, el estado de workspace y el futuro motor de audio.

## Modos de trabajo

La shell ofrece cinco modos seleccionables desde el inicio:

1. **Clásico** — composición general con Browser, Rack, Main Mixer y Sequencer.
2. **Rack** — Rack como área principal.
3. **Sequencer** — edición de pistas y arreglo como área principal.
4. **Mixer** — Main Mixer como área principal, conservando el ancho intrínseco de las tiras y el desplazamiento horizontal.
5. **Adaptativo** — composición responsive para móvil/tablet; reorganiza paneles sin comprimir los controles ni las tiras del Mixer.

El modo Adaptativo es una disposición transversal, no una versión desktop reducida.

## Arquitectura

- `index.html`: punto de entrada y navegación de modos.
- `src/core/app.js`: montaje de Browser, Rack, Mixer, Sequencer y Transport; coordinación de controles.
- `src/core/workspace.js`: estado único y navegación de los cinco modos.
- `src/ui/`: un módulo independiente por área.
- `src/styles/`: sistema visual, layout, dispositivos y reglas de workspace.

## Estado técnico

- Shell base S1 implementada y validada inicialmente en iPhone.
- Main Mixer: reconstrucción visual de referencia Reason 10 en progreso. Arranca con un canal y permite añadir tiras dinámicamente mediante `+ ADD CHANNEL`; incluye FX Sends y sección Master. Controles aún de interfaz, sin motor DSP ni procesamiento de audio real.
- El Mixer aún no representa una copia visual fiel de Reason 10 y no incluye motor DSP, audio real, ruteo, plugins cargables, automatización ni medidores reales.
- Los cinco modos están incorporados como estructura de navegación/layout; requieren QA responsive en dispositivo real.
- Rack, Browser y Sequencer continúan siendo prototipos visuales; no equivalen a dispositivos ni edición funcional completa.

## Validación

Ejecutar `npm run check` para validar sintaxis de los módulos y comprobar `index.html` en CI.

## Ejecución local

Servir la raíz del repositorio mediante un servidor HTTP estático y abrir `/`. Los módulos ES deben servirse por HTTP(S), no mediante `file://`.

## Fuera del alcance actual

- Motor de audio y ruteo DSP.
- MIDI real y automatización.
- Carga y ejecución de dispositivos/patches.
- Persistencia de proyectos.
- Certificación visual pixel-perfect de Reason 10.
