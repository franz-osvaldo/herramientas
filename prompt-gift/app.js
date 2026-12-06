/* Generador de prompts GIFT: arma el prompt a partir del formulario.
   El texto del prompt está en prompt.js; aquí solo va la lógica. */

const KEY = 'prompt-gift-borrador';
const $ = id => document.getElementById(id);

const form = $('form');
const out = $('out');
const copyBtns = [$('copy'), $('copy2')];
const estado = $('estado');

const NIVELES = ['recordar', 'comprender', 'aplicar', 'analizar'];

/* Secciones del prompt que alimenta cada campo (para resaltarlas al enfocarlo) */
const SECCIONES_DE = {
  tema: ['tarea'],
  npreg: ['tarea', 'formato'],
  nopc: ['tarea', 'ejemplos', 'formato'],
  estudiantes: ['contexto'],
  niveles: ['nivel'],
  dificultad: ['nivel']
};

const MENSAJES = {
  tema: 'Escribe el tema de las preguntas.',
  npreg: 'Escribe un número entero del 1 al 10.',
  estudiantes: 'Describe a tus estudiantes para que el modelo sepa para quién escribe las preguntas.',
  niveles: 'Marca al menos un nivel cognitivo.'
};

/* ======================================================================
   Datos del formulario
   ====================================================================== */
function leer() {
  const npreg = form.npreg.value.trim();
  return {
    tema: form.tema.value.trim(),
    npreg: /^\d+$/.test(npreg) && +npreg >= 1 && +npreg <= 10 ? +npreg : null,
    npregTexto: form.npreg.value,
    nopc: +form.nopc.value || 4,
    estudiantes: form.estudiantes.value.trim(),
    niveles: NIVELES.filter(n => form.querySelector('[name=niveles][value=' + n + ']').checked),
    dificultad: form.dificultad.value
  };
}

function errores(d) {
  const e = {};
  if (!d.tema) e.tema = MENSAJES.tema;
  if (d.npreg === null) e.npreg = MENSAJES.npreg;
  if (!d.estudiantes) e.estudiantes = MENSAJES.estudiantes;
  if (!d.niveles.length) e.niveles = MENSAJES.niveles;
  return e;
}

/* ======================================================================
   Bloques generados
   ====================================================================== */
function instruccionNiveles(niveles) {
  if (!niveles.length) return '';
  return [niveles.length > 1 ? PROMPT.nivelesVarios : PROMPT.nivelesUno]
    .concat(niveles.map(n => PROMPT.niveles[n])).join('\n');
}

function plantilla(n) {
  const l = [PROMPT.plantilla.inicio];
  for (let i = 1; i < n; i++) l.push(PROMPT.plantilla.incorrecta.replace(/\bn\]/, i + ']'));
  l.push(PROMPT.plantilla.fin);
  return '```\n' + l.join('\n') + '\n```';
}

/* Conserva la correcta y las primeras n-1 incorrectas (líneas que empiezan con ~) */
function recortar(ejemplo, n) {
  let incorrectas = 0;
  return ejemplo.split('\n').filter(linea => {
    if (!/^\s*~/.test(linea)) return true;
    incorrectas++;
    return incorrectas <= n - 1;
  }).join('\n');
}

function ejemplos(n) {
  return PROMPT.ejemplos.map((e, i) => '### EJEMPLO ' + (i + 1) + '\n```\n' + recortar(e, n) + '\n```').join('\n\n');
}

/* Valor de cada marcador. Cadena vacía = campo sin llenar.
   tipo 'dato' sale de un campo; 'bloque' lo arma la herramienta. */
function valores(d) {
  return {
    'TEMA': { v: d.tema, tipo: 'dato' },
    'NÚMERO DE PREGUNTAS': { v: d.npreg === null ? '' : String(d.npreg), tipo: 'dato' },
    'NÚMERO DE OPCIONES': { v: String(d.nopc), tipo: 'dato' },
    'DESCRIPCIÓN DE LOS ESTUDIANTES': { v: d.estudiantes, tipo: 'dato' },
    'INSTRUCCIÓN DE NIVELES COGNITIVOS': { v: instruccionNiveles(d.niveles), tipo: 'dato' },
    'DIFICULTAD': { v: PROMPT.dificultad[d.dificultad] || '', tipo: 'dato' },
    'EJEMPLOS': { v: ejemplos(d.nopc), tipo: 'bloque' },
    'PLANTILLA GIFT': { v: plantilla(d.nopc), tipo: 'bloque' }
  };
}

/* Divide el texto de una sección en partes: texto fijo y marcadores con su valor */
function partes(texto, vals) {
  return texto.split(/«([^»]+)»/).map((t, i) => {
    if (i % 2 === 0) return { texto: t };
    const m = vals[t];
    if (!m) return { texto: '«' + t + '»' };
    return { marcador: t, texto: m.v, tipo: m.tipo };
  });
}

/* ======================================================================
   Prompt: texto para copiar y vista previa
   ====================================================================== */
function armar(d) {
  const vals = valores(d);
  return PROMPT.secciones.map(s => ({ sec: s, partes: partes(s.texto, vals) }));
}

