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

## Estado de M2

El Main Mixer M2 permanece en el PR #9, rama `feature/reason10-main-mixer`, sin integrar en `main`. Su CI está verde, pero requiere QA táctil antes de su aprobación.

- PR: https://github.com/alexandermaulen/Reason-V1/pull/9
