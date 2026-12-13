# Especificación — Generador de prompts GIFT de opción múltiple

Dec 5, 2026 · @Franz Beltran

## Propósito y alcance

La herramienta arma, a partir de un formulario de 6 campos, un prompt que pide a un LLM preguntas de opción múltiple en formato GIFT, listas para importar en Moodle. El docente ve el prompt completo, con cada sección explicada, para aprender prompting mientras lo usa.

- **Usuarios:** docentes del Módulo 5 del Diplomado TIC y TAC, profesionales de áreas diversas, sin fluidez en el uso de LLM.
- **Qué hace:** recoge los datos, arma el prompt, lo muestra con anotaciones y permite copiarlo.
- **Qué no hace:** no llama a ningún LLM, no valida la sintaxis del GIFT generado (eso lo hace el Editor GIFT del proyecto) ni verifica los datos (eso lo hace la skill de verificación).
- **Tipo de pregunta:** solo opción múltiple con una respuesta correcta. Respuesta corta queda para una versión posterior, con la misma estructura.

## Principios de diseño

Estas reglas guiaron cada decisión y sirven para evaluar cambios futuros.

1. **Una sección, una responsabilidad.** Cada sección del prompt cubre un solo aspecto: el rol no repite el tema, el contexto no lleva reglas de opciones.
2. **Cada dato del formulario aparece donde corresponde.** Un valor puede repetirse solo si lo llena la herramienta (por ejemplo, el número de opciones en TAREA y en la revisión final); nunca un dato escrito a mano que pueda contradecir al formulario.
3. **Voces fijas.** Yo = el docente que envía el prompt; tú = el modelo; ellos = los estudiantes.
4. **Cada regla importante lleva su porqué.** El importador, el orden aleatorio, los escapes y los absolutos se explican, no solo se ordenan.
5. **Los ejemplos cumplen todas las reglas del prompt.** El modelo imita los ejemplos más que las reglas; un error en un ejemplo se multiplica.
6. **Prompt transparente.** La herramienta muestra el prompt completo y explica cada sección: enseña prompting, no lo oculta.
7. **Formulario corto.** Un campo entra solo si cambia el resultado de forma visible para el docente.

## Campos del formulario

El formulario tiene 6 campos agrupados en 3 secciones del prompt. Todos son obligatorios.

| Grupo | Etiqueta | Tipo | Por defecto | Validación |
| --- | --- | --- | --- | --- |
| TAREA | Tema | Texto corto | — | No vacío |
| TAREA | Número de preguntas | Número | 5 | Entero de 1 a 10 |
| TAREA | Número de opciones por pregunta | Botones de opción: 3, 4, 5 | 4 | Uno elegido |
| CONTEXTO | ¿Quiénes son tus estudiantes? | Área de texto, 3 líneas | — | No vacío |
| NIVEL COGNITIVO | ¿Qué tipo de pensamiento quieres evaluar? | Casillas: Recordar, Comprender, Aplicar, Analizar | Comprender y Aplicar | Al menos una |
| NIVEL COGNITIVO | Dificultad | Lista: Básica, Intermedia, Avanzada, Mixta | Intermedia | Una elegida |

### Textos de ayuda

| Campo | Ayuda bajo el campo | Texto de ejemplo dentro del campo |
| --- | --- | --- |
| Tema | Sé específico. "El origen del álgebra (siglos IX al XVII)" funciona mejor que "Historia de las matemáticas". | El origen del álgebra (siglos IX al XVII) |
| Número de preguntas | Con menos preguntas por prompt, la calidad es mayor. Si necesitas más, genera varias tandas. | — |
| Número de opciones | Más opciones no significa mejor pregunta. Las investigaciones muestran que 3 opciones bien pensadas suelen funcionar tan bien como 4 o 5. Elige más solo si puedes pensar en errores creíbles para todas. | — |
| ¿Quiénes son tus estudiantes? | Incluye su nivel o año, la asignatura, qué saben o no saben, y en qué suelen confundirse. Si tu materia depende de leyes o normas de un país, indica cuál. | Estudiantes de primer año de Cálculo I, muchos con base débil en álgebra. Suelen confundir la derivada de un producto con el producto de las derivadas. |
| Nivel cognitivo | Marca uno o varios niveles. Si marcas varios, las preguntas se reparten entre ellos. | — |
| Dificultad | La dificultad depende de tus estudiantes: una pregunta "avanzada" para primer año es distinta a una para posgrado. | — |

