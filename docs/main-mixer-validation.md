# Main Mixer — validación de fidelidad Reason 10.3 y acabado SSL 9000 J

Fecha: 2026-11-30
Rama: `feature/spectrum-eq-floating-window`
Plataforma activa: iPhone 11 · Safari/Chrome
Referencia funcional primaria: Reason 10.3 Operation Manual, páginas impresas 435–454.
Referencia estética secundaria: SSL 9000 J (inspiración visual; no copiar assets ni sustituir la arquitectura Reason).

## Alcance de esta validación

Este documento prepara la verificación del cambio CSS SSL 9000 J. No certifica todavía fidelidad visual ni funcional, no publica a GitHub Pages y no integra a `main`.

## Contrato funcional extraído del manual

- Input: Input Gain ±18 dB, Invert Phase y Signal Path.
- Signal Path: orden por defecto Dynamics → EQ → Insert FX; opciones Insert Pre y Dyn Post EQ; Filters to Dyn S/C.
- Dynamics: Compressor/Limiter y Gate/Expander independientes. Compressor: On, Ratio 1:1–∞:1, Peak, Threshold −52–0 dB, Release 100–1000 ms, Fast y medidor de reducción. Gate: On, Range 0 a −40 dB, Exp, Threshold −52–0 dB, Release 100–1000 ms, Fast, Hold 0–4000 ms y medidor.
- EQ: HPF 20 Hz–4 kHz con pendiente 18 dB/oct; LPF 100 Hz–20 kHz con pendiente 12 dB/oct; EQ On independiente de HPF/LPF; E Mode; HF shelf 1.5–22 kHz ±20 dB y HF Bell; HMF 600 Hz–7 kHz, ±20 dB, Q 0.70–2.50; LMF 200 Hz–2 kHz, ±20 dB, Q 0.70–2.50; LF shelf 40–600 Hz, ±20 dB y LF Bell.
- Spectrum EQ: analizador pre-fader; canal seleccionable y Follow Selection; puntos sincronizados en tiempo real con controles de channel strip; Shift restringe eje; Ctrl/Cmd-clic resetea Gain; Alt/Option modifica Q; Master solo muestra espectro, sin controles EQ/filtros.
- Fader: Mute, Solo, fader, medidor mono/estéreo y Output Bus Selector; Channel Header fijo con Edit Focus, Remote Base indicator, RACK y SEQ.
- Master: Master Compressor con rangos/valores discretos del manual; ocho FX Sends; Master Inserts con cuatro knobs/botones programables, bypass, patch browser y Inserts Pre Compressor; FX Returns con Level, Pan, Meter, Edit, Mute y nombre; Master Fader, Meter Mode VU/Peak/PPM, Reset, Spectrum Analyzer, Control Room monitor selector, nivel y Delay Comp; Master Header con SEQ/RACK, Mute All Off, Solo All Off y DIM −20 dB.

## Comprobaciones automáticas

El workflow `Reason V1 CI` ejecuta `npm run check` y verifica que `index.html` no esté vacío. Esto comprueba sintaxis de los módulos JavaScript incluidos en el script; no valida DSP, ruteo, respuesta de audio, fidelidad gráfica ni QA táctil.

## Criterios de aceptación visual móvil

- [ ] La identidad SSL 9000 J se percibe sin alterar el orden ni la nomenclatura Reason 10.3.
- [ ] El ancho y proporciones de las tiras se conservan; el Mixer permite desplazamiento horizontal.
- [ ] No hay controles recortados, superpuestos ni inaccesibles en iPhone 11.
- [ ] Contraste y estados ON/OFF son distinguibles con luz normal y baja.
- [ ] El Master mantiene sus secciones y su header utilizables en viewport móvil.


## Requisito visual vinculante — geometría fija de canales y arte 2D/3D

Decisión del usuario (30 NOV 2026):

- Los channel strips deben conservarse siempre delgados/estrechos, tanto con el iPhone en orientación vertical como horizontal.
- **No adaptar el ancho de los canales al viewport**: no estirar, ensanchar ni comprimir proporcionalmente las tiras para llenar la pantalla. El viewport cambia el área visible, no la geometría del hardware.
- Mantener dimensiones intrínsecas, proporciones y densidad visual de cada strip; en ambas orientaciones se navega mediante desplazamiento horizontal cuando no caben todos los canales.
- Conservar el tamaño relativo y el arte de los controles (knobs, faders, botones, LEDs, medidores, etiquetas y paneles). No convertir los strips en tarjetas grandes ni simplificar el hardware para hacerlo responsive.
- La dirección artística debe ser muy fiel a Reason, hermosa y casi realista, en un acabado híbrido 2D/3D: profundidad, volumen, materiales, iluminación y sombras sutiles, sin perder la lectura limpia ni la precisión de una interfaz de audio profesional.
- La adaptación móvil debe actuar sobre el viewport, navegación y áreas visibles; nunca deformar el hardware.

### Criterios visuales añadidos

- [ ] Ancho de cada channel strip constante en portrait y landscape.
- [ ] Altura, proporción y escala de controles consistentes entre orientaciones.
- [ ] Scroll horizontal accesible y fluido; sin auto-fit ni distribución que ensanche canales.
- [ ] Arte híbrido 2D/3D coherente, con materiales y volumen realistas; sin aspecto plano genérico ni exageración caricaturesca.
- [ ] Ningún cambio de orientación altera el tamaño intrínseco de los canales o sus controles.

## Criterios de aceptación funcional

- [ ] Cada control expuesto tiene parámetro y acción reales, no solo respuesta visual.
- [ ] Rangos, valores discretos y modos coinciden con el manual.
- [ ] Signal Path cambia realmente el orden de procesamiento.
- [ ] Dynamics, EQ, filtros, sends, returns y master processing están conectados al grafo de audio.
- [ ] Spectrum EQ refleja la respuesta real de filtros y EQ y recibe señal real pre-fader.
- [ ] Cerrar/minimizar/ocultar la ventana del Spectrum no detiene el audio ni cambia bypass.
- [ ] El Master Spectrum no presenta controles de EQ inexistentes en el Master Section.

## Estado

Pendiente de CI de esta rama y de revisión visual/táctil en iPhone 11. No integrar ni desplegar hasta que los criterios aplicables se verifiquen con evidencia.
