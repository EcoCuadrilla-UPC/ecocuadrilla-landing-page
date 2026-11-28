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
    const control = o.control || ('<input class="input' + (o.state ? ' is-' + o.state : '') + '" id="' + id + '" name="' + o.name + '" type="' + (o.type || 'text') + '" value="' + esc(o.value) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.required ? ' required aria-required="true"' : '') +
      (o.state === 'error' ? ' aria-invalid="true"' : '') + ' aria-describedby="' + describedBy + '"' + (o.attrs || '') + '>');
    return '<div class="field' + (o.className ? ' ' + o.className : '') + '">' +
      '<label class="field__label" for="' + id + '">' + esc(o.label) + (o.required ? ' <span aria-hidden="true">*</span>' : '') + '</label>' +
      (o.icon ? '<div class="input-wrap">' + control + icon(o.icon, 'input-wrap__icon') + '</div>' : control) +
      (o.hint ? '<p class="field__hint" id="' + id + '-hint">' + o.hint + '</p>' : '') +
      '<p class="field__msg' + (o.msgTone ? ' field__msg--' + o.msgTone : '') + '" id="' + id + '-msg" aria-live="polite">' + (o.msg || '') + '</p>' +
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

  window.UI = { pageHead: pageHead, notice: notice, field: field, select: select, segmented: segmented, checkChip: checkChip, zoneMap: zoneMap, emptyState: emptyState };
})();
