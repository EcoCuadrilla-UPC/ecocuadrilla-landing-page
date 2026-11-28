/* ==========================================================================
   EcoCuadrilla · demo web
   Carcasa de la aplicación, enrutador por hash, ayudantes de interfaz
   y registro de acciones. Las pantallas se definen en views-*.js.
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Store;
  const root = document.getElementById('app');
  const dialogEl = document.getElementById('dialog');
  const toastEl = document.getElementById('toast');

  /* ---------- Roles ---------- */
  const ROLES = {
    volunteer: {
      key: 'volunteer', param: 'voluntario', name: 'María Quispe', label: 'Voluntaria', tag: 'Voluntaria', initials: 'MQ', home: 'inicio',
      nav: [['inicio', 'Inicio', 'home'], ['registro', 'Mi registro', 'user'], ['capacitacion', 'Capacitación', 'cap'], ['mi-tarea', 'Mi tarea', 'clipboard'], ['mi-qr', 'Mi código QR', 'qr'], ['alertas', 'Alertas', 'bell']]
    },
    specialist: {
      key: 'specialist', param: 'especialista', name: 'Javier Castro', label: 'Especialista ambiental', tag: 'Especialista', initials: 'JC', home: 'zonas',
      nav: [['inicio-especialista', 'Inicio', 'home'], ['zonas', 'Zonas', 'map'], ['zona', 'Riesgos', 'alert'], ['recomendaciones', 'Recomendaciones', 'shield'], ['alertas', 'Alertas', 'bell']]
    },
    coordinator: {
      key: 'coordinator', param: 'coordinador', name: 'Rosa Paredes', label: 'Coordinadora de crisis', tag: 'Coordinadora', initials: 'RP', home: 'panel',
      nav: [['panel', 'Panel', 'chart'], ['voluntarios', 'Voluntarios', 'users'], ['tareas', 'Tareas', 'clipboard'], ['epp', 'EPP', 'helmet'], ['accesos', 'Ingresos y salidas', 'log-in'], ['sincronizacion', 'Sincronización', 'refresh'], ['zonas', 'Zonas', 'map'], ['alertas', 'Alertas', 'bell']]
    }
  };

  /* ---------- Ayudantes de formato ---------- */
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function time(ts) { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function day(ts) {
    const d = new Date(ts); const now = new Date(); const yesterday = new Date(); yesterday.setDate(now.getDate() - 1);
    if (sameDay(d, now)) return 'Hoy';
    if (sameDay(d, yesterday)) return 'Ayer';
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  }
  function dayTime(ts) { return day(ts) + ' ' + time(ts); }
  function ago(ts) {
    const min = Math.round((Date.now() - ts) / 60000);
    if (min < 1) return 'hace un momento';
    if (min < 60) return 'hace ' + min + ' min';
    const h = Math.floor(min / 60);
    if (h < 24) return 'hace ' + h + ' h';
    return day(ts);
  }
  function duration(ts) {
    const min = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (min < 60) return min + ' min';
    return Math.floor(min / 60) + ' h ' + pad(min % 60) + ' min';
  }
  function dateLabel(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const prefix = sameDay(date, new Date()) ? 'Hoy · ' : '';
    return prefix + d + ' ' + MONTHS[m - 1];
  }
  function initials(name) { return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase(); }
  function joinList(items) { return items.length <= 1 ? items.join('') : items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1]; }

  const TONES = {
    zone: { 'Activa': 'green', 'Restringida': 'orange', 'No apta': 'red', 'Sin evaluación': 'blue' },
    risk: { 'Bajo': 'green', 'Medio': 'orange', 'Alto': 'red', 'Sin evaluar': 'gray' },
    volunteer: { 'Disponible': 'green', 'Asignada': 'blue', 'Asignado': 'blue', 'En zona': 'gray' }
  };
  function badge(text, tone, extra) { return '<span class="badge badge--' + (tone || 'gray') + (extra ? ' ' + extra : '') + '">' + esc(text) + '</span>'; }
  function zoneBadge(z) { return badge(z.status, TONES.zone[z.status]); }
  function riskBadge(level) { return badge(level, TONES.risk[level]); }

  /* ---------- Avisos y diálogos ---------- */
  let toastTimer;
  function toast(message, tone) {
    toastEl.textContent = message;
    toastEl.className = 'toast' + (tone ? ' toast--' + tone : '');
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 4500);
  }

  let dialogSubmit = null;
  /**
   * Abre un diálogo nativo. opts: { title, subtitle, body, submit, cancel, onSubmit(form) → false para no cerrar, wide }
   */
  function dialog(opts) {
    dialogSubmit = opts.onSubmit || null;
    dialogEl.classList.toggle('dialog--wide', !!opts.wide);
    // Cabecera de marca (azul, como la barra superior) salvo en diálogos «plain».
    dialogEl.classList.toggle('dialog--brand', !opts.plain);
    dialogEl.innerHTML =
      '<form class="dialog__form" method="dialog" novalidate>' +
        '<header class="dialog__head">' + (!opts.plain ? '<span class="dialog__icon" aria-hidden="true">' + icon(opts.icon || 'info') + '</span>' : '') + '<div class="dialog__titles"><h2 id="dialog-title">' + esc(opts.title) + '</h2>' + (opts.subtitle ? '<p>' + esc(opts.subtitle) + '</p>' : '') + '</div>' +
        '<button class="icon-btn" type="button" data-action="dialog-close" aria-label="Cerrar">' + icon('x') + '</button></header>' +
        '<div class="dialog__body">' + opts.body + '</div>' +
        ((opts.submit || opts.cancel !== false) ? '<footer class="dialog__foot">' +
          (opts.cancel !== false ? '<button class="btn btn--ghost" type="button" data-action="dialog-close">' + esc(opts.cancel || (opts.submit ? 'Cancelar' : 'Cerrar')) + '</button>' : '') +
          (opts.submit ? '<button class="btn btn--primary" type="submit">' + opts.submit + '</button>' : '') +
        '</footer>' : '') +
      '</form>';
    dialogEl.setAttribute('aria-labelledby', 'dialog-title');
    if (!dialogEl.open) dialogEl.showModal();
    const first = dialogEl.querySelector('.dialog__body input:not([type=hidden]):not([type=checkbox]):not([type=radio]), .dialog__body select, .dialog__body textarea');
    if (first) first.focus();
    if (opts.after) opts.after(dialogEl);
  }
  function closeDialog() { if (dialogEl.open) dialogEl.close(); dialogSubmit = null; }
  dialogEl.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!dialogSubmit) { closeDialog(); return; }
    const result = dialogSubmit(event.target);
    if (result !== false) closeDialog();
  });
  dialogEl.addEventListener('click', (event) => { if (event.target === dialogEl) closeDialog(); });

  /* ---------- Acciones delegadas ---------- */
  const actions = {};
  function on(name, handler) { actions[name] = handler; }
  function run(name, el, event) {
    const handler = actions[name];
    if (handler) handler(el, event);
  }
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') {
      if (el && el.dataset.blocked) run(el.dataset.blocked, el, event);
      return;
    }
    if (el.tagName === 'A' && el.getAttribute('href') === '#') event.preventDefault();
    run(el.dataset.action, el, event);
  });
  document.addEventListener('change', (event) => { const el = event.target.closest('[data-change]'); if (el) run(el.dataset.change, el, event); });
  document.addEventListener('input', (event) => { const el = event.target.closest('[data-input]'); if (el) run(el.dataset.input, el, event); });
  document.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-submit]');
    if (!form) return;
    event.preventDefault();
    run(form.dataset.submit, form, event);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') root.classList.remove('is-nav-open');
  });

  /* ---------- Vistas y enrutamiento ---------- */
  const views = {};
  function view(key, definition) { views[key] = definition; }

  function currentRoute() { return (location.hash.replace(/^#\/?/, '') || '').split('?')[0]; }
  function go(route) {
    if (currentRoute() === route) render();
    else location.hash = '/' + route;
  }
  function role() { return ROLES[S.state.role] || null; }

  function setRole(key, route) {
    S.state.role = key;
    S.save();
    go(route || ROLES[key].home);
  }

  let lastRoute = null;
  function render() {
    const routeKey = currentRoute();
    const r = role();
    if (routeKey === 'rol') { renderPublic(); return; }
    if (!r) { location.replace('#/rol'); return; }
    if (!views[routeKey]) { go(r.home); return; }
    const v = views[routeKey];
    if (v.roles && !v.roles.includes(r.key)) { go(r.home); return; }

    if (v.onEnter && lastRoute !== routeKey) v.onEnter();
    const keepScroll = lastRoute === routeKey ? window.scrollY : 0;
    root.className = 'app' + (root.classList.contains('is-nav-open') && lastRoute === routeKey ? ' is-nav-open' : '');
    root.innerHTML = shell(r, v, routeKey);
    const main = document.getElementById('view');
    main.innerHTML = (v.ownOfflineBanner ? '' : offlineBanner(r)) + v.render();
    hydrateIcons(root);
    if (v.after) v.after(main);
    document.title = (v.title || 'Demo') + ' · EcoCuadrilla';
    window.scrollTo(0, keepScroll);
    if (lastRoute !== routeKey) { main.focus({ preventScroll: true }); }
    lastRoute = routeKey;
  }

  /** Vuelve a pintar la vista actual tras guardar el estado. */
  function update() { S.save(); render(); }

  function renderPublic() {
    root.className = 'app app--public';
    root.innerHTML = views.rol.render();
    hydrateIcons(root);
    document.title = 'Elegir rol · EcoCuadrilla';
    window.scrollTo(0, 0);
    lastRoute = 'rol';
  }

  function shell(r, v, routeKey) {
    const active = v.parent || routeKey;
    const st = S.state;
    const unread = S.unreadAlerts(r.key);
    const pending = S.pendingRecords().length;
    const nav = r.nav.map(([key, label, ic]) => {
      let count = '';
      if (key === 'alertas' && unread) count = '<span class="nav__count">' + unread + '</span>';
      if (key === 'sincronizacion' && pending) count = '<span class="nav__count">' + pending + '</span>';
      return '<li><a class="nav__link" href="#/' + key + '"' + (key === active ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + label + '</span>' + count + '</a></li>';
    }).join('');

    return '' +
      '<a class="skip-link" href="#view">Saltar al contenido</a>' +
      '<aside class="sidebar" aria-label="Menú de la demo">' +
        '<a class="brand brand--sm brand--light sidebar__brand" href="index.html" aria-label="EcoCuadrilla, volver a la landing"><img src="assets/images/logo-white.svg" alt="" width="29" height="32"><span>EcoCuadrilla</span></a>' +
        '<div class="role-card">' +
          '<span class="avatar">' + r.initials + '</span>' +
          '<div><small>' + esc(r.tag) + '</small><b>' + esc(r.name) + '</b></div>' +
          '<a class="icon-btn" href="#/rol" aria-label="Cambiar de rol" title="Cambiar de rol">' + icon('swap') + '</a>' +
        '</div>' +
        '<nav aria-label="Secciones"><ul class="nav">' + nav + '</ul></nav>' +
        '<a class="sidebar__back" href="index.html">' + icon('arrow-left', 'icon--sm') + 'Volver a la landing</a>' +
      '</aside>' +
      '<div class="sidebar-scrim" data-action="nav-close"></div>' +
      '<div class="app__main">' +
        '<header class="topbar">' +
          '<button class="icon-btn topbar__menu" type="button" data-action="nav-open" aria-label="Abrir menú">' + icon('menu') + '</button>' +
          '<div class="topbar__emergency"><span class="topbar__drop">' + icon('droplet') + '</span><div><small>Emergencia activa</small><b>Derrame de hidrocarburos · Ventanilla</b></div></div>' +
          '<div class="topbar__tools">' +
            '<span class="conn ' + (st.offline ? 'conn--off' : 'conn--on') + '" role="status">' + (st.offline ? 'Sin conexión' : 'En línea') + '</span>' +
            '<label class="switch"><input type="checkbox" role="switch" data-change="toggle-offline"' + (st.offline ? ' checked' : '') + '><span class="switch__track" aria-hidden="true"></span><span class="switch__label">Simular sin conexión</span></label>' +
            '<a class="icon-btn topbar__bell" href="#/alertas" aria-label="Alertas' + (unread ? ', ' + unread + ' sin leer' : '') + '">' + icon('bell') + (unread ? '<span class="dot"></span>' : '') + '</a>' +
            '<div class="topbar__user"><span class="avatar avatar--sm">' + r.initials + '</span><div><b>' + esc(r.name) + '</b><small>' + esc(r.label) + '</small></div></div>' +
          '</div>' +
        '</header>' +
        '<main class="view" id="view" tabindex="-1"></main>' +
      '</div>';
  }

  function offlineBanner(r) {
    const st = S.state;
    if (!st.offline) return '';
    const text = r.key === 'coordinator'
      ? 'Los ingresos y salidas se guardan en este dispositivo y se enviarán cuando vuelva la señal.'
      : 'Puedes consultar tu tarea, las indicaciones básicas y tu código QR.';
    return '<div class="notice notice--dark" role="status">' + icon('wifi-off') + '<div><b>Sin conexión · datos guardados a las ' + time(st.offlineSince || Date.now()) + '</b><p>' + text + '</p></div></div>';
  }

  /* ---------- Acciones globales ---------- */
  on('nav-open', () => { root.classList.add('is-nav-open'); const link = root.querySelector('.nav__link'); if (link) link.focus(); });
  on('nav-close', () => root.classList.remove('is-nav-open'));
  on('dialog-close', closeDialog);
  on('go', (el) => go(el.dataset.route));
  on('set-role', (el) => setRole(el.dataset.role, el.dataset.route));
  on('toggle-offline', (el) => {
    const st = S.state;
    st.offline = el.checked;
    if (st.offline) {
      st.offlineSince = Date.now();
      toast('Modo sin conexión: los datos se guardan en este dispositivo.');
      update();
    } else {
      update();
      if (S.pendingRecords().length && window.App.startSync) {
        toast('En línea. Enviando los registros pendientes…');
        window.App.startSync();
      } else {
        toast('Conexión restablecida.');
      }
    }
  });
  on('reset-demo', () => {
    S.reset();
    toast('La demo volvió a sus datos iniciales.');
    location.hash = '/rol';
    render();
  });

  window.addEventListener('hashchange', () => { root.classList.remove('is-nav-open'); render(); });

  window.App = {
    ROLES: ROLES, esc: esc, time: time, day: day, dayTime: dayTime, ago: ago, duration: duration, dateLabel: dateLabel, initials: initials, joinList: joinList,
    TONES: TONES, badge: badge, zoneBadge: zoneBadge, riskBadge: riskBadge,
    toast: toast, dialog: dialog, closeDialog: closeDialog, on: on, view: view, go: go, role: role, setRole: setRole, render: render, update: update
  };

  /* Arranque, después de que se registren todas las vistas. */
  window.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('rol');
    const match = Object.values(ROLES).find((r) => r.param === wanted);
    if (match) {
      S.state.role = match.key;
      S.save();
      history.replaceState(null, '', location.pathname + '#/' + match.home);
    }
    render();
  });
})();
