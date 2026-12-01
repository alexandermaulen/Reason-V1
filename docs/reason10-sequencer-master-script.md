# Reason V1 — Guion maestro del Sequencer / Playlist
## Especificación funcional basada en Reason 10.1 Operation Manual

**Estado:** extracción consolidada para diseño e implementación; no equivale a clonación visual validada ni a código terminado.
**Fuente principal:** Reason 10.1 Operation Manual. Se conserva terminología original en inglés.
**Objetivo:** reconstruir el Sequencer de Reason 10 con su organización, modos, controles y operaciones. La implementación se hará después en limpio, separando modelo de datos, interfaz y motor de interacción.

## 0. Reglas de fidelidad
1. Reason 10.1 es la referencia. No importar silenciosamente comportamientos de Reason 11–14.
2. Los nombres en inglés son los nombres de referencia. La traducción visible se resolverá después; los identificadores internos serán técnicos y estables.
3. Distinguir funciones documentadas de propuestas propias de Reason V1.
4. No declarar implementado ni probado un comportamiento por estar descrito aquí.
5. Mantener separadas las entidades Song, Track, Lane, Clip y Event.
6. Diseñar el Sequencer para operar antes de terminar el motor de audio.
7. Esta especificación cubre Sequencer y funciones relacionadas; no rediseña Rack, Mixer ni dispositivos.