### Ayuda de cada nivel cognitivo

| Casilla | Ayuda para el docente |
| --- | --- |
| Recordar | Reconocer datos, términos o definiciones |
| Comprender | Explicar, interpretar o dar ejemplos de una idea |
| Aplicar | Usar un concepto o procedimiento en un caso concreto |
| Analizar | Relacionar partes, comparar o encontrar causas |

### Mensajes de validación

- Tema vacío: "Escribe el tema de las preguntas."
- Estudiantes vacío: "Describe a tus estudiantes para que el modelo sepa para quién escribe las preguntas."
- Ningún nivel marcado: "Marca al menos un nivel cognitivo."

## Marcadores

El prompt tiene dos tipos de marcadores. Los de la herramienta se reemplazan antes de copiar; los de la plantilla GIFT los llena el modelo y la herramienta no los toca.

### Marcadores de la herramienta

| Marcador | Sección | Campo de origen | Regla de llenado |
| --- | --- | --- | --- |
| `[TEMA]` | TAREA | Tema | Copia directa |
| `[NÚMERO DE PREGUNTAS]` | TAREA y FORMATO (regla 6) | Número de preguntas | Copia directa, en los dos lugares |
| `[NÚMERO DE OPCIONES]` | TAREA y FORMATO (regla 6) | Número de opciones | Copia directa, en los dos lugares |
| `[DESCRIPCIÓN DE LOS ESTUDIANTES]` | CONTEXTO | ¿Quiénes son tus estudiantes? | Copia directa |
| `[INSTRUCCIÓN DE NIVELES COGNITIVOS]` | NIVEL COGNITIVO | Nivel cognitivo | Bloque generado (ver la sección siguiente) |
| `[DIFICULTAD]` | NIVEL COGNITIVO | Dificultad | Traducción según la tabla de abajo |

| Dificultad elegida | Texto insertado |
| --- | --- |
| Básica | básica |
| Intermedia | intermedia |
| Avanzada | avanzada |
| Mixta | mixta (combina preguntas básicas, intermedias y avanzadas) |

**Implementación:** en el código, guardar estos marcadores con una notación interna distinta (por ejemplo `«TEMA»`) para que un reemplazo nunca toque los de la plantilla GIFT. En la vista previa se muestran resaltados en amarillo mientras su campo esté vacío.

### Marcadores de la plantilla GIFT (no se tocan)

`[NIVEL COGNITIVO]`, `[CONCEPTO EVALUADO]`, `[ENUNCIADO DE LA PREGUNTA]`, `[RESPUESTA CORRECTA]`, `[RESPUESTA INCORRECTA n]`, `[COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA CORRECTA]`, `[COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA INCORRECTA]`, `[RETROALIMENTACIÓN GENERAL]`, `[TÍTULO DE LA PREGUNTA]` y `[DATOS VERIFICABLES DE ESA PREGUNTA]`.

## Bloques generados

Tres partes del prompt no se copian de un campo: la herramienta las construye con lógica propia.

### 1. Instrucción de niveles cognitivos

Reemplaza a `[INSTRUCCIÓN DE NIVELES COGNITIVOS]`. Primera línea según cuántas casillas estén marcadas:

- Varias: "Distribuye las preguntas de forma equilibrada entre estos niveles cognitivos:"
- Una: "Todas las preguntas deben corresponder a este nivel cognitivo:"

Después, una línea por casilla marcada, en este orden:

| Casilla | Línea insertada |
| --- | --- |
| Recordar | - Recordar: pide reconocer un dato, término o definición. |
| Comprender | - Comprender: pide interpretar, clasificar o identificar un ejemplo de un concepto, con palabras distintas a las del material. |
| Aplicar | - Aplicar: plantea un caso o problema nuevo en el que haya que usar un concepto o procedimiento. |
| Analizar | - Analizar: pide comparar, relacionar o identificar causas o diferencias entre elementos. |

### 2. Plantilla GIFT

Se genera con N = número de opciones: la línea de la respuesta correcta, N−1 líneas `~[RESPUESTA INCORRECTA n]` numeradas de 1 a N−1, y la retroalimentación general. Ejemplo para N = 3:

