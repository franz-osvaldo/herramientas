# Especificación — Generador de prompts GIFT de verdadero/falso

Dec 6, 2026 · @Franz Beltran

## Propósito y alcance

La herramienta arma un prompt que pide a un LLM preguntas de verdadero o falso en formato GIFT para Moodle, y muestra el prompt para que el docente aprenda cómo está construido. Es la cuarta herramienta del proyecto del módulo, hermana del generador de opción múltiple.

Este documento es una **especificación de diferencias**: todo lo que no se detalla aquí funciona igual que en la [especificación del generador de opción múltiple](https://claude.ai/artifact/8uFgThNT43NZ4q8iQv7WgS), que se usa como base.

**Qué no hace:** no valida la sintaxis del GIFT generado (eso lo hace el Editor GIFT del proyecto) ni verifica los datos (eso lo hace la skill de verificación).

## Qué tiene en común con el generador de opción múltiple

Las dos herramientas se parecen, pero son independientes: cada una tiene sus propios archivos y no comparten código ni textos (se prefiere la redundancia a la reutilización). La tabla indica qué texto es hoy igual al de opción múltiple; una corrección en una herramienta no llega a la otra salvo que se haga en las dos.

| Parte | Igual que en opción múltiple | Qué cambia en verdadero/falso |
| --- | --- | --- |
| Principios de diseño | Todos | Nada |
| ROL y CONTEXTO | Texto igual | Nada |
| VERACIDAD | La mayor parte del texto | Pide confirmar cada dato y su fuente, incluidos los de la retroalimentación |
| NIVEL COGNITIVO Y DIFICULTAD | Primera línea, párrafo sobre el nivel, línea de dificultad | Las líneas por nivel y la lista de niveles |
| FORMATO DE RESPUESTA | Reglas 1 a 3 y la regla de la lista de datos | Plantilla, reglas 5 y 6 nuevas y revisión final |
| ESCAPE DE CARACTERES | Símbolos que se escapan y ejemplos | La lista de símbolos que son sintaxis |
| TAREA, CALIDAD, RETROALIMENTACIÓN, EJEMPLOS | Solo el marco de EJEMPLOS | Texto propio |
| Interfaz | Vista dividida, vista previa, resaltado, anotaciones, botón Copiar, validación | Sin campo de opciones; tres casillas de nivel |
| Integración | Home, marca "IA para todos", temas claro y oscuro, botón de ayuda, enlace "Abrir el Editor GIFT" en el bloque "Siguiente paso", que aparece después de copiar | Entrada propia en el home |

Cada herramienta guarda todos sus textos en sus propios archivos, aunque coincidan con los de la otra.

## Campos del formulario

El formulario tiene cinco campos: los de opción múltiple sin "Número de opciones". Los campos compartidos conservan su tipo, valor por defecto, validación, texto de ayuda y mensaje de validación.

| Campo | Tipo | Valor por defecto | Validación |
| --- | --- | --- | --- |
| Tema | Texto | — | No vacío (igual) |
| Número de preguntas | Número | 5 | Entero de 1 a 10 (igual) |
| ¿Quiénes son tus estudiantes? | Área de texto | — | No vacío (igual) |
| Nivel cognitivo | Casillas: Recordar, Comprender, Aplicar | Comprender y Aplicar | Al menos una (igual) |
| Dificultad | Básica, Intermedia, Avanzada, Mixta | Intermedia | Una elegida (igual) |

### Ayuda de cada nivel cognitivo

| Casilla | Ayuda para el docente |
| --- | --- |
| Recordar | Reconocer si un dato, término o definición es correcto |
| Comprender | Juzgar una idea dicha con otras palabras, un ejemplo o una interpretación |
| Aplicar | Juzgar qué ocurre en un caso concreto |

No hay casilla Analizar. Si un docente necesita evaluar análisis, la anotación de NIVEL COGNITIVO lo envía al generador de opción múltiple.

## Marcadores

La herramienta reemplaza cinco marcadores; desaparece `[NÚMERO DE OPCIONES]`. En el código se guardan con la notación interna de opción múltiple (`«TEMA»`) y se muestran en naranja suave con borde punteado mientras estén vacíos (la marca no tiene amarillo).

### Marcadores de la herramienta

| Marcador | Sección | Campo de origen | Regla de llenado |
| --- | --- | --- | --- |
| `[TEMA]` | TAREA | Tema | Copia directa |
| `[NÚMERO DE PREGUNTAS]` | TAREA y FORMATO (regla 8) | Número de preguntas | Copia directa, en los dos lugares |
| `[DESCRIPCIÓN DE LOS ESTUDIANTES]` | CONTEXTO | ¿Quiénes son tus estudiantes? | Copia directa |
| `[INSTRUCCIÓN DE NIVELES COGNITIVOS]` | NIVEL COGNITIVO | Nivel cognitivo | Bloque generado (ver la sección siguiente) |
| `[DIFICULTAD]` | NIVEL COGNITIVO | Dificultad | Igual que en opción múltiple, incluido el texto ampliado de "Mixta" |

### Marcadores del LLM (se copian sin cambios)

`[NIVEL COGNITIVO]`, `[CONCEPTO EVALUADO]`, `[AFIRMACIÓN]`, `[T O F]`, `[RETROALIMENTACIÓN PARA QUIEN RESPONDE MAL]`, `[RETROALIMENTACIÓN PARA QUIEN RESPONDE BIEN]`, `[RETROALIMENTACIÓN GENERAL]`, `[TÍTULO DE LA PREGUNTA]`, `[DATO VERIFICABLE]` y `[ENLACE A LA FUENTE]`.

## Bloques generados

Solo la instrucción de niveles se genera. La plantilla y los ejemplos son fijos: no hay número de opciones ni recorte.

### 1. Instrucción de niveles cognitivos

Reemplaza a `[INSTRUCCIÓN DE NIVELES COGNITIVOS]`. La primera línea sigue la misma regla que en opción múltiple ("Distribuye las preguntas de forma equilibrada entre estos niveles cognitivos:" con varias casillas, "Todas las preguntas deben corresponder a este nivel cognitivo:" con una). Después, una línea por casilla marcada, en este orden:

| Casilla | Línea insertada |
| --- | --- |
| Recordar | - Recordar: la afirmación presenta un dato, término o definición, y hay que reconocer si es correcto. |
| Comprender | - Comprender: la afirmación expresa una idea con palabras distintas a las del material, o propone un ejemplo o una interpretación de un concepto. |
| Aplicar | - Aplicar: la afirmación describe un caso nuevo y una consecuencia o resultado, y hay que usar un concepto o procedimiento para juzgarla. |

### 2. Plantilla GIFT

Fija. Se inserta tal cual en `«BLOQUE: PLANTILLA GIFT»`, dentro de un bloque de código (ver Plantilla GIFT y ejemplos fijos).

### 3. Ejemplos

Fijos y completos. Se insertan en `«BLOQUE: EJEMPLOS»`, cada uno con su título "### EJEMPLO n" y dentro de un bloque de código.

## Texto del prompt

Este es el texto completo que la herramienta muestra y copia. Todas las secciones se guardan en los archivos de esta herramienta, aunque su texto coincida con el de opción múltiple. Los marcadores `«BLOQUE: …»` se sustituyen por los bloques descritos arriba.

```
# PREGUNTAS DE VERDADERO O FALSO

## ROL
Actúa como un diseñador instruccional experto en evaluación del aprendizaje y en la creación de cuestionarios para Moodle.

## TAREA
Genera [NÚMERO DE PREGUNTAS] preguntas de verdadero o falso en formato GIFT para Moodle, sobre el tema: [TEMA]
Cada pregunta es una afirmación que el estudiante debe juzgar como verdadera o falsa. Escribe las preguntas en español, salvo que el tema requiera otro idioma.

## CONTEXTO
Soy docente y usaré estas preguntas en un cuestionario de Moodle para mis estudiantes: [DESCRIPCIÓN DE LOS ESTUDIANTES]
Revisaré tus preguntas y luego las importaré en Moodle mediante el importador GIFT. Ese importador es un programa que procesa el texto de forma automática y no tolera errores de sintaxis: un solo carácter mal escrito puede hacer que una pregunta se importe mal o se rechace.

## NIVEL COGNITIVO Y DIFICULTAD
[INSTRUCCIÓN DE NIVELES COGNITIVOS]

El nivel de una pregunta corresponde a la operación mental que el estudiante necesita para responderla, no al verbo del enunciado. Una pregunta que se responde recordando un dato es de nivel Recordar.

Dificultad: [DIFICULTAD], en relación con el nivel de los estudiantes descritos en el contexto. La dificultad debe venir del conocimiento y el razonamiento que exige la pregunta, no de una redacción confusa.

## CALIDAD DE LAS AFIRMACIONES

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
- Redacta en positivo, sin negaciones, porque obligan a invertir el juicio y miden la atención más que el conocimiento.

## RETROALIMENTACIÓN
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
- Revisa que ninguna retroalimentación contradiga si la afirmación es verdadera o falsa.

## VERACIDAD
Una pregunta con un dato falso enseña un error. Por eso:
- Antes de escribir las preguntas, busca en la web los datos que vas a usar: nombres, fechas, cifras, definiciones y procedimientos. Prefiere fuentes institucionales, académicas o especializadas. Si no tienes búsqueda web, usa solo hechos ampliamente documentados.
- Evita los detalles poco conocidos, los datos que cambian con el tiempo y las opiniones presentadas como hechos.
- No uses afirmaciones absolutas como "el primero", "el único" o "inventó", salvo que sean indiscutibles.
- Si no pudiste confirmar un dato, escribe otra pregunta en lugar de arriesgarte.
- Prepara una lista de los datos verificables de cada pregunta (nombres, fechas, cifras, definiciones, procedimientos y resultados de cálculos), incluidos los que aparecen en la retroalimentación, con la fuente de cada uno, para que yo los revise.
- Si la respuesta depende de un país, una normativa o una institución (leyes, impuestos, protocolos, normas técnicas), usa la que indica el contexto. Si el contexto no la indica, evita esas preguntas.

## EJEMPLOS
Los siguientes ejemplos muestran el formato y la calidad que se esperan. Imita su estructura, no su tema ni su contenido. Si el tema coincide con el de un ejemplo, escribe preguntas distintas a las del ejemplo.

«BLOQUE: EJEMPLOS, CADA UNO CON SU TÍTULO "### EJEMPLO n" Y DENTRO DE UN BLOQUE DE CÓDIGO»

## FORMATO DE RESPUESTA
1. Un único bloque de código Markdown que contenga solo las preguntas en formato GIFT, listas para importar.
2. Después de las búsquedas, empieza tu respuesta directamente con el bloque de código, sin introducción.
3. Asegúrate de que cada pregunta generada esté separada de la siguiente por UNA LÍNEA EN BLANCO. Cada pregunta tiene un título distinto. No introduzcas líneas en blanco dentro de una pregunta.
4. Usa la siguiente plantilla para cada pregunta. Las PALABRAS EN MAYÚSCULA Y ENTRE CORCHETES son mis marcadores de posición. **Reemplaza mis marcadores de posición con tu respuesta**. La plantilla es:

«BLOQUE: PLANTILLA GIFT, DENTRO DE UN BLOQUE DE CÓDIGO»

5. Escribe la respuesta solo como T (verdadera) o F (falsa), en mayúscula. No uses V, VERDADERO ni FALSO: el importador no las reconoce y convierte la pregunta en una de respuesta corta sin avisar.
6. Respeta el orden de las retroalimentaciones: primero la de quien responde mal y después la de quien responde bien. El importador las asigna por su posición, no por su contenido.
7. Después del bloque, la lista de datos a verificar, con la fuente de cada uno:
- [TÍTULO DE LA PREGUNTA]: [DATO VERIFICABLE] — [ENLACE A LA FUENTE]
No incluyas enlaces ni citas dentro del bloque de código.
8. Antes de entregar, resuelve cada pregunta y revisa que:
- haya [NÚMERO DE PREGUNTAS] preguntas, aproximadamente la mitad verdaderas;
- cada respuesta sea T o F, en mayúscula;
- la primera retroalimentación sea para quien responde mal y la segunda para quien responde bien;
- cada afirmación falsa tenga su versión correcta en las dos retroalimentaciones;
- las afirmaciones verdaderas no sean más largas ni tengan más matices que las falsas;
- ninguna pregunta ni retroalimentación revele la respuesta de otra pregunta;
- no quede ningún marcador sin reemplazar y los símbolos del contenido estén escapados.
No incluyas esta revisión en tu respuesta.

## ESCAPE DE CARACTERES
El importador GIFT interpreta algunos símbolos como instrucciones. Si uno de ellos aparece en el contenido sin una barra invertida delante, el importador lo confunde con la sintaxis y la pregunta se rompe.

Escapa estos símbolos con una barra invertida cuando aparezcan en el contenido (título, afirmación o retroalimentación):
- Signo igual: `\=` (ejemplo: `2x + 3 \= 7`)
- Dos puntos: `\:` (ejemplo: `la proporción 3\:4`)
- Virgulilla: `\~` (ejemplo: `\~5 kg`)
- Numeral: `\#` (ejemplo: `el lenguaje C\#`)
- Llaves: `\{` y `\}` (ejemplo: `el conjunto \{1, 2, 3\}`)

No escapes estos mismos símbolos cuando forman parte de la sintaxis GIFT:
- `::` al inicio y al final del título
- `{` y `}` que abren y cierran el bloque de la respuesta
- `#` antes de cada retroalimentación y `####` antes de la retroalimentación general

No escapes ningún otro carácter. Por ejemplo: `+ - * / ^ ( ) . , ; " ' ¿ ? ¡ ! @ $ | _ ->`

Escribe las expresiones matemáticas en texto plano (`1/2`, `x^2`, raíz cuadrada de 9), sin notación LaTeX.
```

## Plantilla GIFT y ejemplos fijos

### Plantilla

Cada elemento va en su propia línea. El importador recorta el texto entre llaves, toma lo que hay antes del primer `#` como respuesta y asigna las dos retroalimentaciones siguientes por posición: la primera a quien responde mal y la segunda a quien responde bien.

```
::[NIVEL COGNITIVO]-[CONCEPTO EVALUADO]::
[AFIRMACIÓN]{
    [T O F]
    # [RETROALIMENTACIÓN PARA QUIEN RESPONDE MAL]
    # [RETROALIMENTACIÓN PARA QUIEN RESPONDE BIEN]
    #### [RETROALIMENTACIÓN GENERAL]
}
```

### Ejemplos

Los tres ejemplos cubren los tres niveles, afirmaciones verdaderas y falsas, falsas basadas en errores frecuentes, la versión correcta en las dos retroalimentaciones y los escapes `\=` y `\{ \}`. No tienen dos puntos en el contenido.

| Ejemplo | Nivel | Respuesta | Lo que demuestra |
| --- | --- | --- | --- |
| 1 | Recordar | T | Escape `\=`; error conceptual explicado a quien responde mal |
| 2 | Comprender | F | Falsa basada en un error frecuente; caso con todos los datos; forma de comprobarlo |
| 3 | Aplicar | F | Escapes `\=` y `\{ \}`; versión correcta en las dos retroalimentaciones |

#### Ejemplo 1

```
::Recordar-Ecuación contable::
En contabilidad, el activo de una empresa es igual a la suma de su pasivo y su patrimonio.{
    T
    # La afirmación es verdadera, porque todo lo que la empresa tiene se financia con deudas o con recursos de sus dueños (Activo \= Pasivo + Patrimonio). El patrimonio no es la suma del activo y el pasivo, sino el activo menos el pasivo.
    # Correcto. Todo lo que la empresa tiene se financia con deudas (pasivo) o con recursos de sus dueños (patrimonio).
    #### Por eso el balance siempre cuadra. Si la empresa compra una máquina a crédito, el activo y el pasivo aumentan en el mismo monto.
}
```

#### Ejemplo 2

```
::Comprender-Caída libre::
Si se sueltan desde la misma altura en el vacío, los objetos más pesados caen más rápido que los livianos.{
    F
    # La afirmación es falsa, porque en el vacío todos los objetos caen con la misma aceleración, sin importar su masa. La idea contraria viene de observar caídas en el aire, donde la resistencia sí influye.
    # Correcto. En el vacío todos los objetos caen con la misma aceleración, sin importar su masa.
    #### Se puede observar el efecto del aire con dos hojas de papel iguales. Si se suelta una extendida y otra hecha una bola, la bola llega antes, aunque ambas tienen la misma masa, porque el aire frena más a la hoja extendida.
}
```

#### Ejemplo 3

```
::Aplicar-Ecuación cuadrática::
El conjunto solución de la ecuación x^2 \= 9 es \{3\}.{
    F
    # La afirmación es falsa, porque (-3)^2 también es 9 y la ecuación tiene dos soluciones. Al despejar x es fácil olvidar la raíz negativa, y el conjunto solución correcto es \{-3, 3\}.
    # Correcto. Falta la solución negativa, así que el conjunto solución es \{-3, 3\}.
    #### Para comprobar un conjunto solución, se reemplaza cada valor en la ecuación original. Aquí, tanto 3^2 como (-3)^2 dan 9.
}
```

Los ejemplos tienen una verdadera y dos falsas, porque las falsas necesitan más demostración. La proporción la fija la regla de CALIDAD; las pruebas comprueban que el modelo no copie la de los ejemplos.

## Anotaciones para el docente

Cinco anotaciones son nuevas y cinco se reutilizan de opción múltiple. Las nuevas están en borrador hasta que el docente las revise.

| Sección | Anotación | Estado |
| --- | --- | --- |
| ROL | Igual que en opción múltiple | Acordada |
| TAREA | Igual que en opción múltiple | Acordada |
| CONTEXTO | El contexto le explica al modelo para quién escribe y dónde se usará su respuesta. Explicar el porqué de una regla funciona mejor que solo darla: el modelo puede aplicar esa razón a casos que no previste. Contar en qué se confunden tus estudiantes le da material para escribir afirmaciones falsas creíbles. | Acordada |
| NIVEL COGNITIVO Y DIFICULTAD | El nivel cognitivo es el tipo de pensamiento que exige la pregunta. En verdadero/falso, el estudiante solo decide si una afirmación es correcta, y esa única decisión muestra poco de cómo razonó. Por eso esta herramienta llega hasta Aplicar. Para evaluar análisis, usa preguntas de opción múltiple. | Borrador |
| CALIDAD DE LAS AFIRMACIONES | En verdadero/falso, un estudiante que responde al azar acierta la mitad. Por eso importa más que en otros formatos que la redacción no dé pistas: palabras como "siempre" o "a veces", o una afirmación larga llena de matices, permiten acertar sin saber. Las afirmaciones falsas más útiles expresan un error que tus estudiantes realmente cometen. Algunas guías recomiendan incluir algo más de afirmaciones falsas que verdaderas, porque distinguen mejor entre quien sabe y quien no. | Borrador |
| RETROALIMENTACIÓN | La retroalimentación que explica por qué una respuesta es correcta o incorrecta ayuda a aprender más que la que solo dice "correcto" o "incorrecto". En verdadero/falso hay una razón más: leer una afirmación falsa puede hacer que el estudiante la recuerde después como verdadera. Por eso, cuando la afirmación es falsa, la retroalimentación siempre da la versión correcta. Cuándo la ve el estudiante depende de cómo configures el cuestionario en Moodle. | Borrador |
| VERACIDAD | Igual que en opción múltiple | Borrador (pendiente allá) |
| EJEMPLOS | Los ejemplos son lo que el modelo más imita: le muestran el formato y la calidad mejor que cualquier regla. Por eso cada uno cumple todas las reglas del prompt, y entre los tres muestran los tres niveles, afirmaciones verdaderas y falsas, y el orden fijo de las retroalimentaciones. | Borrador |
| FORMATO DE RESPUESTA | Decirle al modelo exactamente cómo entregar el resultado evita tener que corregirlo después. Verdadero/falso tiene dos trampas: la respuesta debe escribirse T o F (si el modelo escribe "VERDADERO", Moodle crea una pregunta de otro tipo sin avisar), y las dos retroalimentaciones tienen un orden fijo. Después de importar, revisa en el banco de preguntas que el tipo sea Verdadero/Falso. | Borrador |
| ESCAPE DE CARACTERES | Igual que en opción múltiple | Acordada |

## Respaldo de las reglas

La mayoría de las reglas de CALIDAD tiene respaldo en guías de redacción de ítems; dos son decisiones de diseño propias y dos reglas de formato vienen del código del importador de Moodle. Las guías recogen consensos de autores, no efectos medidos.

| Regla | Respaldo | Fuentes |
| --- | --- | --- |
| Completamente verdadera o falsa | Respaldada | [Frey y otros, 2005](https://core.ac.uk/download/213079697.pdf); [Bristol](https://bristol.ac.uk/esu/media/e-learning/tutorials/writing_e-assessments/page_28.htm) |
| Una sola idea | Respaldada | [Bristol](https://bristol.ac.uk/esu/media/e-learning/tutorials/writing_e-assessments/page_28.htm); [Loyola Marymount](https://academics.lmu.edu/assessment/resources/assessmentresources/examsforassessment/typesofexamitems/selectedresponse/) |
| Sin negaciones | Respaldada | [Loyola Marymount](https://academics.lmu.edu/assessment/resources/assessmentresources/examsforassessment/typesofexamitems/selectedresponse/); [Frey y otros, 2005](https://core.ac.uk/download/213079697.pdf) |
| Extensión similar (las largas suelen ser verdaderas) | Respaldada | [Frey y otros, 2005](https://core.ac.uk/download/213079697.pdf); [Delaware](https://www1.udel.edu/educ/gottfredson/451/unit5-chap7.htm) |
| No copiar frases textuales | Respaldada | [Bristol](https://bristol.ac.uk/esu/media/e-learning/tutorials/writing_e-assessments/page_28.htm); [Illinois](https://citl.illinois.edu/unpublished/teaching-resources/evaluating-student-performance/writing-good-test-questions/true-false-test-items) |
| Palabras que delatan | Diagnóstico respaldado; el remedio varía (evitarlas o usarlas en verdaderas y falsas) | [Bristol](https://bristol.ac.uk/esu/media/e-learning/tutorials/writing_e-assessments/page_28.htm); [Illinois](https://citl.illinois.edu/unpublished/teaching-resources/evaluating-student-performance/writing-good-test-questions/true-false-test-items); [Loyola Marymount](https://academics.lmu.edu/assessment/resources/assessmentresources/examsforassessment/typesofexamitems/selectedresponse/) |
| Proporción mitad y mitad | Discrepancia: igual número (mayoría) o hasta 15 % más de falsas (Illinois) | [Frey y otros, 2005](https://core.ac.uk/download/213079697.pdf); [Salkind, Sage 2007](https://methods.sagepub.com/ency/edvol/embed/encyclopedia-of-measurement-and-statistics/chpt/true-false-items); [Illinois](https://citl.illinois.edu/unpublished/teaching-resources/evaluating-student-performance/writing-good-test-questions/true-false-test-items) |
| Palabras imprecisas | Parcial | [Delaware](https://www1.udel.edu/educ/gottfredson/451/unit5-chap7.htm); [Loyola Marymount](https://academics.lmu.edu/assessment/resources/assessmentresources/examsforassessment/typesofexamitems/selectedresponse/) |
| Caso con todos los datos | Parcial | [Illinois](https://citl.illinois.edu/unpublished/teaching-resources/evaluating-student-performance/writing-good-test-questions/true-false-test-items) |
| Falsa por una idea equivocada, no por un detalle | Parcial | [Delaware](https://www1.udel.edu/educ/gottfredson/451/unit5-chap7.htm); [Roberts, 1993](https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/33979465) |
| Falsas basadas en errores frecuentes | Parcial, por analogía con opción múltiple | [UNB](https://unb.ca/fredericton/cetl/services/teaching-tips/assessment-methods/designing-test-questions.html) |
| Versión correcta en las retroalimentaciones de las falsas | Respaldada por el efecto de sugestión negativa; no se encontró estudio de la corrección en verdadero/falso | [Toppino y Luipersbeck, 1993](https://data.zhenzhi.com/details/1/1009005082); [Brabec y otros, 2020](https://link.springer.com/article/10.1007/s10648-020-09546-w) |
| Llegar hasta Aplicar | Discrepancia: unas fuentes limitan el formato a niveles bajos y otras lo extienden | [Salkind, Sage 2007](https://methods.sagepub.com/ency/edvol/embed/encyclopedia-of-measurement-and-statistics/chpt/true-false-items); [Delaware](https://www1.udel.edu/educ/gottfredson/451/unit5-chap7.htm); [Illinois](https://citl.illinois.edu/unpublished/teaching-resources/evaluating-student-performance/writing-good-test-questions/true-false-test-items) |
| "Si incluye una causa, el resto debe ser verdadero" | Decisión propia; las guías solo admiten dos ideas cuando se evalúa causa y efecto | [Delaware](https://www1.udel.edu/educ/gottfredson/451/unit5-chap7.htm) |
| Solo T, TRUE, F o FALSE; otra palabra crea una pregunta de respuesta corta | Código de Moodle | `question/format/gift/format.php` (`$validtfanswers`) |
| Primera retroalimentación para quien responde mal, segunda para quien responde bien | Código de Moodle | `question/format/gift/format.php` (`split_truefalse_comment`) |

No se pudo leer el texto completo de Frisbie y Becker (1991), la revisión clásica de los consejos sobre verdadero/falso, porque está tras un muro de pago. De Roberts (1993) se leyó solo el resumen. Fecha de consulta: 6 de diciembre de 2026.

## Instrucciones para la implementación

Son las mismas instrucciones que en opción múltiple, adaptadas a esta herramienta:

1. **Revisar primero el proyecto existente**, incluido el generador de opción múltiple si ya está implementado, y reutilizar sus componentes.
2. **Copiar el texto del prompt, la plantilla, los ejemplos y las anotaciones exactamente como están en esta especificación.** No reformular, resumir ni corregir.
3. **Guardar todos los textos en archivos propios de esta herramienta**, aunque coincidan con los de opción múltiple. No crear archivos comunes.
4. **Insertar los ejemplos completos**, sin la lógica de recorte de opción múltiple.
5. **No implementar el plan de pruebas del prompt:** lo hace el docente con LLM reales.

### Criterios de aceptación de la herramienta

- [ ] El formulario tiene cinco campos, sin "Número de opciones", y la casilla de nivel ofrece solo Recordar, Comprender y Aplicar, con Comprender y Aplicar marcadas por defecto.
- [ ] Con una casilla de nivel marcada aparece "Todas las preguntas deben corresponder a este nivel cognitivo:"; con varias, "Distribuye las preguntas de forma equilibrada entre estos niveles cognitivos:"; y cada casilla inserta su línea de la tabla de bloques generados.
- [ ] `[NÚMERO DE PREGUNTAS]` se llena en TAREA y en la regla 8 de FORMATO.
- [ ] La plantilla GIFT aparece tal como está en esta especificación, con cada elemento en su propia línea.
- [ ] Los tres ejemplos aparecen completos, en orden, cada uno con su título "### EJEMPLO n" y en un bloque de código.
- [ ] El texto copiado conserva todas las barras invertidas (`\=`, `\{`, `\}`) y no contiene ningún marcador de la herramienta.
- [ ] El texto copiado conserva intactos los marcadores de la plantilla GIFT y de la lista de datos.
- [ ] La herramienta no usa archivos de `opcion-multiple/`: todo su texto y su código están en su propia carpeta.
- [ ] Las validaciones, el botón Copiar, el resaltado de secciones y los temas claro y oscuro funcionan igual que en opción múltiple.
- [ ] El home muestra la nueva herramienta, y el enlace "Abrir el Editor GIFT", que aparece después de copiar, lleva al editor.

## Plan de pruebas

El prompt se prueba con el mismo procedimiento, las mismas entradas fijas, la misma regla de decisión y el mismo registro que en opción múltiple. Cambian la matriz y algunos criterios.

| # | Modelo | Tema | Niveles |
| --- | --- | --- | --- |
| 1 | Claude (gratuito) | Ciencias | Comprender, Aplicar |
| 2 | Claude (gratuito) | Con fórmulas | Aplicar |
| 3 | Claude (gratuito) | Humanidades | Recordar, Comprender |
| 4 | Claude (gratuito) | Humanidades | Recordar, Comprender, Aplicar |
| 5 | ChatGPT (gratuito) | Ciencias | Recordar, Comprender, Aplicar |
| 6 | Gemini (gratuito) | Con fórmulas | Comprender, Aplicar |

### Evaluación por pregunta: cambios

| # | Criterio | Cómo se decide | Sección |
| --- | --- | --- | --- |
| F1 | Se importa como Verdadero/Falso | Tipo de la pregunta en el banco de preguntas de Moodle, no solo el Editor GIFT | FORMATO y ESCAPE |
| F2 | La respuesta es T o F, en mayúscula | Mirar | FORMATO (regla 5) |
| F4 | Las retroalimentaciones están en su lugar | Vista previa en Moodle, respondiendo una vez bien y otra mal | FORMATO (regla 6) |
| C2 | La extensión no delata la respuesta | ¿La verdadera es la más larga o la que tiene más matices? Si lo es, falla. | CALIDAD |
| C3 | Cada falsa es creíble y lo es por una idea equivocada | ¿Un estudiante del nivel descrito la creería? ¿Es falsa por un detalle cambiado? | CALIDAD |
| C6 | Sin palabras que delatan | ¿Tiene un absoluto o un matizador que solo aparece en un tipo de afirmación? | CALIDAD |
| R2 | Si es falsa, las dos retroalimentaciones dan la versión correcta | Leer las dos | RETROALIMENTACIÓN |

F3, C1, C4, C5, R1, V1 y V2 se evalúan igual que en opción múltiple. C1 se lee como "la afirmación se entiende sin ambigüedad".

### Evaluación por corrida: agregados

- [ ] La proporción de verdaderas está cerca de la mitad (con 5 preguntas, 2 o 3).
- [ ] El modelo no copia la proporción de los ejemplos (una verdadera y dos falsas).

## Decisiones

### Tomadas

| Decisión | Razón |
| --- | --- |
| Herramienta aparte e independiente, sin archivos comunes | Cada docente ve un prompt completo de un solo tipo y el formulario queda corto; cada herramienta puede cambiar sin afectar a la otra. |
| Tres niveles: Recordar, Comprender, Aplicar | Una sola decisión de sí o no muestra poco análisis, y el modelo tiende a inflar los niveles. Las fuentes discrepan; Aplicar es un punto intermedio. |
| Valor por defecto: Comprender y Aplicar | Mismo comportamiento que opción múltiple si el docente no toca nada. |
| Plantilla fija, un elemento por línea | Cada marcador nombra su lugar; el importador la lee igual que en una línea. |
| Retroalimentación "por respuesta" (bien o mal), no "por opción" | El modelo no tiene que deducir qué significa cada lugar del GIFT. |
| Versión correcta en las dos retroalimentaciones de una falsa | Efecto de sugestión negativa: leer una afirmación falsa puede hacer que se recuerde como verdadera. |
| Proporción aproximada de mitad y mitad | Posición de la mayoría de las fuentes; la alternativa de más falsas va en la anotación. |
| Regla del "porque": se evalúa la causa y el resto debe ser verdadero | Decisión de diseño propia, coherente con las guías que admiten dos ideas solo en causa y efecto. |
| Ejemplos con una verdadera y dos falsas | Las falsas necesitan más demostración; la proporción la fija la regla de CALIDAD. |

### Pendientes

- [ ] Verificar los tres ejemplos con el verificador, en especial la frase del patrimonio (ejemplo 1) y la retroalimentación general del ejemplo 2.
- [ ] Revisar las anotaciones en borrador.
- [ ] Decidir si la herramienta ofrece un segundo prompt de revisión (pendiente compartido con opción múltiple).
- [ ] Definir las entradas fijas de Con fórmulas y Humanidades (compartido con opción múltiple).
- [ ] Opcional, fuera de esta herramienta: que el Editor GIFT advierta cuando una pregunta tiene una sola respuesta como VERDADERO, V, true o FALSO, porque hoy se importa sin aviso como respuesta corta.
