# Reason-V1

DAW inspirado en Reason 10 — interfaz modular, racks y producción musical.

## S1 — Main workspace shell

Primera estructura modular de interfaz, basada en las cuatro áreas principales verificadas en el manual de Reason 10.3:

- **Browser** — navegación de dispositivos y librería.
- **Rack** — cadena central de dispositivos.
- **Main Mixer** — consola y channel strips.
- **Sequencer** — pistas y arreglo.
- **Transport** — controles globales integrados en el borde inferior.

### Arquitectura

- `index.html`: punto de entrada.
- `src/core/app.js`: montaje y coordinación de módulos.
- `src/ui/`: un módulo independiente por área.
- `src/styles/`: sistema visual, layout y controles.

### Estado de esta etapa

La interfaz es un esqueleto navegable con contenido demostrativo. No implementa procesamiento de audio, MIDI real, carga de dispositivos, persistencia de proyectos ni edición funcional de clips. Kong y los demás dispositivos se desarrollarán en segmentos posteriores.

### Ejecución local

Servir la raíz del repositorio mediante un servidor HTTP estático y abrir `/`. Los módulos ES deben servirse por HTTP(S), no mediante `file://`.

## Alcance fuera de S1

- Motor de audio y ruteo DSP.
- Implementación funcional de Kong.
- Compatibilidad certificada de dispositivos adicionales.
- Despliegue Cloudflare.
