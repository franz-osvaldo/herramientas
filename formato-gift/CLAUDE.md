# Editor GIFT

Editor para escribir preguntas en formato GIFT (el formato de texto que Moodle importa en su banco de preguntas). Sigue el mismo patrón que `../markdown/`: código a la izquierda y, a la derecha, una vista previa de las preguntas como las vería el estudiante.

Estado: en desarrollo. `index.html` y `manual.html` están adaptados a medias desde el editor Markdown y todavía falta `app.js`. El alcance detallado se define en modo plan antes de programar.

## Pautas

- Toma `../markdown/app.js` como referencia para las partes comunes: barra de herramientas, atajos, abrir, copiar, descargar y borrador en `localStorage` (clave `editor-gift-borrador`).
- Lo que más ayuda al docente son los errores claros: el número de línea y qué hacer, por ejemplo "Falta cerrar la llave `}` de la pregunta que empieza en la línea 12". Moodle rechaza los archivos con errores sin explicar el motivo.
- El archivo se descarga en UTF-8 con extensión `.gift` o `.txt`.
- Los caracteres especiales de GIFT (`~ = # { } :`) se escapan con `\` dentro del texto de las preguntas.
