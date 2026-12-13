{
const KEY = 'editor-md-borrador';
const MAX_ROWS = 10;
const COLS = 10;

const src = document.getElementById('src');
const out = document.getElementById('out');
const btn = document.getElementById('tTable');
const pop = document.getElementById('pop');
const grid = document.getElementById('grid');
const sizeEl = document.getElementById('size');
const copyBtn = document.getElementById('copy');
const dlBtn = document.getElementById('download');

let rows = 5, sc = 1, sr = 1;

function render() {
  /* Los colores del editor van primero y no dependen de marked: funcionan aunque no cargue */
  paintHL();
  if (!window.marked || !window.DOMPurify) {
    out.textContent = 'No se pudo cargar el intérprete de Markdown. Revisa tu conexión y recarga la página.';
    return;
  }
  if (!src.value.trim()) {
    out.innerHTML = '<p style="color:var(--soft);font-style:italic">Aquí verás cómo queda tu texto.</p>';
    return;
  }
  out.innerHTML = DOMPurify.sanitize(marked.parse(src.value));
  /* Ítems de tarea: la casilla reemplaza a la viñeta (también si la lista lleva líneas en blanco y marked envuelve el texto en <p>) */
  out.querySelectorAll('li > input[type=checkbox]:first-child, li > p:first-child > input[type=checkbox]:first-child')
    .forEach(cb => cb.closest('li').classList.add('task'));
  /* Enlaces en pestaña nueva, para no salir del editor (los internos #… se quedan aquí) */
  out.querySelectorAll('a[href]').forEach(a => {
    if (a.getAttribute('href').startsWith('#')) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
  decorateCode();
}

/* ---------- Resaltado de sintaxis del editor ----------
   El textarea va encima con el texto transparente y debajo, en .hl, el mismo texto con colores
   (un <div> por línea). Criterio: los símbolos de Markdown se apagan (gris) y el texto queda en
   primer plano; los títulos van en naranja. Cada carácter lleva una suma de marcas (bits):
   M símbolo · H título · B negrita · I cursiva · S tachado · C código en línea. */
const hlIn = document.getElementById('hlIn');
const HM = 1, HH = 2, HB = 4, HI = 8, HS = 16, HC = 32;
const HL_NAMES = [[HM, 'h-m'], [HH, 'h-h'], [HB, 'h-b'], [HI, 'h-i'], [HS, 'h-s'], [HC, 'h-c']];
const hlCls = f => HL_NAMES.filter(([b]) => f & b).map(([, n]) => n).join(' ');
const escHtml = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const HL_FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HL_DELIM = /^ {0,3}\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/* Negrita, cursiva, tachado, código y enlaces dentro de una línea, desde la posición from */
function hlInline(line, from, f) {
  const mark = (a, b, bit) => { for (let i = a; i < b; i++) f[i] |= bit; };
  /* Copia de la línea donde lo ya resuelto se tapa, para que las reglas siguientes no lo tomen */
  const t = Array.from(line, (c, i) => (i < from ? '\u0001' : c));
  const tapar = (a, b) => { for (let i = a; i < b; i++) t[i] = '\u0001'; };
  const each = (re, fn) => {
    const s = t.join('');
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s))) fn(m);
  };

  /* Código en línea: `texto`. Dentro no se interpreta nada más */
  each(/(`+)([^`\u0001](?:[^\u0001]*?[^`\u0001])?)\1(?!`)/g, m => {
    const a = m.index, k = m[1].length, b = a + m[0].length;
    mark(a, a + k, HM); mark(a + k, b - k, HC); mark(b - k, b, HM); tapar(a, b);
  });
  /* Caracteres escapados: la barra en gris y el carácter queda como texto */
  each(/\\[\\`*_{}\[\]()#+\-.!|~>]/g, m => { mark(m.index, m.index + 1, HM); tapar(m.index, m.index + 2); });
  /* Enlaces e imágenes: [texto](dirección). Corchetes y dirección en gris; el texto, normal */
  each(/(!?\[)([^\]]*)\](\([^)\s\u0001]*(?:\s+"[^"\u0001]*")?\))/g, m => {
    const a = m.index, p = m[1].length, c = a + p + m[2].length, b = a + m[0].length;
    mark(a, a + p, HM); mark(c, b, HM); tapar(a, a + p); tapar(c, b);
  });
  /* Negrita: **texto** o __texto__ (el guion bajo no vale dentro de una palabra) */
  each(/(\*\*|__)(?=[^\s\u0001])([\s\S]*?[^\s\u0001])\1/g, m => {
    const a = m.index, b = a + m[0].length;
    if (m[1] === '__' && (/\w/.test(line[a - 1] || '') || /\w/.test(line[b] || ''))) return;
    mark(a, a + 2, HM); mark(a + 2, b - 2, HB); mark(b - 2, b, HM); tapar(a, a + 2); tapar(b - 2, b);
  });
  /* Tachado: ~~texto~~ */
  each(/~~(?=[^\s\u0001])([\s\S]*?[^\s\u0001])~~/g, m => {
    const a = m.index, b = a + m[0].length;
    mark(a, a + 2, HM); mark(a + 2, b - 2, HS); mark(b - 2, b, HM); tapar(a, a + 2); tapar(b - 2, b);
  });
  /* Cursiva: *texto* o _texto_ */
  each(/([*_])(?=[^\s\u0001*_])([\s\S]*?[^\s\u0001])\1(?![*_])/g, m => {
    const a = m.index, b = a + m[0].length;
    if (m[1] === '_' && (/\w/.test(line[a - 1] || '') || /\w/.test(line[b] || ''))) return;
    mark(a, a + 1, HM); mark(a + 1, b - 1, HI); mark(b - 1, b, HM); tapar(a, a + 1); tapar(b - 1, b);
  });
}

/* Marcas de una línea normal (fuera de bloques de código y tablas) */
function hlLine(line, f) {
  let p = 0;
  /* Citas: uno o varios > al inicio */
  const q = line.match(/^(?: {0,3}> ?)+/);
  if (q) {
    for (let i = 0; i < q[0].length; i++) if (line[i] === '>') f[i] |= HM;
    p = q[0].length;
  }
  const rest = line.slice(p);
  /* Título: toda la línea en naranja, también los # */
  if (/^ {0,3}#{1,6}(?=\s|$)/.test(rest)) { for (let i = p; i < line.length; i++) f[i] |= HH; return; }
  /* Línea horizontal: --- *** ___ */
  if (/^ {0,3}([-*_])(?: *\1){2,} *$/.test(rest)) { for (let i = p; i < line.length; i++) f[i] |= HM; return; }
  /* Viñeta o número de lista, con la casilla de tarea si la hay */
  const li = rest.match(/^(\s*)([-*+]|\d{1,9}[.)])(?=\s|$)(\s+\[[ xX]\](?=\s|$))?/);
  if (li) {
    for (let i = p + li[1].length; i < p + li[0].length; i++) if (line[i] !== ' ') f[i] |= HM;
    p += li[0].length;
  }
  hlInline(line, p, f);
}

/* Marcas de todo el texto: una lista de líneas, cada una con sus marcas y si es de un bloque de código */
function hlLines(v) {
  const lines = v.split('\n');
  const res = lines.map(l => ({ l, f: new Uint8Array(l.length), kb: false }));
  let fence = null, table = false;
  res.forEach((r, i) => {
    const l = r.l, all = bit => r.f.fill(bit);
    if (fence) {
      r.kb = true;
      const m = l.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length) { fence = null; all(HM); }
      return;
    }
    const m = l.match(HL_FENCE);
    if (m && !(m[1][0] === '`' && l.slice(m[0].length).includes('`'))) { fence = m[1]; r.kb = true; all(HM); table = false; return; }
    /* Tabla: una fila con | seguida de la fila de guiones; sigue hasta una línea en blanco */
    if (!l.trim()) table = false;
    const next = lines[i + 1];
    if (!table && l.includes('|') && next !== undefined && next.includes('|') && HL_DELIM.test(next)) table = true;
    if (table) {
      if (HL_DELIM.test(l) && l.includes('-')) { all(HM); return; }
      for (let k = 0; k < l.length; k++) if (l[k] === '|' && l[k - 1] !== '\\') r.f[k] |= HM;
      hlInline(l, 0, r.f);
      return;
    }
    hlLine(l, r.f);
  });
  return res;
}

let hlText = null, hlPainted = [];
function paintHL() {
  const v = src.value;
  if (v === hlText) return;
  hlText = v;
  const lines = hlLines(v).map(({ l, f, kb }) => {
    let h = kb ? '<div class="kb">' : '<div>';
    if (!l) h += '​';
    for (let j = 0; j < l.length;) {
      let k = j + 1;
      while (k < l.length && f[k] === f[j]) k++;
      const t = escHtml(l.slice(j, k));
      h += f[j] ? '<span class="' + hlCls(f[j]) + '">' + t + '</span>' : t;
      j = k;
    }
    return h + '</div>';
  });
  /* Solo se reemplazan las líneas que cambiaron */
  const old = hlPainted;
  let a = 0;
  while (a < old.length && a < lines.length && old[a] === lines[a]) a++;
  let b = 0;
  while (b < old.length - a && b < lines.length - a && old[old.length - 1 - b] === lines[lines.length - 1 - b]) b++;
  const kids = hlIn.children;
  for (let k = old.length - b - 1; k >= a; k--) kids[k].remove();
  const html = lines.slice(a, lines.length - b).join('');
  if (html) {
    if (a < kids.length) kids[a].insertAdjacentHTML('beforebegin', html);
    else hlIn.insertAdjacentHTML('beforeend', html);
  }
  hlPainted = lines;
}

/* La capa de colores se mueve con el texto y parte las líneas igual que el textarea: se suma a
   su margen derecho el ancho de la barra de desplazamiento */
function syncHL() { hlIn.style.transform = 'translateY(' + (-src.scrollTop) + 'px)'; }
function fitHL() {
  const cs = getComputedStyle(src);
  const bar = src.offsetWidth - src.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  hlIn.style.paddingRight = (parseFloat(cs.paddingRight) + bar) + 'px';
  syncHL();
}
src.addEventListener('scroll', syncHL);
new ResizeObserver(fitHL).observe(src);

/* Bloques de código de la vista previa: colores de sintaxis + cabecera con lenguaje y botón Copiar */
const LANG_NAMES = { python: 'Python', javascript: 'JavaScript', js: 'JavaScript', html: 'HTML', css: 'CSS', sql: 'SQL', java: 'Java', cpp: 'C++', json: 'JSON' };

function decorateCode() {
  out.querySelectorAll('pre > code').forEach(code => {
    const m = code.className.match(/language-([\w+#-]+)/);
    const lang = m ? m[1].toLowerCase() : '';
    if (lang && window.hljs && hljs.getLanguage(lang)) {
      try { hljs.highlightElement(code); } catch (e) {}
    }
    const pre = code.parentElement;
    const box = document.createElement('div');
    box.className = 'cb';
    const head = document.createElement('div');
    head.className = 'cb-head';
    const name = document.createElement('span');
    name.textContent = LANG_NAMES[lang] || lang || 'Código';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cb-copy';
    btn.textContent = 'Copiar';
    btn.setAttribute('aria-label', 'Copiar código' + (lang ? ' ' + name.textContent : ''));
    head.append(name, btn);
    pre.replaceWith(box);
    box.append(head, pre);
  });
  out.querySelectorAll('table').forEach(t => {
    const w = document.createElement('div');
    w.className = 'tw';
    t.replaceWith(w);
    w.appendChild(t);
  });
}

function save() {
  try { localStorage.setItem(KEY, src.value); } catch (e) {}
}


/* ---------- Cuadrícula de tabla ---------- */
function build() {
  grid.style.gridTemplateColumns = 'repeat(' + COLS + ',22px)';
  let h = '';
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= COLS; c++) h += '<span data-r="' + r + '" data-c="' + c + '"></span>';
  }
  grid.innerHTML = h;
}

function paint() {
  grid.querySelectorAll('span').forEach(s => {
    s.classList.toggle('on', +s.dataset.r <= sr && +s.dataset.c <= sc);
  });
  sizeEl.textContent = sc + ' × ' + sr;
}

function pick(c, r) {
  sc = Math.max(1, Math.min(COLS, c));
  sr = Math.max(1, Math.min(MAX_ROWS, r));
  if (sr === rows && rows < MAX_ROWS) { rows++; build(); }
  paint();
}

/* Reemplaza un tramo del texto conservando Ctrl+Z */
function replaceRange(s, e, text) {
  src.focus();
  src.setSelectionRange(s, e);
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch (err) {}
  if (!ok) { src.setRangeText(text, s, e, 'end'); render(); save(); }
  /* Chrome deja el cursor fuera de lugar al reemplazar por un texto vacío: se fija al final de lo insertado */
  src.setSelectionRange(s + text.length, s + text.length);
}

/* Ubica un menú desplegable bajo su botón sin salirse de la barra */
function place(menu, trigger) {
  const bar = trigger.parentElement;
  const max = bar.clientWidth - menu.offsetWidth - 8;
  menu.style.left = Math.max(8, Math.min(trigger.offsetLeft, max)) + 'px';
}

function openPop() {
  closeMenu(false);
  closeLink(false);
  closeCode(false);
  rows = 5; sc = 1; sr = 1;
  build(); paint();
  pop.hidden = false;
  place(pop, btn);
  btn.setAttribute('aria-expanded', 'true');
  grid.focus();
}

function closePop(returnFocus) {
  if (pop.hidden) return;
  pop.hidden = true;
  btn.setAttribute('aria-expanded', 'false');
  if (returnFocus) btn.focus();
}

function makeTable(c, r) {
  const head = [];
  for (let i = 1; i <= c; i++) head.push('Columna ' + i);
  const w = head.map(h => h.length);
  const line = cells => '| ' + cells.map((x, i) => x.padEnd(w[i])).join(' | ') + ' |';
  const lines = [line(head), '| ' + w.map(n => '-'.repeat(n)).join(' | ') + ' |'];
  for (let i = 1; i < r; i++) lines.push(line(head.map(() => 'Dato')));
  return { text: lines.join('\n'), first: head[0] };
}

function insertTable() {
  const c = sc, r = sr;
  closePop(false);
  const v = src.value;
  const a = src.selectionStart, b = src.selectionEnd;
  const before = v.slice(0, a), after = v.slice(b);
  let pre = '';
  if (before.length) pre = before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const post = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const t = makeTable(c, r);
  const text = pre + t.text + post;
  replaceRange(a, b, text);
  const s = a + pre.length + 2;
  src.setSelectionRange(s, s + t.first.length);
}

/* ---------- Eventos ---------- */
src.addEventListener('input', () => { render(); save(); });

/* Botón Copiar de cada bloque de código en la vista previa */
out.addEventListener('click', e => {
  const btn = e.target.closest('.cb-copy');
  if (!btn) return;
  const code = btn.closest('.cb').querySelector('code');
  const text = code.textContent.replace(/\n$/, '');
  const p = navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject();
  p.then(() => flash(btn, 'Copiado'))
   .catch(() => {
     /* Sin portapapeles: deja el código seleccionado para copiarlo a mano */
     const r = document.createRange();
     r.selectNodeContents(code);
     const sel = getSelection();
     sel.removeAllRanges();
     sel.addRange(r);
     flash(btn, 'Pulsa Ctrl+C');
   });
});

btn.addEventListener('click', () => { pop.hidden ? openPop() : closePop(true); });

grid.addEventListener('pointerover', e => {
  const s = e.target.closest('span');
  if (s) pick(+s.dataset.c, +s.dataset.r);
});

grid.addEventListener('click', e => {
  const s = e.target.closest('span');
  if (!s) return;
  pick(+s.dataset.c, +s.dataset.r);
  insertTable();
});

grid.addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'ArrowRight') pick(sc + 1, sr);
  else if (k === 'ArrowLeft') pick(sc - 1, sr);
  else if (k === 'ArrowDown') pick(sc, sr + 1);
  else if (k === 'ArrowUp') pick(sc, sr - 1);
  else if (k === 'Enter' || k === ' ') insertTable();
  else if (k === 'Escape') closePop(true);
  else return;
  e.preventDefault();
});

document.addEventListener('pointerdown', e => {
  if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) closePop(false);
  if (!hMenu.hidden && !hMenu.contains(e.target) && !hBtn.contains(e.target)) closeMenu(false);
});

pop.addEventListener('focusout', e => {
  if (e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== btn) closePop(false);
});

function flash(el, msg) {
  const old = el.dataset.label || el.textContent;
  el.dataset.label = old;
  el.textContent = msg;
  setTimeout(() => { el.textContent = old; }, 1600);
}

copyBtn.addEventListener('click', () => {
  const p = navigator.clipboard ? navigator.clipboard.writeText(src.value) : Promise.reject();
  p.then(() => flash(copyBtn, 'Copiado'))
   .catch(() => { src.focus(); src.select(); flash(copyBtn, 'Pulsa Ctrl+C'); });
});

/* ---------- Encabezados ---------- */
const hBtn = document.getElementById('tHead');
const hMenu = document.getElementById('hmenu');
const hLabel = document.getElementById('hLabel');
const hItems = Array.from(hMenu.querySelectorAll('button'));
const HEAD_RE = /^ {0,3}(#{1,6})(?=\s|$)[ \t]*/;

function lineBounds(v, a, b) {
  const s = v.lastIndexOf('\n', a - 1) + 1;
  let endFrom = b;
  if (b > a && v[b - 1] === '\n') endFrom = b - 1;
  let e = v.indexOf('\n', endFrom);
  if (e === -1) e = v.length;
  return [s, e];
}

function lineLevel() {
  const v = src.value;
  const [s, e] = lineBounds(v, src.selectionStart, src.selectionStart);
  const m = v.slice(s, e).match(HEAD_RE);
  return m ? m[1].length : 0;
}

function updateLabel() {
  const n = lineLevel();
  hLabel.textContent = n ? 'Título ' + n : 'Texto normal';
  updateList();
  updateInline();
  updateCode();
}

function applyHeading(level) {
  const v = src.value;
  const a = src.selectionStart, b = src.selectionEnd;
  const [s, e] = lineBounds(v, a, b);
  const lines = v.slice(s, e).split('\n');
  const prefix = level ? '#'.repeat(level) + ' ' : '';
  const multi = lines.length > 1;
  let oldPre = 0;
  const next = lines.map((l, i) => {
    if (multi && !l.trim()) return l;
    const m = l.match(HEAD_RE);
    if (i === 0) oldPre = m ? m[0].length : 0;
    return prefix + (m ? l.slice(m[0].length) : l);
  });
  const text = next.join('\n');
  if (text !== v.slice(s, e)) replaceRange(s, e, text);
  else src.focus();
  if (multi) {
    src.setSelectionRange(s, s + text.length);
  } else {
    const pos = x => s + prefix.length + Math.max(0, x - s - oldPre);
    src.setSelectionRange(pos(a), pos(b));
  }
  updateLabel();
}

function openMenu() {
  closePop(false);
  closeLink(false);
  closeCode(false);
  const n = lineLevel();
  hItems.forEach(it => it.setAttribute('aria-checked', String(+it.dataset.level === n)));
  hMenu.hidden = false;
  hBtn.setAttribute('aria-expanded', 'true');
  place(hMenu, hBtn);
  (hItems.find(it => +it.dataset.level === n) || hItems[0]).focus();
}

function closeMenu(returnFocus) {
  if (hMenu.hidden) return;
  hMenu.hidden = true;
  hBtn.setAttribute('aria-expanded', 'false');
  if (returnFocus) hBtn.focus();
}

hBtn.addEventListener('click', () => { hMenu.hidden ? openMenu() : closeMenu(true); });

hItems.forEach(it => it.addEventListener('click', () => {
  closeMenu(false);
  applyHeading(+it.dataset.level);
}));

hMenu.addEventListener('keydown', e => {
  const i = hItems.indexOf(document.activeElement);
  const last = hItems.length - 1;
  if (e.key === 'ArrowDown') hItems[i >= last ? 0 : i + 1].focus();
  else if (e.key === 'ArrowUp') hItems[i <= 0 ? last : i - 1].focus();
  else if (e.key === 'Home') hItems[0].focus();
  else if (e.key === 'End') hItems[last].focus();
  else if (e.key === 'Escape') closeMenu(true);
  else if (e.key === 'Tab') { closeMenu(false); return; }
  else return;
  e.preventDefault();
});

hMenu.addEventListener('focusout', e => {
  if (e.relatedTarget && !hMenu.contains(e.relatedTarget) && e.relatedTarget !== hBtn) closeMenu(false);
});

/* ---------- Formato de texto: negrita, cursiva y tachado ---------- */
/* Cursiva con _ para no confundirla con los ** de la negrita */
const FORMATS = {
  bold:   { mk: '**', ph: 'texto en negrita', btn: document.getElementById('tBold') },
  italic: { mk: '_',  ph: 'texto en cursiva', btn: document.getElementById('tItalic') },
  strike: { mk: '~~', ph: 'texto tachado',    btn: document.getElementById('tStrike') },
  code:   { mk: '`',  ph: 'código',           btn: document.getElementById('tInlineCode') }
};
const WORD = /[\p{L}\p{N}]/u;
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* Tramo con formato (p. ej. **así**) de la línea que contiene la posición: [inicio, fin] o null */
function spanAt(mk, pos) {
  const v = src.value;
  const [ls, le] = lineBounds(v, pos, pos);
  const re = new RegExp(reEsc(mk) + '(.+?)' + reEsc(mk), 'g');
  const line = v.slice(ls, le);
  let m;
  while ((m = re.exec(line))) {
    const s = ls + m.index, e = s + m[0].length;
    if (pos >= s + mk.length && pos <= e - mk.length) return [s, e];
  }
  return null;
}

function updateInline() {
  for (const k in FORMATS) {
    FORMATS[k].btn.setAttribute('aria-pressed', String(!!spanAt(FORMATS[k].mk, src.selectionStart)));
  }
}

/* Pone o quita una marca de formato (mk) alrededor de la selección.
   Sin selección: dentro de un tramo con formato lo quita; dentro de una palabra la marca entera;
   si no, inserta un texto de ejemplo (ph) seleccionado para escribir encima. */
function toggleInline(mk, ph) {
  const v = src.value, L = mk.length;
  const a = src.selectionStart, b = src.selectionEnd;

  if (a === b) {
    if (a >= L && v.slice(a - L, a + L) === mk + mk) {
      replaceRange(a - L, a + L, '');
    } else if (spanAt(mk, a)) {
      const [s, e] = spanAt(mk, a);
      replaceRange(s, e, v.slice(s + L, e - L));
      src.setSelectionRange(a - L, a - L);
    } else {
      let ws = a, we = a;
      while (ws > 0 && WORD.test(v[ws - 1])) ws--;
      while (we < v.length && WORD.test(v[we])) we++;
      if (ws < a && a < we) {
        replaceRange(ws, we, mk + v.slice(ws, we) + mk);
        src.setSelectionRange(a + L, a + L);
      } else {
        replaceRange(a, a, mk + ph + mk);
        src.setSelectionRange(a + L, a + L + ph.length);
      }
    }
    return updateLabel();
  }

  const sel = v.slice(a, b);
  /* Ya tiene formato: la marca está justo fuera o dentro de la selección */
  if (a >= L && v.slice(a - L, a) === mk && v.slice(b, b + L) === mk) {
    replaceRange(a - L, b + L, sel);
    src.setSelectionRange(a - L, b - L);
    return updateLabel();
  }
  if (sel.length >= 2 * L && sel.startsWith(mk) && sel.endsWith(mk)) {
    const inner = sel.slice(L, -L);
    replaceRange(a, b, inner);
    src.setSelectionRange(a, a + inner.length);
    return updateLabel();
  }

  /* Marca cada línea por separado (Markdown no admite formato que cruce líneas),
     sin incluir espacios de los bordes ni marcas de lista, título o cita */
  const lineStart = v.lastIndexOf('\n', a - 1) + 1;
  let first = null;
  const text = sel.split('\n').map((seg, i) => {
    let lead = '';
    if (i > 0 || a === lineStart) {
      const li = listOf(seg), h = seg.match(HEAD_RE), q = seg.match(/^[ \t]*>[ \t]*/);
      lead = li ? li.m[0] : h ? h[0] : q ? q[0] : '';
      seg = seg.slice(lead.length);
    }
    const m = seg.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m[2]) return lead + seg;
    if (!first) first = [lead.length + m[1].length, m[2].length];
    return lead + m[1] + mk + m[2] + mk + m[3];
  }).join('\n');
  if (text === sel) { src.focus(); return updateLabel(); }
  replaceRange(a, b, text);
  if (!sel.includes('\n')) src.setSelectionRange(a + first[0] + L, a + first[0] + L + first[1]);
  else src.setSelectionRange(a, a + text.length);
  updateLabel();
}

const applyFormat = k => toggleInline(FORMATS[k].mk, FORMATS[k].ph);
for (const k in FORMATS) FORMATS[k].btn.addEventListener('click', () => applyFormat(k));

/* Ctrl+B negrita, Ctrl+I cursiva (Cmd en Mac); Alt+Shift+5 tachado */
src.addEventListener('keydown', e => {
  let k = null;
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
    const key = e.key.toLowerCase();
    k = key === 'b' ? 'bold' : key === 'i' ? 'italic' : key === 'e' ? 'code' : null;
  } else if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'Digit5') {
    k = 'strike';
  }
  if (!k) return;
  e.preventDefault();
  applyFormat(k);
});

