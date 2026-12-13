# Generador de prompts GIFT de verdadero o falso

Formulario de 5 campos que arma un prompt para pedirle a una IA (ChatGPT, Gemini, Claude...) preguntas de verdadero o falso en formato GIFT. El docente ve el prompt completo mientras escribe, con una anotación plegable por sección, para aprender prompting al usarlo.

La especificación completa está en `Especificación — Generador de prompts GIFT de verdadero falso.md`. Es la fuente de verdad del texto del prompt, la plantilla, los ejemplos y las anotaciones.

Estado: terminado. Faltan las pruebas del prompt con IA reales (plan de pruebas de la especificación, las hace el docente).

## Independiente del generador de opción múltiple

Nació como copia del generador de opción múltiple (`opcion-multiple/`), pero es una herramienta aparte: **no comparte archivos con ella** (decisión del docente: se prefiere la redundancia a la reutilización). Los textos que hoy coinciden (ROL, CONTEXTO, NIVEL...) pueden cambiar en una sin tocar la otra. Un arreglo en una no se copia a la otra salvo que se pida.

## Cómo está hecho

- `prompt.js`: **solo texto**. Secciones del prompt con su anotación, líneas de niveles cognitivos, textos de dificultad, la plantilla GIFT y los tres ejemplos.
  - Los textos van en plantillas etiquetadas `` T`...` ``, que conservan las barras invertidas (`\=`, `\{`). Una comilla invertida dentro del texto se escribe `` \` ``.
  - Marcadores de la herramienta: `«TEMA»`, `«NÚMERO DE PREGUNTAS»`, `«DESCRIPCIÓN DE LOS ESTUDIANTES»`, `«INSTRUCCIÓN DE NIVELES COGNITIVOS»`, `«DIFICULTAD»`, `«EJEMPLOS»` y `«PLANTILLA GIFT»`. Las comillas angulares evitan que un reemplazo toque los marcadores de la plantilla GIFT (`[AFIRMACIÓN]`, `[T O F]`...), que llena la IA.
- `app.js`: lee el formulario, valida, arma el prompt y lo pinta.
  - La plantilla y los ejemplos son fijos: se insertan completos, sin recorte (no hay número de opciones).
  - `armar()` divide cada sección en partes (texto fijo y marcadores). De ahí salen `textoPlano()`, lo que se copia, y `pintar()`, la vista previa, construida con nodos y `textContent` (sin HTML, sin DOMPurify).
  - El botón Copiar usa `aria-disabled` para que se pueda enfocar: si falta algo, muestra los mensajes y lleva al primer campo que falta. Al copiar vuelve a armar el prompt; si la copia falla, lo dice en un mensaje fijo.
  - `SECCIONES_DE` dice qué secciones resalta cada campo al enfocarlo. Solo se desplaza la vista previa, nunca la página.
  - Borrador del formulario en `localStorage` con la clave `falso-verdadero-borrador` (se conserva el nombre de la carpeta anterior para no perder borradores).
- Colores de la vista previa: marcador vacío en `--accsoft` con borde punteado `--acc` (la especificación dice amarillo, pero la marca no lo tiene); valor del formulario subrayado en naranja; sección incompleta en `--soft`; sección activa con borde `--acc`.
- El paso al Editor GIFT es un enlace en el bloque "Siguiente paso" (`#sigue`), que aparece bajo el formulario después de copiar, no un botón en la cabecera.

## Pautas

- El texto del prompt, la plantilla, los ejemplos y las anotaciones se copian **exactamente** de la especificación. Si cambia la especificación, se cambia `prompt.js` y se vuelve a comparar.
- Diferencias deliberadas con la especificación: la anotación de CONTEXTO dice "afirmaciones falsas creíbles" (en la especificación remitía a la de opción múltiple, que habla de respuestas incorrectas), y en la anotación de ESCAPE se muestra `~` y no `\~`.
- Criterios para comprobar un cambio: el texto copiado conserva `\=`, `\{`, `\}`, no tiene `«»`, conserva los marcadores de la plantilla y de la lista de datos, y `[NÚMERO DE PREGUNTAS]` se llena en TAREA y en la regla 8 de FORMATO.
