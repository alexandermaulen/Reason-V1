# Reason V1 — Guion maestro del Sequencer
## Borrador de extracción del Reason 10 Operation Manual

**Estado:** borrador de análisis; no es todavía la especificación final ni una implementación.
**Objetivo:** documentar la organización, funciones, comportamientos y atajos del Sequencer de Reason 10 para después diseñar una versión limpia y coherente en Reason V1.
**Criterio:** conservar primero los nombres originales en inglés. La traducción y normalización se hará en una segunda etapa.

## 1. Mapa de la interfaz (Song View)

| Nombre original | Función documentada | Nota para Reason V1 |
|---|---|---|
| Sequencer Area | Área principal para grabar, editar y organizar la canción. | Contenedor principal del módulo. |
| Toolbar | Selección de herramientas de edición. | Barra superior de herramientas. |
| Edit Mode buttons | Acceso a modos de edición de audio: Slice Edit, Pitch Edit y Comp Edit. | Mantener separados de las herramientas generales. |
| Inspector | Muestra controles contextuales según selección. | Panel contextual; cambia con el objeto seleccionado. |
| Track List | Lista y selección de pistas. | Columna izquierda. |
| Ruler | Línea de tiempo musical; muestra posición, localizadores y marcador final. | Regla horizontal con compases y marcadores. |
| Blocks Track | Pista especial para automatizar qué Blocks se reproducen. | Solo si Blocks está habilitado. |
| Edit/Arrangement Pane | Área donde se muestran y editan clips y eventos. | Superficie principal de arreglo. |
| Lanes | Carriles paralelos dentro de una pista. | Una pista puede contener varios lanes. |
| Song Navigator | Vista general y navegación horizontal del arreglo. | Navegador inferior. |
| Transport Panel | Controles de reproducción, grabación, tempo y posición. | Transporte global coordinado con la playlist. |

## 2. Modos de trabajo

### Arrange Mode / Song View
- Vista normal para trabajar en el arreglo general.
- Permite ver el contenido de las pistas y organizar la canción.
- Es el espacio principal para mover y organizar clips.

### Edit Mode
- Se utiliza para editar el contenido interno de clips.
- El Edit Pane muestra información detallada de una pista o lane a la vez.
- Permite editar eventos individuales dentro de los clips.
- Abrir un Note Clip o Comp Audio Clip con doble clic puede cambiar automáticamente a Edit Mode.
- Single Take Audio Clips y Parameter Automation Clips pueden abrirse para edición inline en Arrange Mode.

### Blocks View
- Permite organizar secciones completas de canción mediante Blocks.
- Los Blocks pueden reutilizarse a lo largo del arreglo.
- La Blocks Track aparece cuando la función Blocks está habilitada.
- El cambio Song/Blocks se realiza con el atajo B.

## 3. Jerarquía de datos

**Track → Lane → Clip → Events**

- Track: nivel superior de la jerarquía del Track List.
- Lane: carril paralelo que pertenece a una pista.
- Clip: contenedor de eventos.
- Events: datos contenidos por el clip.

Tipos de eventos mencionados por el manual:
- Audio recordings.
- Note events.
- Performance controller events.
- Parameter automation events.
- Pattern events.

Tipos de pistas descritos:
- Blocks Track.
- Transport Track.
- Audio Tracks.
- Instrument Tracks.
- Parameter Automation Lanes.
- Pattern Lanes.
- Performance Controller Lanes.

Reglas documentadas:
- Un dispositivo del Rack no puede tener más de una pista asociada en el Sequencer.
- Transport Track permanece en la parte superior y no se puede mover ni eliminar.
- Transport Track puede tener hasta dos lanes: automatización de tempo y de compás.
- Una Audio Track tiene un lane de audio con grabaciones mono o estéreo; los clips pueden contener múltiples takes y editarse en Comp Editor.

## 4. Herramientas del Sequencer

