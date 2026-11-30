# Reason V1 — Registro de versiones

Este directorio registra las versiones maestras aprobadas del proyecto. El historial Git sigue siendo la fuente técnica de restauración.

## V1.0 — MASTER BASE

- Estado: versión maestra inicial aprobada.
- Fecha de declaración: 2026-11-29.
- Repositorio: https://github.com/alexandermaulen/Reason-V1
- Rama de producción: `main`.
- Commit exacto de la versión maestra: `27ad1d43f0d513128608c644aa3c2a7cf93684e8`.
- Web publicada: https://alexandermaulen.github.io/Reason-V1/
- Validación CI: `Reason V1 CI` completada correctamente para este commit.
- Validación de usuario: interfaz base abierta en iPhone; navegación entre vistas y respuesta visual de Play/Stop/Record confirmadas.
- Alcance: shell principal con Browser, Rack, Mixer, Sequencer y Transport.
- Límites conocidos: no representa todavía un motor de audio, MIDI ni procesamiento DSP funcional.

### Restauración

Para recuperar exactamente esta versión, usar el commit completo indicado arriba como referencia. No mover ni sobrescribir este commit. Antes de restaurar, comprobar el estado de `main` y revisar qué cambios posteriores se perderían.

## Protocolo de versiones

1. Trabajar sobre los archivos originales del proyecto y mantener el historial Git.
2. Antes de cada cambio relevante, registrar el último commit estable.
3. Ejecutar `npm run check` y verificar `index.html`.
4. Realizar QA en iPhone cuando el cambio afecte la interfaz táctil.
5. Declarar una nueva versión maestra solo después de validar el resultado.
6. Registrar aquí la versión, commit completo, alcance, pruebas, QA y URL publicada.
7. No borrar commits ni reescribir el historial para volver atrás; usar restauraciones auditables.

## M2 — Main Mixer interactivo

- Estado: integrado en `main` mediante PR #9, squash merge.
- PR: https://github.com/alexandermaulen/Reason-V1/pull/9
- Commit de integración: `35b72e840d5eff0ecd6d6ec461e50d496e12f2da`.
- CI del head del PR `6f142431641035cec25599eb33442cba9988764a`: `Reason V1 CI` completada correctamente.
- Alcance: cuatro tiras Audio, Instrument, Bus y Master; secciones Input, Dynamics, Filters & EQ, Insert FX, FX Sends y Fader; controles HTML de interfaz.
- Límites: sin DSP, audio real, ruteo, plugins cargables, automatización ni medidores reales. No es una copia visual pixel-perfect de Reason 10.
- QA táctil en iPhone: pendiente.
- M2 no constituye una nueva versión maestra aprobada.

## Workspace — cinco modos

- Estado: implementación inicial en curso sobre `main`.
- Modos aprobados: Clásico, Rack, Sequencer, Mixer y Adaptativo.
- La navegación usa un controlador separado en `src/core/workspace.js`.
- El modo Adaptativo reorganiza paneles y conserva el ancho intrínseco de las tiras del Mixer; falta QA en móvil/tablet.
