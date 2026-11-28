/* ==========================================================================
   EcoCuadrilla · pantallas del especialista ambiental (Javier Castro)
   Inicio · Zonas afectadas (W07, también para coordinación) · Riesgos y
   condiciones (W08) · Comunicar actualización (W09) · Recomendaciones
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Store;
  const A = window.App;
  const U = window.UI;
  const esc = A.esc;
  const SPEC = ['specialist'];

  const ui = { zoneErrors: {}, newZoneRisk: 'Medio', lastZone: null, activity: null, draft: null };
  const ZONE_TONES = { 'Activa': 'green', 'Restringida': 'orange', 'No apta': 'red' };
  const RISK_TONES = { 'Bajo': 'green', 'Medio': 'orange', 'Alto': 'red' };

  function insideCount(zoneId) { return S.state.volunteers.filter((v) => v.inside && v.inside.zoneId === zoneId).length; }
  function groupsIn(zoneId) { return Array.from(new Set(S.state.tasks.filter((t) => t.zoneId === zoneId).map((t) => t.group.replace('Grupo ', '')))); }
  function zoneUpdatedLabel(z) {
    if (z.changed) return A.badge('Actualizada ' + A.ago(z.updatedAt).replace('hace un momento', 'ahora'), 'blue');
    return '<span class="muted">' + A.day(z.updatedAt) + ' ' + A.time(z.updatedAt) + '</span>';
  }
  function permittedCount(z) { return z.activities.filter((a) => a.allowed).length; }

  /* ======================================================================
     Inicio · Especialista (M44)
     ====================================================================== */
  A.view('inicio-especialista', {
    roles: SPEC, title: 'Inicio',
    render: function () {
      const zones = S.state.zones;
      const count = (status) => zones.filter((z) => z.status === status).length;
      const attention = zones.filter((z) => z.status !== 'Activa');
      const recent = S.state.alerts.slice().sort((a, b) => b.at - a.at).slice(0, 3);
      return U.pageHead({ crumb: 'Inicio', title: 'Hola, Javier', lead: 'Estado de las zonas evaluadas en la emergencia.', actions: '<button class="btn btn--primary" type="button" data-action="open-communicate">Comunicar actualización' + icon('bell') + '</button>' }) +
        '<div class="stats">' +
          ['Activa', 'Restringida', 'No apta', 'Sin evaluación'].map((s) => '<div class="card stat"><p class="stat__label">' + A.badge(s === 'Activa' ? 'Activas' : s === 'Restringida' ? 'Restringidas' : s === 'No apta' ? 'No aptas' : 'Sin evaluación', A.TONES.zone[s]) + '</p><p class="stat__value">' + count(s) + '</p><p class="muted">zonas</p></div>').join('') +
        '</div>' +
        '<div class="grid grid--2-1">' +
          '<section class="card"><header class="card__head"><h2 class="card__title">Zonas que requieren atención</h2><a class="link" href="#/zonas">Ver todas</a></header>' +
            '<ul class="zone-rows">' + attention.map((z) => '<li><button type="button" data-action="open-zone" data-zone="' + z.id + '"><span class="zone-rows__icon zone-rows__icon--' + A.TONES.zone[z.status] + '">' + icon('map') + '</span><span><b>' + esc(z.name) + '</b><small>' + insideCount(z.id) + ' dentro · riesgo ' + esc(z.risk.toLowerCase()) + '</small></span>' + A.zoneBadge(z) + icon('chevron-right') + '</button></li>').join('') + '</ul></section>' +
          '<section class="card"><h2 class="card__title">Últimos avisos publicados</h2><ul class="mini-alerts">' + recent.map((a) => '<li><b>' + esc(a.title) + '</b><small>' + A.ago(a.at) + '</small></li>').join('') + '</ul>' +
            '<a class="btn btn--outline btn--block" href="#/recomendaciones">' + icon('shield') + 'Editar instrucciones de seguridad</a></section>' +
        '</div>';
    }
  });

  /* ======================================================================
     Zonas afectadas (W07) · especialista registra · coordinación consulta
     ====================================================================== */
  function zonesTable(zones, coordinator) {
    return '<div class="table-wrap"><table class="table">' +
      '<caption class="sr-only">Zonas registradas</caption>' +
      '<thead><tr><th scope="col">Zona</th><th scope="col">Riesgo</th><th scope="col">Estado</th>' + (coordinator ? '<th scope="col">Riesgos activos</th><th scope="col">Dentro</th>' : '') + '<th scope="col">Actualizado</th></tr></thead><tbody>' +
      zones.map((z) => '<tr><th scope="row"><button class="table__link" type="button" data-action="open-zone" data-zone="' + z.id + '">' + icon('pin', 'icon--sm t-' + (A.TONES.zone[z.status] || 'blue')) + esc(z.name) + '</button>' + (z.status === 'No apta' ? '<small class="t-red">Actividades suspendidas</small>' : '') + '</th>' +
        '<td>' + A.riskBadge(z.risk) + '</td><td>' + A.zoneBadge(z) + '</td>' +
        (coordinator ? '<td>' + (z.risks.length ? esc(z.risks.map((k) => k.name).join(', ')) : '<span class="muted">—</span>') + '</td><td>' + insideCount(z.id) + '</td>' : '') +
        '<td>' + zoneUpdatedLabel(z) + '</td></tr>').join('') +
      '</tbody></table></div>';
  }

  A.view('zonas', {
    roles: ['specialist', 'coordinator'], title: 'Zonas',
    render: function () {
      const zones = S.state.zones;
      const isCoord = A.role().key === 'coordinator';
      const mapCard = '<section class="card" aria-labelledby="zones-title"><header class="card__head"><h2 class="card__title" id="zones-title">Zonas registradas</h2><span class="muted">' + zones.length + ' zonas</span></header>' +
        U.zoneMap(zones, { action: 'open-zone' }) + zonesTable(zones, isCoord) + '</section>';

      if (isCoord) {
        const changed = zones.filter((z) => z.changed);
        return U.pageHead({ crumb: 'Zonas', title: 'Estado general de las zonas', lead: 'Dónde se están realizando actividades y qué zonas tienen restricciones.' }) +
          (changed.length ? U.notice('blue', 'info', changed.length === 1 ? 'El especialista actualizó una zona' : 'El especialista actualizó ' + changed.length + ' zonas', esc(changed.map((z) => z.name + ': ' + z.status.toLowerCase()).join(' · ')) + '.') : '') +
          mapCard;
      }

      const e = ui.zoneErrors;
      const risk = ui.newZoneRisk;
      const registered = ui.lastZone ? S.zone(ui.lastZone) : null;
      return U.pageHead({ crumb: 'Zonas', title: 'Zonas afectadas', lead: 'Registra las zonas de la emergencia y define su nivel de riesgo.' }) +
        (registered ? U.notice('green', 'check-circle', 'Zona registrada: ' + esc(registered.name), 'Ya está disponible para evaluación. Continúa añadiendo sus riesgos.', '<button class="btn btn--primary btn--sm" type="button" data-action="open-zone" data-zone="' + registered.id + '">Añadir riesgos' + icon('chevron-right') + '</button>') : '') +
        '<div class="grid grid--2-1 grid--top">' + mapCard +
          '<form class="card form" data-submit="zone-create" novalidate aria-labelledby="new-zone-title">' +
            '<h2 class="card__title" id="new-zone-title">Nueva zona afectada</h2>' +
            '<div id="zone-form-msg" aria-live="assertive">' + (e.name ? U.notice('red', 'alert', 'No se registró la zona', esc(e.name)) : '') + '</div>' +
            U.field({ name: 'zoneName', label: 'Nombre de la zona', required: true, placeholder: 'Ej.: Playa Ventanilla sur', state: e.name ? 'error' : '', msg: e.name || '', attrs: ' data-input="zone-clear" maxlength="60"' }) +
            U.field({ name: 'coords', label: 'Ubicación', required: true, placeholder: 'Latitud, longitud', icon: 'pin', className: 'show-icon', state: e.coords ? 'error' : '', msg: e.coords || '', hint: '<button class="link" type="button" data-action="zone-gps">' + icon('target', 'icon--sm') + 'Usar mi ubicación (GPS)</button>' }) +
            U.select({ name: 'emergency', label: 'Tipo de emergencia', required: true, value: 'Derrame de hidrocarburos', options: S.EMERGENCY_TYPES }) +
            U.segmented({ name: 'risk', label: 'Nivel de riesgo', required: true, options: S.RISK_LEVELS, value: risk, tones: RISK_TONES, change: 'zone-risk' }) +
            '<p class="hint-box" id="risk-hint" aria-live="polite">' + esc(S.RISK_HINTS[risk]) + '</p>' +
            U.field({ name: 'description', label: 'Descripción breve', placeholder: 'Ej.: Crudo en la orilla y en las rocas; olor intenso.', attrs: ' maxlength="140"' }) +
            '<div class="form__actions"><button class="btn btn--ghost" type="button" data-action="zone-draft">Guardar borrador</button><button class="btn btn--primary" type="submit">Registrar zona' + icon('check') + '</button></div>' +
          '</form>' +
        '</div>';
    },
    after: function (root) {
      const form = root.querySelector('form[data-submit="zone-create"]');
      if (form && ui.zoneDraft) Object.keys(ui.zoneDraft).forEach((k) => { if (form.elements[k] && form.elements[k].type !== 'radio') form.elements[k].value = ui.zoneDraft[k]; });
    }
  });

  A.on('zone-risk', (el) => {
    ui.newZoneRisk = el.value;
    const hint = document.getElementById('risk-hint');
    if (hint) hint.textContent = S.RISK_HINTS[el.value];
  });
  A.on('zone-clear', (el) => {
    if (el.value.trim()) { el.classList.remove('is-error'); el.removeAttribute('aria-invalid'); const m = document.getElementById(el.id + '-msg'); if (m) m.textContent = ''; const box = document.getElementById('zone-form-msg'); if (box) box.innerHTML = ''; delete ui.zoneErrors.name; }
  });
  A.on('zone-gps', () => {
    const input = document.getElementById('f-coords');
    input.value = (-11.86 - Math.random() * 0.04).toFixed(4) + ', ' + (-77.14 - Math.random() * 0.02).toFixed(4);
    input.classList.remove('is-error');
    const msg = document.getElementById('f-coords-msg');
    msg.textContent = 'Ubicación tomada del GPS'; msg.className = 'field__msg field__msg--ok';
  });
  A.on('zone-draft', () => {
    const form = document.querySelector('form[data-submit="zone-create"]');
    ui.zoneDraft = Object.fromEntries(new FormData(form));
    A.toast('Borrador guardado en este dispositivo.');
  });
  A.on('zone-create', (form) => {
    const fd = new FormData(form);
    const name = (fd.get('zoneName') || '').trim();
    const coords = (fd.get('coords') || '').trim();
    ui.zoneErrors = {};
    if (!name) ui.zoneErrors.name = 'Completa el nombre de la zona.';
    else if (S.state.zones.some((z) => z.name.toLowerCase() === name.toLowerCase())) ui.zoneErrors.name = 'Ya existe una zona con ese nombre.';
    if (!coords) ui.zoneErrors.coords = 'Indica la ubicación o usa el GPS.';
    if (Object.keys(ui.zoneErrors).length) {
      ui.zoneDraft = Object.fromEntries(fd);
      A.render();
      const first = document.querySelector('.input.is-error'); if (first) first.focus();
      return;
    }
    const z = {
      id: S.uid('z'), name: name, sector: 'Nueva zona', coords: coords, emergency: fd.get('emergency'), description: (fd.get('description') || '').trim() || 'Sin descripción.',
      risk: fd.get('risk'), status: 'Sin evaluación', safePoint: 'por definir', updatedAt: Date.now(), updatedBy: 'Javier Castro', changed: true,
      x: 55 + Math.round(Math.random() * 30), y: 15 + Math.round(Math.random() * 40), risks: [],
      activities: S.standardActivities().map((a) => { a.allowed = false; a.reason = 'zona sin evaluar'; return a; })
    };
    S.state.zones.push(z);
    S.state.selectedZone = z.id;
    ui.lastZone = z.id; ui.zoneDraft = null; ui.newZoneRisk = 'Medio';
    A.toast('Zona «' + name + '» registrada con riesgo ' + z.risk.toLowerCase() + '.');
    A.update();
  });
  A.on('open-zone', (el) => {
    S.state.selectedZone = el.dataset.zone;
    S.save();
    if (A.role().key === 'specialist') { ui.activity = null; A.go('zona'); }
    else showZoneSummary(el.dataset.zone);
  });

  /** Resumen de una zona para la coordinadora (M27). */
  function showZoneSummary(zoneId) {
    const z = S.zone(zoneId);
    A.dialog({ icon: 'pin',
      title: z.name, subtitle: z.sector + ' · actualizado ' + A.dayTime(z.updatedAt).toLowerCase() + ' por ' + z.updatedBy,
      body: '<p class="tags">' + A.zoneBadge(z) + A.riskBadge(z.risk) + (z.status === 'No apta' ? A.badge('Actividades suspendidas', 'red') : '') + '</p>' +
        '<h3 class="card__subtitle">Riesgos</h3>' + (z.risks.length ? '<ul class="risk-list">' + z.risks.map((k) => '<li><div><b>' + esc(k.name) + '</b><small>' + esc(k.note) + '</small></div>' + A.riskBadge(k.level) + '</li>').join('') + '</ul>' : '<p class="muted">Sin riesgos registrados.</p>') +
        '<h3 class="card__subtitle">Actividades</h3><ul class="act-summary">' + z.activities.map((a) => '<li>' + icon(a.allowed ? 'check-circle' : 'x', 'icon--sm ' + (a.allowed ? 't-green' : 't-red')) + '<span><b>' + esc(a.name) + '</b> · ' + (a.allowed ? esc(S.LEVEL_SHORT[a.experience]) + ' · EPP: ' + esc(a.epp.map((id) => S.eppItem(id).short).join(', ') || '—') : 'No permitida' + (a.reason ? ' por ' + esc(a.reason) : '')) + '</span></li>').join('') + '</ul>',
      cancel: 'Cerrar'
    });
  }

  /* ======================================================================
     Riesgos y condiciones de una zona (W08)
     ====================================================================== */
  A.view('zona', {
    roles: SPEC, title: 'Riesgos de la zona',
    render: function () {
      const z = S.zone(S.state.selectedZone) || S.state.zones[0];
      if (!ui.activity || !z.activities.find((a) => a.id === ui.activity)) ui.activity = z.activities[0].id;
      const act = z.activities.find((a) => a.id === ui.activity);
      if (!ui.draft || ui.draft.id !== act.id) ui.draft = { id: act.id, allowed: act.allowed, experience: act.experience, epp: act.epp.slice(), reason: act.reason };
      const d = ui.draft;
      const zoneOptions = S.state.zones.map((x) => [x.id, x.name]);

      return '<header class="page-head"><div>' +
          '<p class="page-head__crumb"><a href="#/zonas">Zonas</a> / ' + esc(z.name) + '</p>' +
          '<div class="zone-switch"><h1>' + esc(z.name) + '</h1><label class="sr-only" for="zone-picker">Cambiar de zona</label><div class="select-wrap select-wrap--inline"><select class="input input--sm" id="zone-picker" data-change="zone-pick">' + zoneOptions.map((o) => '<option value="' + o[0] + '"' + (o[0] === z.id ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>' + icon('chevron-down', 'select-wrap__icon') + '</div></div>' +
          '<p class="page-head__lead">' + esc(z.sector) + ' · actualizado ' + A.dayTime(z.updatedAt).toLowerCase() + ' por ' + esc(z.updatedBy) + '</p>' +
        '</div><div class="page-head__actions"><button class="btn btn--primary" type="button" data-action="open-communicate">Comunicar actualización' + icon('bell') + '</button></div></header>' +
        '<div class="stats">' +
          '<div class="card stat"><p class="stat__label">Nivel de riesgo</p>' + A.riskBadge(z.risk) + '</div>' +
          '<div class="card stat"><p class="stat__label">Estado de la zona</p>' + A.zoneBadge(z) + (z.status === 'No apta' ? '<small class="t-red">Actividades suspendidas</small>' : '') + '</div>' +
          '<div class="card stat"><p class="stat__label">Voluntarios dentro</p><p class="stat__value t-blue">' + insideCount(z.id) + '</p></div>' +
          '<div class="card stat"><p class="stat__label">Actividades permitidas</p><p class="stat__value">' + permittedCount(z) + ' de ' + z.activities.length + '</p></div>' +
        '</div>' +
        '<div class="grid grid--1-2 grid--top">' +
          '<section class="card" aria-labelledby="risks-h"><header class="card__head"><h2 class="card__title" id="risks-h">Riesgos identificados</h2><button class="btn btn--ghost btn--sm" type="button" data-action="risk-add">Añadir' + icon('plus') + '</button></header>' +
            (z.risks.length ? '<ul class="risk-list risk-list--rich">' + z.risks.map((k) => '<li><span class="risk-list__icon">' + icon(k.category === 'Oleaje y mar' ? 'waves' : k.category === 'Fauna' ? 'fish' : k.category === 'Terreno' ? 'rocks' : k.category === 'Clima' ? 'sun' : 'droplet') + '</span>' +
              '<div><b>' + esc(k.name) + '</b><small>' + esc(k.category) + ' · ' + esc(k.note) + '</small>' + (k.recommendation ? '<small class="risk-list__rec">' + icon('shield', 'icon--sm') + esc(k.recommendation) + '</small>' : '') + '</div>' +
              A.riskBadge(k.level) + '<button class="icon-btn icon-btn--sm" type="button" data-action="risk-remove" data-risk="' + k.id + '" aria-label="Quitar el riesgo ' + esc(k.name) + '">' + icon('trash', 'icon--sm') + '</button></li>').join('') + '</ul>'
              : U.emptyState('alert', 'Sin riesgos registrados', 'Añade los riesgos identificados en esta zona.')) +
          '</section>' +
          '<section class="card" aria-labelledby="acts-h"><h2 class="card__title" id="acts-h">Actividades y requisitos</h2>' +
            '<div class="table-wrap"><table class="table table--acts"><caption class="sr-only">Actividades permitidas y sus requisitos</caption>' +
              '<thead><tr><th scope="col">Actividad</th><th scope="col">Permitida</th><th scope="col">Experiencia</th><th scope="col">EPP requerido</th></tr></thead><tbody>' +
              z.activities.map((a) => '<tr class="' + (a.id === act.id ? 'is-selected' : '') + '">' +
                '<th scope="row"><button class="table__link" type="button" data-action="act-select" data-act="' + a.id + '">' + esc(a.name) + icon('edit', 'icon--sm') + '</button>' + (a.updatedAt ? A.badge('Actualizado ' + A.time(a.updatedAt), 'blue') : '') + '</th>' +
                '<td><label class="switch switch--table"><input type="checkbox" role="switch" data-change="act-toggle" data-act="' + a.id + '"' + (a.allowed ? ' checked' : '') + ' aria-label="' + esc(a.name) + ' permitida"><span class="switch__track" aria-hidden="true"></span></label></td>' +
                '<td>' + (a.allowed ? esc(a.experience === 'Sin experiencia' ? 'No requerida' : S.LEVEL_SHORT[a.experience]) : '—') + '</td>' +
                '<td>' + (a.allowed ? esc(a.epp.map((id) => S.eppItem(id).short).join(', ') || 'Sin EPP') : '<span class="muted">No permitida' + (a.reason ? ' por ' + esc(a.reason) : '') + '</span>') + '</td></tr>').join('') +
              '</tbody></table></div>' +
            '<form class="conditions" data-submit="act-save" aria-labelledby="cond-h">' +
              '<h3 class="conditions__title" id="cond-h">Editar condiciones · ' + esc(act.name) + '</h3>' +
              '<label class="check"><input type="checkbox" name="allowed"' + (d.allowed ? ' checked' : '') + ' data-change="act-draft-allowed"><span class="check__box" aria-hidden="true">' + icon('check') + '</span><span>Actividad permitida en esta zona</span></label>' +
              '<div id="act-reason"' + (d.allowed ? ' hidden' : '') + '>' + U.field({ name: 'reason', label: 'Motivo por el que no se permite', value: d.reason, placeholder: 'Ej.: oleaje fuerte' }) + '</div>' +
              '<div id="act-reqs"' + (d.allowed ? '' : ' hidden') + '>' +
                U.select({ name: 'experience', label: 'Experiencia requerida', value: d.experience, options: S.LEVELS }) +
                '<fieldset class="field"><legend class="field__label">EPP obligatorio</legend><div class="chips">' + S.EPP.map((it) => U.checkChip('epp', it.name, d.epp.includes(it.id))).join('') + '</div></fieldset>' +
              '</div>' +
              '<div class="form__actions"><button class="btn btn--ghost" type="button" data-action="act-reset">Descartar</button><button class="btn btn--primary" type="submit">Guardar condiciones' + icon('check') + '</button></div>' +
            '</form>' +
          '</section>' +
        '</div>';
    }
  });

  A.on('zone-pick', (el) => { S.state.selectedZone = el.value; ui.activity = null; ui.draft = null; A.update(); });
  A.on('act-select', (el) => { ui.activity = el.dataset.act; ui.draft = null; A.render(); const f = document.querySelector('.conditions'); if (f) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  A.on('act-reset', () => { ui.draft = null; A.render(); });
  A.on('act-draft-allowed', (el) => {
    document.getElementById('act-reason').hidden = el.checked;
    document.getElementById('act-reqs').hidden = !el.checked;
  });

  /** Interruptor de la columna «Permitida»: cambia la condición al instante. */
  A.on('act-toggle', (el) => {
    const z = S.zone(S.state.selectedZone);
    const a = z.activities.find((x) => x.id === el.dataset.act);
    a.allowed = el.checked;
    if (a.allowed) a.reason = '';
    else if (!a.reason) a.reason = z.risks[0] ? z.risks[0].name.toLowerCase() : 'riesgo de la zona';
    a.updatedAt = Date.now();
    z.updatedAt = Date.now(); z.changed = true;
    ui.activity = a.id; ui.draft = null;
    A.toast(a.name + (a.allowed ? ' ahora está permitida.' : ' ya no está permitida. Puedes ajustar el motivo abajo.'));
    A.update();
  });

  A.on('act-save', (form) => {
    const z = S.zone(S.state.selectedZone);
    const a = z.activities.find((x) => x.id === ui.activity);
    const fd = new FormData(form);
    const allowed = !!fd.get('allowed');
    const eppNames = fd.getAll('epp');
    a.allowed = allowed;
    a.reason = allowed ? '' : ((fd.get('reason') || '').trim() || 'riesgo de la zona');
    if (allowed) {
      a.experience = fd.get('experience');
      a.epp = S.EPP.filter((it) => eppNames.includes(it.name)).map((it) => it.id);
    }
    a.updatedAt = Date.now();
    z.updatedAt = Date.now(); z.updatedBy = 'Javier Castro'; z.changed = true;
    ui.draft = null;
    const affected = S.state.tasks.filter((t) => t.zoneId === z.id && t.activity === a.name);
    if (affected.length) {
      const base = { kind: 'task', title: 'Requisitos actualizados · ' + a.name, message: allowed ? 'Ahora se exige ' + (a.experience === 'Sin experiencia' ? 'sin experiencia previa' : S.LEVEL_SHORT[a.experience].toLowerCase()) + ' y EPP: ' + (a.epp.map((id) => S.eppItem(id).short).join(', ') || 'sin EPP') + '.' : 'La actividad ya no está permitida por ' + a.reason + '.', zoneId: z.id, by: 'Javier Castro, especialista ambiental' };
      S.pushAlert(Object.assign({}, base, { to: ['coordinator'] }));
      // Cada voluntario de las tareas afectadas recibe su propio aviso.
      affected.forEach((t) => S.assignedTo(t).forEach((v) => S.pushAlert(Object.assign({}, base, { to: v.id }))));
    }
    A.toast('Condiciones guardadas para «' + a.name + '».' + (affected.length ? ' Las tareas con esta actividad ya muestran los requisitos actualizados.' : ''));
    A.update();
  });

  A.on('risk-add', () => {
    const z = S.zone(S.state.selectedZone);
    A.dialog({ icon: 'alert',
      title: 'Añadir riesgo', subtitle: z.name,
      body: U.field({ name: 'riskName', label: 'Riesgo', required: true, placeholder: 'Ej.: Rocas con crudo' }) +
        '<div class="form-grid">' + U.select({ name: 'category', label: 'Categoría', required: true, options: S.RISK_CATEGORIES, value: 'Contaminación' }) +
        U.select({ name: 'level', label: 'Nivel', required: true, options: S.RISK_LEVELS, value: 'Medio' }) + '</div>' +
        U.field({ name: 'note', label: 'Indicación breve', required: true, placeholder: 'Ej.: superficie resbaladiza' }) +
        '<div class="field"><label class="field__label" for="f-rec">Recomendación del especialista</label><textarea class="input" id="f-rec" name="recommendation" rows="3" placeholder="Ej.: Camina despacio y evita las rocas."></textarea></div>',
      submit: 'Guardar' + icon('check'),
      onSubmit: function (form) {
        const fd = new FormData(form);
        const name = (fd.get('riskName') || '').trim();
        const note = (fd.get('note') || '').trim();
        let ok = true;
        [['riskName', name, 'Indica el nombre del riesgo.'], ['note', note, 'Escribe una indicación breve.']].forEach(([field, value, msg]) => {
          const input = form.elements[field];
          input.classList.toggle('is-error', !value);
          document.getElementById(input.id + '-msg').textContent = value ? '' : msg;
          if (!value) ok = false;
        });
        if (!ok) { form.querySelector('.is-error').focus(); return false; }
        z.risks.push({ id: S.uid('r'), name: name, category: fd.get('category'), level: fd.get('level'), note: note, recommendation: (fd.get('recommendation') || '').trim() });
        z.updatedAt = Date.now(); z.changed = true;
        A.toast('Riesgo «' + name + '» añadido a ' + z.name + '.');
        A.update();
      }
    });
  });
  A.on('risk-remove', (el) => {
    const z = S.zone(S.state.selectedZone);
    const risk = z.risks.find((k) => k.id === el.dataset.risk);
    z.risks = z.risks.filter((k) => k.id !== el.dataset.risk);
    z.updatedAt = Date.now(); z.changed = true;
    A.toast('Se quitó el riesgo «' + risk.name + '».');
    A.update();
  });

  /* ======================================================================
     Comunicar actualización de riesgo (W09)
     ====================================================================== */
  function recipients(zoneId) {
    const n = insideCount(zoneId);
    const groups = groupsIn(zoneId);
    return [n + (n === 1 ? ' voluntario en la zona' : ' voluntarios en la zona'), S.COORDINATORS + ' coordinadores', groups.length ? 'Grupo ' + A.joinList(groups) : 'Sin grupos asignados'];
  }
  function previewText(zone, status, change) {
    const title = 'Alerta de seguridad · ' + (change ? change.split(/[:.]/)[0].trim().slice(0, 40) : 'Cambio en ' + zone.name);
    let msg = (change || 'Describe qué cambió.') ;
    if (status === 'No apta') msg += ' ' + zone.name + ' no es apta: actividades suspendidas.';
    else if (status === 'Restringida') msg += ' ' + zone.name + ' queda restringida.';
    return { title: title, message: msg };
  }

  A.on('open-communicate', () => {
    const z = S.zone(S.state.selectedZone) || S.state.zones[0];
    const statusNow = ZONE_TONES[z.status] ? z.status : 'Activa';
    const riskNow = RISK_TONES[z.risk] ? z.risk : 'Medio';
    A.dialog({ plain: true,
      title: 'Comunicar actualización de riesgo', subtitle: 'Se notificará a coordinadores y voluntarios de la zona.', wide: true,
      body: U.select({ name: 'zoneId', label: 'Zona', value: z.id, options: S.state.zones.map((x) => [x.id, x.name]), attrs: ' data-change="comm-zone"' }) +
        '<p class="current-status" id="comm-current">' + currentText(z) + '</p>' +
        U.segmented({ name: 'status', label: 'Nuevo estado de la zona', required: true, options: S.ZONE_STATUSES, value: statusNow, tones: ZONE_TONES, change: 'comm-preview' }) +
        U.segmented({ name: 'risk', label: 'Nivel de riesgo', required: true, options: S.RISK_LEVELS, value: riskNow, tones: RISK_TONES, change: 'comm-preview' }) +
        '<div class="field"><label class="field__label" for="f-change">¿Qué cambió? <span aria-hidden="true">*</span></label><textarea class="input" id="f-change" name="change" rows="2" required aria-describedby="f-change-hint f-change-msg" data-input="comm-preview" placeholder="Ej.: Oleaje fuerte: prohibido ingresar al mar."></textarea><p class="field__hint" id="f-change-hint">Se mostrará como mensaje de la alerta.</p><p class="field__msg" id="f-change-msg" aria-live="polite"></p></div>' +
        '<div class="field"><p class="field__label">Recibirán el aviso</p><p class="tags" id="comm-recipients">' + recipients(z.id).map((t) => A.badge(t, 'blue')).join('') + '</p></div>' +
        '<div class="field"><p class="field__label">Vista previa</p><div id="comm-preview">' + U.notice('red', 'alert', previewText(z, statusNow, '').title, previewText(z, statusNow, '').message) + '</div></div>' +
        '<p class="muted small">Si cancelas, coordinadores y voluntarios seguirán viendo la información vigente.</p>',
      submit: 'Publicar actualización' + icon('bell'),
      onSubmit: function (form) {
        const fd = new FormData(form);
        const change = (fd.get('change') || '').trim();
        if (!change) {
          form.elements.change.classList.add('is-error');
          document.getElementById('f-change-msg').textContent = 'Describe qué cambió para publicar la alerta.';
          form.elements.change.focus();
          return false;
        }
        const target = S.zone(fd.get('zoneId'));
        const status = fd.get('status');
        target.status = status;
        target.risk = fd.get('risk');
        target.updatedAt = Date.now(); target.updatedBy = 'Javier Castro'; target.changed = true;
        if (status === 'No apta') target.activities.forEach((a) => { if (a.allowed) { a.allowed = false; a.reason = 'zona no apta'; a.updatedAt = Date.now(); } });
        const p = previewText(target, status, change);
        S.pushAlert({ kind: 'risk', title: p.title, message: p.message, zoneId: target.id, by: 'Javier Castro, especialista ambiental', to: ['volunteer', 'coordinator'] });
        S.state.selectedZone = target.id;
        A.toast('Actualización publicada: ' + target.name + ' ahora está ' + status.toLowerCase() + '. Se notificó a ' + recipients(target.id).slice(0, 2).join(' y ') + '.');
        A.update();
      }
    });
  });
  function currentText(z) { return 'Vigente: ' + z.status.toLowerCase() + ' · riesgo ' + z.risk.toLowerCase() + ' · ' + A.time(z.updatedAt); }
  A.on('comm-zone', (el) => {
    const z = S.zone(el.value);
    document.getElementById('comm-current').textContent = currentText(z);
    const form = el.form;
    const st = ZONE_TONES[z.status] ? z.status : 'Activa';
    const rk = RISK_TONES[z.risk] ? z.risk : 'Medio';
    form.querySelector('input[name=status][value="' + st + '"]').checked = true;
    form.querySelector('input[name=risk][value="' + rk + '"]').checked = true;
    document.getElementById('comm-recipients').innerHTML = recipients(z.id).map((t) => A.badge(t, 'blue')).join('');
    updatePreview(form);
  });
  A.on('comm-preview', (el) => {
    if (el.name === 'change' && el.value.trim()) { el.classList.remove('is-error'); document.getElementById('f-change-msg').textContent = ''; }
    updatePreview(el.form);
  });
  function updatePreview(form) {
    const fd = new FormData(form);
    const p = previewText(S.zone(fd.get('zoneId')), fd.get('status'), (fd.get('change') || '').trim());
    const box = document.getElementById('comm-preview');
    box.innerHTML = U.notice('red', 'alert', esc(p.title), esc(p.message));
    hydrateIcons(box);
  }

  /* ======================================================================
     Recomendaciones e instrucciones de capacitación
     ====================================================================== */
  A.view('recomendaciones', {
    roles: SPEC, title: 'Recomendaciones',
    render: function () {
      const z = S.zone(S.state.selectedZone) || S.state.zones[0];
      const mods = S.state.training;
      return U.pageHead({ crumb: 'Recomendaciones', title: 'Recomendaciones de seguridad', lead: 'Actualiza el punto seguro de cada zona y las instrucciones visuales de la capacitación.' }) +
        '<div class="grid grid--1-2 grid--top">' +
          '<form class="card form" data-submit="rec-save" aria-labelledby="rec-h"><h2 class="card__title" id="rec-h">Recomendaciones por zona</h2>' +
            U.select({ name: 'zoneId', label: 'Zona', value: z.id, options: S.state.zones.map((x) => [x.id, x.name]), attrs: ' data-change="rec-zone"' }) +
            U.field({ name: 'safePoint', label: 'Punto seguro', value: z.safePoint, required: true }) +
            '<div class="field"><label class="field__label" for="f-desc">Descripción de la zona</label><textarea class="input" id="f-desc" name="description" rows="3">' + esc(z.description) + '</textarea></div>' +
            '<div class="form__actions"><button class="btn btn--primary" type="submit">Guardar recomendación' + icon('check') + '</button></div>' +
          '</form>' +
          '<section class="card" aria-labelledby="ins-h"><h2 class="card__title" id="ins-h">Instrucciones de la capacitación</h2><p class="muted">Los voluntarios verán la versión actualizada con su hora de actualización.</p>' +
            mods.map((m, mi) => '<details class="ins-module"' + (mi === 1 ? ' open' : '') + '><summary><span class="module__icon">' + icon(m.icon) + '</span><span><b>Módulo ' + (mi + 1) + ' · ' + esc(m.title) + '</b><small>' + m.steps.length + ' pasos · actualizado ' + A.day(m.updatedAt).toLowerCase() + ' ' + A.time(m.updatedAt) + '</small></span>' + icon('chevron-down') + '</summary>' +
              '<ol class="ins-steps">' + m.steps.map((s, si) => '<li><span class="ins-steps__icon">' + icon(s.icon) + '</span><div><b>Paso ' + (si + 1) + ' · ' + esc(s.title) + '</b><small>' + esc(s.text) + '</small></div><button class="btn btn--ghost btn--sm" type="button" data-action="ins-edit" data-m="' + mi + '" data-s="' + si + '">' + icon('edit', 'icon--sm') + 'Editar</button></li>').join('') + '</ol></details>').join('') +
          '</section>' +
        '</div>';
    }
  });
  A.on('rec-zone', (el) => { S.state.selectedZone = el.value; A.update(); });
  A.on('rec-save', (form) => {
    const fd = new FormData(form);
    const z = S.zone(fd.get('zoneId'));
    const safePoint = (fd.get('safePoint') || '').trim();
    if (!safePoint) { form.elements.safePoint.classList.add('is-error'); document.getElementById('f-safePoint-msg').textContent = 'Indica el punto seguro.'; return; }
    z.safePoint = safePoint;
    z.description = (fd.get('description') || '').trim();
    z.updatedAt = Date.now(); z.changed = true;
    A.toast('Recomendación guardada para ' + z.name + '.');
    A.update();
  });
  A.on('ins-edit', (el) => {
    const m = S.state.training[Number(el.dataset.m)];
    const step = m.steps[Number(el.dataset.s)];
    A.dialog({ icon: 'edit',
      title: 'Editar instrucción', subtitle: m.title + ' · paso ' + (Number(el.dataset.s) + 1) + ' de ' + m.steps.length,
      body: U.field({ name: 'title', label: 'Instrucción corta', required: true, value: step.title, attrs: ' maxlength="60"' }) +
        '<div class="field"><label class="field__label" for="f-text">Detalle <span aria-hidden="true">*</span></label><textarea class="input" id="f-text" name="text" rows="4" required>' + esc(step.text) + '</textarea><p class="field__msg" id="f-text-msg"></p></div>',
      submit: 'Guardar instrucción' + icon('check'),
      onSubmit: function (form) {
        const title = form.elements.title.value.trim();
        const text = form.elements.text.value.trim();
        if (!title || !text) { (title ? form.elements.text : form.elements.title).classList.add('is-error'); return false; }
        step.title = title; step.text = text;
        m.updatedAt = Date.now();
        S.pushAlert({ kind: 'info', title: 'Instrucción actualizada · ' + m.title, message: 'El especialista actualizó «' + title + '». Repásala antes de ingresar a la zona.', zoneId: null, by: 'Javier Castro, especialista ambiental', to: ['volunteer'] });
        A.toast('Instrucción actualizada. Los voluntarios verán «Actualizado hoy ' + A.time(m.updatedAt) + '».');
        A.update();
      }
    });
  });
})();
