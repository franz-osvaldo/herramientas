# Herramientas IA para todos

Herramientas web sencillas para docentes, con la marca personal "IA para todos" de Franz Beltran. El público son docentes sin conocimientos técnicos.

## Estructura

- `index.html`: página de inicio con la lista de herramientas. Al agregar una herramienta, añade su tarjeta aquí.
- `marca/`: **fuente única de la marca**, compartida por todas las herramientas.
  - `marca.css`: tokens (colores, fuentes), botones `.btn` / `.btn.primary`, logo y selector de modo `.modo`.
  - `marca.js`: modo claro/oscuro. Se carga en el `<head>` sin `defer`, para que la página no parpadee al cargar.
  - `manual.css` y `manual.js`: estructura común de los manuales (índice, ejemplos "Escribes → Ves", ilustración de la pantalla, preguntas frecuentes, impresión de la chuleta).
- `markdown/`: editor Markdown (terminado). Tiene resaltado de sintaxis con la misma técnica que el editor GIFT (capa `.hl` bajo el textarea transparente, código copiado, no compartido): títulos en naranja oscurecido para el modo claro, signos de Markdown en gris (`--soft`), sin línea del cursor, sin números de línea y sin colores dentro de los bloques de código (decisiones del docente).
- `formato-gift/`: editor GIFT para Moodle (terminado, ver su CLAUDE.md).
- `opcion-multiple/`: generador de prompts para pedir a una IA preguntas GIFT de opción múltiple (ver su CLAUDE.md). Además de los cuatro archivos de siempre, tiene `prompt.js` con el texto del prompt.
- `verdadero-falso/`: generador de prompts para pedir a una IA preguntas GIFT de verdadero o falso (ver su CLAUDE.md). Es independiente de `opcion-multiple/`: tiene sus propios archivos y no comparte código ni textos con él, aunque se parezcan. Una corrección en uno no se copia al otro salvo que se pida.
- `prompt-gift/` y `falso-verdadero/`: nombres antiguos de los dos generadores. Solo tienen páginas que redirigen a la dirección nueva, para no romper los enlaces ya compartidos. No pongas nada más en ellas.

Cada herramienta es una carpeta con `index.html`, `app.js`, `styles.css` y `manual.html`, y enlaza la marca con rutas relativas (`../marca/marca.css`).

## Reglas técnicas

- HTML, CSS y JavaScript sin frameworks, sin compilación y sin npm. Debe funcionar al abrir el archivo o servir la carpeta tal cual.
- Librerías externas solo desde CDN y con versión fija (p. ej. `marked@12.0.2`). Todo HTML generado a partir de lo que escribe el usuario pasa por DOMPurify.
- Se publica con GitHub Pages desde la raíz del repositorio: las rutas siempre relativas, nunca absolutas (`/marca/...` se rompe en Pages).
- `localStorage`: el modo de color es común (`ia-para-todos-modo`, lo maneja `marca.js`). Cada herramienta guarda su borrador con una clave propia (`editor-md-borrador`, `editor-gift-borrador`...).
- No cambies `marca/` para resolver algo de una sola herramienta: eso va en el `styles.css` de la herramienta. Si cambias `marca/`, comprueba todas las herramientas.

## Marca y diseño

- Usa la skill **marca-ia-para-todos** para cualquier decisión visual o de texto.
- Colores y fuentes solo mediante las variables de `marca/marca.css` (`--bg`, `--ink`, `--soft`, `--surface`, `--line`, `--acc`...). No escribas colores a mano.
- Poppins para títulos e interfaz, Lora para el texto y monoespaciada del sistema para el código. Sin emojis; los íconos son SVG de línea.
- Siempre se prueba en modo claro y en modo oscuro.

## Idioma y tono

- Todo en español: interfaz, mensajes de error, comentarios del código y commits.
- Trata al usuario de "tú". El texto debe ser claro, concreto y sin jerga; cada término técnico se explica la primera vez que aparece.

## Accesibilidad

- Botones y controles de al menos 44 × 44 px, con `aria-label`, `aria-pressed` o `aria-expanded` según corresponda.
- Todo se puede usar con teclado y el foco es visible (`outline` de 3 px). Los atajos se anuncian con `aria-keyshortcuts` y en el tooltip.
- El diseño se adapta a pantallas pequeñas: por debajo de 600 px, los paneles se apilan.

## Verificación

Antes de dar por terminado un cambio, abre en el navegador la herramienta afectada y su manual, en modo claro y oscuro y en ancho de celular, y revisa la consola.
