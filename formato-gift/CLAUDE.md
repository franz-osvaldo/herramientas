# Editor GIFT

Editor para escribir preguntas en formato GIFT (el formato de texto que Moodle importa en su banco de preguntas). Sigue el mismo patrón que `../markdown/`: código a la izquierda y, a la derecha, una vista previa de las preguntas como las vería el estudiante.

Estado: terminado. Falta probar la importación de un archivo descargado en un Moodle real.

## Cómo está hecho

- `app.js` tiene, en este orden: el analizador (`parseGift`), la vista previa, el panel de errores, las herramientas de la barra y las partes comunes con el editor Markdown (abrir, copiar, descargar y el borrador en `localStorage` con la clave `editor-gift-borrador`).
- `parseGift(texto)` separa las preguntas por líneas en blanco, ignora las líneas `//` y devuelve `{ items, issues }`. Cada aviso trae `{ line, nivel: 'error' | 'aviso', msg }`. En los mensajes, lo que va entre `comillas invertidas` se muestra como código.
- Tipos: opción múltiple, varias respuestas (`~%n%`), verdadero o falso, respuesta corta, emparejamiento, numérica, palabra faltante (hay texto después de `}`), ensayo (`{}`) y descripción (sin llaves). Los demás quedan como `rota` y la vista previa pide corregir el error.
- Números de línea (`drawGutter`): una columna `aria-hidden` junto al textarea. Como el textarea parte las líneas largas, la altura de cada número se mide en una copia oculta con el mismo ancho y la misma letra, y se vuelve a medir al escribir, al cambiar el ancho y al cargar las fuentes. Las líneas con error o aviso se resaltan, y la del cursor va en negrita.
- La vista previa es estática: marca la correcta con un ícono y una etiqueta, nunca solo con color. Todo el HTML pasa por DOMPurify, y el formato `[markdown]` pasa además por `marked`.

## Pautas

- Lo que más ayuda al docente son los errores claros: el número de línea y qué hacer, por ejemplo "Falta cerrar la llave `}` de la pregunta que empieza en la línea 12". Moodle rechaza los archivos con errores sin explicar el motivo.
- **Error** solo cuando Moodle rechazaría la pregunta. **Aviso** cuando la importa pero quizá no como espera el docente (por ejemplo, porcentajes fuera de la lista de Moodle, o un `=` pegado al texto).
- El archivo se descarga en UTF-8 con extensión `.gift`, y se pueden abrir archivos `.gift` y `.txt`.
- Los caracteres especiales de GIFT (`~ = # { } :`) se escapan con `\` dentro del texto de las preguntas. Los ejemplos del manual deben ser GIFT válido según el propio editor.
