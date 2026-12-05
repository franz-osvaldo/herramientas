# Editor GIFT

Editor para escribir preguntas en formato GIFT (el formato de texto que Moodle importa en su banco de preguntas). Sigue el mismo patrón que `../markdown/`: código a la izquierda y, a la derecha, una vista previa de las preguntas como las vería el estudiante.

Estado: terminado. Falta probar la importación de un archivo descargado en un Moodle real.

## Cómo está hecho

- `app.js` tiene, en este orden: el analizador (`parseGift`), la vista previa, el panel de errores, las herramientas de la barra y las partes comunes con el editor Markdown (abrir, copiar, descargar y el borrador en `localStorage` con la clave `editor-gift-borrador`).
- `parseGift(texto)` separa las preguntas por líneas en blanco, ignora las líneas `//` y devuelve `{ items, issues }`. Cada aviso trae `{ line, nivel: 'error' | 'aviso', msg }`. En los mensajes, lo que va entre `comillas invertidas` se muestra como código.
- Tipos: opción múltiple, varias respuestas (`~%n%`), verdadero o falso, respuesta corta, emparejamiento, numérica, palabra faltante (hay texto después de `}`), ensayo (`{}`) y descripción (sin llaves). Los demás quedan como `rota` y la vista previa pide corregir el error.
- Resaltado de sintaxis (`hlClasses`, `paintHL`): el textarea va encima con el texto transparente (solo se ven el cursor y la selección) y debajo hay una capa `.hl` (`aria-hidden`) con el mismo texto coloreado, un `<div>` por línea. Se eligió en vez de CodeMirror para conservar Ctrl+Z, `execCommand`, el corrector y el funcionamiento con `file://`, sin librerías.
  - Las dos capas deben partir las líneas igual: misma letra, padding y reglas de ajuste en `.hl-in, textarea`, y el ancho de la barra de desplazamiento sumado al margen derecho de la capa (`fitHL`). No uses negrita real en el resaltado (puede cambiar el ancho de las letras): se simula con `text-shadow`.
  - Colorea como lee Moodle, no como quizá pensó el docente: un `~` sin escapar dentro de una retroalimentación sale como respuesta nueva. El texto de cada respuesta va en verde (correcta: `=` o porcentaje positivo) o naranja (incorrecta).
  - Además de los colores, la capa dibuja: una franja a la izquierda de cada pregunta (clases `rq`/`rs`/`re`/`rc`; no uses `.q`, que es de las tarjetas de la vista previa), la línea del cursor, la llave emparejada con la del cursor y el subrayado ondulado del lugar exacto de cada error o aviso.
  - Para ese subrayado, cada aviso de `parseGift` lleva `span: [inicio, fin)` en el texto completo. Al agregar un aviso, pasa el tramo como cuarto argumento de `add`, o deja que tome el de contexto (`add.ctx`, la respuesta que se está revisando). Sin tramo, el aviso solo marca la línea.
  - Se pinta en el mismo evento `input`, solo se reemplazan las líneas que cambiaron, y `paintHL` no hace nada si no cambió el texto, el cursor, el foco ni los errores. Si la vista previa tarda más de 30 ms (cientos de preguntas), espera 300 ms sin teclas antes de redibujarse.
  - Colores: variables `--hl-*` en `styles.css`, derivadas de la marca y oscurecidas con grafito en modo claro (todas con contraste de al menos 4.5:1). En alto contraste de Windows la capa se oculta y el textarea muestra el texto.
- Números de línea (`drawGutter`): una columna `aria-hidden` junto al textarea. Cada número toma la altura de su línea en la capa de colores, así que una línea larga partida en varias filas lleva un solo número. Las líneas con error o aviso se resaltan, y la del cursor va en negrita.
- La vista previa es estática: marca la correcta con un ícono y una etiqueta, nunca solo con color. Verde significa correcto y naranja, incorrecto o error, en el editor, la vista previa y el manual (`--hl-ok` y `--ok-bg`, derivadas de `--verde`). No uses el naranja de la marca (`--accsoft`) para la respuesta correcta. En la respuesta corta y la numérica (`typedList`) el estudiante escribe, así que no hay círculos para marcar: las respuestas que valen se listan como "Respuestas aceptadas" y las de 0% o negativas como "Otras respuestas"; un `*` solo (comodín de Moodle) se muestra como "Cualquier otra respuesta". Todo el HTML pasa por DOMPurify, y el formato `[markdown]` pasa además por `marked`.

## Pautas

- Lo que más ayuda al docente son los errores claros: el número de línea y qué hacer, por ejemplo "Falta cerrar la llave `}` de la pregunta que empieza en la línea 12". Moodle rechaza los archivos con errores sin explicar el motivo.
- **Error** solo cuando Moodle rechazaría la pregunta. **Aviso** cuando la importa pero quizá no como espera el docente (por ejemplo, porcentajes fuera de la lista de Moodle, o un `=` pegado al texto).
- El archivo se descarga en UTF-8 con extensión `.gift`, y se pueden abrir archivos `.gift` y `.txt`.
- Los caracteres especiales de GIFT (`~ = # { } :`) se escapan con `\` dentro del texto de las preguntas. Los ejemplos del manual deben ser GIFT válido según el propio editor.
