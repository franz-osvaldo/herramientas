# Generador de prompts GIFT de opción múltiple

Formulario de 6 campos que arma un prompt para pedirle a una IA (ChatGPT, Gemini, Claude...) preguntas de opción múltiple en formato GIFT. El docente ve el prompt completo mientras escribe, con una anotación plegable por sección, para aprender prompting al usarlo.

La especificación completa está en `Especificación — Generador de prompts GIFT de opción múltiple.md`. Es la fuente de verdad del texto del prompt, los ejemplos y las anotaciones.

Estado: terminado. Faltan las pruebas del prompt con IA reales (plan de pruebas de la especificación, las hace el docente).

## Cómo está hecho

- `prompt.js`: **solo texto**, separado de la lógica para ajustarlo después de las pruebas. Secciones del prompt con su anotación, líneas de niveles cognitivos, textos de dificultad, piezas de la plantilla GIFT y los tres ejemplos con 5 opciones.
  - Los textos van en plantillas etiquetadas `` T`...` ``, que conservan las barras invertidas (`\=`, `\{`). Una comilla invertida dentro del texto se escribe `` \` ``.
  - Marcadores de la herramienta: `«TEMA»`, `«NÚMERO DE PREGUNTAS»`, `«NÚMERO DE OPCIONES»`, `«DESCRIPCIÓN DE LOS ESTUDIANTES»`, `«INSTRUCCIÓN DE NIVELES COGNITIVOS»`, `«DIFICULTAD»`, `«EJEMPLOS»` y `«PLANTILLA GIFT»`. Las comillas angulares evitan que un reemplazo toque los marcadores de la plantilla GIFT (`[ENUNCIADO DE LA PREGUNTA]`...), que llena la IA.
- `app.js`: lee el formulario, valida, arma el prompt y lo pinta.
  - `armar()` divide cada sección en partes (texto fijo y marcadores). De ahí salen dos cosas: `textoPlano()`, lo que se copia, y `pintar()`, la vista previa. La vista previa se construye con nodos y `textContent`, sin HTML, así que no hace falta DOMPurify.
  - Recorte de ejemplos (`recortar`): conserva la correcta, las primeras N−1 líneas `~` y la retroalimentación general. Por eso, en `prompt.js`, las incorrectas van de más a menos creíble.
  - El botón Copiar usa `aria-disabled` (no `disabled`) para que se pueda enfocar: si falta algo, al pulsarlo muestra los mensajes y lleva al primer campo que falta. Los mensajes aparecen al salir de un campo o al pulsar Copiar, no al cargar.
  - `SECCIONES_DE` dice qué secciones resalta cada campo al enfocarlo. Solo se desplaza la vista previa, nunca la página.
  - Borrador del formulario en `localStorage` con la clave `prompt-gift-borrador` (se conserva el nombre de la carpeta anterior para no perder borradores).
- Colores de la vista previa: marcador vacío en `--accsoft` con borde punteado `--acc` (la marca no tiene amarillo, se decidió así); valor del formulario subrayado en naranja; sección incompleta en `--soft`; sección activa con borde `--acc`.
- El paso al Editor GIFT es solo un enlace, en el bloque "Siguiente paso" (`#sigue`) que aparece bajo el formulario después de copiar. No va en la cabecera junto a Copiar, porque parecía que el editor servía para el prompt: el editor revisa la respuesta de la IA, no el prompt. Se descartó escribir en `editor-gift-borrador` para no borrar un borrador que el docente tenga a medias.

## Pautas

- El texto del prompt, los ejemplos y las anotaciones se copian **exactamente** de la especificación. No se reformulan. Si cambia la especificación, se cambia `prompt.js` y se vuelve a comparar.
- Única diferencia deliberada: en la anotación de ESCAPE se muestra `~` y no `\~`, que era un resto de la exportación a Markdown.
- Criterios para comprobar un cambio (los de la especificación): con 3, 4 y 5 opciones, la plantilla y los tres ejemplos tienen esa cantidad; el texto copiado conserva `\=`, `\{`, `\}`, no tiene `«»` y conserva los marcadores de la plantilla GIFT.