function textoPlano(armado) {
  return armado.map(a => a.partes.map(p => p.marcador && !p.texto ? '[' + p.marcador + ']' : p.texto).join('')).join('\n\n');
}

/* Agrega texto a un nodo; las líneas de título (# ...) van en negrita */
function ponerTexto(nodo, texto) {
  texto.split(/^(#{1,3} .*)$/m).forEach((t, i) => {
    if (!t) return;
    if (i % 2) {
      const b = document.createElement('b');
      b.className = 'tit';
      b.textContent = t;
      nodo.appendChild(b);
    } else nodo.appendChild(document.createTextNode(t));
  });
}

let anotacionesAbiertas = new Set();

function pintar(armado) {
  /* Recordar qué anotaciones estaban abiertas para no cerrarlas al redibujar */
  out.querySelectorAll('details.an[open]').forEach(dt => anotacionesAbiertas.add(dt.dataset.sec));
  out.querySelectorAll('details.an:not([open])').forEach(dt => anotacionesAbiertas.delete(dt.dataset.sec));
  const activas = new Set(Array.from(out.querySelectorAll('.ps.activa')).map(el => el.dataset.sec));

  const frag = document.createDocumentFragment();
  armado.forEach(({ sec, partes }) => {
    const caja = document.createElement('section');
    caja.className = 'ps';
    caja.id = 'p-' + sec.id;
    caja.dataset.sec = sec.id;
    if (activas.has(sec.id)) caja.classList.add('activa');
    const pendiente = partes.some(p => p.marcador && !p.texto);
    if (pendiente) caja.classList.add('pend');

    if (sec.anotacion) {
      const dt = document.createElement('details');
      dt.className = 'an';
      dt.dataset.sec = sec.id;
      if (anotacionesAbiertas.has(sec.id)) dt.open = true;
      const sm = document.createElement('summary');
      sm.textContent = '¿Para qué sirve la sección ' + sec.nombre + '?';
      const p = document.createElement('p');
      p.textContent = sec.anotacion;
      dt.append(sm, p);
      caja.appendChild(dt);
    }

    const pre = document.createElement('pre');
    partes.forEach(p => {
      if (!p.marcador) return ponerTexto(pre, p.texto);
      const s = document.createElement('span');
      if (!p.texto) {
        s.className = 'mk-vacio';
        s.textContent = '[' + p.marcador + ']';
      } else if (p.tipo === 'bloque') {
        s.className = 'mk-bloque';
        ponerTexto(s, p.texto);
      } else {
        s.className = 'mk-lleno';
        s.textContent = p.texto;
      }
      pre.appendChild(s);
    });
    caja.appendChild(pre);
    frag.appendChild(caja);
  });
  out.replaceChildren(frag);
}

/* ======================================================================
   Validación
   ====================================================================== */
const tocados = new Set();

function mostrarErrores(e) {
  Object.keys(MENSAJES).forEach(campo => {
    const msg = $('e-' + campo);
    const visible = tocados.has(campo) && e[campo];
    msg.textContent = visible ? e[campo] : '';
    const ctrl = campo === 'niveles' ? $('niveles') : form[campo];
    ctrl.setAttribute('aria-invalid', visible ? 'true' : 'false');
  });
}

function faltantes(e) {
  const nombres = { tema: 'el tema', npreg: 'el número de preguntas', estudiantes: 'la descripción de tus estudiantes', niveles: 'al menos un nivel cognitivo' };
  const l = Object.keys(e).map(k => nombres[k]);
  if (l.length < 2) return l.join('');
  return l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
}

/* ======================================================================
   Actualizar todo
   ====================================================================== */
let ultimo = { texto: '', listo: false };

function actualizar() {
  const d = leer();
  const e = errores(d);
  const armado = armar(d);
  pintar(armado);
  mostrarErrores(e);
  const listo = !Object.keys(e).length;
  ultimo = { texto: textoPlano(armado), listo };
  copyBtns.forEach(b => {
    b.setAttribute('aria-disabled', String(!listo));
    b.title = listo ? 'Copiar el prompt completo' : 'Completa el formulario para copiar el prompt';
  });
  if (!estado.dataset.fijo) {
    estado.textContent = listo
      ? 'El prompt está listo. Cópialo y pégalo en el chat de tu IA.'
      : 'Para copiar el prompt falta ' + faltantes(e) + '.';
  }
  guardar(d);
}

function guardar(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      tema: form.tema.value, npreg: d.npregTexto, nopc: d.nopc,
      estudiantes: form.estudiantes.value, niveles: d.niveles, dificultad: d.dificultad
    }));
  } catch (err) {}
}

