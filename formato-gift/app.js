{
const KEY = 'editor-gift-borrador';

const src = document.getElementById('src');
const out = document.getElementById('out');
const copyBtn = document.getElementById('copy');
const dlBtn = document.getElementById('download');
const posEl = document.getElementById('pos');
const gutterIn = document.getElementById('gutterIn');
const msgEl = document.getElementById('msg');
const liveEl = document.getElementById('live');
const issuesEl = document.getElementById('issues');
const issuesIco = document.getElementById('issuesIco');
const issuesSum = document.getElementById('issuesSum');
const issuesBtn = document.getElementById('issuesBtn');
const issuesList = document.getElementById('issuesList');

/* ======================================================================
   Analizador GIFT
   Recorre el texto, separa las preguntas por líneas en blanco y devuelve
   { items, issues }: las preguntas (y categorías) y los errores o avisos,
   cada uno con el número de línea donde está el problema.
   ====================================================================== */
const SPECIAL = '~=#{}:';

/* ¿El carácter de la posición i está escapado con \ ? (cuenta las barras seguidas) */
function isEsc(s, i) {
  let n = 0;
  while (i - 1 - n >= 0 && s[i - 1 - n] === '\\') n++;
  return n % 2 === 1;
}

/* Primera aparición de tok sin escapar a partir de from, o -1 */
function findUn(s, tok, from) {
  let i = s.indexOf(tok, from || 0);
  while (i !== -1 && isEsc(s, i)) i = s.indexOf(tok, i + 1);
  return i;
}

/* Parte s en cada aparición sin escapar del carácter ch */
function splitUn(s, ch) {
  const parts = [];
  let from = 0, i;
  while ((i = findUn(s, ch, from)) !== -1) {
    parts.push(s.slice(from, i));
    from = i + 1;
  }
  parts.push(s.slice(from));
  return parts;
}

/* Quita los escapes: \~ → ~, \n → salto de línea… */
function unesc(s) {
  return (s || '').replace(/\\([\s\S])/g, (m, c) => c === 'n' ? '\n' : (SPECIAL.includes(c) || c === '\\') ? c : m);
}

const short = s => { s = s.replace(/\s+/g, ' ').trim(); return s.length > 30 ? s.slice(0, 29) + '…' : s; };
const fmtN = n => String(Math.round(n * 100000) / 100000);

/* Porcentajes que Moodle acepta sin redondear */
const GRADES = [100, 90, 83.33333, 80, 75, 70, 66.66667, 60, 50, 40, 33.33333, 30, 25, 20, 16.66667, 14.28571, 12.5, 11.11111, 10, 5, 0];
const okGrade = w => GRADES.some(g => Math.abs(Math.abs(w) - g) < 0.001);

/* Separa el texto en grupos de líneas (una pregunta por grupo).
   Las líneas en blanco separan; las de comentario (//) se ignoran. */
function chunks(v) {
  const res = [];
  let cur = null;
  v.split('\n').forEach((text, i) => {
    if (!text.trim()) { cur = null; return; }
    if (/^\s*\/\//.test(text)) return;
    if (!cur) { cur = { lines: [] }; res.push(cur); }
    cur.lines.push({ n: i + 1, text });
  });
  return res;
}

function parseGift(v) {
  const items = [], issues = [];
  chunks(v).forEach(ch => {
    const it = parseChunk(ch);
    items.push(it);
    it.issues.forEach(x => issues.push(x));
  });
  issues.sort((a, b) => a.line - b.line);
  return { items, issues };
}

function parseChunk(ch) {
  const text = ch.lines.map(l => l.text).join('\n');
  const offs = [];
  let o = 0;
  ch.lines.forEach(l => { offs.push(o); o += l.text.length + 1; });
  const lineOf = off => {
    let k = 0;
    while (k + 1 < offs.length && offs[k + 1] <= off) k++;
    return ch.lines[k].n;
  };
  const first = ch.lines[0].n;
  const q = { kind: 'q', line: first, issues: [], format: 'moodle', title: null, raw: text };
  const add = (line, msg, nivel) => q.issues.push({ line, msg, nivel: nivel || 'error' });
  const broken = () => { q.type = 'rota'; return q; };

  /* Categoría */
  const t0 = text.trimStart();
  const cm = t0.match(/^\$category:/i);
  if (cm) {
    const cat = { kind: 'cat', line: first, issues: [], path: ch.lines[0].text.replace(/^\s*\$category:\s*/i, '').trim() };
    const addc = (line, msg) => cat.issues.push({ line, msg, nivel: 'error' });
    if (cm[0] !== '$CATEGORY:') addc(first, 'Escribe `$CATEGORY:` en mayúsculas; si no, Moodle no lo reconoce como categoría.');
    if (!cat.path) addc(first, 'Falta el nombre de la categoría después de `$CATEGORY:`. Por ejemplo: `$CATEGORY: Mi curso/Unidad 1`');
    if (ch.lines.length > 1) addc(ch.lines[1].n, 'Deja una línea en blanco después de la categoría. Si no, Moodle toma esta línea como parte de la categoría.');
    return cat;
  }

  /* Una línea que empieza con :: a mitad de la pregunta: son dos preguntas pegadas */
  for (let k = 1; k < ch.lines.length; k++) {
    if (/^\s*::/.test(ch.lines[k].text)) {
      add(ch.lines[k].n, 'Parece que en esta línea empieza otra pregunta. Deja una línea en blanco antes de ella: cada pregunta va separada de la siguiente por una línea en blanco.');
      return broken();
    }
  }

  /* Título ::…:: */
  let pos = text.length - t0.length;
  if (text.startsWith('::', pos)) {
    const close = findUn(text, '::', pos + 2);
    if (close === -1) {
      add(first, 'Falta cerrar el título: escribe `::` después del nombre de la pregunta. Por ejemplo: `::Mi título::¿Pregunta?{…}`');
      return broken();
    }
    q.title = text.slice(pos + 2, close);
    pos = close + 2;
  }

  /* Formato [markdown], [html]… */
  const fm = text.slice(pos).match(/^\s*\[(moodle|html|plain|markdown)\]/i);
  if (fm) { q.format = fm[1].toLowerCase(); pos += fm[0].length; }

  /* Bloque de respuestas { … } */
  const ob = findUn(text, '{', pos);
  const stray = findUn(text, '}', pos);
  if (stray !== -1 && (ob === -1 || stray < ob)) {
    add(lineOf(stray), 'Hay una llave `}` de cierre sin su `{` de apertura. Si la llave es parte del texto, escríbela `\\}`. Recuerda que dentro de las llaves no puede haber líneas en blanco.');
    return broken();
  }
  if (ob === -1) {
    q.type = 'desc';
    q.before = text.slice(pos);
    q.after = '';
    if (!unesc(q.before).trim()) add(first, 'Esta pregunta solo tiene título. Escribe el enunciado y sus respuestas entre llaves, por ejemplo: `¿Cuánto es 2 + 2?{=4 ~3 ~5}`');
    return q;
  }
  const cb = findUn(text, '}', ob + 1);
  const inner = findUn(text, '{', ob + 1);
  if (inner !== -1 && (cb === -1 || inner < cb)) {
    add(lineOf(inner), 'Se abrió otra llave `{` antes de cerrar la de la línea ' + lineOf(ob) + '. Cierra la primera con `}` o, si la llave es parte del texto, escríbela `\\{`.');
    return broken();
  }
  if (cb === -1) {
    add(first, 'Falta cerrar la llave `}` de la pregunta que empieza en la línea ' + first + '. Recuerda que dentro de las llaves no puede haber líneas en blanco.');
    return broken();
  }
  const ob2 = findUn(text, '{', cb + 1);
  if (ob2 !== -1) {
    const nl = text.indexOf('\n', cb);
    if (nl !== -1 && nl < ob2) {
      const start = nl + 1 + (text.slice(nl + 1).length - text.slice(nl + 1).trimStart().length);
      add(lineOf(start), 'Parece que en esta línea empieza otra pregunta. Deja una línea en blanco antes de ella: cada pregunta va separada de la siguiente por una línea en blanco.');
    } else {
      add(lineOf(ob2), 'Esta pregunta tiene dos bloques de respuestas `{…}` y GIFT admite uno solo. Si son dos preguntas, sepáralas con una línea en blanco.');
    }
    return broken();
  }
  const cb2 = findUn(text, '}', cb + 1);
  if (cb2 !== -1) {
    add(lineOf(cb2), 'Hay una llave `}` de más. Si es parte del texto, escríbela `\\}`.');
    return broken();
  }

  q.before = text.slice(pos, ob);
  q.after = text.slice(cb + 1);
  q.missing = !!unesc(q.after).trim();
  if (!unesc(q.before).trim() && !q.missing) add(first, 'Falta el enunciado: escribe la pregunta antes de la llave `{`.');
  parseAnswers(q, text.slice(ob + 1, cb), ob + 1, lineOf, add);
  if (q.type === 'rota') return q;
  if (q.missing && ['essay', 'match', 'num'].includes(q.type)) {
    add(first, 'Hay texto después de la llave `}`, así que Moodle la trata como pregunta de palabra faltante, y ese formato no admite respuestas de tipo ' + TYPE[q.type].toLowerCase() + '. Pon el bloque `{…}` al final de la pregunta.');
  }
  return q;
}

/* Lee un porcentaje %n% al inicio de una respuesta */
function takeWeight(r, line, add) {
  const wm = r.match(/^\s*%(-?\d+(?:\.\d+)?)%/);
  if (wm) {
    const w = +wm[1];
    if (w < -100 || w > 100) add(line, 'El porcentaje ' + wm[1] + '% no es válido: debe estar entre -100% y 100%.');
    else if (!okGrade(w)) add(line, 'Moodle no tiene ' + wm[1] + '% en su lista de calificaciones. Usa uno de estos valores: 100, 90, 80, 75, 70, 66.66667, 60, 50, 40, 33.33333, 30, 25, 20, 16.66667, 14.28571, 12.5, 11.11111, 10 o 5. Si no, al importar elige «Calificación más cercana si no está en la lista».', 'aviso');
    return { weight: w, rest: r.slice(wm[0].length) };
  }
  if (/^\s*%/.test(r)) {
    add(line, /^\s*%-?\d+,\d+%/.test(r)
      ? 'Usa punto decimal en el porcentaje: por ejemplo `%33.33333%`, no `%33,33333%`.'
      : 'El porcentaje está mal escrito. Va entre dos signos %, justo después de `=` o `~`. Por ejemplo: `~%50%Respuesta`');
  }
  return { weight: null, rest: r, bad: /^\s*%/.test(r) };
}

/* Valor de una respuesta numérica: 3.14, 3.14:0.01 o 1..5 */
const NUM = '(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?)';
const RANGE_RE = new RegExp('^' + NUM + '\\s*\\.\\.\\s*' + NUM + '$');
const TOL_RE = new RegExp('^' + NUM + '(?:\\s*:\\s*' + NUM + ')?$');

function parseNum(s) {
  s = s.trim();
  if (!s) return { err: 'Falta el número de la respuesta. Por ejemplo: `{#3.14}`' };
  if (/\d,\d/.test(s)) return { err: 'Usa punto decimal, no coma: escribe `' + s.replace(/(\d),(\d)/g, '$1.$2') + '` en lugar de `' + s + '`.' };
  let m = s.match(RANGE_RE);
  if (m) {
    if (+m[1] > +m[2]) return { err: 'El rango `' + s + '` está al revés: escribe primero el número menor.' };
    return { kind: 'range', a: m[1], b: m[2] };
  }
  m = s.match(TOL_RE);
  if (m) {
    if (m[2] !== undefined && +m[2] < 0) return { err: 'El margen (el número después de `:`) no puede ser negativo.' };
    return { kind: 'tol', v: m[1], tol: m[2] };
  }
  return { err: '`' + s + '` no es un número. Escribe por ejemplo `3.14`, `3.14:0.01` (con margen) o `1..5` (un rango).' };
}

function parseAnswers(q, body, base, lineOf, add) {
  let b = body;
  const g = findUn(b, '####');
  if (g !== -1) { q.general = b.slice(g + 4); b = b.slice(0, g); }
  const lead = b.length - b.trimStart().length;
  const bt = b.trim();
  const at = off => lineOf(base + off);

  /* Ensayo: llaves vacías */
  if (!bt) { q.type = 'essay'; return; }

  /* Numérica: {#…} */
  if (bt[0] === '#') {
    q.type = 'num';
    const nb = b.slice(lead + 1);
    const nbOff = lead + 1;
    const tl = findUn(nb, '~');
    if (tl !== -1) add(at(nbOff + tl), 'En las preguntas numéricas no se usa `~`. Cada respuesta empieza con `=`, por ejemplo: `{#=3.14:0.01 =%50%3}`');
    let list;
    if (findUn(nb, '=') !== -1) {
      const starts = [];
      for (let i = 0; i < nb.length; i++) if (nb[i] === '=' && !isEsc(nb, i)) starts.push(i);
      const pre = nb.slice(0, starts[0]).trim();
      if (pre) add(at(nbOff), 'Antes de la primera respuesta hay texto suelto («' + short(pre) + '»). Si la pregunta tiene varias respuestas numéricas, cada una empieza con `=`.');
      list = starts.map((s, k) => ({ raw: nb.slice(s + 1, k + 1 < starts.length ? starts[k + 1] : nb.length), line: at(nbOff + s), multi: true }));
    } else {
      list = [{ raw: nb, line: at(nbOff), multi: false }];
    }
    q.answers = list.map(x => {
      const w = x.multi ? takeWeight(x.raw, x.line, add) : { weight: null, rest: x.raw };
      const parts = splitUn(w.rest, '#');
      const num = parseNum(unesc(parts[0]));
      if (num.err) add(x.line, num.err);
      return { num, text: parts[0], fb: parts.length > 1 ? parts.slice(1).join('#') : null, frac: w.weight === null ? 100 : w.weight, line: x.line };
    });
    return;
  }

  /* Verdadero o falso: {T}, {TRUE}, {F}, {FALSE} */
  const tf = splitUn(bt, '#');
  const v0 = tf[0].trim();
  if (/^(T|TRUE|F|FALSE)$/i.test(v0)) {
    q.type = 'tf';
    if (!/^(T|TRUE|F|FALSE)$/.test(v0)) add(at(lead), 'Escribe `' + v0.toUpperCase() + '` en mayúsculas: Moodle solo reconoce T, TRUE, F o FALSE.');
    q.value = /^t/i.test(v0);
    q.fbWrong = tf.length > 1 ? tf[1] : null;
    q.fbRight = tf.length > 2 ? tf[2] : null;
    if (tf.length > 3) add(at(lead), 'Verdadero o falso admite como máximo dos retroalimentaciones: `{T#si responde mal#si responde bien}`. Si el `#` es parte del texto, escríbelo `\\#`.', 'aviso');
    return;
  }
  if (/^(V|VERDADERO|VERDAD|CIERTO|FALSO)$/i.test(v0)) {
    add(at(lead), 'En GIFT, verdadero se escribe `T` (o `TRUE`) y falso `F` (o `FALSE`). Por ejemplo: `{T}`');
    q.type = 'rota';
    return;
  }

  /* Respuestas que empiezan con = o ~ */
  const starts = [];
  for (let i = 0; i < b.length; i++) if ((b[i] === '=' || b[i] === '~') && !isEsc(b, i)) starts.push(i);
  if (!starts.length) {
    add(at(lead), 'No se entienden las respuestas de esta pregunta. Empieza cada opción con `=` (correcta) o `~` (incorrecta), o escribe `T` o `F` para verdadero o falso.');
    q.type = 'rota';
    return;
  }
  const pre = b.slice(0, starts[0]).trim();
  if (pre) add(at(lead), 'Antes de la primera respuesta hay texto suelto («' + short(pre) + '»). Cada respuesta debe empezar con `=` (correcta) o `~` (incorrecta).');

  const ans = starts.map((s, k) => {
    const raw = b.slice(s + 1, k + 1 < starts.length ? starts[k + 1] : b.length);
    const line = at(s);
    const mark = b[s];
    if (s > 0 && /\S/.test(b[s - 1])) {
      add(line, 'Hay un `' + mark + '` pegado al texto anterior. Si es parte de la respuesta, escríbelo `\\' + mark + '`; si empieza otra respuesta, deja un espacio antes.', 'aviso');
    }
    const w = takeWeight(raw, line, add);
    const parts = splitUn(w.rest, '#');
    if (parts.length > 2) add(line, 'Esta respuesta tiene más de un `#`. Todo lo que va después del primero es retroalimentación. Si el `#` es parte del texto, escríbelo `\\#`.', 'aviso');
    return { mark, weight: w.weight, badWeight: !!w.bad, text: parts[0], fb: parts.length > 1 ? parts.slice(1).join('#') : null, line };
  });
  q.answers = ans;

  /* Emparejamiento: =pregunta -> respuesta */
  const ARROW_BAD = /→|[–—]>/;
  if (ans.some(a => findUn(a.text, '->') !== -1 || ARROW_BAD.test(a.text))) {
    q.type = 'match';
    ans.forEach(a => {
      if (a.mark === '~') add(a.line, 'En el emparejamiento cada par empieza con `=`. Cambia el `~` por `=`.');
      const k = findUn(a.text, '->');
      if (k === -1) {
        add(a.line, ARROW_BAD.test(a.text)
          ? 'La flecha se escribe con un guion y el signo mayor: `->`. La que tienes (por ejemplo, copiada de Word) no sirve.'
          : 'A este par le falta la flecha `->`. Escríbelo así: `=Pregunta -> Respuesta`');
        a.left = a.text; a.right = '';
      } else {
        a.left = a.text.slice(0, k);
        a.right = a.text.slice(k + 2);
        if (!unesc(a.right).trim()) add(a.line, 'Falta la respuesta después de la flecha `->`.');
      }
      if (a.weight !== null || a.fb !== null) add(a.line, 'En el emparejamiento no se usan porcentajes ni retroalimentación por par; Moodle los ignorará.', 'aviso');
    });
    const pairs = ans.filter(a => unesc(a.left).trim());
    if (pairs.length < 3) add(q.line, 'El emparejamiento necesita al menos 3 pares y esta pregunta tiene ' + pairs.length + '. Agrega otro par como `=Pregunta -> Respuesta`.');
    return;
  }

  ans.forEach(a => {
    if (!unesc(a.text).trim()) add(a.line, 'La respuesta que empieza con `' + a.mark + '` está vacía. Escribe su texto o borra el `' + a.mark + '`.');
  });
  const eq = ans.filter(a => a.mark === '='), tl = ans.filter(a => a.mark === '~');

  if (!tl.length) {
    /* Solo respuestas con = : respuesta corta */
    q.type = 'short';
    ans.forEach(a => { a.frac = a.weight === null ? 100 : a.weight; });
  } else if (eq.length) {
    /* Un = y varios ~ : opción múltiple */
    q.type = 'mc';
    ans.forEach(a => { a.frac = a.weight !== null ? a.weight : a.mark === '=' ? 100 : 0; });
    if (eq.length > 1) add(eq[1].line, 'Esta pregunta tiene más de una respuesta correcta (`=`). El estudiante solo podrá elegir una, y cualquiera de ellas contará como correcta. Si quieres que marque varias, usa `~%50%` en cada respuesta correcta.', 'aviso');
  } else {
    /* Solo ~ con porcentajes: varias respuestas correctas */
    ans.forEach(a => { a.frac = a.weight === null ? 0 : a.weight; });
    const good = ans.filter(a => a.frac > 0);
    if (!good.length) {
      q.type = 'mc';
      /* Si un porcentaje está mal escrito ya hay un error que lo explica */
      if (!ans.some(a => a.badWeight)) add(q.line, 'Ninguna respuesta es correcta. Marca la correcta con `=` en lugar de `~`, o pon un porcentaje como `~%50%` si hay varias correctas.');
    } else {
      q.type = 'multi';
      const sum = good.reduce((t, a) => t + a.frac, 0);
      if (Math.abs(sum - 100) > 0.1) add(good[0].line, 'Los porcentajes de las respuestas correctas suman ' + fmtN(sum) + '%, pero deben sumar 100%. Por ejemplo, con dos correctas usa `%50%` en cada una.');
    }
  }
  if ((q.type === 'mc' || q.type === 'multi') && ans.length < 2) add(q.line, 'Una pregunta de opción múltiple necesita al menos dos opciones.');
}

/* ======================================================================
   Vista previa
   ====================================================================== */
const TYPE = {
  mc: 'Opción múltiple', multi: 'Varias respuestas', tf: 'Verdadero o falso', short: 'Respuesta corta',
  match: 'Emparejamiento', num: 'Numérica', essay: 'Ensayo', desc: 'Descripción', rota: 'Con errores'
};

const ICON = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>',
  aviso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/></svg>',
  todo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>',
  nada: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>'
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Mensajes: lo que va entre `comillas invertidas` se muestra como código */
const msgHtml = m => esc(m).replace(/`([^`]+)`/g, '<code>$1</code>');
const BLANK = 'HUECOGIFTZ9';

/* Texto del enunciado o de una respuesta, según el formato de la pregunta.
   Todo pasa por DOMPurify; si no cargó, se muestra como texto plano. */
function fmt(raw, format) {
  const t = unesc(raw).trim();
  if (!window.DOMPurify) return esc(t).replace(/\n/g, '<br>');
  let html;
  if (format === 'markdown' && window.marked) html = marked.parse(t);
  else if (format === 'plain') html = esc(t).replace(/\n/g, '<br>');
  else if (format === 'html') html = t;
  else html = t.replace(/\n/g, '<br>');
  return DOMPurify.sanitize(html);
}

function stemHtml(q) {
  if (!q.missing) return fmt(q.before, q.format);
  return fmt(q.before + BLANK + q.after, q.format)
    .replace(BLANK, '<span class="blank" role="img" aria-label="espacio en blanco"></span>');
}

function fbHtml(label, raw, f) {
  if (raw === null || raw === undefined || !unesc(raw).trim()) return '';
  return '<div class="fb"><b>' + label + '</b> ' + fmt(raw, f) + '</div>';
}

function tag(frac) {
  if (frac >= 100) return '<span class="tag ok">Correcta</span>';
  if (frac > 0) return '<span class="tag ok">Correcta · ' + fmtN(frac) + '%</span>';
  if (frac < 0) return '<span class="tag">Incorrecta · resta ' + fmtN(-frac) + '%</span>';
  return '<span class="tag">Incorrecta</span>';
}

function optList(items, multi) {
  return '<ul class="opts' + (multi ? ' multi' : '') + '">' + items.map(it =>
    '<li class="opt' + (it.ok ? ' ok' : '') + '"><span class="mk" aria-hidden="true">' + (it.ok ? ICON.ok : '') + '</span>' +
    '<div><div class="opt-t">' + it.html + '</div><div class="opt-m">' + it.tag + '</div>' + (it.fb || '') + '</div></li>'
  ).join('') + '</ul>';
}

function numText(n) {
  if (!n || n.err) return null;
  if (n.kind === 'range') return 'entre ' + n.a + ' y ' + n.b;
  return n.tol !== undefined && +n.tol ? n.v + ' (± ' + n.tol + ')' : n.v;
}

function bodyHtml(q) {
  const f = q.format;
  switch (q.type) {
    case 'mc':
    case 'multi':
      return optList(q.answers.map(a => ({ ok: a.frac > 0, html: fmt(a.text, f), tag: tag(a.frac), fb: fbHtml('Retroalimentación:', a.fb, f) })), q.type === 'multi');
    case 'tf':
      return optList([
        { ok: q.value, html: 'Verdadero', tag: tag(q.value ? 100 : 0) },
        { ok: !q.value, html: 'Falso', tag: tag(q.value ? 0 : 100) }
      ], false) + fbHtml('Si responde bien:', q.fbRight, f) + fbHtml('Si responde mal:', q.fbWrong, f);
    case 'short':
    case 'num':
      return '<div class="fake" aria-hidden="true">Respuesta del estudiante</div>' +
        '<p class="lbl">' + (q.answers.length > 1 ? 'Respuestas aceptadas' : 'Respuesta aceptada') + '</p>' +
        optList(q.answers.map(a => ({ ok: a.frac > 0, html: q.type === 'num' ? esc(numText(a.num) || unesc(a.text).trim() || '(vacía)') : fmt(a.text, f), tag: tag(a.frac), fb: fbHtml('Retroalimentación:', a.fb, f) })), false);
    case 'match': {
      const pairs = q.answers.filter(a => unesc(a.left).trim());
      const extra = q.answers.filter(a => !unesc(a.left).trim());
      return '<div class="tw"><table class="pairs"><thead><tr><th scope="col">Pregunta</th><th scope="col">Respuesta correcta</th></tr></thead><tbody>' +
        pairs.map(a => '<tr><td>' + fmt(a.left, f) + '</td><td>' + esc(unesc(a.right).trim()) + '</td></tr>').join('') +
        '</tbody></table></div>' +
        (extra.length ? '<p class="lbl">Respuestas extra (no corresponden a ninguna pregunta)</p><p>' + extra.map(a => esc(unesc(a.right).trim())).join(' · ') + '</p>' : '');
    }
    case 'essay':
      return '<div class="fake area" aria-hidden="true">El estudiante escribe aquí su respuesta.</div>';
    case 'rota':
      return '<p class="q-note">Corrige el error para ver cómo queda esta pregunta.</p>';
    default:
      return '';
  }
}

function issuesHtml(list) {
  if (!list.length) return '';
  return '<ul class="q-iss">' + list.map(i =>
    '<li class="' + (i.nivel === 'error' ? 'e' : 'w') + '">' + ICON[i.nivel] +
    '<span><b>' + (i.nivel === 'error' ? 'Error' : 'Aviso') + ' en la línea ' + i.line + ':</b> ' + msgHtml(i.msg) + '</span></li>'
  ).join('') + '</ul>';
}

function goBtn(line) {
  return '<button type="button" class="q-go" data-line="' + line + '" aria-label="Ir a la línea ' + line + ' del editor">Línea ' + line + '</button>';
}

function itemHtml(it, n) {
  if (it.kind === 'cat') {
    return '<div class="cat"><span>Categoría</span><b>' + esc(it.path || '(sin nombre)') + '</b>' + goBtn(it.line) + '</div>' + issuesHtml(it.issues);
  }
  const bad = it.issues.some(i => i.nivel === 'error');
  let type = TYPE[it.type];
  if (it.missing && it.type !== 'rota') type = 'Palabra faltante · ' + type;
  return '<article class="q' + (bad ? ' bad' : '') + '" data-line="' + it.line + '">' +
    '<div class="q-h"><span class="q-n">' + (it.type === 'desc' ? 'Texto informativo' : 'Pregunta ' + n) + '</span>' +
    '<span class="q-t">' + type + '</span>' + goBtn(it.line) + '</div>' +
    issuesHtml(it.issues) +
    (it.title !== null && unesc(it.title).trim() ? '<h3 class="q-name">' + esc(unesc(it.title).trim()) + '</h3>' : '') +
    (it.type !== 'rota' ? '<div class="q-stem">' + stemHtml(it) + '</div>' : '') +
    bodyHtml(it) +
    (it.general !== undefined && unesc(it.general).trim() ? '<div class="gfb"><b>Retroalimentación general:</b> ' + fmt(it.general, it.format) + '</div>' : '') +
    '</article>';
}

let lastAnnounce = '', announceT;
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

function render() {
  const v = src.value;
  if (!v.trim()) {
    out.innerHTML = '<p class="empty">Aquí verás tus preguntas como las verá el estudiante en Moodle. Para empezar, elige un tipo en el menú «Nueva pregunta».</p>';
    renderIssues({ items: [], issues: [] });
    return;
  }
  const res = parseGift(v);
  let n = 0;
  const html = res.items.map(it => itemHtml(it, it.kind === 'q' && it.type !== 'desc' ? ++n : n)).join('');
  out.innerHTML = html || '<p class="empty">Solo hay comentarios (líneas que empiezan con //). Escribe una pregunta para verla aquí.</p>';
  out.querySelectorAll('a[href]').forEach(a => {
    if (a.getAttribute('href').startsWith('#')) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
  renderIssues(res);
}

let lastRes = { items: [], issues: [] };

function renderIssues(res) {
  lastRes = res;
  const nq = res.items.filter(i => i.kind === 'q').length;
  const ne = res.issues.filter(i => i.nivel === 'error').length;
  const nw = res.issues.length - ne;
  let sum, state;
  if (!res.items.length) { sum = 'Todavía no hay preguntas.'; state = 'nada'; }
  else {
    const parts = [plural(nq, 'pregunta', 'preguntas')];
    if (ne) parts.push(plural(ne, 'error', 'errores'));
    if (nw) parts.push(plural(nw, 'aviso', 'avisos'));
    if (!ne) parts.push(nw ? 'sin errores' : 'sin errores: lista para importar en Moodle');
    sum = parts.join(' · ');
    state = ne ? 'error' : nw ? 'aviso' : 'todo';
  }
  issuesEl.dataset.state = state;
  issuesIco.innerHTML = ICON[state];
  issuesSum.textContent = sum.charAt(0).toUpperCase() + sum.slice(1);
  issuesBtn.hidden = !res.issues.length;
  issuesList.innerHTML = res.issues.map(i =>
    '<li class="' + (i.nivel === 'error' ? 'e' : 'w') + '"><button type="button" data-line="' + i.line + '">' + ICON[i.nivel] +
    '<span class="iss-l">Línea ' + i.line + '</span><span class="iss-m"><span class="sr">' + (i.nivel === 'error' ? 'Error' : 'Aviso') + ': </span>' + msgHtml(i.msg) + '</span></button></li>'
  ).join('');
  issuesList.hidden = !res.issues.length || issuesBtn.getAttribute('aria-expanded') === 'false';
  /* Se anuncia a los lectores de pantalla cuando se deja de escribir, no en cada tecla */
  clearTimeout(announceT);
  announceT = setTimeout(() => {
    if (sum === lastAnnounce) return;
    lastAnnounce = sum;
    liveEl.textContent = issuesSum.textContent;
  }, 1500);
  drawGutter();
}

let frame = 0;
function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; render(); });
}

issuesBtn.addEventListener('click', () => {
  const open = issuesBtn.getAttribute('aria-expanded') !== 'true';
  issuesBtn.setAttribute('aria-expanded', String(open));
  issuesBtn.textContent = open ? 'Ocultar lista' : 'Mostrar lista';
  issuesList.hidden = !open;
});

issuesList.addEventListener('click', e => {
  const b = e.target.closest('button[data-line]');
  if (b) goLine(+b.dataset.line);
});

out.addEventListener('click', e => {
  if (e.target.closest('a')) return;
  const b = e.target.closest('.q-go');
  if (b) { goLine(+b.dataset.line); return; }
  /* Clic en cualquier parte de la tarjeta (sin seleccionar texto) también lleva a su línea */
  const card = e.target.closest('.q');
  if (card && !String(getSelection())) goLine(+card.dataset.line);
});

/* ======================================================================
   Ir a una línea del editor
   ====================================================================== */
const lineStartAt = (v, p) => v.lastIndexOf('\n', p - 1) + 1;
const lineEndAt = (v, p) => { const e = v.indexOf('\n', p); return e === -1 ? v.length : e; };

/* Desplaza el editor para que la posición p quede a la vista (mide el texto en una copia oculta,
   porque las líneas largas ocupan varias filas) */
function mirror() {
  const cs = getComputedStyle(src);
  const m = document.createElement('div');
  ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'wordSpacing', 'tabSize',
   'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].forEach(k => { m.style[k] = cs[k]; });
  Object.assign(m.style, { position: 'absolute', visibility: 'hidden', top: '0', left: '-9999px', boxSizing: 'border-box',
    whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: src.clientWidth + 'px' });
  return m;
}

function scrollToPos(p) {
  const m = mirror();
  m.textContent = src.value.slice(0, p);
  const mark = document.createElement('span');
  mark.textContent = '​';
  m.appendChild(mark);
  document.body.appendChild(m);
  const top = mark.offsetTop;
  m.remove();
  src.scrollTop = Math.max(0, top - src.clientHeight / 3);
}

/* ---------- Números de línea ----------
   Cada número ocupa la misma altura que su línea en el editor (una línea larga se parte en
   varias filas). Las alturas se miden en una copia oculta con el mismo ancho y la misma letra. */
let curLine = 1;
function drawGutter() {
  const lines = src.value.split('\n');
  const m = mirror();
  m.style.paddingTop = m.style.paddingBottom = '0';
  lines.forEach(l => {
    const d = document.createElement('div');
    d.textContent = l || '​';
    m.appendChild(d);
  });
  document.body.appendChild(m);
  const hs = Array.from(m.children, d => d.getBoundingClientRect().height);
  m.remove();
  const lvl = {};
  lastRes.issues.forEach(i => { if (lvl[i.line] !== 'e') lvl[i.line] = i.nivel === 'error' ? 'e' : 'w'; });
  gutterIn.innerHTML = hs.map((h, i) => {
    const c = [lvl[i + 1], i + 1 === curLine ? 'cur' : ''].filter(Boolean).join(' ');
    return '<span' + (c ? ' class="' + c + '"' : '') + ' style="height:' + h + 'px">' + (i + 1) + '</span>';
  }).join('');
  syncGutter();
}
function syncGutter() { gutterIn.style.transform = 'translateY(' + (-src.scrollTop) + 'px)'; }
function markCurLine(n) {
  if (n === curLine) return;
  const s = gutterIn.children;
  if (s[curLine - 1]) s[curLine - 1].classList.remove('cur');
  if (s[n - 1]) s[n - 1].classList.add('cur');
  curLine = n;
}
src.addEventListener('scroll', syncGutter);
/* Si cambia el ancho del editor, las líneas se parten distinto: se vuelve a medir */
let lastW = 0;
new ResizeObserver(() => { if (src.clientWidth !== lastW) { lastW = src.clientWidth; drawGutter(); } }).observe(src);
if (document.fonts) document.fonts.ready.then(drawGutter);

function goLine(n) {
  const v = src.value;
  let s = 0;
  for (let i = 1; i < n; i++) {
    const k = v.indexOf('\n', s);
    if (k === -1) break;
    s = k + 1;
  }
  src.focus({ preventScroll: true });
  src.setSelectionRange(s, lineEndAt(v, s));
  scrollToPos(s);
  const r = src.getBoundingClientRect();
  if (r.top < 0 || r.top > innerHeight - 80) src.closest('.pane').scrollIntoView({ block: 'start' });
  updatePos();
}

function updatePos() {
  const v = src.value, a = src.selectionStart;
  let n = 1;
  for (let i = v.indexOf('\n'); i !== -1 && i < a; i = v.indexOf('\n', i + 1)) n++;
  posEl.textContent = 'Línea ' + n;
  markCurLine(n);
}

/* Mensaje breve bajo la barra (por ejemplo, cuando un botón no se puede usar ahí) */
let msgT;
function say(m) {
  msgEl.textContent = m;
  clearTimeout(msgT);
  msgT = setTimeout(() => { msgEl.textContent = ''; }, 4500);
}

/* ======================================================================
   Edición
   ====================================================================== */
function save() {
  try { localStorage.setItem(KEY, src.value); } catch (e) {}
}

/* Reemplaza un tramo del texto conservando Ctrl+Z */
function replaceRange(s, e, text) {
  src.focus();
  src.setSelectionRange(s, e);
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch (err) {}
  if (!ok) { src.setRangeText(text, s, e, 'end'); render(); save(); }
  src.setSelectionRange(s + text.length, s + text.length);
}

/* Inserta text en p y selecciona lo que va entre « » (las marcas no se insertan) */
function insertSel(p, text) {
  const i = text.indexOf('«'), j = text.indexOf('»');
  const clean = text.replace('«', '').replace('»', '');
  replaceRange(p, p, clean);
  if (i !== -1 && j > i) {
    src.setSelectionRange(p + i, p + j - 1);
    scrollToPos(p + i);
  }
  updatePos();
}

/* Líneas completas que abarca la selección: [inicio, fin] */
function lineBounds(v, a, b) {
  const s = lineStartAt(v, a);
  let endFrom = b;
  if (b > a && v[b - 1] === '\n') endFrom = b - 1;
  return [s, lineEndAt(v, endFrom)];
}

/* Pregunta (grupo de líneas sin líneas en blanco) que contiene la posición p: [inicio, fin] o null */
function chunkAt(v, p) {
  let s = lineStartAt(v, p), e = lineEndAt(v, p);
  if (!v.slice(s, e).trim()) return null;
  while (s > 0) {
    const ps = lineStartAt(v, s - 1);
    if (!v.slice(ps, s - 1).trim()) break;
    s = ps;
  }
  while (e < v.length) {
    const ne = lineEndAt(v, e + 1);
    if (!v.slice(e + 1, ne).trim()) break;
    e = ne;
  }
  return [s, e];
}

/* Bloque { } de la pregunta que contiene p: { chunk, open, close } (posiciones absolutas, -1 si falta) */
function blockAt(v, p) {
  const c = chunkAt(v, p);
  if (!c) return null;
  const t = v.slice(c[0], c[1]);
  const o = findUn(t, '{');
  if (o === -1) return { chunk: c, open: -1, close: -1 };
  const cl = findUn(t, '}', o + 1);
  return { chunk: c, open: c[0] + o, close: cl === -1 ? -1 : c[0] + cl };
}
const insideBlock = (bl, p) => bl && bl.open !== -1 && p > bl.open && (bl.close === -1 || p <= bl.close);

/* ---------- Nueva pregunta (plantillas) ---------- */
const TEMPLATES = {
  mc: '::Fotosíntesis::«¿Qué gas liberan las plantas en la fotosíntesis?»{\n=Oxígeno#Correcto: lo liberan al transformar la luz en energía.\n~Dióxido de carbono#No: ese gas lo absorben.\n~Nitrógeno\n~Hidrógeno\n}',
  multi: '::Números primos::«¿Cuáles de estos números son primos?»{\n~%50%2\n~%50%3\n~%-50%4\n~%-50%9\n}',
  tf: '::El agua::«El agua hierve a 100 °C al nivel del mar.»{T#Revisa el punto de ebullición del agua.#¡Bien!}',
  short: '::Capital de Francia::«¿Cuál es la capital de Francia?»{=París =Paris}',
  match: '::Países y capitales::«Relaciona cada país con su capital.»{\n=Perú -> Lima\n=Chile -> Santiago\n=Argentina -> Buenos Aires\n}',
  num: '::Pi::«¿Cuánto vale pi con dos decimales?»{#3.14:0.01}',
  missing: '«El agua está formada por hidrógeno y» {=oxígeno ~carbono ~nitrógeno}.',
  essay: '::Reciclaje::«Explica con tus palabras por qué es importante reciclar.»{}',
  desc: '«Lee el siguiente texto y responde las preguntas.»',
  cat: '$CATEGORY: «Mi curso/Unidad 1»'
};

/* Inserta una plantilla después de la pregunta donde está el cursor, con líneas en blanco alrededor */
function insertTemplate(key) {
  closeNew(false);
  const v = src.value;
  let p = src.selectionEnd;
  const c = chunkAt(v, p);
  if (c) p = c[1];
  const before = v.slice(0, p), after = v.slice(p);
  let pre = '';
  if (before.trim()) pre = before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const post = !after.length ? '' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const tpl = TEMPLATES[key];
  replaceRange(p, p, pre + tpl.replace('«', '').replace('»', '') + post);
  const i = tpl.indexOf('«'), j = tpl.indexOf('»');
  const s = p + pre.length + i;
  src.setSelectionRange(s, s + (j - i - 1));
  scrollToPos(s);
  updatePos();
}

const nBtn = document.getElementById('tNew');
const nMenu = document.getElementById('newMenu');
const nItems = Array.from(nMenu.querySelectorAll('button'));

function place(menu, trigger) {
  const bar = trigger.parentElement;
  const max = bar.clientWidth - menu.offsetWidth - 8;
  menu.style.left = Math.max(8, Math.min(trigger.offsetLeft, max)) + 'px';
}

function openNew() {
  nMenu.hidden = false;
  nBtn.setAttribute('aria-expanded', 'true');
  place(nMenu, nBtn);
  nItems[0].focus();
}

function closeNew(back) {
  if (nMenu.hidden) return;
  nMenu.hidden = true;
  nBtn.setAttribute('aria-expanded', 'false');
  if (back) nBtn.focus();
}

nBtn.addEventListener('click', () => { nMenu.hidden ? openNew() : closeNew(true); });
nItems.forEach(it => it.addEventListener('click', () => insertTemplate(it.dataset.tpl)));

nMenu.addEventListener('keydown', e => {
  const i = nItems.indexOf(document.activeElement);
  const last = nItems.length - 1;
  if (e.key === 'ArrowDown') nItems[i >= last ? 0 : i + 1].focus();
  else if (e.key === 'ArrowUp') nItems[i <= 0 ? last : i - 1].focus();
  else if (e.key === 'Home') nItems[0].focus();
  else if (e.key === 'End') nItems[last].focus();
  else if (e.key === 'Escape') closeNew(true);
  else if (e.key === 'Tab') { closeNew(false); return; }
  else return;
  e.preventDefault();
});

nMenu.addEventListener('focusout', e => {
  if (e.relatedTarget && !nMenu.contains(e.relatedTarget) && e.relatedTarget !== nBtn) closeNew(false);
});

document.addEventListener('pointerdown', e => {
  if (!nMenu.hidden && !nMenu.contains(e.target) && !nBtn.contains(e.target)) closeNew(false);
});

/* ---------- Título ::…:: ---------- */
function addTitle() {
  const v = src.value, a = src.selectionStart;
  const c = chunkAt(v, a);
  if (!c) { insertSel(a, '::«Título»::'); return; }
  /* Primera línea de la pregunta que no sea comentario */
  let s = c[0];
  while (s < c[1] && /^\s*\/\//.test(v.slice(s, lineEndAt(v, s)))) s = lineEndAt(v, s) + 1;
  if (s >= c[1]) { insertSel(a, '::«Título»::'); return; }
  const line = v.slice(s, lineEndAt(v, s));
  const ws = line.length - line.trimStart().length;
  if (line.startsWith('$CATEGORY', ws)) { say('Las categorías no llevan título. Pon el cursor en una pregunta.'); src.focus(); return; }
  if (line.startsWith('::', ws)) {
    const close = findUn(line, '::', ws + 2);
    src.focus();
    if (close !== -1) { src.setSelectionRange(s + ws + 2, s + close); return; }
    say('Esta pregunta ya tiene un título, pero le falta cerrarlo con ::');
    return;
  }
  insertSel(s + ws, '::«Título»::');
}

/* ---------- Opción correcta (=) o incorrecta (~) ---------- */
function addAnswer(mark) {
  const ph = mark === '=' ? 'Respuesta correcta' : 'Respuesta incorrecta';
  const v = src.value, a = src.selectionEnd;
  const bl = blockAt(v, a);
  if (!bl) { say('Pon el cursor en una pregunta para agregarle una respuesta, o crea una con «Nueva pregunta».'); src.focus(); return; }
  if (bl.open === -1) { insertSel(bl.chunk[1], '{\n' + mark + '«' + ph + '»\n}'); return; }
  if (bl.close === -1) { say('Primero cierra la llave } de esta pregunta.'); src.focus(); return; }
  const oneLine = !v.slice(bl.open, bl.close).includes('\n');
  /* Las respuestas terminan donde empieza la retroalimentación general (####) o en la llave de cierre */
  const g = findUn(v.slice(bl.open + 1, bl.close), '####');
  let end = g === -1 ? bl.close : bl.open + 1 + g;
  while (end > bl.open + 1 && /[ \t]/.test(v[end - 1])) end--;
  let p, t;
  if (oneLine) {
    p = end;
    t = (/\s|\{/.test(v[p - 1]) ? '' : ' ') + mark + '«' + ph + '»';
  } else if (insideBlock(bl, a) && a < end) {
    p = Math.min(lineEndAt(v, a), end);
    t = '\n' + mark + '«' + ph + '»' + (p === end ? '\n' : '');
  } else {
    p = end;
    t = (v[p - 1] === '\n' ? '' : '\n') + mark + '«' + ph + '»\n';
  }
  insertSel(p, t);
}

/* ---------- Retroalimentación de una respuesta (#) ---------- */
function addFeedback() {
  const v = src.value, a = src.selectionEnd;
  const bl = blockAt(v, a);
  if (!insideBlock(bl, a)) { say('Pon el cursor sobre una respuesta, dentro de las llaves { }, para agregarle retroalimentación.'); src.focus(); return; }
  /* Fin de la respuesta actual: el siguiente = o ~, el fin de línea o la llave de cierre */
  let p = lineEndAt(v, a);
  if (bl.close !== -1) p = Math.min(p, bl.close);
  for (let i = a; i < p; i++) {
    if ((v[i] === '=' || v[i] === '~') && !isEsc(v, i)) { p = i; break; }
  }
  while (p > a && /[ \t]/.test(v[p - 1])) p--;
  if (!v.slice(bl.open + 1, p).trim()) { say('Pon el cursor sobre una respuesta, dentro de las llaves { }, para agregarle retroalimentación.'); src.focus(); return; }
  insertSel(p, '#«Retroalimentación»');
}

/* ---------- Retroalimentación general (####) ---------- */
function addGeneral() {
  const v = src.value, a = src.selectionEnd;
  const bl = blockAt(v, a);
  if (!bl || bl.open === -1 || bl.close === -1) { say('Pon el cursor en una pregunta que tenga sus respuestas entre llaves { }.'); src.focus(); return; }
  const inner = v.slice(bl.open + 1, bl.close);
  const g = findUn(inner, '####');
  src.focus();
  if (g !== -1) {
    const s = bl.open + 1 + g + 4;
    let e = bl.close;
    while (e > s && /\s/.test(v[e - 1])) e--;
    src.setSelectionRange(s, e);
    say('Esta pregunta ya tiene retroalimentación general.');
    return;
  }
  const t = inner.includes('\n')
    ? (v[bl.close - 1] === '\n' ? '' : '\n') + '####«Retroalimentación general»\n'
    : (/\s/.test(v[bl.close - 1]) ? '' : ' ') + '####«Retroalimentación general»';
  insertSel(bl.close, t);
}

/* ---------- Escapar caracteres especiales ---------- */
function escapeSel() {
  const v = src.value, a = src.selectionStart, b = src.selectionEnd;
  if (a === b) { say('Selecciona el texto donde quieres escapar los caracteres especiales ~ = # { } :'); src.focus(); return; }
  const sel = v.slice(a, b);
  const t = sel.replace(/\\[\s\S]|[~=#{}:]/g, m => m.length === 2 ? m : '\\' + m);
  if (t === sel) { say('El texto elegido no tiene caracteres especiales sin escapar.'); src.focus(); return; }
  replaceRange(a, b, t);
  src.setSelectionRange(a, a + t.length);
}

/* ---------- Comentario (//) ---------- */
function toggleComment() {
  const v = src.value, a = src.selectionStart, b = src.selectionEnd;
  const [s, e] = lineBounds(v, a, b);
  const lines = v.slice(s, e).split('\n');
  const multi = lines.length > 1;
  const filled = lines.filter(l => l.trim());
  const remove = filled.length > 0 && filled.every(l => /^\s*\/\//.test(l));
  const next = lines.map(l => {
    if (multi && !l.trim()) return l;
    return remove ? l.replace(/^(\s*)\/\/ ?/, '$1') : '// ' + l;
  });
  const text = next.join('\n');
  replaceRange(s, e, text);
  if (multi) src.setSelectionRange(s, s + text.length);
  else {
    const d = text.length - (e - s);
    const p = Math.max(s, a + d);
    src.setSelectionRange(p, p);
  }
  updatePos();
}

const tools = {
  tTitle: addTitle,
  tRight: () => addAnswer('='),
  tWrong: () => addAnswer('~'),
  tFb: addFeedback,
  tGfb: addGeneral,
  tEsc: escapeSel,
  tComment: toggleComment
};
for (const id in tools) document.getElementById(id).addEventListener('click', tools[id]);

/* Enter en una respuesta: la línea siguiente empieza con ~ (o con = en un emparejamiento).
   Enter en una respuesta vacía termina la lista: cierra la llave o salta después de ella. */
src.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const v = src.value, a = src.selectionStart;
  if (a !== src.selectionEnd) return;
  const bl = blockAt(v, a);
  if (!insideBlock(bl, a)) return;
  const s = lineStartAt(v, a);
  const m = v.slice(s, a).match(/^([ \t]*)([=~])/);
  if (!m) return;
  const end = lineEndAt(v, a);
  if (bl.close !== -1 && bl.close < end) return;
  e.preventDefault();
  if (!v.slice(s + m[0].length, end).trim()) {
    if (bl.close === -1) { replaceRange(s, end, '}'); return; }
    /* Quita la línea vacía y deja el cursor después de la llave de cierre */
    const close = bl.close - (end - s + 1);
    replaceRange(s - 1, end, '');
    src.setSelectionRange(close + 1, close + 1);
    updatePos();
    return;
  }
  const mark = v.slice(s, end).includes('->') ? '=' : '~';
  replaceRange(a, a, '\n' + m[1] + mark);
  updatePos();
});

/* Atajos: Ctrl+Alt+N nueva pregunta, Ctrl+/ comentario (Cmd en Mac) */
src.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.altKey && !e.shiftKey && e.code === 'KeyN') { e.preventDefault(); openNew(); return; }
  if (!e.altKey && (e.key === '/' || e.code === 'Slash' || e.code === 'NumpadDivide')) { e.preventDefault(); toggleComment(); }
});

/* ======================================================================
   Archivo: copiar, descargar y abrir
   ====================================================================== */
function flash(el, msg) {
  const old = el.dataset.label || el.textContent;
  el.dataset.label = old;
  el.textContent = msg;
  setTimeout(() => { el.textContent = old; }, 1800);
}

copyBtn.addEventListener('click', () => {
  const p = navigator.clipboard ? navigator.clipboard.writeText(src.value) : Promise.reject();
  p.then(() => flash(copyBtn, 'Copiado'))
   .catch(() => { src.focus(); src.select(); flash(copyBtn, 'Pulsa Ctrl+C'); });
});

/* En la web se descarga con el método estándar del navegador; si la página corre
   como Artifact de Claude (donde ese método está bloqueado) se usa su servicio de descargas */
let downloads = null;

function fileName() {
  const v = src.value;
  let base = '';
  const c = v.match(/^\s*\$CATEGORY:\s*(.+)$/m);
  if (c) base = c[1].split('/').filter(s => s.trim()).pop() || '';
  if (!base) {
    const t = v.match(/^\s*::((?:\\[\s\S]|[^:\\\n]|:(?!:))+)::/m);
    if (t) base = unesc(t[1]);
  }
  base = base.replace(/\$\w+\$/g, '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[ .]+$/, '');
  return (base || 'preguntas') + '.gift';
}

function download() {
  if (!src.value.trim()) { flash(dlBtn, 'No hay preguntas'); return; }
  const name = fileName();
  const ne = lastRes.issues.filter(i => i.nivel === 'error').length;
  const done = ne ? 'Descargado, con ' + plural(ne, 'error', 'errores') : 'Descargado';
  if (downloads) {
    downloads.save({ filename: name, data: src.value })
      .then(() => flash(dlBtn, done))
      .catch(err => {
        const code = err && err.code;
        if (code === 'declined') return;
        if (code === 'rate_limited') { flash(dlBtn, 'Espera un momento'); return; }
        flash(dlBtn, 'No se pudo descargar');
      });
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([src.value], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(dlBtn, done);
  } catch (err) {
    flash(dlBtn, 'No se pudo descargar');
  }
}

dlBtn.addEventListener('click', download);

if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('downloads').then(ns => { downloads = ns || null; }).catch(() => {});
}

const openBtn = document.getElementById('open');
const fileIn = document.getElementById('file');
const OPEN_RE = /\.(gift|txt)$/i;

function loadFile(file) {
  if (!file) return;
  if (!OPEN_RE.test(file.name)) { flash(openBtn, 'Solo archivos .gift o .txt'); return; }
  if (file.size > 5 * 1024 * 1024) { flash(openBtn, 'Archivo muy grande'); return; }
  if (src.value.trim() &&
      !confirm('Se abrirá «' + file.name + '» y reemplazará las preguntas que tienes ahora en el editor.\n\nSi quieres conservarlas, cancela y descárgalas primero.')) return;
  file.text().then(t => {
    t = t.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    /* Se reemplaza como una edición normal, así Ctrl+Z recupera el texto anterior */
    replaceRange(0, src.value.length, t);
    src.setSelectionRange(0, 0);
    src.scrollTop = 0;
    updatePos();
    flash(openBtn, 'Abierto');
  }).catch(() => flash(openBtn, 'No se pudo abrir'));
}

openBtn.addEventListener('click', () => fileIn.click());
fileIn.addEventListener('change', () => {
  loadFile(fileIn.files[0]);
  fileIn.value = '';
});

/* Arrastrar un archivo sobre el editor también lo abre (sin esto, el navegador saldría del editor para mostrarlo) */
window.addEventListener('dragover', e => {
  if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) e.preventDefault();
});
window.addEventListener('drop', e => {
  if (!e.dataTransfer || !e.dataTransfer.files.length) return;
  e.preventDefault();
  loadFile(e.dataTransfer.files[0]);
});

/* Ctrl+S descarga el .gift y Ctrl+O abre un archivo (en lugar de guardar o abrir la página web) */
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
  const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); download(); }
  else if (k === 'o') { e.preventDefault(); fileIn.click(); }
});

/* ======================================================================
   Eventos e inicio
   ====================================================================== */
src.addEventListener('input', () => { schedule(); save(); });
['keyup', 'click', 'select', 'focus', 'input'].forEach(ev => src.addEventListener(ev, updatePos));

/* Si el editor está abierto en otra pestaña (por ejemplo, desde el manual), se mantiene el mismo texto */
window.addEventListener('storage', e => {
  if (e.key !== KEY || e.newValue === null || e.newValue === src.value) return;
  src.value = e.newValue;
  render();
  updatePos();
});

let saved = null;
try { saved = localStorage.getItem(KEY); } catch (e) {}
src.value = saved !== null ? saved : '';
src.setSelectionRange(src.value.length, src.value.length);
render();
updatePos();
}
