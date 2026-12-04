/* Marca IA para todos: modo claro / oscuro compartido entre herramientas.
   Se carga en el <head> (sin defer) para aplicar el modo antes de pintar la página y evitar el parpadeo.
   Claro por defecto; la elección se recuerda en este navegador. */
(function () {
  const KEY = 'ia-para-todos-modo';
  const root = document.documentElement;

  function apply(m) {
    root.dataset.modo = m;
    root.style.colorScheme = m === 'oscuro' ? 'dark' : 'light';
    document.querySelectorAll('.modo button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
  }

  let m = 'claro';
  try { m = localStorage.getItem(KEY) || 'claro'; } catch (e) {}
  apply(m === 'oscuro' ? 'oscuro' : 'claro');

  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.modo);
    document.querySelectorAll('.modo button').forEach(b => b.addEventListener('click', () => {
      apply(b.dataset.modo);
      try { localStorage.setItem(KEY, b.dataset.modo); } catch (e) {}
    }));
  });
})();