function restaurar() {
  let g = null;
  try { g = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (err) {}
  if (!g || typeof g !== 'object') return;
  if (typeof g.tema === 'string') form.tema.value = g.tema;
  if (typeof g.npreg === 'string') form.npreg.value = g.npreg;
  if ([3, 4, 5].includes(g.nopc)) form.querySelector('[name=nopc][value="' + g.nopc + '"]').checked = true;
  if (typeof g.estudiantes === 'string') form.estudiantes.value = g.estudiantes;
  if (Array.isArray(g.niveles)) NIVELES.forEach(n => {
    form.querySelector('[name=niveles][value=' + n + ']').checked = g.niveles.includes(n);
  });
  if (g.dificultad in PROMPT.dificultad) form.dificultad.value = g.dificultad;
}

/* ======================================================================
   Resaltar la sección que alimenta el campo enfocado
   ====================================================================== */
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

function campoDe(el) {
  const g = el.closest('[data-campo]');
  return g ? g.dataset.campo : null;
}

function resaltar(campo) {
  const ids = SECCIONES_DE[campo] || [];
  out.querySelectorAll('.ps').forEach(el => el.classList.toggle('activa', ids.includes(el.dataset.sec)));
  const primera = ids.length && $('p-' + ids[0]);
  if (!primera) return;
  /* Desplaza solo la vista previa (no la página), para no mover el campo que se está llenando */
  const arriba = primera.offsetTop - out.offsetTop - 12;
  const visible = arriba >= out.scrollTop && arriba + 80 <= out.scrollTop + out.clientHeight;
  if (!visible) out.scrollTo({ top: Math.max(0, arriba), behavior: sinMovimiento.matches ? 'auto' : 'smooth' });
}

form.addEventListener('focusin', e => {
  const c = campoDe(e.target);
  if (c) resaltar(c);
});
form.addEventListener('focusout', e => {
  const c = campoDe(e.target);
  if (!c) return;
  if (c in MENSAJES && (c !== 'niveles' || !$('niveles').contains(e.relatedTarget))) {
    tocados.add(c);
    mostrarErrores(errores(leer()));
  }
  if (!form.contains(e.relatedTarget)) out.querySelectorAll('.ps.activa').forEach(el => el.classList.remove('activa'));
});

form.addEventListener('input', e => {
  if (e.target.name === 'niveles') tocados.add('niveles');
  delete estado.dataset.fijo;
  actualizar();
});
form.addEventListener('submit', e => e.preventDefault());

/* ======================================================================
   Copiar
   ====================================================================== */
function flash(el, msg) {
  const old = el.dataset.label || el.textContent;
  el.dataset.label = old;
  el.textContent = msg;
  setTimeout(() => { el.textContent = old; }, 1800);
}

/* Si el navegador no deja usar el portapapeles moderno (por ejemplo, al abrir el archivo
   directamente), se copia con un cuadro de texto oculto */
function copiarRespaldo(texto) {
  const ta = document.createElement('textarea');
  ta.value = texto;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (err) {}
  ta.remove();
  return ok;
}

function copiar(btn) {
  /* Se vuelve a armar con lo que tiene el formulario en este momento, por si el navegador
     cambió un campo sin avisar (por ejemplo, al autocompletarlo) */
  actualizar();
  if (!ultimo.listo) {
    ['tema', 'npreg', 'estudiantes', 'niveles'].forEach(c => tocados.add(c));
    const e = errores(leer());
    mostrarErrores(e);
    const primero = Object.keys(e)[0];
    if (primero) (primero === 'niveles' ? form.querySelector('[name=niveles]') : form[primero]).focus();
    return;
  }
  const texto = ultimo.texto;
  const listo = () => {
    flash(btn, 'Copiado');
    estado.dataset.fijo = '1';
    estado.textContent = 'Copiado. Pégalo en el chat de tu IA.';
    $('sigue').hidden = false;
    /* Si se copió desde la cabecera, el paso siguiente quedaría fuera de la vista */
    if (btn.id === 'copy') {
      const behavior = sinMovimiento.matches ? 'auto' : 'smooth';
      /* En pantalla ancha se desplaza solo el formulario; en el celular, la página */
      if (form.scrollHeight > form.clientHeight + 1) form.scrollTo({ top: form.scrollHeight, behavior });
      else $('sigue').scrollIntoView({ block: 'nearest', behavior });
    }
  };
  /* Si no se pudo copiar, el portapapeles conserva lo anterior (quizá un prompt viejo):
     hay que decirlo claramente, no solo en el botón */
  const falla = () => {
    flash(btn, 'No se pudo copiar');
    estado.dataset.fijo = '1';
    estado.textContent = 'No se pudo copiar el prompt: lo que pegues ahora sería lo que tenías copiado antes. Vuelve a pulsar Copiar prompt; si sigue fallando, prueba con otro navegador.';
    $('sigue').hidden = true;
  };
  /* Sin el portapapeles moderno, el respaldo se usa de inmediato, mientras dura el clic */
  if (!navigator.clipboard || !window.isSecureContext) return copiarRespaldo(texto) ? listo() : falla();
  navigator.clipboard.writeText(texto).then(listo).catch(() => {
    if (copiarRespaldo(texto)) listo();
    else falla();
  });
}

copyBtns.forEach(b => b.addEventListener('click', () => copiar(b)));

/* ======================================================================
   Inicio
   ====================================================================== */
restaurar();
actualizar();
