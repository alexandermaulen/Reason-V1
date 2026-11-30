# Spectrum EQ — segmento flotante móvil

Estado: aprobado por el usuario para implementación en Reason V1 (iPhone 11). Esta ficha define alcance; no certifica que el módulo esté implementado.

## Objetivo

Reemplazar el Spectrum EQ actual de cuatro bandas por un ecualizador paramétrico inspirado funcionalmente en FabFilter Pro-Q 3, con curva que represente la respuesta real del motor, analizador de espectro y edición táctil directa.

## Requisitos funcionales

- Bandas paramétricas independientes con frecuencia, ganancia y Q.
- Tipos de banda: Bell/Peaking, Low Shelf, High Shelf, Low Cut, High Cut y Notch.
- Pendiente configurable para filtros donde corresponda.
- Curva total calculada desde los mismos parámetros y filtros que procesan el audio; no usar una fórmula visual desconectada.
- Analizador FFT en tiempo real cuando haya señal conectada.
- Edición por arrastre y controles numéricos accesibles en iPhone.
- Bypass y EQ On/Off independientes del estado de la ventana.
- Mantener parámetros por canal y sincronización bidireccional con los controles del Mixer.

## Ciclo de vida de la ventana

- Mover mediante barra superior, limitado al viewport móvil.
- Minimizar a un acceso compacto y restaurar.
- Cerrar solo la interfaz; nunca desconectar nodos, borrar parámetros, pausar transporte ni detener reproducción.
- Reabrir conservando canal, valores, tamaño y posición.
- Al ocultar/minimizar, detener únicamente el ciclo de dibujo del analizador si hace falta ahorrar CPU; el grafo de audio permanece activo.
- Bypass es una acción de audio separada y explícita.

## Arquitectura y seguridad de audio

La UI no será propietaria del ciclo de vida del grafo de audio. El motor debe vivir independientemente del DOM de la ventana. Ningún handler de cerrar/minimizar/mover debe llamar a disconnect(), close() de AudioContext, pause() del transporte ni modificar bypass.

## Hallazgos de la inspección inicial

- `src/audio/spectrum-engine.js` actualmente crea cuatro BiquadFilterNode y conecta el analizador dentro de cada canal.
- `src/core/app.js` mantiene los cuatro puntos visuales y la ventana Spectrum; el cierre actual oculta la ventana y cancela el frame de dibujo. Hay que garantizar explícitamente que no afecta el grafo de audio.
- La curva actual se calcula con aproximaciones separadas de los nodos Web Audio; no garantiza coincidencia matemática con la respuesta real.
- El analizador solo muestra datos útiles cuando existe una fuente conectada al canal.
- La lectura actual de `src/core/app.js` contiene una secuencia literal `\n` en un handler de cambio, que debe corregirse como bloqueo de sintaxis antes de validar el módulo.

## Orden de implementación

1. Reparar el bloqueo de sintaxis existente en la rama de trabajo y ejecutar `npm run check`.
2. Separar estado/grafo de audio de la ventana y probar cerrar/minimizar sin interrumpir reproducción.
3. Implementar bandas paramétricas y curva de respuesta compartiendo parámetros reales.
4. Añadir controles numéricos, interacción táctil y tipos/pendientes.
5. Verificar FFT con una fuente conectada, estados sin señal y recuperación de ventana.
6. Ejecutar CI y publicar solo después de validar el candidato; QA final en iPhone 11.

## Criterios de aceptación

- [ ] Curva coincide con la respuesta de los filtros configurados.
- [ ] Frecuencia, Gain y Q se sincronizan entre puntos, controles numéricos y Mixer.
- [ ] Analizador muestra espectro cuando existe señal y un estado claro cuando no existe.
- [ ] Mover, minimizar, restaurar y cerrar no interrumpen audio ni transporte.
- [ ] Reabrir restaura parámetros y contexto.
- [ ] Bypass y EQ On/Off solo cambian el procesamiento cuando el usuario los activa.
- [ ] Interfaz utilizable en viewport de iPhone 11.
- [ ] `npm run check`, CI y despliegue verificados; QA móvil registrado.

## Límites

Se implementará una solución propia con Web Audio API y recursos originales. La referencia es de comportamiento e interacción; no se copiarán código, assets ni elementos propietarios de FabFilter.