Fuentes oficiales:
- [Reason 10.1 Operation Manual (PDF)](https://cdn.propellerheads.se/Reason10/Manuals/Reason_101_Operation_Manual.pdf)
- [Reason 10 Key Commands (PDF)](https://a.phcdn.se/Reason10/Manuals/Reason_10_Key_Commands.pdf)

Capítulos/páginas impresas identificadas: Sequencer Functions 83–128; Recording in the Sequencer 129–168; Arranging in the Sequencer 169–194; Audio Editing in the Sequencer 195–228 aprox.; Note and Automation Editing comienza alrededor de p. 229; Working with Blocks in the Sequencer 299–314.

## 1. Mapa de la ventana Sequencer — Song View

| Nombre original | Responsabilidad | Elementos |
|---|---|---|
| Toolbar | Herramientas generales y modos | Arrow, Pencil, Eraser, Razor, Mute, Magnifying Glass, Hand, Speaker; Slice/Pitch/Comp Edit; Snap |
| Inspector | Propiedades contextuales | Position, Length, Fade In/Out, Level y valores de eventos |
| Track List | Estructura vertical | Tracks, lanes, nombre, color, Mute, Solo, Record Enable, Automation Record Enable |
| Ruler | Referencia temporal | Bar/Beat, Song Position Pointer, Left/Right Loop Locators, Song End Marker |
| Blocks Track | Automatización de secciones | Block Automation Clips; solo si Blocks está habilitado |
| Edit/Arrangement Pane | Superficie principal | Tracks, lanes, audio, note, automation y pattern clips |
| Scrollbars | Navegación | Desplazamiento por tracks y lanes |
| Song Navigator | Vista global | Zona visible, zoom y navegación horizontal |
| Transport Panel | Control global | Position, tempo, meter, click/pre-count, sync, transporte, Dub, Alt, Loop y locators |

La Track List queda a la izquierda; el arreglo temporal a la derecha; Ruler encima; Song Navigator debajo; Transport Panel en la zona inferior. Audio clips muestran waveform mono/estéreo; Note Clips muestran eventos tipo piano roll; Automation Clips muestran curvas; Pattern Clips muestran eventos de patrón.

**Propuesta V1:** conservar esta jerarquía espacial. Responsive/táctil será adaptación propia, no comportamiento atribuido al Reason 10 de escritorio.

## 2. Modos de trabajo

### Song View / Arrange Mode
Vista general normal. Muestra clips de todos los tracks y permite organizar el arreglo: seleccionar, mover, duplicar, cortar, unir, colorear, nombrar, mutear y redimensionar clips. Blocks Track aparece si Enable Blocks está activo. Algunos clips pueden editarse inline.

### Edit Mode
Muestra información detallada de un track o lane y permite editar eventos dentro de clips. Instrument Tracks tienen un solo Edit Mode; Audio Tracks tienen Slice Edit, Pitch Edit y Comp Edit. Note Clips y Comp Audio Clips pueden abrir Edit Mode automáticamente. Single Take Audio Clips y Parameter Automation Clips pueden abrirse inline. Acceso documentado mediante Edit buttons o Ctrl/Cmd+E; también figura Shift+Tab en los comandos.

### Blocks View
Los Blocks son secciones reutilizables de canción, con longitud y tracks definidos. Block View permite editar su contenido. Song View organiza cuándo se reproduce cada Block mediante Block Automation Clips. La Blocks Track solo aparece con Enable Blocks. El cambio Song/Blocks usa B cuando Blocks está habilitado.

Operaciones identificadas: seleccionar, renombrar, definir longitud, cambiar color, grabar y editar clips en Block View; crear, redimensionar y reasignar Block Automation Clips; mutear lanes; convertir Block Automation Clips a Song Clips y combinar ambos tipos.

**Regla:** Blocks no es una pista MIDI común ni un simple marcador.

## 3. Modelo de datos obligatorio

**Song → Track → Lane → Clip → Event**

- Song: tempo, time signature, posición, locators, tracks, Blocks y estado de transporte.
- Track: unidad estructural, asociada a dispositivo o función especial; nombre, color, orden y estados.
- Lane: carril paralelo dentro del track; define el tipo de contenido.
- Clip: contenedor temporal con posición, duración, selección, mute y propiedades propias.
- Event: nota, controlador, automatización de parámetro, patrón u otro dato compatible.

Tipos de contenido: Audio recordings; Note events; Performance Controller events; Parameter Automation events; Pattern events; Block Automation Clips; Tempo y Time Signature automation. No aplanar estos tipos en un único objeto gráfico.

## 4. Tracks y Track List

### Tipos
- **Transport Track:** especial, arriba; no se mueve ni elimina. Puede alojar Tempo y Time Signature automation; el manual indica máximo dos lanes.
- **Audio Track:** un Audio Lane con grabaciones mono/estéreo. Clips pueden contener takes y editarse en Comp Editor.
- **Instrument Track:** asociado a instrumento o dispositivo MIDI externo; contiene Note Lane(s), notas y performance controllers.
- **Mixer/Device automation:** automatiza parámetros de dispositivos o canales.
- **Pattern-based track/lane:** contiene Pattern Lane y Pattern Automation.
- **Blocks Track:** especial, condicional a Enable Blocks.

### Controles
Track name/color; Mute (M); Solo (S); Record Enable; Record Enable Parameter Automation; plegado/desplegado; selección y orden de tracks; lanes subordinados.

### Operaciones
Crear, seleccionar, mover, eliminar, duplicar/copiar, colorear, renombrar, plegar/desplegar, mutear y solo. La relación Track–Rack–Main Mixer debe persistir como vínculo del proyecto, no solo texto visual.

### Record enable
Audio recording puede habilitarse en múltiples Audio Tracks, limitado por recursos. Para notas, el caso general habilita una Note Lane; controladores Remote bloqueados a dispositivos pueden permitir grabación simultánea en varios instrumentos. Parameter Automation recording puede habilitarse en múltiples tracks. Botones activos se muestran rojos.

## 5. Lanes

| Lane type | Contenido | Representación |
|---|---|---|
| Audio Lane | Grabación de audio | Waveform mono/estéreo |
| Note Lane | Notas MIDI y datos asociados | Note Clips tipo piano roll |
| Performance Controller Lane | Mod Wheel, Pitch Bend, Aftertouch | Eventos/curvas de controlador |
| Parameter Automation Lane | Parámetros de dispositivos/canales | Automation Clips y curvas |
| Pattern Lane | Patrones de dispositivos | Pattern Clips |

Operaciones: crear/agregar, eliminar, mover Note Lanes, copiar/duplicar Note Lanes, mutear y Merge Note Lanes cuando corresponda. Mover/eliminar una lane no debe convertir silenciosamente sus eventos a otro tipo.

## 6. Clips

### Tipos y representación
- Audio Clip: caja temporal con una o dos ondas.
- Note Clip: eventos de nota en disposición piano-roll.
- Parameter Automation Clip: curvas/líneas de automatización.
- Pattern Clip: eventos de patrón.
- Block Automation Clip: asigna Blocks en Song View.

### Selección y creación
Click selecciona; clip seleccionado muestra borde destacado y handles de resize. Click en fondo deselecciona. Grabación crea clips automáticamente. Pencil dibuja clips vacíos y eventos. Doble click con Arrow crea clip vacío de longitud Snap actual; mantener y arrastrar a la derecha crea uno más largo.

### Propiedades
Position, Length, nombre/color, Mute, Level/Fades cuando aplique, Snap contextual, Takes/Comp data y Stretch & Transpose Type en audio.

### Operaciones de arreglo identificadas
Crear, seleccionar, Level/Fades, eliminar, resize/masking, masked recordings/events, tempo scaling, mover, overlap, duplicar, cut/copy/paste, nombrar, colorear, split, join, reverse, mute, merge clips en Note Lanes, Bounce in Place, Match Values, Insert bars y Remove bars.

No asumir que toda operación aplica a todo tipo de clip. Resize/masking no equivale necesariamente a destruir eventos ocultos. Join y Merge no son sinónimos: Join une clips compatibles en un lane; Merge Note Lanes consolida lanes de notas.

## 7. Toolbar y herramientas

| Herramienta | Tecla | Responsabilidad |
|---|---:|---|
| Selection / Arrow Tool | Q | Seleccionar/manipular tracks, lanes, clips y eventos |
| Pencil Tool | W | Dibujar clips y eventos |
| Eraser Tool | E | Borrar clips/eventos |
| Razor Tool | R | Cortar/dividir según contexto |
| Mute Tool | T | Mutear clips/lane content según contexto |
| Magnifying Glass Tool | Y | Zoom del área |
| Hand Tool | U | Desplazar/panear área |
| Speaker Tool | — | Audicionar slices, notas y tomas en editores compatibles |

Alternate tools: Alt (Windows) o Cmd (Mac) cambia temporalmente herramienta según contexto. Arrow puede alternar a Pencil; en ciertos contextos de audio a Speaker o Razor. Pencil puede alternar a Selection; Eraser a Pencil. No codificar un único modificador global sin considerar el editor.

Magnifying Glass hace zoom; Hand desplaza; Song Navigator navega/ajusta zoom horizontal; existen Zoom To Selection y Show All.

## 8. Snap, Ruler, Inspector y Navigator

### Snap
On/off y resolución seleccionable (Bar, 1/16, 1/8, etc.). Afecta posiciones y edición. Arrange y Edit pueden tener ajustes contextuales. No es una cuadrícula fija ni debe redondear el almacenamiento temporal.

### Ruler
Bar/Beat ruler, Song Position Pointer, Left Loop Locator (L), Right Loop Locator (R), Song End Marker (E). Los marcadores se arrastran y la posición también puede cambiarse desde controles de transporte.

### Inspector
Contextual al elemento seleccionado. En Song View puede mostrar Snap/Bar, Position, Length, Fade In, Fade Out y Level en audio. En edición de eventos expone valores propios de la selección. Position/Length admiten subticks; no redondear a compases enteros. Match Values iguala valores de elementos compatibles.

### Song Navigator
Vista general del arreglo; desplazamiento horizontal y control del rango visible/zoom. No sustituye al Ruler.

## 9. Transport Panel

Controles identificados: Record Quantize/Q Record; Quantize; Sync Mode/Clock Source; Position display musical; Time display; Click/Metronome; Pre-count; Tempo; Tap; Time Signature; Rewind; Fast Forward; Stop; Play; Record; Dub; Alt; Loop; Left Locator y Right Locator.

- **Loop mode:** reproduce/graba repetidamente entre L y R; el comportamiento de grabación cambia según audio, MIDI o automation.
- **Click:** metrónomo.
- **Pre-count:** compases de cuenta antes de grabar; durante la cuenta no se registra.
- **Dub y Alt:** modos de grabación/overdub, no botones de duplicación de clips. Las reglas varían por audio, notas y loop.

## 10. Recording in the Sequencer

### Procedimiento general
1. Configurar opcionalmente Click/Pre-count.
2. Colocar Song Position Pointer.
3. Pulsar Record.
4. Iniciar entrada en track habilitado.
5. Pulsar Stop.
6. El clip deja sombreado rojo de grabación y presenta eventos según su tipo.

Si lane está vacía, clip se crea y extiende con Song Position Pointer. Note Clip vacío se elimina al detener si no contiene notas/controladores.

### Audio
El capítulo contempla setup de Audio Track, grabación, Loop recording, overdub con Dub, duplicación de tracks mediante Alt, grabar sobre/dentro de clip existente, grabar desde Mix Channel outputs y mixdown de varias pistas. Múltiples Audio Tracks pueden grabar a la vez, limitadas por CPU/disco.

### Notes
Instrument Track vincula Master Keyboard Input y habilita Note Lane. Q Record cuantiza MIDI durante grabación a una cuadrícula. Note Clips muestran eventos tipo piano roll; sus límites pueden ajustarse al compás más cercano. Se documenta Loop recording, Dub/Alt y grabación sobre/dentro de clips. Si no hay eventos, clip vacío se elimina al detener.

### Controllers y automation
El manual distingue Performance Controller automation (Mod Wheel, Pitch Bend, Aftertouch) y Track Parameter automation. Describe controladores dentro de Note Clips, lanes/clips dedicados, Live mode durante reproducción, loop recording, múltiples lanes/tracks y Automation Cleanup.

### Pattern, tempo y meter
Pattern-based devices graban Pattern Automation con su propio tipo de lane/clip. Existe conversión a Notes. Transport Track admite Tempo y Time Signature automation como lanes especiales.

## 11. Audio Editing — tres editores

### Clip Types y Stretch/Transpose Type
Single Take y Comp Clips tienen capacidades distintas. Stretch & Transpose Type afecta estirar, transponer, cambiar tempo y modo de edición predeterminado. Se elige desde Edit menu o menú contextual. Si filas activas de Comp tienen tipos distintos, no existe un único valor común seleccionado.

### Slice Edit
Para Single Take Audio Clips. Detecta transitorios y crea Slice Markers; cada Slice es el segmento entre marcadores consecutivos. Mover marcadores warpea el audio entre vecinos sin cambiar pitch. Se pueden añadir/eliminar marcadores; desacoplarlos para moverlos sin estirar; mover, estirar y cuantizar slices. Speaker Tool audiciona slices. El manual recomienda terminar comping antes de trabajar en slice stretching.

### Pitch Edit
Corrige gráficamente pitch de audio monofónico en Single Take Clips, por ejemplo voces. No es editor general de MIDI. Detección de audio monofónico importado puede asignar Vocal Stretch Type y abrir Pitch Edit por defecto.

### Comp Edit
Compila segmentos de múltiples Takes en un clip final. Permite alternar playback entre tomas, seleccionar partes y añadir silencio para quitar ruido. Speaker Tool audiciona grabaciones individuales de Comp Rows.

### Abrir/cerrar
Doble click o seleccionar y Return abre clip. Puede abrir en modo predeterminado o elegirse desde botones Slice/Pitch/Comp. Esc cierra; Comp Editor también tiene Close.

## 12. Note and Automation Editing

### Note editing — temas del capítulo
Overview; selección; Drawing notes; Resizing; Moving; Duplicating; Cut/Copy/Paste; Quantize; Pitch/Transpose; Extract Notes to Lanes; Scale Tempo; Editing note velocity; Reverse.

Reglas de diseño: notas pertenecen a Note Clips y se editan dentro de su contexto; posición/duración usan Snap conservando subticks; pitch, velocity, quantize y selección múltiple son operaciones de evento; Extract Notes to Lanes cambia estructura; Reverse altera orden temporal conforme al comando.

### Automation editing — temas del capítulo
Editing parameter automation; drawing/deleting/reversing events; performance controller automation; Automation Cleanup; pattern automation; drawing pattern automation; moving/resizing/duplicating/deleting pattern clips; Convert Pattern Automation to Notes; tempo automation; tempo changes y audio tracks; automating time signature; mover/redimensionar/duplicar/eliminar clips de time signature automation.

Inspector permite editar valores de notas/eventos seleccionados; Match Values sincroniza valores compatibles.

**Límite:** aquí se registra el alcance y semántica general de las operaciones. Gestos exactos, rangos y excepciones de cada herramienta deben validarse en sus páginas completas antes de afirmar paridad exacta.

## 13. Arranging — catálogo de acciones
El capítulo cubre audio, note y parameter automation clips en Song View; algunas operaciones también aplican en Edit Mode si están en el mismo lane.

1. Crear clips vacíos por doble click con Arrow o dibujar con Pencil.
2. Seleccionar/deseleccionar.
3. Ajustar Level/Fades de audio.
4. Eliminar.
5. Resize/masking.
6. Masked recordings/events.
7. Tempo scale.
8. Mover.
9. Overlap.
10. Duplicar.
11. Cut/Copy/Paste.
12. Renombrar y colorear.
13. Split y Join.
14. Reverse.
15. Mute/unmute.
16. Merge clips en Note Lanes.
17. Bounce in Place.
18. Match Values.
19. Insert bars / Remove bars.

Insert/Remove bars afecta el eje temporal; requiere desplazar/ajustar datos posteriores. Bounce in Place crea resultado nuevo; conservar original hasta verificar. Overlap debe tener reglas por tipo.

## 14. Blocks
Block representa sección reutilizable con longitud y contenido. Block View edita sección; Song View usa Block Automation Clips para asignación temporal.

Block View: seleccionar, renombrar, definir longitud, cambiar color, grabar, editar y organizar clips.
Song View: crear/redimensionar/reasignar Block Automation Clips; mutear lanes; convertir a Song Clips; combinar con Song Clips.

## 15. Atajos Reason 10

### Tools / Sequencer
| Acción | Atajo |
|---|---|
| Arrow / Pencil / Eraser / Razor / Mute | Q / W / E / R / T |
| Magnifying Glass / Hand | Y / U |
| Toggle Arrange/Edit | Shift+Tab o Ctrl/Cmd+E |
| Toggle Song/Blocks | B |
| Open selected clip / Close | Return / Esc |
| Quantize | Ctrl/Cmd+K |
| Duplicate Track & Device | Ctrl/Cmd+D |
| Join clips on same lane | Ctrl/Cmd+J |
| Merge Note Lanes | Ctrl/Cmd+R |
| Mute/Unmute selected clips/notes | M |
| Snap on/off | S |
| Horizontal zoom in/out | H o Ctrl/Cmd++ / G o Ctrl/Cmd+- |
| Zoom to selection / Show all | Z |
| Follow Song | F |

### Clipboard / selection
Cut Ctrl/Cmd+X; Copy Ctrl/Cmd+C; Paste Ctrl/Cmd+V. Selección múltiple usa modificadores según plataforma/contexto; Shift/Ctrl aparecen en las reglas del manual. Alt/Option-drag duplica en contextos documentados.

### Transport
| Acción | Atajo |
|---|---|
| Play | Numpad Enter |
| Stop / return to start | Shift+Return o Numpad 0 |
| Toggle Stop/Play | Space |
| Record | Ctrl/Cmd+Return o Numpad * |
| Rewind / Fast Forward | Numpad 4 / 5 |
| Go to Loop Start/End | Alt/Option+Left/Right o Numpad 1/2 |
| Forward/Back one Bar | Numpad 8 / 7 |
| Tempo Up/Down | Numpad + / - |
| Loop on/off | L o Numpad / |
| Set loop locators around selected clips | Ctrl/Cmd+L |
| Set locators around selection and play loop | P |
| Metronome click | C o Numpad 9 |
| Metronome pre-count | Ctrl/Cmd+P |
| New Dub / New Alt | Comma o Numpad 3 / Period o Numpad 6 |

Los atajos pueden diferir entre macOS y Windows. No trasladar atajos de Reason 12–14. Validar contra PDF Reason 10 Key Commands antes de fijarlos.

## 16. Arquitectura recomendada para Reason V1

Capas:
- **Sequencer Model:** Song, Track, Lane, Clip, Event, locators, tempo/meter, Blocks.
- **Timeline Engine:** conversión musical/píxeles, Snap, zoom, scroll, selección temporal.
- **Command Layer:** acciones reversibles con validación por tipo.
- **Views:** Song View, Edit Mode, Blocks View y audio editors.
- **Inspector:** propiedades contextuales.
- **Transport Adapter:** posición, reproducción, grabación, loop, click, tempo/meter.
- **Persistence:** serialización del modelo, independiente del DOM.

Identificadores internos sugeridos: sequencer, songView, editMode, blocksView, track, lane, clip, event, audioClip, noteClip, automationClip, patternClip, blockClip, songPosition, leftLocator, rightLocator, songEndMarker, snap, inspector, songNavigator, transport.

Undo/redo debe operar sobre comandos del modelo: Create/Delete/Move/Resize, Split/Join/Duplicate, Mute, Edit Event, Quantize, Change Tempo/Meter, Insert/Remove Bars, lane operations, Block assignment y Bounce in Place.

Tiempo: almacenar posición musical como ticks/subticks o representación racional. Píxeles se calculan desde zoom/scroll. Snap afecta interacción, no la precisión almacenada. Zoom nunca altera posición/duración.

Integridad: Audio Clip no acepta Note Events; Note Clip acepta notas/controladores compatibles; Parameter Automation Clip contiene eventos de parámetro; Pattern Clip contiene eventos de patrón; Block Automation Clip asigna Blocks.

## 17. Orden de implementación limpio

S1 Song View: Toolbar, Inspector, Track List, Ruler, Arrange Pane, Navigator, Transport; proporciones contrastadas.
S2 Modelo y tracks: Song/Track/Lane, tipos y controles.
S3 Clips/timeline: tipos base, Position/Length, Snap, zoom, scroll, locators; crear/seleccionar/mover/resize/borrar.
S4 Arreglo: Split, Join, Duplicate, Cut/Copy/Paste, Color, Name, Mute, overlap/masking, Insert/Remove bars, undo/redo.
S5 Edit Mode/Note Editor: piano roll, selección, edición, quantize, transpose, velocity, reverse, lane extraction.
S6 Automation Editor: parameter, controller, pattern, tempo, meter; draw/edit/delete/reverse/cleanup.
S7 Audio Editors: Slice, Pitch, Comp; Takes, markers, stretch/transpose, audition.
S8 Blocks: Blocks View y Block Automation Clips.
S9 Transporte/grabación real: Q Record, click/pre-count, Dub/Alt, loop, sync, audio.
S10 QA: comparación visual, pruebas de acciones, persistencia, adaptación táctil.

## 18. Matriz de cobertura

| Área | Estado |
|---|---|
| Layout Song View | Mapa consolidado |
| Song/Edit/Blocks | Reglas generales consolidadas |
| Tracks y Track List | Inventario consolidado; excepciones por tipo requieren detalle |
| Lanes | Inventario consolidado |
| Clips y arreglo | Catálogo consolidado; restricciones por tipo requieren validación |
| Toolbar y atajos | Consolidado; validar PDF de comandos |
| Snap/Inspector/Ruler/Navigator | Conceptos consolidados; detalle fino pendiente |
| Recording | Flujo general consolidado; reglas avanzadas por modo pendientes |
| Audio Editing | Diferencias Slice/Pitch/Comp consolidadas; gestos avanzados pendientes |
| Note Editing | Temas y operaciones identificados; detalle fino pendiente |
| Automation Editing | Tipos y operaciones identificados; detalle fino pendiente |
| Blocks | Modelo y operaciones identificados; excepciones pendientes |
| Visual fidelity | Pendiente de comparación de capturas y medidas |

## 19. Criterios de aceptación antes de programar Playlist final
- [ ] Song View coincide con referencia Reason 10.
- [ ] Song/Edit/Blocks están separados.
- [ ] Track/Lane/Clip/Event no se mezclan.
- [ ] Herramientas tienen comportamiento y estado activo.
- [ ] Snap, Ruler, locators y Navigator comparten una línea temporal.
- [ ] Inspector cambia según selección.
- [ ] Operaciones conservan tipo, posición y eventos.
- [ ] Soporta lanes paralelas y automatización.
- [ ] Undo/redo actúa sobre modelo.
- [ ] Slice/Pitch/Comp son editores distintos.
- [ ] Blocks tiene modelo y vista propios.
- [ ] Funciones propuestas no se presentan como originales sin fuente.
- [ ] Capturas se contrastan antes de declarar fidelidad.

## 20. Idioma
Manual: nombre original en inglés. UI Reason V1: español salvo términos propios aprobados. Código: identificadores técnicos en inglés y estables. Documentación: nombre original + definición + etiqueta traducida.
Ejemplo: Song Position Pointer → “Posición de reproducción” → songPosition.
Cambiar idioma no renombra estructuras internas.

## 21. Límite y decisión de trabajo
Este documento consolida el mapa funcional y alcance de los capítulos relevantes del manual, pero no transcribe palabra por palabra cada procedimiento ni cada excepción. Antes de afirmar paridad exacta se debe validar el detalle de Note and Automation Editing, Audio Editing y Blocks, y comparar capturas originales. Los comportamientos no confirmados permanecen pendientes, sin suposiciones.

La maqueta provisional anterior queda aislada como referencia descartable. La Playlist final se reconstruirá desde este guion, con el modelo correcto primero y la interfaz después. No integrar a main ni publicar hasta superar pruebas.