```
::[NIVEL COGNITIVO]-[CONCEPTO EVALUADO]::
[ENUNCIADO DE LA PREGUNTA]{
    =[RESPUESTA CORRECTA] # [COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA CORRECTA]
    ~[RESPUESTA INCORRECTA 1] # [COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA INCORRECTA]
    ~[RESPUESTA INCORRECTA 2] # [COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA INCORRECTA]
    #### [RETROALIMENTACIÓN GENERAL]
}
```

### 3. Recorte de los ejemplos

Cada ejemplo se guarda con 5 opciones: la correcta primero y los distractores ordenados de más a menos creíble. La herramienta conserva la correcta y los primeros N−1 distractores, y descarta el resto. La retroalimentación general se conserva siempre.

## Texto del prompt

Este es el texto que arma la herramienta. Los marcadores entre corchetes de la tabla anterior se reemplazan con el formulario; las líneas `«BLOQUE: …»` se sustituyen por los bloques generados.

```
# PREGUNTAS DE OPCIÓN MÚLTIPLE

## ROL
Actúa como un diseñador instruccional experto en evaluación del aprendizaje y en la creación de cuestionarios para Moodle.

## TAREA
Genera [NÚMERO DE PREGUNTAS] preguntas de opción múltiple en formato GIFT para Moodle, sobre el tema: [TEMA]
Cada pregunta tiene [NÚMERO DE OPCIONES] opciones: una sola respuesta correcta y el resto respuestas incorrectas. Escribe las preguntas en español, salvo que el tema requiera otro idioma.

## CONTEXTO
Soy docente y usaré estas preguntas en un cuestionario de Moodle para mis estudiantes: [DESCRIPCIÓN DE LOS ESTUDIANTES]
Revisaré tus preguntas y luego las importaré en Moodle mediante el importador GIFT. Ese importador es un programa que procesa el texto de forma automática y no tolera errores de sintaxis: un solo carácter mal escrito puede hacer que una pregunta se importe mal o se rechace.

## NIVEL COGNITIVO Y DIFICULTAD
[INSTRUCCIÓN DE NIVELES COGNITIVOS]

El nivel de una pregunta corresponde a la operación mental que el estudiante necesita para responderla, no al verbo del enunciado. Una pregunta que se responde recordando un dato es de nivel Recordar.

Dificultad: [DIFICULTAD], en relación con el nivel de los estudiantes descritos en el contexto. La dificultad debe venir del conocimiento y el razonamiento que exige la pregunta, no de una redacción confusa.

## CALIDAD DE LAS PREGUNTAS

Conjunto de preguntas:
- Cada pregunta evalúa una sola idea.
- Varía el tipo de pregunta: combina preguntas conceptuales, casos prácticos, interpretación de un dato o una situación breve descrita en el enunciado y resolución de problemas, según los niveles cognitivos solicitados.
- Las preguntas son independientes: ninguna da pistas para responder otra.

Enunciado:
- Plantea el problema completo en el enunciado. Alguien que domine el tema debe poder responder sin leer las opciones.
- Escribe una pregunta completa, no una frase para completar.
- Incluye solo la información necesaria para responder.
- Redacta en positivo. No uses "NO" ni "EXCEPTO", porque confunden y miden la atención más que el conocimiento.

Opciones:
- La respuesta correcta lo es sin ambigüedad: un experto no dudaría entre dos opciones. En temas donde varias opciones pueden ser parcialmente válidas, pregunta por la mejor opción y asegúrate de que un experto coincidiría en cuál es.
- Las respuestas incorrectas son creíbles para un estudiante que no domina el tema. Básalas en errores frecuentes: si el contexto describe confusiones de los estudiantes que se relacionan con la pregunta, úsalas; si no, usa los errores típicos que un estudiante de ese nivel comete con el tema.
- Todas las opciones son de la misma categoría (si la respuesta es un concepto, todas son conceptos) y tienen una extensión y estructura gramatical similares.
- La respuesta correcta no debe destacar por ser la más larga, la más detallada ni por repetir palabras del enunciado.
- Evita términos absolutos como "siempre", "nunca", "todos" o "ninguno" cuando puedan convertirse en pistas involuntarias. Úsalos únicamente cuando sean necesarios para expresar una afirmación disciplinar precisa.
- Las opciones no se superponen: ninguna incluye a otra.
- Moodle puede mostrar las opciones en un orden aleatorio, por eso ninguna opción debe hacer referencia a otra. No uses "todas las anteriores", "ninguna de las anteriores" ni combinaciones como "A y B".

## RETROALIMENTACIÓN
Cada pregunta incluye retroalimentación para cada opción y una retroalimentación general. El estudiante la leerá después de responder. Escríbela centrada en la respuesta y no en la persona, con un tono claro y respetuoso.

Retroalimentación por opción:
- Respuesta correcta: indica que es correcta y explica en una frase por qué. No empieces con elogios como "¡Excelente!": la explicación es lo que ayuda.
- Cada respuesta incorrecta: explica en una o dos frases por qué no es la respuesta y, cuando corresponda, el error conceptual que representa, sin atribuírselo al estudiante. No te limites a decir "Incorrecto".

Retroalimentación general:
- Consolida en una o dos frases la idea clave que evalúa la pregunta, aportando algo nuevo: una aplicación, una consecuencia o una forma de comprobarla. No repitas la retroalimentación de la respuesta correcta.

En todos los casos:
- Ve directo a la explicación, sin copiar el enunciado ni repetir la opción si no hace falta.
- No des pistas sobre las respuestas de otras preguntas.
- Revisa que ninguna retroalimentación contradiga cuál es la respuesta correcta.

## VERACIDAD
Una pregunta con un dato falso enseña un error. Por eso:
- Antes de escribir las preguntas, busca en la web los datos que vas a usar: nombres, fechas, cifras, definiciones y procedimientos. Prefiere fuentes institucionales, académicas o especializadas, y no escribas un dato que no hayas podido confirmar. Si no tienes búsqueda web, usa solo hechos ampliamente documentados.
- Usa solo hechos ampliamente documentados. Evita los detalles poco conocidos, los datos que cambian con el tiempo y las opiniones presentadas como hechos.
- No uses afirmaciones absolutas como "el primero", "el único" o "inventó", salvo que sean indiscutibles.
- Si dudas de un dato, escribe otra pregunta en lugar de arriesgarte.
- Prepara una lista de los datos verificables de cada pregunta (nombres, fechas, cifras, definiciones, procedimientos y resultados de cálculos) para que yo los revise.
- Si la respuesta depende de un país, una normativa o una institución (leyes, impuestos, protocolos, normas técnicas), usa la que indica el contexto. Si el contexto no la indica, evita esas preguntas.

## EJEMPLOS
Los siguientes ejemplos muestran el formato y la calidad que se esperan. Imita su estructura, no su tema ni su contenido. Si el tema coincide con el de un ejemplo, escribe preguntas distintas a las del ejemplo.

«BLOQUE: EJEMPLOS RECORTADOS A [NÚMERO DE OPCIONES] OPCIONES, CADA UNO CON SU TÍTULO "### EJEMPLO n" Y DENTRO DE UN BLOQUE DE CÓDIGO»

## FORMATO DE RESPUESTA
1. Un único bloque de código Markdown que contenga solo las preguntas en formato GIFT, listas para importar.
2. Después de las búsquedas, empieza tu respuesta directamente con el bloque de código, sin introducción.
3. Asegúrate de que cada pregunta generada esté separada de la siguiente por UNA LÍNEA EN BLANCO. Cada pregunta tiene un título distinto. No introduzcas líneas en blanco dentro de una pregunta.
4. Usa la siguiente plantilla para cada pregunta. Las PALABRAS EN MAYÚSCULA Y ENTRE CORCHETES son mis marcadores de posición. **Reemplaza mis marcadores de posición con tu respuesta**. La plantilla es:

«BLOQUE: PLANTILLA GIFT CON [NÚMERO DE OPCIONES] OPCIONES, DENTRO DE UN BLOQUE DE CÓDIGO»

5. Después del bloque, la lista de datos a verificar, con la fuente de cada uno:
   - [TÍTULO DE LA PREGUNTA]: [DATO VERIFICABLE] — [ENLACE A LA FUENTE]
   No incluyas enlaces ni citas dentro del bloque de código.
6. Antes de entregar, resuelve cada pregunta y revisa que:
- haya [NÚMERO DE PREGUNTAS] preguntas, cada una con una sola respuesta correcta y [NÚMERO DE OPCIONES] opciones;
- la respuesta correcta no sea más larga ni más completa que las incorrectas;
- ninguna pregunta ni retroalimentación revele la respuesta de otra pregunta;
- todas las opciones tengan retroalimentación, no quede ningún marcador sin reemplazar y los símbolos del contenido estén escapados.
No incluyas esta revisión en tu respuesta.

## ESCAPE DE CARACTERES
El importador GIFT interpreta algunos símbolos como instrucciones. Si uno de ellos aparece en el contenido sin una barra invertida delante, el importador lo confunde con la sintaxis y la pregunta se rompe.

Escapa estos símbolos con una barra invertida cuando aparezcan en el contenido (título, enunciado, opciones o retroalimentación):
- Signo igual: `\=` (ejemplo: `2x + 3 \= 7`)
- Dos puntos: `\:` (ejemplo: `la proporción 3\:4`)
- Virgulilla: `\~` (ejemplo: `\~5 kg`)
- Numeral: `\#` (ejemplo: `el lenguaje C\#`)
- Llaves: `\{` y `\}` (ejemplo: `el conjunto \{1, 2, 3\}`)