/* ---------- Enlaces ---------- */
const linkBtn = document.getElementById('tLink');
const linkPop = document.getElementById('linkPop');
const linkForm = document.getElementById('linkForm');
const linkTitle = document.getElementById('linkTitle');
const linkText = document.getElementById('linkText');
const linkUrl = document.getElementById('linkUrl');
const linkErr = document.getElementById('linkErr');
const linkRemove = document.getElementById('linkRemove');
const linkOk = document.getElementById('linkOk');
/* [texto](url "título opcional"); el texto admite \] escapado */
const LINK_RE = /\[((?:\\.|[^\]\\\n])*)\]\(([^\s)]*)(?:\s+"[^"\n]*")?\)/g;

let linkRange = null;   // tramo del editor que se reemplaza: [inicio, fin]
let linkFound = null;   // enlace existente que se está editando

/* Enlace de la línea que contiene el cursor o la selección (no imágenes) */
function linkAt(a, b) {
  const v = src.value;
  const [ls, le] = lineBounds(v, a, a);
  const line = v.slice(ls, le);
  const re = new RegExp(LINK_RE.source, 'g');
  let m;
  while ((m = re.exec(line))) {
    if (m.index > 0 && line[m.index - 1] === '!') continue;
    const s = ls + m.index, e = s + m[0].length;
    const inside = a === b ? a > s && a < e : a >= s && b <= e;
    if (inside) return { s, e, text: m[1].replace(/\\([\[\]\\])/g, '$1'), url: m[2] };
  }
  return null;
}

