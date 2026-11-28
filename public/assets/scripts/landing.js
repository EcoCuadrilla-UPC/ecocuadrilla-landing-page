/* EcoCuadrilla · interacción de la landing page */
(function () {
  'use strict';

  hydrateIcons(document);

  const toastEl = document.getElementById('toast');
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 4000);
  }

  /* Menú móvil */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('menu-principal');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    toggle.innerHTML = icon(open ? 'x' : 'menu');
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') setMenu(false); });

  /* Enlace activo según la sección visible */
  const links = Array.from(document.querySelectorAll('.site-nav__links a'));
  const sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (section) { observer.observe(section); });
  }

  /* Botones de descarga y video del equipo: archivos pendientes del equipo */
  document.querySelectorAll('[data-download]').forEach(function (button) {
    button.addEventListener('click', function () { toast('El APK para Android estará disponible al cierre del Sprint. Mientras tanto, prueba la demo web.'); });
  });
  const teamVideo = document.querySelector('[data-team-video]');
  if (teamVideo) teamVideo.addEventListener('click', function () { toast('El video «About the Team» se publicará junto con la entrega final.'); });
})();
