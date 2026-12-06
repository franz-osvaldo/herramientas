/* =====================================================================
   Texto del prompt, separado de la lógica (app.js) para poder ajustarlo
   después de las pruebas sin tocar el código.

   Cómo editar este archivo:
   - Cada texto va entre comillas invertidas con la etiqueta T delante: T`...`.
     Así las barras invertidas de GIFT (\= \{ \}) se conservan tal cual.
   - Para escribir una comilla invertida dentro del texto, ponle una barra delante: \`
   - Los marcadores de la herramienta van entre comillas angulares, por ejemplo «TEMA».
     La herramienta los reemplaza con el formulario. Los marcadores entre corchetes,
     como [ENUNCIADO DE LA PREGUNTA], son de la plantilla GIFT: los llena el modelo
     y la herramienta no los toca.
   - Marcadores disponibles: «TEMA», «NÚMERO DE PREGUNTAS», «NÚMERO DE OPCIONES»,
     «DESCRIPCIÓN DE LOS ESTUDIANTES», «INSTRUCCIÓN DE NIVELES COGNITIVOS»,
     «DIFICULTAD», «EJEMPLOS» y «PLANTILLA GIFT».
   ===================================================================== */

/* Etiqueta que conserva el texto tal como está escrito (con sus barras invertidas) */
const T = (s, ...v) => String.raw(s, ...v).replace(/\\`/g, '`');

const PROMPT = {
  /* Secciones en el orden del prompt. Se unen con una línea en blanco.
     id: nombre interno · anotacion: explicación plegable para el docente */
  secciones: [
    {
      id: 'titulo',
      texto: T`# PREGUNTAS DE OPCIÓN MÚLTIPLE`
    },
    {
      id: 'rol',
      nombre: 'ROL',
      anotacion: 'El rol define la experiencia desde la que el modelo responde. El tema, el público y las reglas van en sus propias secciones.',
      texto: T`## ROL
Actúa como un diseñador instruccional experto en evaluación del aprendizaje y en la creación de cuestionarios para Moodle.`
    },
    {
      id: 'tarea',
      nombre: 'TAREA',
      anotacion: 'La tarea dice qué producir y cuánto. Un tema específico produce preguntas específicas. Consejo: puedes incluir en el tema lo que quieres que el estudiante demuestre, por ejemplo "El origen del álgebra, enfocado en relacionar a cada matemático con su aporte".',
      texto: T`## TAREA
Genera «NÚMERO DE PREGUNTAS» preguntas de opción múltiple en formato GIFT para Moodle, sobre el tema: «TEMA»
Cada pregunta tiene «NÚMERO DE OPCIONES» opciones: una sola respuesta correcta y el resto respuestas incorrectas. Escribe las preguntas en español, salvo que el tema requiera otro idioma.`
    },
    {
      id: 'contexto',
      nombre: 'CONTEXTO',
      anotacion: 'El contexto le explica al modelo para quién escribe y dónde se usará su respuesta. Explicar el porqué de una regla funciona mejor que solo darla: el modelo puede aplicar esa razón a casos que no previste. Contar en qué se confunden tus estudiantes le da material para escribir respuestas incorrectas creíbles.',
      texto: T`## CONTEXTO
Soy docente y usaré estas preguntas en un cuestionario de Moodle para mis estudiantes: «DESCRIPCIÓN DE LOS ESTUDIANTES»
Revisaré tus preguntas y luego las importaré en Moodle mediante el importador GIFT. Ese importador es un programa que procesa el texto de forma automática y no tolera errores de sintaxis: un solo carácter mal escrito puede hacer que una pregunta se importe mal o se rechace.`
    },
    {
      id: 'nivel',
      nombre: 'NIVEL COGNITIVO Y DIFICULTAD',
      anotacion: 'El nivel cognitivo es el tipo de pensamiento que exige la pregunta: recordar un dato no es lo mismo que aplicarlo a un caso. Si no se lo dices, el modelo tiende a escribir preguntas de memoria.',
      texto: T`## NIVEL COGNITIVO Y DIFICULTAD
«INSTRUCCIÓN DE NIVELES COGNITIVOS»

El nivel de una pregunta corresponde a la operación mental que el estudiante necesita para responderla, no al verbo del enunciado. Una pregunta que se responde recordando un dato es de nivel Recordar.

Dificultad: «DIFICULTAD», en relación con el nivel de los estudiantes descritos en el contexto. La dificultad debe venir del conocimiento y el razonamiento que exige la pregunta, no de una redacción confusa.`
    },
    {
      id: 'calidad',
      nombre: 'CALIDAD DE LAS PREGUNTAS',
      anotacion: 'Una respuesta incorrecta bien escrita (un distractor) no es una opción absurda: es un error que un estudiante real cometería. Si describes en qué se confunden tus estudiantes, el modelo usará esas confusiones; si no, recurrirá a los errores típicos del tema. Estas reglas vienen de guías de redacción de preguntas y evitan las pistas que permiten acertar sin saber.',
      texto: T`## CALIDAD DE LAS PREGUNTAS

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
- Moodle puede mostrar las opciones en un orden aleatorio, por eso ninguna opción debe hacer referencia a otra. No uses "todas las anteriores", "ninguna de las anteriores" ni combinaciones como "A y B".`
    },
    {
      id: 'retro',
      nombre: 'RETROALIMENTACIÓN',
      anotacion: 'La retroalimentación que explica por qué una respuesta es correcta o incorrecta ayuda a aprender más que la que solo dice "correcto" o "incorrecto". Cuándo la ve el estudiante depende de cómo configures el cuestionario en Moodle: durante el intento (con retroalimentación inmediata o interactiva) o al terminarlo. Si no quieres que la vea, desactívala en las opciones de revisión.',
      texto: T`## RETROALIMENTACIÓN
Cada pregunta incluye retroalimentación para cada opción y una retroalimentación general. El estudiante la leerá después de responder. Escríbela centrada en la respuesta y no en la persona, con un tono claro y respetuoso.

Retroalimentación por opción:
- Respuesta correcta: indica que es correcta y explica en una frase por qué. No empieces con elogios como "¡Excelente!": la explicación es lo que ayuda.
- Cada respuesta incorrecta: explica en una o dos frases por qué no es la respuesta y, cuando corresponda, el error conceptual que representa, sin atribuírselo al estudiante. No te limites a decir "Incorrecto".

Retroalimentación general:
- Consolida en una o dos frases la idea clave que evalúa la pregunta, aportando algo nuevo: una aplicación, una consecuencia o una forma de comprobarla. No repitas la retroalimentación de la respuesta correcta.

En todos los casos:
- Ve directo a la explicación, sin copiar el enunciado ni repetir la opción si no hace falta.
- No des pistas sobre las respuestas de otras preguntas.
- Revisa que ninguna retroalimentación contradiga cuál es la respuesta correcta.`
    },
    {
      id: 'veracidad',
      nombre: 'VERACIDAD',
      anotacion: 'Un LLM puede escribir un dato falso con total seguridad. Por eso el prompt le pide una lista de los datos que debes revisar. Antes de importar las preguntas, verifica esa lista: puedes hacerlo tú o pasarla a una skill de verificación. Consejo: si tienes el material de tu clase, pégalo en el chat debajo de este prompt y agrega "Usa solo la información de este material".',
      texto: T`## VERACIDAD
Una pregunta con un dato falso enseña un error. Por eso:
- Antes de escribir las preguntas, busca en la web los datos que vas a usar: nombres, fechas, cifras, definiciones y procedimientos. Prefiere fuentes institucionales, académicas o especializadas, y no escribas un dato que no hayas podido confirmar. Si no tienes búsqueda web, usa solo hechos ampliamente documentados.
- Usa solo hechos ampliamente documentados. Evita los detalles poco conocidos, los datos que cambian con el tiempo y las opiniones presentadas como hechos.
- No uses afirmaciones absolutas como "el primero", "el único" o "inventó", salvo que sean indiscutibles.
- Si dudas de un dato, escribe otra pregunta en lugar de arriesgarte.
- Prepara una lista de los datos verificables de cada pregunta (nombres, fechas, cifras, definiciones, procedimientos y resultados de cálculos) para que yo los revise.
- Si la respuesta depende de un país, una normativa o una institución (leyes, impuestos, protocolos, normas técnicas), usa la que indica el contexto. Si el contexto no la indica, evita esas preguntas.`
    },
    {
      id: 'ejemplos',
      nombre: 'EJEMPLOS',
      anotacion: 'Los ejemplos son lo que el modelo más imita: le muestran el formato y la calidad mejor que cualquier regla. Por eso tienen la misma cantidad de opciones que elegiste y cumplen todas las reglas del prompt.',
      texto: T`## EJEMPLOS
Los siguientes ejemplos muestran el formato y la calidad que se esperan. Imita su estructura, no su tema ni su contenido. Si el tema coincide con el de un ejemplo, escribe preguntas distintas a las del ejemplo.

«EJEMPLOS»`
    },
    {
      id: 'formato',
      nombre: 'FORMATO DE RESPUESTA',
      anotacion: 'Decirle al modelo exactamente cómo entregar el resultado evita tener que corregirlo después. La respuesta correcta siempre aparece primero en el GIFT: deja activada la opción de barajar las respuestas en tu cuestionario de Moodle.',
      texto: T`## FORMATO DE RESPUESTA
1. Un único bloque de código Markdown que contenga solo las preguntas en formato GIFT, listas para importar.
2. Después de las búsquedas, empieza tu respuesta directamente con el bloque de código, sin introducción.
3. Asegúrate de que cada pregunta generada esté separada de la siguiente por UNA LÍNEA EN BLANCO. Cada pregunta tiene un título distinto. No introduzcas líneas en blanco dentro de una pregunta.
4. Usa la siguiente plantilla para cada pregunta. Las PALABRAS EN MAYÚSCULA Y ENTRE CORCHETES son mis marcadores de posición. **Reemplaza mis marcadores de posición con tu respuesta**. La plantilla es:

«PLANTILLA GIFT»

5. Después del bloque, la lista de datos a verificar, con la fuente de cada uno:
   - [TÍTULO DE LA PREGUNTA]: [DATO VERIFICABLE] — [ENLACE A LA FUENTE]
   No incluyas enlaces ni citas dentro del bloque de código.
6. Antes de entregar, resuelve cada pregunta y revisa que:
- haya «NÚMERO DE PREGUNTAS» preguntas, cada una con una sola respuesta correcta y «NÚMERO DE OPCIONES» opciones;
- la respuesta correcta no sea más larga ni más completa que las incorrectas;
- ninguna pregunta ni retroalimentación revele la respuesta de otra pregunta;
- todas las opciones tengan retroalimentación, no quede ningún marcador sin reemplazar y los símbolos del contenido estén escapados.
No incluyas esta revisión en tu respuesta.`
    },
    {
      id: 'escape',
      nombre: 'ESCAPE DE CARACTERES',
      anotacion: 'GIFT usa algunos símbolos (= ~ # { } :) como instrucciones. Si tu contenido los incluye, como en una ecuación, hay que "escaparlos" con una barra invertida para que Moodle los muestre como texto. Limitación: las fórmulas complejas (integrales, matrices) no se ven bien en texto plano; agrégalas después en el editor de Moodle.',
      texto: T`## ESCAPE DE CARACTERES
El importador GIFT interpreta algunos símbolos como instrucciones. Si uno de ellos aparece en el contenido sin una barra invertida delante, el importador lo confunde con la sintaxis y la pregunta se rompe.

Escapa estos símbolos con una barra invertida cuando aparezcan en el contenido (título, enunciado, opciones o retroalimentación):
- Signo igual: \`\=\` (ejemplo: \`2x + 3 \= 7\`)
- Dos puntos: \`\:\` (ejemplo: \`la proporción 3\:4\`)
- Virgulilla: \`\~\` (ejemplo: \`\~5 kg\`)
- Numeral: \`\#\` (ejemplo: \`el lenguaje C\#\`)
- Llaves: \`\{\` y \`\}\` (ejemplo: \`el conjunto \{1, 2, 3\}\`)

No escapes estos mismos símbolos cuando forman parte de la sintaxis GIFT:
- \`::\` al inicio y al final del título
- \`{\` y \`}\` que abren y cierran el bloque de opciones
- \`=\` antes de la respuesta correcta y \`~\` antes de cada respuesta incorrecta
- \`#\` antes de cada retroalimentación y \`####\` antes de la retroalimentación general

No escapes ningún otro carácter. Por ejemplo: \`+ - * / ^ ( ) . , ; " ' ¿ ? ¡ ! @ $ | _ ->\`

Escribe las expresiones matemáticas en texto plano (\`1/2\`, \`x^2\`, raíz cuadrada de 9), sin notación LaTeX.`
    }
  ],

  /* Primera línea de la instrucción de niveles, según cuántas casillas estén marcadas */
  nivelesVarios: 'Distribuye las preguntas de forma equilibrada entre estos niveles cognitivos:',
  nivelesUno: 'Todas las preguntas deben corresponder a este nivel cognitivo:',

  /* Una línea por casilla marcada, en este orden */
  niveles: {
    recordar: '- Recordar: pide reconocer un dato, término o definición.',
    comprender: '- Comprender: pide interpretar, clasificar o identificar un ejemplo de un concepto, con palabras distintas a las del material.',
    aplicar: '- Aplicar: plantea un caso o problema nuevo en el que haya que usar un concepto o procedimiento.',
    analizar: '- Analizar: pide comparar, relacionar o identificar causas o diferencias entre elementos.'
  },

  /* Texto que se inserta en «DIFICULTAD» */
  dificultad: {
    basica: 'básica',
    intermedia: 'intermedia',
    avanzada: 'avanzada',
    mixta: 'mixta (combina preguntas básicas, intermedias y avanzadas)'
  },

  /* Plantilla GIFT: la herramienta pone una línea de respuesta incorrecta por cada
     opción menos la correcta, y cambia la n por su número (1, 2, 3...) */
  plantilla: {
    inicio: T`::[NIVEL COGNITIVO]-[CONCEPTO EVALUADO]::
[ENUNCIADO DE LA PREGUNTA]{
    =[RESPUESTA CORRECTA] # [COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA CORRECTA]`,
    incorrecta: T`    ~[RESPUESTA INCORRECTA n] # [COMENTARIO DE RETROALIMENTACIÓN PARA ESTA RESPUESTA INCORRECTA]`,
    fin: T`    #### [RETROALIMENTACIÓN GENERAL]
}`
  },

  /* Ejemplos fijos, con 5 opciones: la correcta primero y las incorrectas de más a
     menos creíble. La herramienta conserva la correcta y las primeras incorrectas
     (líneas que empiezan con ~) hasta completar las opciones elegidas. */
  ejemplos: [
    T`::Analizar-Medidas de tendencia central::
Una empresa tiene nueve empleados que ganan entre 3000 y 4000 al mes, cada uno un monto distinto, y un gerente que gana 30 000. ¿Qué medida describe mejor el salario típico de la empresa?{
    =Mediana # Correcto. Como depende del orden de los datos y no de su magnitud, el salario del gerente no la altera, y queda entre 3000 y 4000.
    ~Media aritmética # El salario del gerente eleva el promedio a más de 5700, por encima de lo que gana cualquiera de los otros nueve empleados. La media es sensible a los valores extremos.
    ~Moda # Es el valor que más se repite. Como todos los salarios son distintos, aquí no hay moda.
    ~Rango medio # Es el promedio del salario mayor y el menor, así que solo usa los dos valores extremos. El salario del gerente lo lleva a más de 16 000.
    ~Rango # Mide la diferencia entre el salario mayor y el menor. Es una medida de dispersión, no de tendencia central.
    #### Cuando hay valores extremos, conviene informar la mediana junto con la media. Una diferencia grande entre ambas sugiere que algunos valores extremos están arrastrando la media.
}`,
    T`::Comprender-Metáfora::
¿Cuál de las siguientes oraciones contiene una metáfora?{
    =Tus ojos son dos luceros. # Correcto. Identifica los ojos con luceros sin usar una palabra de comparación, y eso es lo que define a la metáfora.
    ~Tus ojos brillan como luceros. # Es un símil, porque usa la palabra "como" para relacionar los ojos con los luceros. La metáfora hace la misma relación, pero sin esa palabra.
    ~Tus ojos son de color café oscuro. # Describe literalmente el color de los ojos, sin relacionarlos con otra cosa.
    ~Te lo he dicho mil veces. # Es una hipérbole, una exageración intencional. No identifica una cosa con otra.
    ~Tus ojos se cerraron por el sueño. # Es una oración literal que describe un hecho real, sin ninguna figura retórica.
    #### El símil y la metáfora relacionan dos cosas distintas, pero solo el símil usa palabras de comparación como "como". Si la comparación es literal, como en "Pedro es tan alto como su padre", no hay figura retórica.
}`,
    T`::Aplicar-Ecuaciones lineales::
Si 3x + 5 \= 20, ¿cuál es el valor de x?{
    =5 # Correcto. Al restar 5 en ambos lados queda 3x \= 15, y al dividir entre 3 se obtiene x \= 5.
    ~15 # Se llegó a 3x \= 15, pero faltó dividir entre 3, el número que multiplica a x.
    ~25/3 # Se sumó 5 en lugar de restarlo. Para despejar x se aplica la operación inversa, así que hay que restar 5 en ambos lados.
    ~20/3 # Se dividió 20 entre 3 sin quitar antes el 5. Primero se resta el término independiente y después se divide.
    ~45 # Se multiplicó 15 por 3 en lugar de dividir. Como x está multiplicada por 3, se despeja dividiendo.
    #### Para comprobar el resultado, se reemplaza x por 5 en la ecuación original (3 · 5 + 5 \= 20). El conjunto solución es \{5\}.
}`
  ]
};