/* Completa direcciones escritas a medias: www.x.com → https://www.x.com, correo → mailto: */
function normUrl(u) {
  u = u.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
  if (!u || /^[a-z][a-z\d+.-]*:/i.test(u) || /^[#/?.]/.test(u)) return u;
  if (/^[^@/]+@[^@/]+\.[^@/]+$/.test(u)) return 'mailto:' + u;
  return 'https://' + u;
}

function showLinkErr(on) {
  linkErr.hidden = !on;
  linkUrl.setAttribute('aria-invalid', String(on));
}

function openLink() {
  closePop(false);
  closeMenu(false);
  closeCode(false);
  const v = src.value, a = src.selectionStart, b = src.selectionEnd;
  linkFound = linkAt(a, b);
  if (linkFound) {
    linkRange = [linkFound.s, linkFound.e];
    linkText.value = linkFound.text;
    linkUrl.value = linkFound.url;
  } else {
    /* Los espacios de los bordes de la selección quedan fuera del enlace */
    const raw = v.slice(a, b);
    const s = a + (raw.length - raw.trimStart().length);
    const e = Math.max(s, b - (raw.length - raw.trimEnd().length));
    linkRange = [s, e];
    const sel = v.slice(s, e).replace(/\s*\n\s*/g, ' ');
    const isUrl = /^(https?:\/\/|www\.)\S+$/i.test(sel);
    linkText.value = isUrl ? '' : sel;
    linkUrl.value = isUrl ? sel : '';
  }
  linkTitle.textContent = linkFound ? 'Editar enlace' : 'Insertar enlace';
  linkOk.textContent = linkFound ? 'Guardar' : 'Insertar';
  linkRemove.hidden = !linkFound;
  showLinkErr(false);
  linkPop.hidden = false;
  place(linkPop, linkBtn);
  linkBtn.setAttribute('aria-expanded', 'true');
  (linkText.value ? linkUrl : linkText).focus();
}

function closeLink(back) {
  if (linkPop.hidden) return;
  linkPop.hidden = true;
  linkBtn.setAttribute('aria-expanded', 'false');
  if (back && linkRange) {
    src.focus();
    src.setSelectionRange(linkRange[0], linkRange[1]);
  }
}

linkForm.addEventListener('submit', e => {
  e.preventDefault();
  const url = normUrl(linkUrl.value);
  if (!url) { showLinkErr(true); linkUrl.focus(); return; }
  const text = (linkText.value.trim() || linkUrl.value.trim()).replace(/([\[\]\\])/g, '\\$1');
  const md = '[' + text + '](' + url + ')';
  const [s, end] = linkRange;
  closeLink(false);
  replaceRange(s, end, md);
  src.setSelectionRange(s + md.length, s + md.length);
  updateLabel();
});

linkRemove.addEventListener('click', () => {
  if (!linkFound) return;
  const [s, end] = linkRange;
  const text = linkFound.text;
  closeLink(false);
  replaceRange(s, end, text);
  src.setSelectionRange(s, s + text.length);
  updateLabel();
});

linkUrl.addEventListener('input', () => showLinkErr(false));
linkBtn.addEventListener('click', () => { linkPop.hidden ? openLink() : closeLink(true); });

linkPop.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  closeLink(true);
});

