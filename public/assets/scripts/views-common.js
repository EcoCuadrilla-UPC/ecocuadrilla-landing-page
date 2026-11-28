/* ==========================================================================
   EcoCuadrilla · componentes y pantallas compartidas
   W01 Elegir rol · Alertas · mapa de la emergencia · campos de formulario
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Store;
  const A = window.App;
  const esc = A.esc;

  /* ---------- Componentes ---------- */
  function pageHead(opts) {
    return '<header class="page-head">' +
      '<div>' +
        (opts.crumb ? '<p class="page-head__crumb">' + opts.crumb + '</p>' : '') +
        '<h1>' + esc(opts.title) + '</h1>' +
        (opts.lead ? '<p class="page-head__lead">' + opts.lead + '</p>' : '') +
      '</div>' +
      (opts.actions ? '<div class="page-head__actions">' + opts.actions + '</div>' : '') +
    '</header>';
  }

  function notice(tone, ic, title, text, extra) {
    return '<div class="notice notice--' + tone + '"' + (tone === 'red' ? ' role="alert"' : '') + '>' + icon(ic) + '<div><b>' + title + '</b>' + (text ? '<p>' + text + '</p>' : '') + '</div>' + (extra || '') + '</div>';
  }

  /** Campo de texto con etiqueta, ayuda y mensaje de error accesibles. */
  function field(o) {
    const id = o.id || 'f-' + o.name;
    const describedBy = [o.hint ? id + '-hint' : '', id + '-msg'].filter(Boolean).join(' ');
    if (o.type === 'date' && !o.control) {
      // Fecha en español (dd/mm/aaaa) con calendario propio. El valor ISO viaja en el input oculto,
      // que conserva id, name y atributos data-* para que formularios y validaciones no cambien.
      return field(Object.assign({}, o, {
        id: id + '-text',
        control: '<div class="datefield">' +
          '<input class="input datefield__text' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '-text" type="text" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="dd/mm/aaaa" value="' + isoToEs(o.value) + '"' +
            (o.required ? ' aria-required="true"' : '') + (o.state === 'error' ? ' aria-invalid="true"' : '') + ' aria-describedby="' + id + '-msg">' +
          '<input type="hidden" class="datefield__value' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '" name="' + o.name + '" value="' + esc(o.value) + '"' + (o.attrs || '') + '>' +
          '<button type="button" class="datefield__btn" data-date-open aria-label="Abrir calendario" aria-haspopup="dialog">' + icon('calendar') + '</button>' +
        '</div>',
        msgId: id
      }));
    }
    if (o.type === 'time' && !o.control) {
      // Hora en formato de 24 h (HH:MM) con lista desplegable propia.
      return field(Object.assign({}, o, {
        id: id + '-text',
        control: '<div class="datefield timefield">' +
          '<input class="input datefield__text timefield__text' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '-text" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="hh:mm" value="' + esc(o.value) + '"' +
            (o.required ? ' aria-required="true"' : '') + (o.state === 'error' ? ' aria-invalid="true"' : '') + ' aria-describedby="' + id + '-msg">' +
          '<input type="hidden" class="datefield__value' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '" name="' + o.name + '" value="' + esc(o.value) + '"' + (o.attrs || '') + '>' +
          '<button type="button" class="datefield__btn" data-time-open aria-label="Elegir hora" aria-haspopup="listbox">' + icon('clock') + '</button>' +
        '</div>',
        msgId: id
      }));
    }
    const control = o.control || ('<input class="input' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '" name="' + o.name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.required ? ' required aria-required="true"' : '') +
      (o.state === 'error' ? ' aria-invalid="true"' : '') + ' aria-describedby="' + describedBy + '"' + (o.attrs || '') + '>');
    return '<div class="field' + (o.className ? ' ' + o.className : '') + '">' +
      '<label class="field__label" for="' + id + '">' + esc(o.label) + (o.required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' +
      (o.icon ? '<div class="input-wrap">' + control + icon(o.icon, 'input-wrap__icon') + '</div>' : control) +
      (o.hint ? '<p class="field__hint" id="' + (o.msgId || id) + '-hint">' + o.hint + '</p>' : '') +
      '<p class="field__msg' + (o.msgTone ? ' field__msg--' + o.msgTone : '') + '" id="' + (o.msgId || id) + '-msg" aria-live="polite">' + (o.msg || '') + '</p>' +
    '</div>';
  }

  function select(o) {
    const id = o.id || 'f-' + o.name;
    const options = (o.placeholder ? '<option value="">' + esc(o.placeholder) + '</option>' : '') + o.options.map((opt) => {
      const value = Array.isArray(opt) ? opt[0] : opt;
      const label = Array.isArray(opt) ? opt[1] : opt;
      return '<option value="' + esc(value) + '"' + (String(value) === String(o.value) ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
    return field(Object.assign({}, o, {
      control: '<div class="select-wrap"><select class="input' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '" name="' + o.name + '"' + (o.required ? ' required aria-required="true"' : '') + ' aria-describedby="' + id + '-msg"' + (o.attrs || '') + '>' + options + '</select>' + icon('chevron-down', 'select-wrap__icon') + '</div>'
    }));
  }

  /** Grupo de opciones exclusivas (radio) con aspecto de botones segmentados. */
  function segmented(o) {
    return '<fieldset class="segmented' + (o.className ? ' ' + o.className : '') + '">' +
      '<legend class="field__label">' + esc(o.label) + (o.required ? ' <span aria-hidden="true">*</span>' : '') + '</legend>' +
      '<div class="segmented__options">' + o.options.map((opt) => {
        const tone = o.tones ? o.tones[opt] : 'green';
        return '<label class="segmented__option segmented__option--' + tone + '"><input type="radio" name="' + o.name + '" value="' + esc(opt) + '"' + (opt === o.value ? ' checked' : '') + (o.change ? ' data-change="' + o.change + '"' : '') + '>' +
          '<span class="segmented__dot" aria-hidden="true"></span><span>' + esc(opt) + '</span>' + icon('check', 'segmented__check') + '</label>';
      }).join('') + '</div></fieldset>';
  }

  function checkChip(name, value, checked, opts) {
    opts = opts || {};
    return '<label class="chip"><input type="checkbox" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + (opts.change ? ' data-change="' + opts.change + '"' : '') + (opts.disabled ? ' disabled' : '') + '>' + icon('check') + '<span>' + esc(value) + '</span></label>';
  }

  /** Mapa ilustrado de la emergencia con un marcador por zona. */
  function zoneMap(zones, opts) {
    opts = opts || {};
    const pins = zones.map((z) => {
      const tone = A.TONES.zone[z.status] || 'blue';
      const tag = opts.action ? 'button type="button" data-action="' + opts.action + '" data-zone="' + z.id + '"' : 'span';
      const close = opts.action ? 'button' : 'span';
      return '<' + tag + ' class="map__pin map__pin--' + tone + (opts.selected === z.id ? ' is-selected' : '') + '" style="left:' + z.x + '%;top:' + z.y + '%">' + icon('pin', 'icon--sm') + '<span>' + esc(z.name) + '</span></' + close + '>';
    }).join('');
    return '<div class="map' + (opts.compact ? ' map--compact' : '') + '" role="img" aria-label="Mapa de la emergencia con ' + zones.length + ' zonas: ' + esc(zones.map((z) => z.name + ' (' + z.status + ')').join(', ')) + '">' +
      '<div class="map__sea"></div><div class="map__blob map__blob--a"></div><div class="map__blob map__blob--b"></div><div class="map__wetland"></div>' +
      '<ul class="map__legend" aria-hidden="true"><li class="t-green">Activa</li><li class="t-orange">Restringida</li><li class="t-red">No apta</li><li class="t-blue">Sin evaluación</li></ul>' +
      pins + '</div>';
  }

  function emptyState(ic, title, text) {
    return '<div class="empty">' + icon(ic, 'icon--lg') + '<b>' + title + '</b>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
  }

  /* ---------- W01 · Elegir rol ---------- */
  A.view('rol', {
    title: 'Elegir rol',
    render: function () {
      const cards = [
        { role: 'volunteer', initials: 'MQ', eyebrow: 'Voluntaria espontánea', name: 'María Quispe', text: 'Acaba de llegar a la emergencia y todavía no completa su capacitación.', items: ['Registrarte con tu experiencia', 'Completar la capacitación de seguridad', 'Ver tu tarea, tu zona y sus riesgos'], cta: 'Entrar como voluntaria', route: 'inicio' },
        { role: 'specialist', initials: 'JC', eyebrow: 'Especialista ambiental', name: 'Javier Castro', text: 'Evalúa las playas afectadas por el derrame y define cómo trabajar en ellas.', items: ['Registrar una zona y su nivel de riesgo', 'Definir riesgos, actividades y experiencia', 'Indicar el EPP obligatorio'], cta: 'Entrar como especialista', route: 'zonas' },
        { role: 'coordinator', initials: 'RP', eyebrow: 'Coordinadora de crisis', name: 'Rosa Paredes', text: 'Organiza a los voluntarios repartidos en 5 zonas de la emergencia.', items: ['Ver el panel y el estado de las zonas', 'Crear tareas y asignar voluntarios', 'Entregar y verificar el EPP'], cta: 'Entrar como coordinadora', route: 'panel' }
      ];
      return '<header class="public-bar"><a class="brand" href="index.html"><img src="assets/images/logo.svg" alt="" width="43" height="48"><span><b>Eco</b>Cuadrilla</span></a>' +
        '<a class="btn btn--ghost" href="index.html">Volver a la landing</a></header>' +
        '<main class="role-select" id="view" tabindex="-1">' +
          '<header class="role-select__head"><p class="eyebrow">Demo web</p><h1>¿Con qué rol quieres probar EcoCuadrilla?</h1>' +
          '<p>Usarás una emergencia simulada: derrame de hidrocarburos en las playas de Ventanilla. Puedes cambiar de rol cuando quieras desde el menú lateral.</p></header>' +
          '<div class="role-select__grid">' + cards.map((c) =>
            '<article class="card role-option">' +
              '<div class="role-option__who"><span class="avatar avatar--lg">' + c.initials + '</span><div><p class="eyebrow">' + c.eyebrow + '</p><h2>' + c.name + '</h2></div></div>' +
              '<p class="role-option__text">' + c.text + '</p>' +
              '<h3>Podrás probar</h3><ul class="check-list">' + c.items.map((i) => '<li>' + icon('check') + i + '</li>').join('') + '</ul>' +
              '<button class="btn btn--primary btn--block btn--lg" type="button" data-action="set-role" data-role="' + c.role + '" data-route="' + c.route + '">' + c.cta + icon('chevron-right') + '</button>' +
            '</article>').join('') +
          '</div>' +
          '<div class="notice notice--blue role-select__note">' + icon('info') + '<div><b>La demo usa datos simulados</b><p>No necesita un servidor: los cambios se guardan solo mientras la pestaña está abierta. Para probar el escaneo de QR y la falta de señal usa los botones «Simular escaneo» y «Simular sin conexión».</p></div>' +
          '<button class="btn btn--outline" type="button" data-action="reset-demo">Reiniciar datos</button></div>' +
        '</main>';
    }
  });

  /* ---------- Alertas (los tres roles) ---------- */
  A.view('alertas', {
    title: 'Alertas',
    onEnter: function () {
      const r = A.role();
      // Se marcan como leídas al salir de la pantalla, para que el usuario vea cuáles eran nuevas.
      this._seenBefore = S.state.seen[r.key] || 0;
      S.state.seen[r.key] = Date.now();
      S.save();
    },
    render: function () {
      const r = A.role();
      const list = S.alertsFor(r.key);
      const seenBefore = this._seenBefore || 0;
      const lead = r.key === 'specialist'
        ? 'Avisos que publicaste para coordinadores y voluntarios.'
        : r.key === 'volunteer' ? 'Cambios importantes de seguridad y de tu tarea.' : 'Cambios de riesgo, de zonas y de asignaciones.';
      const items = (r.key === 'specialist' ? S.state.alerts.slice().sort((a, b) => b.at - a.at) : list).map((a) => {
        const z = a.zoneId ? S.zone(a.zoneId) : null;
        const tone = a.kind === 'risk' ? 'red' : a.kind === 'task' ? 'green' : 'blue';
        const ic = a.kind === 'risk' ? 'alert' : a.kind === 'task' ? 'clipboard' : 'info';
        const isNew = r.key !== 'specialist' && a.at > seenBefore;
        return '<li class="card alert-item alert-item--' + tone + '">' +
          '<span class="alert-item__icon">' + icon(ic) + '</span>' +
          '<div class="alert-item__body">' +
            '<p class="alert-item__meta">' + (isNew ? '<span class="badge badge--blue">Nueva</span>' : '') + '<time datetime="' + new Date(a.at).toISOString() + '">' + A.ago(a.at) + ' · ' + A.dayTime(a.at) + '</time></p>' +
            '<h2>' + esc(a.title) + '</h2>' +
            '<p class="alert-item__msg">' + esc(a.message) + '</p>' +
            '<p class="alert-item__from">' + (z ? icon('pin', 'icon--sm') + esc(z.name) + ' · ' : '') + 'Publicado por ' + esc(a.by) + '</p>' +
          '</div></li>';
      }).join('');
      return pageHead({ crumb: 'Alertas', title: 'Alertas', lead: lead }) +
        (items ? '<ul class="alert-list">' + items + '</ul>' : '<div class="card">' + emptyState('bell', 'No tienes alertas', 'Cuando el especialista o el coordinador publiquen un cambio, lo verás aquí.') + '</div>');
    }
  });

  /* ---------- Campo de fecha en español con calendario propio ---------- */
  const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  const pad = (n) => String(n).padStart(2, '0');
  const toIso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function isoToEs(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '';
  }
  function esToIso(text) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text || '');
    if (!m) return '';
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? toIso(d) : '';
  }
  function parseIso(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  }

  /** Copia el valor al input oculto y avisa a los manejadores data-input / data-change. */
  function commitDate(wrap, iso) {
    const hidden = wrap.querySelector('.datefield__value');
    if (hidden.value === iso) return;
    hidden.value = iso;
    hidden.dispatchEvent(new Event('input', { bubbles: true }));
    hidden.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Máscara dd/mm/aaaa mientras se escribe (fase de captura: corre antes que la delegación).
  document.addEventListener('input', (event) => {
    const text = event.target.closest('.datefield__text');
    if (!text) return;
    if (text.classList.contains('timefield__text')) {
      const t = text.value.replace(/\D/g, '').slice(0, 4);
      text.value = t.slice(0, 2) + (t.length > 2 ? ':' + t.slice(2) : '');
      const ok = /^([01]\d|2[0-3]):[0-5]\d$/.test(text.value);
      commitDate(text.closest('.datefield'), ok ? text.value : '');
      return;
    }
    const digits = text.value.replace(/\D/g, '').slice(0, 8);
    text.value =digits.slice(0, 2) + (digits.length > 2 ? '/' + digits.slice(2, 4) : '') + (digits.length > 4 ? '/' + digits.slice(4) : '');
    commitDate(text.closest('.datefield'), esToIso(text.value));
  }, true);

  let picker = null;
  function closePicker(focus) {
    if (!picker) return;
    const wrap = picker.wrap;
    picker.el.remove();
    wrap.classList.remove('is-open');
    wrap.querySelector('.datefield__btn').setAttribute('aria-expanded', 'false');
    picker = null;
    if (focus) wrap.querySelector('.datefield__text').focus();
  }

  function renderPicker() {
    const view = picker.view;
    const selected = picker.wrap.querySelector('.datefield__value').value;
    const today = toIso(new Date());
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7)); // la semana empieza el lunes
    let days = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toIso(d);
      const cls = ['datepicker__day', d.getMonth() !== view.getMonth() ? 'is-outside' : '', iso === today ? 'is-today' : '', iso === selected ? 'is-selected' : ''].filter(Boolean).join(' ');
      days += '<button type="button" class="' + cls + '" data-day="' + iso + '" aria-label="' + d.getDate() + ' de ' + MONTHS[d.getMonth()].toLowerCase() + ' de ' + d.getFullYear() + '"' + (iso === selected ? ' aria-pressed="true"' : '') + '>' + d.getDate() + '</button>';
    }
    const thisYear = new Date().getFullYear();
    let years = '';
    for (let y = thisYear + 2; y >= 1940; y--) years += '<option value="' + y + '"' + (y === view.getFullYear() ? ' selected' : '') + '>' + y + '</option>';
    picker.el.innerHTML =
      '<div class="datepicker__head">' +
        '<button type="button" class="datepicker__nav" data-month="-1" aria-label="Mes anterior">' + icon('chevron-left') + '</button>' +
        '<div class="datepicker__selects">' +
          '<select class="datepicker__select" data-pick="month" aria-label="Mes">' + MONTHS.map((m, i) => '<option value="' + i + '"' + (i === view.getMonth() ? ' selected' : '') + '>' + m + '</option>').join('') + '</select>' +
          '<select class="datepicker__select" data-pick="year" aria-label="Año">' + years + '</select>' +
        '</div>' +
        '<button type="button" class="datepicker__nav" data-month="1" aria-label="Mes siguiente">' + icon('chevron-right') + '</button>' +
      '</div>' +
      '<div class="datepicker__grid" role="grid">' + WEEKDAYS.map((w) => '<span class="datepicker__wd" aria-hidden="true">' + w + '</span>').join('') + days + '</div>' +
      '<div class="datepicker__foot"><button type="button" class="datepicker__link" data-clear>Borrar</button><button type="button" class="datepicker__link" data-day="' + today + '">Hoy</button></div>';
  }

  function openPicker(wrap) {
    closePicker();
    const el = document.createElement('div');
    el.className = 'datepicker';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Elegir fecha');
    const current = parseIso(wrap.querySelector('.datefield__value').value) || new Date();
    picker = { wrap: wrap, el: el, view: new Date(current.getFullYear(), current.getMonth(), 1) };
    wrap.appendChild(el);
    wrap.classList.add('is-open');
    wrap.querySelector('.datefield__btn').setAttribute('aria-expanded', 'true');
    renderPicker();
    // Si no cabe debajo, se abre hacia arriba.
    const rect = el.getBoundingClientRect();
    el.classList.toggle('datepicker--up', rect.bottom > window.innerHeight - 8 && wrap.getBoundingClientRect().top > rect.height + 8);
    (el.querySelector('.is-selected') || el.querySelector('.is-today') || el.querySelector('.datepicker__day:not(.is-outside)')).focus();

    el.addEventListener('click', (event) => {
      event.stopPropagation(); // el contenido se redibuja: que el cierre por clic externo no lo confunda
      const nav = event.target.closest('[data-month]');
      const day = event.target.closest('[data-day]');
      if (nav) { picker.view.setMonth(picker.view.getMonth() + Number(nav.dataset.month)); renderPicker(); el.querySelector('[data-month="' + nav.dataset.month + '"]').focus(); }
      else if (day) { wrap.querySelector('.datefield__text').value = isoToEs(day.dataset.day); commitDate(wrap, day.dataset.day); closePicker(true); }
      else if (event.target.closest('[data-clear]')) { wrap.querySelector('.datefield__text').value = ''; commitDate(wrap, ''); closePicker(true); }
    });
    el.addEventListener('change', (event) => {
      event.stopPropagation();
      const sel = event.target.closest('[data-pick]');
      if (!sel) return;
      if (sel.dataset.pick === 'month') picker.view.setMonth(Number(sel.value)); else picker.view.setFullYear(Number(sel.value));
      renderPicker();
      el.querySelector('[data-pick="' + sel.dataset.pick + '"]').focus();
    });
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePicker(true); return; }
      const day = event.target.closest('.datepicker__day');
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
      if (!day || !step) return;
      event.preventDefault();
      const d = parseIso(day.dataset.day);
      d.setDate(d.getDate() + step);
      if (d.getMonth() !== picker.view.getMonth()) { picker.view = new Date(d.getFullYear(), d.getMonth(), 1); renderPicker(); }
      const next = el.querySelector('.datepicker__day[data-day="' + toIso(d) + '"]');
      if (next) next.focus();
    });
  }

  /** Lista de horas cada 30 minutos, de 05:00 a 22:00. */
  function openTimeList(wrap) {
    closePicker();
    const current = wrap.querySelector('.datefield__value').value;
    const el = document.createElement('div');
    el.className = 'datepicker timelist';
    el.setAttribute('role', 'listbox');
    el.setAttribute('aria-label', 'Elegir hora');
    let opts = '';
    for (let m = 5 * 60; m <= 22 * 60; m += 30) {
      const t = pad(Math.floor(m / 60)) + ':' + pad(m % 60);
      opts += '<button type="button" role="option" class="timelist__opt' + (t === current ? ' is-selected' : '') + '" aria-selected="' + (t === current) + '" data-time="' + t + '">' + t + '</button>';
    }
    el.innerHTML = opts;
    picker = { wrap: wrap, el: el };
    wrap.appendChild(el);
    wrap.classList.add('is-open');
    wrap.querySelector('.datefield__btn').setAttribute('aria-expanded', 'true');
    const rect = el.getBoundingClientRect();
    el.classList.toggle('datepicker--up', rect.bottom > window.innerHeight - 8 && wrap.getBoundingClientRect().top > rect.height + 8);
    const sel = el.querySelector('.is-selected') || el.querySelector('[data-time="08:00"]');
    el.scrollTop = sel.offsetTop - el.clientHeight / 2 + sel.offsetHeight / 2;
    sel.focus({ preventScroll: true });
    el.addEventListener('click', (event) => {
      event.stopPropagation();
      const opt = event.target.closest('[data-time]');
      if (!opt) return;
      wrap.querySelector('.datefield__text').value = opt.dataset.time;
      commitDate(wrap, opt.dataset.time);
      closePicker(true);
    });
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePicker(true); return; }
      const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const list = [...el.querySelectorAll('.timelist__opt')];
      const next = list[Math.min(list.length - 1, Math.max(0, list.indexOf(document.activeElement) + step))];
      if (next) next.focus();
    });
  }

  document.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-date-open]');
    if (btn) { const wrap = btn.closest('.datefield'); if (picker && picker.wrap === wrap) closePicker(true); else openPicker(wrap); return; }
    const tbtn = event.target.closest('[data-time-open]');
    if (tbtn) { const wrap = tbtn.closest('.datefield'); if (picker && picker.wrap === wrap) closePicker(true); else openTimeList(wrap); return; }
    if (picker && !picker.wrap.contains(event.target)) closePicker();
  });
  document.addEventListener('keydown', (event) => {
    const text = event.target.closest && event.target.closest('.datefield__text');
    if (text && event.key === 'ArrowDown' && event.altKey) { event.preventDefault(); const w = text.closest('.datefield'); if (w.classList.contains('timefield')) openTimeList(w); else openPicker(w); }
  });

  window.UI = { pageHead: pageHead, notice: notice, field: field, select: select, segmented: segmented, checkChip: checkChip, zoneMap: zoneMap, emptyState: emptyState };
})();