| Nombre original | Atajo | Función |
|---|---:|---|
| Selection / Arrow Tool | Q | Seleccionar y mover pistas, note lanes, clips y eventos; redimensionar clips y eventos. |
| Pencil Tool | W | Dibujar clips y eventos; editar valores de velocity en el lane correspondiente. |
| Eraser Tool | E | Eliminar clips y eventos. |
| Razor Tool | R | Dividir clips y notas; crear cortes para comping de audio. |
| Mute Tool | T | Silenciar clips del arreglo o lanes en Block Automation Clips. |
| Magnifying Glass Tool | Y | Acercar y alejar horizontal y verticalmente el Arrange Pane. |
| Hand Tool | U | Navegar y desplazar el área de edición/arreglo. |

Comportamientos adicionales documentados:
- La herramienta activa puede cambiarse temporalmente mediante modificadores del teclado.
- En determinados contextos Alt (Windows) o Cmd (Mac) cambia temporalmente a la herramienta alternativa.
- En el editor de audio, la herramienta temporal puede variar según el modo de edición.

## 5. Edit Mode buttons y modos de audio

| Nombre original | Propósito |
|---|---|
| Slice Edit | Editar cortes/segmentos de audio en Single Take clips. |
| Pitch Edit | Editar/corregir el tono de material de audio compatible. |
| Comp Edit | Seleccionar y organizar tomas/segmentos de audio para construir una composición final. |

Estos modos son específicos de edición de audio; no deben confundirse con Pointer, Pencil, Eraser o Razor.

## 6. Inspector y Snap

El Inspector es contextual y puede mostrar, entre otros:
- Snap on/off.
- Snap value / Bar.
- Position.
- Length.
- Fade In.
- Fade Out.

El manual distingue el Snap usado para organizar clips del Snap usado al editar contenido interno de clips. Las configuraciones pueden ser independientes según el modo.

Los displays Position y Length trabajan con posición musical y subdivisiones; no deben reducirse a números de compás simples en la implementación final.

## 7. Regla temporal y navegación

Ruler:
- Song Position Pointer: posición actual o punto desde el que comenzará la reproducción.
- Left Loop Locator (L).
- Right Loop Locator (R).
- Song End Marker (E).

Los marcadores se pueden mover desde la regla arrastrando sus indicadores, no simplemente sus líneas. La posición también puede cambiarse desde displays del transporte.

Song Navigator:
- Presenta una vista general del arreglo.
- Permite desplazamiento horizontal.
- Sus controles permiten modificar el zoom horizontal y la zona visible.

## 8. Operaciones y edición documentadas

Atajos del manual Reason 10:
| Acción | Atajo |
|---|---|
| Toggle Arrange/Edit Mode | Shift+Tab o Ctrl/Cmd+E |
| Toggle Song/Blocks View | B |
| Open selected clip for editing | Return |
| Close open clip | Esc |
| Quantize | Ctrl/Cmd+K |
| Duplicate Track & Device | Ctrl/Cmd+D |
| Join selected Clips on the same lane | Ctrl/Cmd+J |
| Merge Note Lanes on Tracks | Ctrl/Cmd+R |
| Mute/Unmute selected Clips | M |
| Snap on/off | S |
| Horizontal zoom in | H o Ctrl/Cmd++ |
| Horizontal zoom out | G o Ctrl/Cmd+- |
| Zoom To Selection / Show All | Z |
| Follow Song on/off | F |
| Select all (contextual) | Ctrl/Cmd+A |
| Cut | Ctrl/Cmd+X |
| Copy | Ctrl/Cmd+C |
| Paste | Ctrl/Cmd+V |