linkPop.addEventListener('focusout', e => {
  if (e.relatedTarget && !linkPop.contains(e.relatedTarget) && e.relatedTarget !== linkBtn) closeLink(false);
});

document.addEventListener('pointerdown', e => {
  if (!linkPop.hidden && !linkPop.contains(e.target) && !linkBtn.contains(e.target)) closeLink(false);
});

/* Ctrl+K (Cmd+K en Mac) */
src.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return;
  e.preventDefault();
  openLink();
});

/* ---------- Bloque de código ---------- */
const cBtn = document.getElementById('tCode');
const cMenu = document.getElementById('codeMenu');
const cItems = Array.from(cMenu.querySelectorAll('button[data-lang]'));
const cRemove = document.getElementById('codeRemove');
const cSep = document.getElementById('codeSep');
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/* Bloques del texto: s inicio, oe fin de la línea de apertura,
   cs inicio de la línea de cierre (null si no se cerró), e fin, fence valla, lang lenguaje */
function codeBlocks(v) {
  const blocks = [];
  let open = null, pos = 0;
  for (const line of v.split('\n')) {
    const end = pos + line.length;
    const m = line.match(FENCE_RE);
    if (!open) {
      if (m && !(m[1][0] === '`' && m[2].includes('`'))) {
        open = { s: pos, oe: end, fence: m[1], lang: m[2].trim().split(/\s+/)[0] };
      }
    } else if (m && m[1][0] === open.fence[0] && m[1].length >= open.fence.length && !m[2].trim()) {
      blocks.push(Object.assign(open, { cs: pos, e: end }));
      open = null;
    }
    pos = end + 1;
  }
  if (open) blocks.push(Object.assign(open, { cs: null, e: v.length }));
  return blocks;
}

