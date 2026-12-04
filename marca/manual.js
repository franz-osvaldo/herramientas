/* Manual de las herramientas IA para todos: índice adaptable e impresión (común a todos los manuales) */
(function () {
  const toc = document.getElementById('toc');
  const ancho = matchMedia('(min-width: 961px)');

  /* En pantallas anchas el índice siempre está abierto; en el celular empieza cerrado */
  function ajustarIndice() { toc.open = ancho.matches; }
  ajustarIndice();
  ancho.addEventListener('change', ajustarIndice);

  /* En el celular, al elegir una sección se cierra el índice */
  toc.addEventListener('click', e => {
    if (e.target.closest('a') && !ancho.matches) toc.open = false;
  });

  /* Al imprimir se abren las preguntas frecuentes para que salgan completas */
  let cerradas = [];
  addEventListener('beforeprint', () => {
    cerradas = Array.from(document.querySelectorAll('details.faq:not([open])'));
    cerradas.forEach(d => { d.open = true; });
  });
  addEventListener('afterprint', () => {
    cerradas.forEach(d => { d.open = false; });
    document.body.classList.remove('solo-chuleta');
  });

  /* Imprimir solo la chuleta */
  document.getElementById('imprimir').addEventListener('click', () => {
    document.body.classList.add('solo-chuleta');
    print();
  });
})();