Modificadores documentados:
- Shift + mover: restringe la dirección de movimiento horizontal o vertical.
- Alt/Ctrl + mover: copia datos en vez de moverlos (según sistema operativo).
- Shift + rueda: desplazamiento horizontal.
- Ctrl/Cmd + rueda: zoom vertical.
- Shift + Ctrl/Cmd + rueda: zoom horizontal.
- Alt/Ctrl + clic en la regla: establece Left Locator.
- Cmd/Alt + clic en la regla: establece Right Locator.
- Shift + clic en la regla: establece End Marker.
- Shift + arrastrar handles del Song Navigator: zoom horizontal y/o desplazamiento.

## 9. Atajos de transporte relacionados con el Sequencer

| Acción | Atajo |
|---|---|
| Play | Enter del teclado numérico |
| Stop / volver a posición inicial | Shift+Return o numpad 0 |
| Toggle Stop/Play | Spacebar |
| Record | Ctrl/Cmd+Return o numpad * |
| Rewind | Numpad 4 |
| Fast Forward | Numpad 5 |
| Go to Loop Start | Alt/Option + Left o numpad 1 |
| Go to Loop End | Alt/Option + Right o numpad 2 |
| Move forward one Bar | Numpad 8 |
| Go back one Bar | Numpad 7 |
| Tempo Up / Down | Numpad + / - |
| Loop on/off | L o numpad / |
| Set Loop Locators around selected clips | Ctrl/Cmd+L |
| Set locators around selection and play loop | P |
| Metronome click on/off | C o numpad 9 |
| Metronome Pre-count on/off | Ctrl/Cmd+P |

## 10. Reglas de selección y edición múltiple

- Se pueden seleccionar múltiples clips/eventos mediante modificadores y selección.
- Shift permite seleccionar rangos en determinados contextos/plataformas.
- Los modificadores pueden cambiar el comportamiento de selección, movimiento y copia.
- La especificación final deberá definir selección simple, aditiva, por rango y por región, sin asumir que todas son idénticas entre sistemas.

## 11. Elementos que requieren extracción detallada adicional

No dar por cerrados hasta revisar sus capítulos completos en el Operation Manual:
- Recording in the Sequencer.
- Audio Editing in the Sequencer.
- Note and Automation Editing.
- Arranging in the Sequencer.
- Working with Blocks in the Sequencer.
- Track details y Lane details.
- Clip basics y Clip types.
- Inspector details y subticks.
- Tempo automation y time signature automation.
- Performance controller recording/editing.
- Audio takes, Slice Edit, Pitch Edit y Comp Editor.
- Quantize, snap y edición de velocity.
- Funciones de teclado específicas de cada editor.

## 12. Normalización futura para Reason V1

No traducir todavía. En la fase de limpieza crear una tabla de cuatro columnas:
1. Reason 10 original (English).
2. Nombre funcional elegido para Reason V1.
3. Etiqueta visible en interfaz (idioma acordado).
4. Identificador interno de código (estable, sin espacios y preferiblemente inglés).

Reglas:
- El código tendrá identificadores técnicos estables en inglés (por ejemplo `track`, `lane`, `clip`, `event`, `snap`, `locator`).
- La interfaz podrá localizarse al español sin renombrar identificadores ni romper datos.
- Los nombres originales del manual quedarán conservados como referencia.
- No inventar funciones que no estén respaldadas por el manual o por una decisión aprobada.
- Separar funciones nativas de Reason 10 de mejoras propuestas para Reason V1.
- Cada función tendrá estado: pendiente de especificar, especificada, implementada, probada.

## 13. Fuentes de trabajo

- Reason 10.1 Operation Manual — Sequencer Functions, capítulo que comienza en la página 84:
  https://cdn.propellerheads.se/Reason10/Manuals/Reason_101_Operation_Manual.pdf
- Reason 10 Key Commands:
  https://a.phcdn.se/Reason10/Manuals/Reason_10_Key_Commands.pdf

**Nota de precisión:** este documento es una primera extracción estructural y de atajos apoyada en el manual. No sustituye la revisión página por página de todos los capítulos enumerados en la sección 11. Las funciones no detalladas allí no deben considerarse especificadas todavía.