function codeAt(pos) {
  return codeBlocks(src.value).find(b => pos >= b.s && pos <= b.e) || null;
}

function updateCode() {
  cBtn.classList.toggle('on', !!codeAt(src.selectionStart));
}

function openCode() {
  closePop(false);
  closeMenu(false);
  closeLink(false);
  const blk = codeAt(src.selectionStart);
  const lang = blk ? blk.lang : null;
  cItems.forEach(it => it.setAttribute('aria-checked', String(it.dataset.lang === lang)));
  cRemove.hidden = cSep.hidden = !blk;
  cMenu.hidden = false;
  cBtn.setAttribute('aria-expanded', 'true');
  place(cMenu, cBtn);
  (cItems.find(it => it.dataset.lang === lang) || cItems[0]).focus();
}

function closeCode(back) {
  if (cMenu.hidden) return;
  cMenu.hidden = true;
  cBtn.setAttribute('aria-expanded', 'false');
  if (back) cBtn.focus();
}

/* Dentro de un bloque cambia su lenguaje; fuera, envuelve las líneas elegidas
   (o abre un bloque vacío) con líneas en blanco alrededor */
function setCode(lang) {
  closeCode(false);
  const v = src.value, a = src.selectionStart, b = src.selectionEnd;
  const blk = codeAt(a);
  if (blk) {
    const line = v.slice(blk.s, blk.oe);
    const next = line.match(/^ */)[0] + blk.fence + lang;
    replaceRange(blk.s, blk.oe, next);
    const d = next.length - line.length;
    const fix = x => x > blk.oe ? x + d : Math.min(x, blk.s + next.length);
    src.setSelectionRange(fix(a), fix(b));
    return updateLabel();
  }
  const [s, e] = lineBounds(v, a, b);
  const raw = v.slice(s, e);
  const body = raw.trim() ? raw : '';
  /* Si el texto ya contiene ```, la valla es más larga para no romperse */
  const ticks = Math.max(2, ...(body.match(/`+/g) || []).map(t => t.length));
  const fence = '`'.repeat(ticks + 1);
  const before = v.slice(0, s), after = v.slice(e);
  const pre = s > 0 && !before.endsWith('\n\n') ? '\n' : '';
  const post = after.length && !after.startsWith('\n\n') ? '\n' : '';
  const head = fence + lang + '\n';
  replaceRange(s, e, pre + head + body + '\n' + fence + post);
  const start = s + pre.length + head.length;
  src.setSelectionRange(start, start + body.length);
  updateLabel();
}

/* Quita las vallas y deja el contenido como texto normal */
function removeCode() {
  closeCode(false);
  const v = src.value, a = src.selectionStart;
  const blk = codeAt(a);
  if (!blk) return;
  const bs = Math.min(blk.oe + 1, blk.e);
  const be = blk.cs === null ? blk.e : Math.max(bs, blk.cs - 1);
  const body = v.slice(bs, be);
  replaceRange(blk.s, blk.e, body);
  const p = Math.max(blk.s, Math.min(a - (bs - blk.s), blk.s + body.length));
  src.setSelectionRange(p, p);
  updateLabel();
}

cBtn.addEventListener('click', () => { cMenu.hidden ? openCode() : closeCode(true); });
cItems.forEach(it => it.addEventListener('click', () => setCode(it.dataset.lang)));
cRemove.addEventListener('click', removeCode);

cMenu.addEventListener('keydown', e => {
  const items = Array.from(cMenu.querySelectorAll('button')).filter(it => !it.hidden);
  const i = items.indexOf(document.activeElement);
  const last = items.length - 1;
  if (e.key === 'ArrowDown') items[i >= last ? 0 : i + 1].focus();
  else if (e.key === 'ArrowUp') items[i <= 0 ? last : i - 1].focus();
  else if (e.key === 'Home') items[0].focus();
  else if (e.key === 'End') items[last].focus();
  else if (e.key === 'Escape') closeCode(true);
  else if (e.key === 'Tab') { closeCode(false); return; }
  else return;
  e.preventDefault();
});

cMenu.addEventListener('focusout', e => {
  if (e.relatedTarget && !cMenu.contains(e.relatedTarget) && e.relatedTarget !== cBtn) closeCode(false);
});

document.addEventListener('pointerdown', e => {
  if (!cMenu.hidden && !cMenu.contains(e.target) && !cBtn.contains(e.target)) closeCode(false);
});

/* Ctrl+Alt+C (Cmd+Opción+C en Mac); Ctrl+Shift+C abriría las herramientas de Chrome */
src.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || !e.altKey || e.shiftKey || e.code !== 'KeyC') return;
  e.preventDefault();
  openCode();
});

