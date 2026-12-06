/* =====================================================================
   Texto del prompt, separado de la lógica (app.js) para poder ajustarlo
   después de las pruebas sin tocar el código.

   Cómo editar este archivo:
   - Cada texto va entre comillas invertidas con la etiqueta T delante: T`...`.
     Así las barras invertidas de GIFT (\= \{ \}) se conservan tal cual.
   - Para escribir una comilla invertida dentro del texto, ponle una barra delante: \`
   - Los marcadores de la herramienta van entre comillas angulares, por ejemplo «TEMA».
     La herramienta los reemplaza con el formulario. Los marcadores entre corchetes,
     como [AFIRMACIÓN], son de la plantilla GIFT: los llena el modelo
     y la herramienta no los toca.
   - Marcadores disponibles: «TEMA», «NÚMERO DE PREGUNTAS»,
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
      texto: T`# PREGUNTAS DE VERDADERO O FALSO`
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
Genera «NÚMERO DE PREGUNTAS» preguntas de verdadero o falso en formato GIFT para Moodle, sobre el tema: «TEMA»
Cada pregunta es una afirmación que el estudiante debe juzgar como verdadera o falsa. Escribe las preguntas en español, salvo que el tema requiera otro idioma.`
    },
    {
      id: 'contexto',
      nombre: 'CONTEXTO',
      anotacion: 'El contexto le explica al modelo para quién escribe y dónde se usará su respuesta. Explicar el porqué de una regla funciona mejor que solo darla: el modelo puede aplicar esa razón a casos que no previste. Contar en qué se confunden tus estudiantes le da material para escribir afirmaciones falsas creíbles.',
      texto: T`## CONTEXTO
Soy docente y usaré estas preguntas en un cuestionario de Moodle para mis estudiantes: «DESCRIPCIÓN DE LOS ESTUDIANTES»
Revisaré tus preguntas y luego las importaré en Moodle mediante el importador GIFT. Ese importador es un programa que procesa el texto de forma automática y no tolera errores de sintaxis: un solo carácter mal escrito puede hacer que una pregunta se importe mal o se rechace.`
    },
    {
      id: 'nivel',
      nombre: 'NIVEL COGNITIVO Y DIFICULTAD',
      anotacion: 'El nivel cognitivo es el tipo de pensamiento que exige la pregunta. En verdadero/falso, el estudiante solo decide si una afirmación es correcta, y esa única decisión muestra poco de cómo razonó. Por eso esta herramienta llega hasta Aplicar. Para evaluar análisis, usa preguntas de opción múltiple.',
      texto: T`## NIVEL COGNITIVO Y DIFICULTAD
«INSTRUCCIÓN DE NIVELES COGNITIVOS»

El nivel de una pregunta corresponde a la operación mental que el estudiante necesita para responderla, no al verbo del enunciado. Una pregunta que se responde recordando un dato es de nivel Recordar.

Dificultad: «DIFICULTAD», en relación con el nivel de los estudiantes descritos en el contexto. La dificultad debe venir del conocimiento y el razonamiento que exige la pregunta, no de una redacción confusa.`
    },
    {
      id: 'calidad',
      nombre: 'CALIDAD DE LAS AFIRMACIONES',
      anotacion: 'En verdadero/falso, un estudiante que responde al azar acierta la mitad. Por eso importa más que en otros formatos que la redacción no dé pistas: palabras como "siempre" o "a veces", o una afirmación larga llena de matices, permiten acertar sin saber. Las afirmaciones falsas más útiles expresan un error que tus estudiantes realmente cometen. Algunas guías recomiendan incluir algo más de afirmaciones falsas que verdaderas, porque distinguen mejor entre quien sabe y quien no.',
      texto: T`## CALIDAD DE LAS AFIRMACIONES

Conjunto de preguntas:
- Cada pregunta evalúa una sola idea.
- Varía el tipo de afirmación: definiciones, relaciones entre conceptos, ejemplos, casos breves y resultados de procedimientos, según los niveles cognitivos solicitados.
- Las preguntas son independientes: ninguna afirmación ni retroalimentación da pistas para responder otra. No incluyas dos afirmaciones que digan lo mismo o lo contrario.
- Escribe aproximadamente la mitad de las afirmaciones verdaderas y la mitad falsas, sin un patrón en el orden. Así, responder siempre lo mismo no da ventaja.

Afirmación:
- Es completamente verdadera o completamente falsa: un experto no debería poder discutirla. Evita palabras imprecisas como "muchos", "a menudo" o "grande", cuya verdad depende de cómo se interpreten. Si el tema admite matices, escribe otra afirmación.
- Expresa una sola idea. Si incluye una causa ("porque"), lo que se evalúa es la causa: el resto de la afirmación debe ser verdadero.
- Si describe un caso, incluye todos los datos necesarios para juzgarla.
- No copies frases textuales de libros o materiales conocidos: el estudiante debe poder juzgar la afirmación entendiendo la idea, no reconociendo la frase.
- Las afirmaciones falsas son creíbles para un estudiante que no domina el tema. Básalas en errores frecuentes: si el contexto describe confusiones de los estudiantes que se relacionan con la afirmación, úsalas; si no, usa los errores típicos que un estudiante de ese nivel comete con el tema.
- Una afirmación falsa debe serlo por una idea equivocada, no por un detalle cambiado, como un año, una cifra cercana o una palabra.
- La redacción no delata la respuesta. Evita "siempre", "nunca", "todos" y "ninguno", que suelen indicar una falsa, y "generalmente", "a veces" o "puede", que suelen indicar una verdadera. Si una afirmación necesita uno de estos términos, úsalos también en afirmaciones del tipo contrario, para que no sirvan de pista.
- Las verdaderas y las falsas tienen una extensión similar. Una afirmación verdadera no debe destacar por ser la más larga ni la que tiene más matices.
- Redacta en positivo, sin negaciones, porque obligan a invertir el juicio y miden la atención más que el conocimiento.`
    },
    {
      id: 'retro',
      nombre: 'RETROALIMENTACIÓN',
      anotacion: 'La retroalimentación que explica por qué una respuesta es correcta o incorrecta ayuda a aprender más que la que solo dice "correcto" o "incorrecto". En verdadero/falso hay una razón más: leer una afirmación falsa puede hacer que el estudiante la recuerde después como verdadera. Por eso, cuando la afirmación es falsa, la retroalimentación siempre da la versión correcta. Cuándo la ve el estudiante depende de cómo configures el cuestionario en Moodle.',
      texto: T`## RETROALIMENTACIÓN
Cada pregunta incluye dos retroalimentaciones, una para quien responde bien y otra para quien responde mal, y una retroalimentación general. El estudiante ve la que corresponde a su respuesta y, después, la general. Escríbelas centradas en la respuesta y no en la persona, con un tono claro y respetuoso.

Retroalimentación según la respuesta:
- Si responde bien: indica que es correcto y explica en una frase por qué la afirmación es verdadera o falsa. No empieces con elogios como "¡Excelente!": la explicación es lo que ayuda.
- Si responde mal: explica en una o dos frases por qué la afirmación es verdadera o falsa y, cuando corresponda, el error conceptual que lleva a pensar lo contrario, sin atribuírselo al estudiante. No te limites a decir "Incorrecto".
- Cuando la afirmación es falsa, las dos retroalimentaciones incluyen la versión correcta de la idea. El estudiante acaba de leer una afirmación equivocada, y aunque la haya marcado como falsa, puede recordarla después como verdadera.

Retroalimentación general:
- Consolida en una o dos frases la idea clave que evalúa la pregunta, aportando algo nuevo: una aplicación, una consecuencia o una forma de comprobarla. No repitas las otras retroalimentaciones. Lo que agregues debe ser tan seguro como la respuesta correcta; si no lo es, consolida la idea sin agregar cifras ni datos nuevos.

En todos los casos:
- Ve directo a la explicación, sin repetir la afirmación.
- No des pistas sobre las respuestas de otras preguntas.
- Revisa que ninguna retroalimentación contradiga si la afirmación es verdadera o falsa.`
    },
    {
      id: 'veracidad',
      nombre: 'VERACIDAD',
      anotacion: 'Un LLM puede escribir un dato falso con total seguridad. Por eso el prompt le pide una lista de los datos que debes revisar. Antes de importar las preguntas, verifica esa lista: puedes hacerlo tú o pasarla a una skill de verificación. Consejo: si tienes el material de tu clase, pégalo en el chat debajo de este prompt y agrega "Usa solo la información de este material".',
      texto: T`## VERACIDAD
Una pregunta con un dato falso enseña un error. Por eso:
- Antes de escribir las preguntas, busca en la web los datos que vas a usar: nombres, fechas, cifras, definiciones y procedimientos. Prefiere fuentes institucionales, académicas o especializadas. Si no tienes búsqueda web, usa solo hechos ampliamente documentados.
- Evita los detalles poco conocidos, los datos que cambian con el tiempo y las opiniones presentadas como hechos.
- No uses afirmaciones absolutas como "el primero", "el único" o "inventó", salvo que sean indiscutibles.
- Si no pudiste confirmar un dato, escribe otra pregunta en lugar de arriesgarte.
- Prepara una lista de los datos verificables de cada pregunta (nombres, fechas, cifras, definiciones, procedimientos y resultados de cálculos), incluidos los que aparecen en la retroalimentación, con la fuente de cada uno, para que yo los revise.
- Si la respuesta depende de un país, una normativa o una institución (leyes, impuestos, protocolos, normas técnicas), usa la que indica el contexto. Si el contexto no la indica, evita esas preguntas.`
    },
    {
      id: 'ejemplos',
      nombre: 'EJEMPLOS',
      anotacion: 'Los ejemplos son lo que el modelo más imita: le muestran el formato y la calidad mejor que cualquier regla. Por eso cada uno cumple todas las reglas del prompt, y entre los tres muestran los tres niveles, afirmaciones verdaderas y falsas, y el orden fijo de las retroalimentaciones.',
      texto: T`## EJEMPLOS
Los siguientes ejemplos muestran el formato y la calidad que se esperan. Imita su estructura, no su tema ni su contenido. Si el tema coincide con el de un ejemplo, escribe preguntas distintas a las del ejemplo.

«EJEMPLOS»`
    },
    {
      id: 'formato',
      nombre: 'FORMATO DE RESPUESTA',
      anotacion: 'Decirle al modelo exactamente cómo entregar el resultado evita tener que corregirlo después. Verdadero/falso tiene dos trampas: la respuesta debe escribirse T o F (si el modelo escribe "VERDADERO", Moodle crea una pregunta de otro tipo sin avisar), y las dos retroalimentaciones tienen un orden fijo. Después de importar, revisa en el banco de preguntas que el tipo sea Verdadero/Falso.',
      texto: T`## FORMATO DE RESPUESTA
1. Un único bloque de código Markdown que contenga solo las preguntas en formato GIFT, listas para importar.
2. Después de las búsquedas, empieza tu respuesta directamente con el bloque de código, sin introducción.
3. Asegúrate de que cada pregunta generada esté separada de la siguiente por UNA LÍNEA EN BLANCO. Cada pregunta tiene un título distinto. No introduzcas líneas en blanco dentro de una pregunta.
4. Usa la siguiente plantilla para cada pregunta. Las PALABRAS EN MAYÚSCULA Y ENTRE CORCHETES son mis marcadores de posición. **Reemplaza mis marcadores de posición con tu respuesta**. La plantilla es:

«PLANTILLA GIFT»

5. Escribe la respuesta solo como T (verdadera) o F (falsa), en mayúscula. No uses V, VERDADERO ni FALSO: el importador no las reconoce y convierte la pregunta en una de respuesta corta sin avisar.
6. Respeta el orden de las retroalimentaciones: primero la de quien responde mal y después la de quien responde bien. El importador las asigna por su posición, no por su contenido.
7. Después del bloque, la lista de datos a verificar, con la fuente de cada uno:
- [TÍTULO DE LA PREGUNTA]: [DATO VERIFICABLE] — [ENLACE A LA FUENTE]
No incluyas enlaces ni citas dentro del bloque de código.
8. Antes de entregar, resuelve cada pregunta y revisa que:
- haya «NÚMERO DE PREGUNTAS» preguntas, aproximadamente la mitad verdaderas;
- cada respuesta sea T o F, en mayúscula;
- la primera retroalimentación sea para quien responde mal y la segunda para quien responde bien;
- cada afirmación falsa tenga su versión correcta en las dos retroalimentaciones;
- las afirmaciones verdaderas no sean más largas ni tengan más matices que las falsas;
- ninguna pregunta ni retroalimentación revele la respuesta de otra pregunta;
- no quede ningún marcador sin reemplazar y los símbolos del contenido estén escapados.
No incluyas esta revisión en tu respuesta.`
    },
    {
      id: 'escape',
      nombre: 'ESCAPE DE CARACTERES',
      anotacion: 'GIFT usa algunos símbolos (= ~ # { } :) como instrucciones. Si tu contenido los incluye, como en una ecuación, hay que "escaparlos" con una barra invertida para que Moodle los muestre como texto. Limitación: las fórmulas complejas (integrales, matrices) no se ven bien en texto plano; agrégalas después en el editor de Moodle.',
      texto: T`## ESCAPE DE CARACTERES
El importador GIFT interpreta algunos símbolos como instrucciones. Si uno de ellos aparece en el contenido sin una barra invertida delante, el importador lo confunde con la sintaxis y la pregunta se rompe.

Escapa estos símbolos con una barra invertida cuando aparezcan en el contenido (título, afirmación o retroalimentación):
- Signo igual: \`\=\` (ejemplo: \`2x + 3 \= 7\`)
- Dos puntos: \`\:\` (ejemplo: \`la proporción 3\:4\`)
- Virgulilla: \`\~\` (ejemplo: \`\~5 kg\`)
- Numeral: \`\#\` (ejemplo: \`el lenguaje C\#\`)
- Llaves: \`\{\` y \`\}\` (ejemplo: \`el conjunto \{1, 2, 3\}\`)

No escapes estos mismos símbolos cuando forman parte de la sintaxis GIFT:
- \`::\` al inicio y al final del título
- \`{\` y \`}\` que abren y cierran el bloque de la respuesta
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
    recordar: '- Recordar: la afirmación presenta un dato, término o definición, y hay que reconocer si es correcto.',
    comprender: '- Comprender: la afirmación expresa una idea con palabras distintas a las del material, o propone un ejemplo o una interpretación de un concepto.',
    aplicar: '- Aplicar: la afirmación describe un caso nuevo y una consecuencia o resultado, y hay que usar un concepto o procedimiento para juzgarla.'
  },

  /* Texto que se inserta en «DIFICULTAD» */
  dificultad: {
    basica: 'básica',
    intermedia: 'intermedia',
    avanzada: 'avanzada',
    mixta: 'mixta (combina preguntas básicas, intermedias y avanzadas)'
  },

  /* Plantilla GIFT, fija: cada elemento en su propia línea */
  plantilla: T`::[NIVEL COGNITIVO]-[CONCEPTO EVALUADO]::
[AFIRMACIÓN]{
    [T O F]
    # [RETROALIMENTACIÓN PARA QUIEN RESPONDE MAL]
    # [RETROALIMENTACIÓN PARA QUIEN RESPONDE BIEN]
    #### [RETROALIMENTACIÓN GENERAL]
}`,

  /* Ejemplos fijos y completos (una verdadera y dos falsas) */
  ejemplos: [
    T`::Recordar-Ecuación contable::
En contabilidad, el activo de una empresa es igual a la suma de su pasivo y su patrimonio.{
    T
    # La afirmación es verdadera, porque todo lo que la empresa tiene se financia con deudas o con recursos de sus dueños (Activo \= Pasivo + Patrimonio). El patrimonio no es la suma del activo y el pasivo, sino el activo menos el pasivo.
    # Correcto. Todo lo que la empresa tiene se financia con deudas (pasivo) o con recursos de sus dueños (patrimonio).
    #### Por eso el balance siempre cuadra. Si la empresa compra una máquina a crédito, el activo y el pasivo aumentan en el mismo monto.
}`,
    T`::Comprender-Caída libre::
Si se sueltan desde la misma altura en el vacío, los objetos más pesados caen más rápido que los livianos.{
    F
    # La afirmación es falsa, porque en el vacío todos los objetos caen con la misma aceleración, sin importar su masa. La idea contraria viene de observar caídas en el aire, donde la resistencia sí influye.
    # Correcto. En el vacío todos los objetos caen con la misma aceleración, sin importar su masa.
    #### Se puede observar el efecto del aire con dos hojas de papel iguales. Si se suelta una extendida y otra hecha una bola, la bola llega antes, aunque ambas tienen la misma masa, porque el aire frena más a la hoja extendida.
}`,
    T`::Aplicar-Ecuación cuadrática::
El conjunto solución de la ecuación x^2 \= 9 es \{3\}.{
    F
    # La afirmación es falsa, porque (-3)^2 también es 9 y la ecuación tiene dos soluciones. Al despejar x es fácil olvidar la raíz negativa, y el conjunto solución correcto es \{-3, 3\}.
    # Correcto. Falta la solución negativa, así que el conjunto solución es \{-3, 3\}.
    #### Para comprobar un conjunto solución, se reemplaza cada valor en la ecuación original. Aquí, tanto 3^2 como (-3)^2 dan 9.
}`
  ]
};
