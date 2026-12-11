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
- Main Mixer: primera fase de reconstrucción guiada por el capítulo 17 del manual Reason 10.3. Arranca con un canal y Master fija a la derecha; permite añadir, duplicar, renombrar y eliminar canales (protegiendo el último canal), alternar Mute/Solo, manipular controles EQ/filtros/fader/pan/envíos visuales, abrir Input/Dynamics y acceder a Insert/SEQ/RACK. La Master presenta ocho FX Sends, ocho FX Returns, Inserts, fader y Control Room. La interfaz todavía no procesa audio: EQ, dinámica, envíos, retornos e inserts requieren el motor DSP y la capa real de dispositivos/routing.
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

## Main Mixer — especificación de Reason 10.3

Fuente primaria: *Reason 10.3 Operation Manual*, capítulo “The Main Mixer”, páginas impresas 427–454.

### Arquitectura documentada
- La Master Section es única, fija a la derecha y siempre visible; recibe la suma estéreo de los canales (p. 427).
- Los Channel Strips son individuales. Se crean al crear dispositivos Mix Channel o Audio Track; no son duplicados visuales sin identidad de dispositivo/pista (p. 431).
- Las tiras regulares se desplazan horizontalmente; la Master Section permanece fija. La navegación vertical permite acceder a secciones (p. 428).
- Las secciones de canal, de arriba abajo, son Input, Dynamics, EQ, Inserts, FX Sends y Fader. Pueden mostrarse/ocultarse globalmente sin desactivar su funcionamiento (p. 429).

### Funciones por canal
- Input: Gain ±18 dB e inversión de fase.
- Signal Path: orden de Inserts, Dynamics y EQ con botones Insert Pre y Dyn Post EQ; filtros pueden alimentar Dynamics Sidechain (p. 435).
- Dynamics: Compressor/Limiter y Gate/Expander, controles independientes, umbrales, ratios, tiempos, modos y medidores de reducción (pp. 436–438).
- EQ: LPF/HPF activables; HF shelving, HMF/LMF paramétricos y LF shelving; E mode, filtros a sidechain y modos Bell (pp. 439–442).
- Inserts: bypass, cuatro rotaries y cuatro botones asignables, patch browser y acceso Edit Inserts (p. 443).
- FX Sends: ocho envíos por canal, cada uno con On, Level y PRE (p. 444).
- Fader: Pan, Width (solo estéreo), Mute, Solo, fader, medidor y selector de Output Bus (p. 445).
- Channel Header: Edit Focus, color, nombre y accesos RACK/SEQ (p. 447).

### Master Section
- Master Compressor con On, medidor de reducción, Threshold, Ratio, Attack, Release, Make-Up y Key/Sidechain (p. 449).
- Ocho FX Sends maestros con nivel, medidor, nombre y Edit (p. 450).
- Master Inserts con bypass, cuatro rotaries, cuatro botones, patch browser y Edit; opción Inserts Pre Compressor (p. 451).
- Ocho FX Returns con Level, Pan, Meter, Edit, Mute y nombre (p. 452).
- Master Fader y medidor; Control Room separado del Master Out, selector de bus monitorizado, nivel independiente, Delay Comp y acciones Mute All Off, Solo All Off y Dim -20 dB (pp. 453–454).

### Gestión de canales
Selección múltiple, mover, copiar, duplicar, renombrar, colorear, copiar/pegar ajustes y borrar con confirmación están descritos en pp. 431–434. Las funciones deben afectar al estado real del canal, no solo a su apariencia.

### Regla de fidelidad visual
La captura aportada por el usuario es la referencia de arte para la vista inicial: un canal visible, FX Sends y Master a la derecha; controles compactos, panel gris, encabezados negros, knobs codificados por color, LED, medidores y faders. El manual determina la semántica y el comportamiento. Las secciones Input y Dynamics podrán permanecer plegadas en esta vista, conforme al sistema de secciones plegables documentado en p. 429.

### Estado y secuencia de implementación
1. Corregir la shell y fijar la geometría de referencia; un canal inicial, creación dinámica de canales y Master fija.
2. Implementar estado real por canal: nombre, color, selección, mute/solo, pan, width, level, EQ, filtros, inserts y envíos.
3. Implementar secciones plegables y Signal Path; después Dynamics y Input.
4. Implementar FX Send/Return globales, Master Compressor, Master Inserts, Master Fader y Control Room.
5. Añadir gestión de canales, automatización y routing; integrar DSP/audio solo cuando exista motor de audio.
6. QA visual lado a lado y pruebas funcionales en iPhone antes de aprobar.

No se debe declarar que los controles procesan audio hasta conectar un motor DSP real. La UI actual sigue siendo una reconstrucción inicial.


## Reason 10.3 Main Mixer — manual fidelity pass

Fuente primaria: **Reason 10.3 Operation Manual**, capítulo 17, páginas impresas 423–454 (con referencia complementaria a Send FX, páginas 459–464).

### Estructura preservada
- Master Section fija a la derecha; canales regulares desplazables horizontalmente.
- Canal: Input, Dynamics, EQ, Inserts, FX Sends y Fader; encabezados disponibles y secciones plegables para no eliminar funciones.
- EQ de cuatro bandas: HF/LF con selección Bell/Shelf y HMF/LMF paramétricas con Q; LPF, HPF y filtros sidechain.
- Input Gain, Invert Phase y Signal Path (Insert Pre / Dyn Post EQ / Filters to Dyn S/C).
- Dynamics: Compressor/Limiter y Gate/Expander con controles separados.
- Inserts por canal y Master Inserts, con bypass y controles asignables.
- Ocho Master FX Sends y ocho FX Returns; retornos con Level, Pan, Meter, Edit y Mute en la especificación.
- Master Compressor, Master Fader, Meter, Control Room Out, Delay Compensation y Master Header (SEQ/RACK, Mute/Solo All Off, DIM -20 dB).
- Navegación de canal a Rack/Sequencer.

### Implementación visual
La distribución CSS se ajustó para una columna Master fija y strips horizontales compactas. Los paneles Input/Dynamics y FX Sends por canal se conservan plegables; no se eliminan para ganar espacio. Se ajustaron gradientes y relieve de knobs, botones, cabeceras y medidores a las ilustraciones del manual. El arte de las ilustraciones del PDF se usó como referencia de diseño; los controles siguen siendo elementos HTML interactivos y no una captura estática superpuesta.

### Estado técnico
Esta fase es reconstrucción de interfaz y estado visual. No declara procesamiento DSP, routing de audio, dispositivos FX cargables ni medidores de señal reales. La equivalencia pixel-perfect con la referencia del usuario requiere validación en el navegador móvil.

## Sequencer hardening · 11 Dec 2026

- New sessions start with an empty Audio 1 track; untouched demo seed data is migrated safely without overwriting edited sessions.
- The mobile Inspector opens as an overlay and exposes its expanded state to assistive technology.
- The Song View ruler and lane grid show beat subdivisions.
- GitHub Pages artifacts are uniquely named per workflow run and attempt to make deployment retries deterministic.