/* ---------- Listas: numerada, de viñetas y de tareas ---------- */
const listBtns = {
  ol: document.getElementById('tList'),
  ul: document.getElementById('tBullets'),
  task: document.getElementById('tTasks')
};
const TASK_RE = /^([ \t]*)([-*+])[ \t]+\[([ xX])\](?:[ \t]+|$)/;
const OL_RE = /^([ \t]*)(\d{1,9})([.)])(?:[ \t]+|$)/;
const UL_RE = /^([ \t]*)([-*+])(?:[ \t]+|$)/;

/* Tipo de lista de una línea y su marca ('- [ ] ', '1. ', '- '), o null */
function listOf(l) {
  let m;
  if ((m = l.match(TASK_RE))) return { kind: 'task', m };
  if ((m = l.match(OL_RE))) return { kind: 'ol', m };
  if ((m = l.match(UL_RE))) return { kind: 'ul', m };
  return null;
}

/* Si la línea de arriba ya es un ítem numerado, se continúa su numeración */
function listStart(v, s) {
  if (s === 0) return 1;
  const ps = v.lastIndexOf('\n', s - 2) + 1;
  const m = v.slice(ps, s - 1).match(OL_RE);
  return m ? +m[2] + 1 : 1;
}

function updateList() {
  const v = src.value;
  const [s, e] = lineBounds(v, src.selectionStart, src.selectionStart);
  const li = listOf(v.slice(s, e));
  for (const k in listBtns) listBtns[k].setAttribute('aria-pressed', String(!!li && li.kind === k));
}