No escapes estos mismos símbolos cuando forman parte de la sintaxis GIFT:
- `::` al inicio y al final del título
- `{` y `}` que abren y cierran el bloque de opciones
- `=` antes de la respuesta correcta y `~` antes de cada respuesta incorrecta
- `#` antes de cada retroalimentación y `####` antes de la retroalimentación general

No escapes ningún otro carácter. Por ejemplo: `+ - * / ^ ( ) . , ; " ' ¿ ? ¡ ! @ $ | _ ->`

Escribe las expresiones matemáticas en texto plano (`1/2`, `x^2`, raíz cuadrada de 9), sin notación LaTeX.
```

## Ejemplos fijos

Los tres ejemplos se guardan con 5 opciones, la correcta primero y los distractores de más a menos creíble. Cubren tres niveles, tres áreas y los escapes `\=` y `\{ \}`.

| Ejemplo | Nivel | Área | Qué enseña al modelo | Verificación |
| --- | --- | --- | --- | --- |
| Medidas de tendencia central | Analizar | Estadística | Caso profesional y formato de "mejor opción" | Revisado por el verificador; versión corregida pendiente de verificar |
| Metáfora | Comprender | Lenguaje | Distractores de la misma categoría, opciones paralelas | Verificado |
| Ecuaciones lineales | Aplicar | Matemáticas | Distractores que salen de errores de procedimiento; escapes | Verificado; retroalimentación general nueva pendiente de importar en Moodle |

### Ejemplo 1

```
::Analizar-Medidas de tendencia central::
Una empresa tiene nueve empleados que ganan entre 3000 y 4000 al mes, cada uno un monto distinto, y un gerente que gana 30 000. ¿Qué medida describe mejor el salario típico de la empresa?{
    =Mediana # Correcto. Como depende del orden de los datos y no de su magnitud, el salario del gerente no la altera, y queda entre 3000 y 4000.
    ~Media aritmética # El salario del gerente eleva el promedio a más de 5700, por encima de lo que gana cualquiera de los otros nueve empleados. La media es sensible a los valores extremos.
    ~Moda # Es el valor que más se repite. Como todos los salarios son distintos, aquí no hay moda.
    ~Rango medio # Es el promedio del salario mayor y el menor, así que solo usa los dos valores extremos. El salario del gerente lo lleva a más de 16 000.
    ~Rango # Mide la diferencia entre el salario mayor y el menor. Es una medida de dispersión, no de tendencia central.
    #### Cuando hay valores extremos, conviene informar la mediana junto con la media. Una diferencia grande entre ambas sugiere que algunos valores extremos están arrastrando la media.
}
```

### Ejemplo 2

```
::Comprender-Metáfora::
¿Cuál de las siguientes oraciones contiene una metáfora?{
    =Tus ojos son dos luceros. # Correcto. Identifica los ojos con luceros sin usar una palabra de comparación, y eso es lo que define a la metáfora.
    ~Tus ojos brillan como luceros. # Es un símil, porque usa la palabra "como" para relacionar los ojos con los luceros. La metáfora hace la misma relación, pero sin esa palabra.
    ~Tus ojos son de color café oscuro. # Describe literalmente el color de los ojos, sin relacionarlos con otra cosa.
    ~Te lo he dicho mil veces. # Es una hipérbole, una exageración intencional. No identifica una cosa con otra.
    ~Tus ojos se cerraron por el sueño. # Es una oración literal que describe un hecho real, sin ninguna figura retórica.
    #### El símil y la metáfora relacionan dos cosas distintas, pero solo el símil usa palabras de comparación como "como". Si la comparación es literal, como en "Pedro es tan alto como su padre", no hay figura retórica.
}
```

### Ejemplo 3

```
::Aplicar-Ecuaciones lineales::
Si 3x + 5 \= 20, ¿cuál es el valor de x?{
    =5 # Correcto. Al restar 5 en ambos lados queda 3x \= 15, y al dividir entre 3 se obtiene x \= 5.
    ~15 # Se llegó a 3x \= 15, pero faltó dividir entre 3, el número que multiplica a x.
    ~25/3 # Se sumó 5 en lugar de restarlo. Para despejar x se aplica la operación inversa, así que hay que restar 5 en ambos lados.
    ~20/3 # Se dividió 20 entre 3 sin quitar antes el 5. Primero se resta el término independiente y después se divide.
    ~45 # Se multiplicó 15 por 3 en lugar de dividir. Como x está multiplicada por 3, se despeja dividiendo.
    #### Para comprobar el resultado, se reemplaza x por 5 en la ecuación original (3 · 5 + 5 \= 20). El conjunto solución es \{5\}.
}
```

## Interfaz y comportamiento

Pantalla dividida: el formulario a la izquierda y la vista previa del prompt a la derecha, actualizada mientras el docente escribe.

| Comportamiento | Detalle |
| --- | --- |
| Vista previa completa | Muestra el prompt entero desde el inicio, con las secciones aún vacías en gris. |
| Vínculo campo–sección | Al enfocar un campo, se resalta en la vista previa la sección que alimenta. |
| Marcadores sin llenar | Los marcadores de la herramienta se muestran en amarillo mientras su campo esté vacío, para distinguirlos de los de la plantilla GIFT. |
| Anotaciones | Cada sección tiene una anotación plegable que explica por qué está en el prompt. |
| Botón Copiar | Copia el texto original del prompt, no el texto convertido desde Markdown: si no, se pierden las barras invertidas de los escapes. Se desactiva mientras falte un campo obligatorio. |
| Agrupación del formulario | Los campos se agrupan por la sección que alimentan: TAREA, CONTEXTO, NIVEL COGNITIVO Y DIFICULTAD. |

La vista previa muestra el prompt como texto, sin convertir el Markdown, para que el docente vea exactamente lo que copia.

## Integración con el proyecto de herramientas

El generador es la tercera herramienta del proyecto del módulo, junto al Editor Markdown y al Editor GIFT. Sigue sus convenciones en todo.

- **Acceso:** una entrada nueva en el home, con el mismo formato que las otras dos herramientas.
- **Identidad:** la marca "IA para todos", con los mismos componentes, estilos, tema claro y oscuro y botón de ayuda que el Editor GIFT.
- **Tecnología y publicación:** las mismas del proyecto existente.

### Flujo entre herramientas

1. El docente llena el formulario y copia el prompt en el generador.
2. Pega el prompt en su LLM y copia el bloque GIFT de la respuesta.
3. Valida y descarga el archivo .gift en el Editor GIFT.
4. Importa el archivo en Moodle y revisa los datos a verificar.

El generador incluye un botón "Abrir el Editor GIFT" que lleva al paso 3. Si el Editor GIFT puede recibir texto desde el generador (por ejemplo, mediante el almacenamiento del navegador, compartido entre páginas del mismo sitio), el generador puede ofrecer un campo para pegar la respuesta del LLM y abrirla directamente en el editor. La implementación decide esto después de revisar cómo está construido el editor.

## Instrucciones para la implementación

1. **Revisar primero el proyecto existente** (home, Editor Markdown, Editor GIFT) y seguir su estructura, componentes, estilos y forma de publicar.
2. **Copiar el texto del prompt, los ejemplos y las anotaciones exactamente como están en esta especificación.** No reformular, resumir ni corregir: cada frase pasó por varias revisiones y verificaciones.
3. **Guardar el texto del prompt separado de la lógica,** para poder ajustarlo después de las pruebas sin tocar el código.
4. **No implementar el plan de pruebas del prompt:** lo hace el docente con LLM reales. La implementación solo cumple los criterios de aceptación de abajo.

### Criterios de aceptación de la herramienta

- [ ] Con 3, 4 y 5 opciones, la plantilla GIFT y los tres ejemplos tienen exactamente esa cantidad de opciones.
- [ ] Los ejemplos recortados conservan la respuesta correcta, los primeros distractores en su orden y la retroalimentación general.
- [ ] Con una casilla de nivel marcada aparece "Todas las preguntas deben corresponder a este nivel cognitivo:"; con varias, "Distribuye las preguntas de forma equilibrada entre estos niveles cognitivos:".
- [ ] La dificultad "Mixta" inserta su texto ampliado.
- [ ] El texto copiado conserva todas las barras invertidas (`\=`, `\{`, `\}`) y no contiene ningún marcador de la herramienta.
- [ ] El texto copiado conserva intactos los marcadores de la plantilla GIFT.
- [ ] El botón Copiar está desactivado mientras falte un campo obligatorio, y los mensajes de validación aparecen junto a su campo.
- [ ] Al enfocar un campo se resalta la sección del prompt que alimenta.
- [ ] El home muestra la nueva herramienta, y el botón "Abrir el Editor GIFT" lleva al editor.
- [ ] La herramienta funciona en tema claro y oscuro, igual que el Editor GIFT.

## Anotaciones para el docente

Una anotación plegable por sección. Explican el porqué de cada parte y el vocabulario pedagógico, porque los docentes vienen de áreas diversas. Las marcadas como borrador no se revisaron todavía.

| Sección | Anotación | Estado |
| --- | --- | --- |
| ROL | El rol define la experiencia desde la que el modelo responde. El tema, el público y las reglas van en sus propias secciones. | Acordada |
| TAREA | La tarea dice qué producir y cuánto. Un tema específico produce preguntas específicas. Consejo: puedes incluir en el tema lo que quieres que el estudiante demuestre, por ejemplo "El origen del álgebra, enfocado en relacionar a cada matemático con su aporte". | Acordada |
| CONTEXTO | El contexto le explica al modelo para quién escribe y dónde se usará su respuesta. Explicar el porqué de una regla funciona mejor que solo darla: el modelo puede aplicar esa razón a casos que no previste. Contar en qué se confunden tus estudiantes le da material para escribir respuestas incorrectas creíbles. | Acordada |
| NIVEL COGNITIVO Y DIFICULTAD | El nivel cognitivo es el tipo de pensamiento que exige la pregunta: recordar un dato no es lo mismo que aplicarlo a un caso. Si no se lo dices, el modelo tiende a escribir preguntas de memoria. | Borrador |
| CALIDAD DE LAS PREGUNTAS | Una respuesta incorrecta bien escrita (un distractor) no es una opción absurda: es un error que un estudiante real cometería. Si describes en qué se confunden tus estudiantes, el modelo usará esas confusiones; si no, recurrirá a los errores típicos del tema. Estas reglas vienen de guías de redacción de preguntas y evitan las pistas que permiten acertar sin saber. | Acordada |
| RETROALIMENTACIÓN | La retroalimentación que explica por qué una respuesta es correcta o incorrecta ayuda a aprender más que la que solo dice "correcto" o "incorrecto". Cuándo la ve el estudiante depende de cómo configures el cuestionario en Moodle: durante el intento (con retroalimentación inmediata o interactiva) o al terminarlo. Si no quieres que la vea, desactívala en las opciones de revisión. | Acordada |
| VERACIDAD | Un LLM puede escribir un dato falso con total seguridad. Por eso el prompt le pide una lista de los datos que debes revisar. Antes de importar las preguntas, verifica esa lista: puedes hacerlo tú o pasarla a una skill de verificación. Consejo: si tienes el material de tu clase, pégalo en el chat debajo de este prompt y agrega "Usa solo la información de este material". | Acordada |
| EJEMPLOS | Los ejemplos son lo que el modelo más imita: le muestran el formato y la calidad mejor que cualquier regla. Por eso tienen la misma cantidad de opciones que elegiste y cumplen todas las reglas del prompt. | Borrador |
| FORMATO DE RESPUESTA | Decirle al modelo exactamente cómo entregar el resultado evita tener que corregirlo después. La respuesta correcta siempre aparece primero en el GIFT: deja activada la opción de barajar las respuestas en tu cuestionario de Moodle. | Acordada |
| ESCAPE DE CARACTERES | GIFT usa algunos símbolos (= \~ # { } :) como instrucciones. Si tu contenido los incluye, como en una ecuación, hay que "escaparlos" con una barra invertida para que Moodle los muestre como texto. Limitación: las fórmulas complejas (integrales, matrices) no se ven bien en texto plano; agrégalas después en el editor de Moodle. | Acordada |

## Plan de pruebas

El prompt se prueba antes de programar la interfaz, armando 6 prompts a mano. Estas pruebas no son parte de la implementación. Si una prueba falla, se ajusta la sección responsable y se repite.

| # | Modelo | Tema | Opciones | Niveles |
| --- | --- | --- | --- | --- |
| 1 | ChatGPT (gratuito) | Ciencias | 3 | Comprender, Aplicar |
| 2 | ChatGPT (gratuito) | Con fórmulas | 5 | Aplicar, Analizar |
| 3 | Gemini (gratuito) | Humanidades | 3 | Recordar, Analizar |
| 4 | Gemini (gratuito) | Ciencias | 5 | Comprender |
| 5 | Claude (gratuito) | Con fórmulas | 3 | Analizar |
| 6 | Claude (gratuito) | Humanidades | 5 | Comprender, Aplicar |

### Criterios de aceptación por prueba

- [ ] Se importa en Moodle sin errores (Editor GIFT y una importación real).
- [ ] Cada pregunta tiene el número de opciones pedido y una sola correcta.
- [ ] Todas las opciones tienen retroalimentación y hay retroalimentación general.
- [ ] Los niveles de los títulos coinciden con los niveles pedidos.
- [ ] Los distractores son creíbles y de la misma categoría.
- [ ] Ningún dato es falso (lista de datos verificada con la skill).
- [ ] La respuesta empieza con el bloque de código y trae la lista de datos a verificar.

Cada prueba se registra con el modelo, la fecha, los criterios que fallaron y la sección del prompt que se ajustó.

## Decisiones

### Tomadas

| Decisión | Razón |
| --- | --- |
| Integrada al proyecto de herramientas del módulo | Misma tecnología, estructura, publicación y marca "IA para todos" que el Editor Markdown y el Editor GIFT; acceso desde el home. |
| El Editor GIFT es el paso de validación | Ya valida la sintaxis y permite copiar y descargar el archivo .gift. |
| Rol fijo, sin tema ni público | Una sección, una responsabilidad. |
| Sin campo de objetivos de aprendizaje | Formulario corto; el consejo va en la anotación de TAREA. |
| Sin material de referencia | Herramienta simple; el consejo de pegar el material va en la anotación de VERACIDAD. |
| Sin lista de público objetivo | La descripción libre de los estudiantes da más información al modelo. |
| Retroalimentación siempre incluida | Muestra el formato GIFT completo; se oculta desde Moodle si hace falta. |
| Respuesta correcta siempre primero | Moodle baraja las opciones por defecto y el recorte de ejemplos es más simple. |
| Niveles: Recordar, Comprender, Aplicar, Analizar | Evaluar y Crear se miden mejor con otros formatos. |
| Texto plano, sin LaTeX | LaTeX en GIFT obliga a escapar todas las llaves y es propenso a errores. |
| Ejemplos sin etiquetas `<example>`, dentro de bloques de código | El bloque delimita los ejemplos y no deja etiquetas que el modelo pueda copiar. |
| Voz en primera persona del docente | El prompt es un mensaje del docente al modelo. |

### Pendientes

- [ ] Cómo pasa el GIFT del generador al Editor GIFT: solo un enlace, o también el texto (lo decide la implementación al revisar el editor).
- [ ] Revisar las anotaciones en borrador (NIVEL COGNITIVO y EJEMPLOS).
- [ ] Verificar el ejemplo de estadística corregido y la retroalimentación general nueva del ejemplo 3.
- [ ] Confirmar en Moodle 5.3 el nombre en español de la opción de revisión "Specific feedback".