/* Convierte las líneas elegidas en lista ('ol' numerada, 'ul' viñetas, 'task' tareas);
   si ya eran de ese tipo, quita la marca. Una lista de otro tipo se convierte. */
function toggleList(kind) {
  const v = src.value;
  const a = src.selectionStart, b = src.selectionEnd;
  const [s, e] = lineBounds(v, a, b);
  const lines = v.slice(s, e).split('\n');
  const multi = lines.length > 1;
  const filled = lines.filter(l => l.trim());
  const remove = filled.length > 0 && filled.every(l => { const li = listOf(l); return li && li.kind === kind; });
  let n = kind === 'ol' ? listStart(v, s) : 0, oldPre = 0, newPre = 0;
  const next = lines.map((l, i) => {
    if (multi && !l.trim()) return l;
    const li = listOf(l);
    const cut = li ? li.m[0].length : 0;
    const pre = remove ? '' : kind === 'ol' ? (n++) + '. ' : kind === 'task' ? '- [ ] ' : '- ';
    if (i === 0) { oldPre = cut; newPre = pre.length; }
    return pre + l.slice(cut);
  });
  const text = next.join('\n');
  if (text !== v.slice(s, e)) replaceRange(s, e, text);
  else src.focus();
  if (multi) {
    src.setSelectionRange(s, s + text.length);
  } else {
    const pos = x => s + newPre + Math.max(0, x - s - oldPre);
    src.setSelectionRange(pos(a), pos(b));
  }
  updateLabel();
}

for (const k in listBtns) listBtns[k].addEventListener('click', () => toggleList(k));

/* Enter dentro de una lista: crea el siguiente ítem; en un ítem vacío, termina la lista */
src.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const v = src.value, a = src.selectionStart;
  if (a !== src.selectionEnd || codeAt(a)) return;
  const s = v.lastIndexOf('\n', a - 1) + 1;
  const li = listOf(v.slice(s, a));
  if (!li) return;
  const m = li.m;
  let end = v.indexOf('\n', a);
  if (end === -1) end = v.length;
  e.preventDefault();
  if (!v.slice(s + m[0].length, end).trim()) {
    /* Ítem vacío: termina la lista. Si hay un ítem encima, se deja una línea en blanco
       para que el texto que siga sea un párrafo nuevo y no se pegue al último ítem */
    const prev = s > 0 ? v.slice(v.lastIndexOf('\n', s - 2) + 1, s - 1) : '';
    replaceRange(s, end, prev.trim() ? '\n' : '');
    return;
  }
  const mark = li.kind === 'ol' ? (+m[2] + 1) + m[3] : li.kind === 'task' ? m[2] + ' [ ]' : m[2];
  replaceRange(a, a, '\n' + m[1] + mark + ' ');
});

/* Con Bloq Num activo, Windows "suelta" Shift al pulsar una tecla del teclado numérico:
   Ctrl+Shift+1 del teclado numérico llega como Numpad1 con key 'End' y sin shiftKey.
   Esa combinación (tecla numérica que no produce su número) delata que Shift estaba pulsada. */
const NUMPAD_SHIFTED = { Numpad0: 'Insert', Numpad1: 'End', Numpad2: 'ArrowDown', Numpad3: 'PageDown',
                         Numpad7: 'Home', Numpad8: 'ArrowUp', Numpad9: 'PageUp' };

function shortcutDigit(e) {
  const m = e.code.match(/^(Digit|Numpad)([0-3789])$/);
  if (!m) return null;
  if (e.shiftKey) return +m[2];
  if (m[1] === 'Numpad' && e.key === NUMPAD_SHIFTED[e.code]) return +m[2];
  return null;
}

/* Atajos (Cmd en Mac): Ctrl+Shift+1 a 3 títulos, +7 numerada, +8 viñetas, +9 tareas.
   Repetir el atajo de un título lo devuelve a texto normal, porque Windows reserva
   Ctrl+Shift+0 para cambiar el idioma del teclado y ese atajo no llega al navegador. */
src.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const d = shortcutDigit(e);
  if (d === null) return;
  e.preventDefault();
  const lists = { 7: 'ol', 8: 'ul', 9: 'task' };
  if (lists[d]) toggleList(lists[d]);
  else applyHeading(d && lineLevel() === d ? 0 : d);
});

['input', 'keyup', 'click', 'select', 'focus'].forEach(ev => src.addEventListener(ev, updateLabel));

/* ---------- Descargar .md ---------- */
/* En la web se descarga con el método estándar del navegador; si la página corre
   como Artifact de Claude (donde ese método está bloqueado) se usa su servicio de descargas */
let downloads = null;

function fileName() {
  const m = src.value.match(/^ {0,3}#{1,6}\s+(.+)$/m);
  let base = m ? m[1].replace(/[*_`~\[\]()#]/g, '') : '';
  base = base.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[ .]+$/, '');
  return (base || 'documento') + '.md';
}

function download() {
  if (!src.value.trim()) { flash(dlBtn, 'No hay texto'); return; }
  const name = fileName();
  if (downloads) {
    downloads.save({ filename: name, data: src.value })
      .then(() => flash(dlBtn, 'Descargado'))
      .catch(err => {
        const code = err && err.code;
        if (code === 'declined') return;
        if (code === 'rate_limited') { flash(dlBtn, 'Espera un momento'); return; }
        flash(dlBtn, 'No se pudo descargar');
      });
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([src.value], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(dlBtn, 'Descargado');
  } catch (err) {
    flash(dlBtn, 'No se pudo descargar');
  }
}

dlBtn.addEventListener('click', download);

if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('downloads').then(ns => { downloads = ns || null; }).catch(() => {});
}

/* ---------- Abrir un archivo .md ---------- */
const openBtn = document.getElementById('open');
const fileIn = document.getElementById('file');
const OPEN_RE = /\.(md|markdown|txt)$/i;

function loadFile(file) {
  if (!file) return;
  if (!OPEN_RE.test(file.name)) { flash(openBtn, 'Solo archivos .md o .txt'); return; }
  if (file.size > 5 * 1024 * 1024) { flash(openBtn, 'Archivo muy grande'); return; }
  if (src.value.trim() &&
      !confirm('Se abrirá «' + file.name + '» y reemplazará el texto que tienes ahora en el editor.\n\nSi quieres conservarlo, cancela y descárgalo primero.')) return;
  file.text().then(t => {
    t = t.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    /* Se reemplaza como una edición normal, así Ctrl+Z recupera el texto anterior */
    replaceRange(0, src.value.length, t);
    src.setSelectionRange(0, 0);
    src.scrollTop = 0;
    updateLabel();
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

/* Ctrl+S descarga el .md y Ctrl+O abre un archivo (en lugar de guardar o abrir la página web) */
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
  const k = e.key.toLowerCase();
  if (k === 's') { e.preventDefault(); download(); }
  else if (k === 'o') { e.preventDefault(); fileIn.click(); }
});

/* ---------- Varias pestañas ---------- */
/* Si el editor está abierto en otra pestaña (por ejemplo, desde el manual), se mantiene el mismo texto */
window.addEventListener('storage', e => {
  if (e.key !== KEY || e.newValue === null || e.newValue === src.value) return;
  src.value = e.newValue;
  render();
  updateLabel();
});

/* ---------- Inicio ---------- */
let saved = null;
try { saved = localStorage.getItem(KEY); } catch (e) {}
src.value = saved !== null ? saved : '';
src.setSelectionRange(src.value.length, src.value.length);
render();
}
