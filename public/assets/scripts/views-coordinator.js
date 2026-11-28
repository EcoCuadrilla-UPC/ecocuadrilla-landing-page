/* ==========================================================================
   EcoCuadrilla · pantallas de la coordinadora de crisis (Rosa Paredes)
   Panel (W10) · Voluntarios (W11) · Tareas, Nueva tarea (W12), Asignar (W13)
   EPP (W14) · Ingresos y salidas (W15) · Sincronización (W16)
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Store;
  const A = window.App;
  const U = window.UI;
  const esc = A.esc;
  const COORD = ['coordinator'];

  const ui = {
    panelRefreshed: Date.now(),
    search: '', filters: { disponibles: false, capacitados: false, experiencia: false },
    candSearch: '', candFilters: { disponibles: false, capacitados: false }, selected: [], assignMsg: null,
    taskErrors: {}, taskDraft: null,
    eppMsg: null, verified: {},
    mode: 'Ingreso', accessZone: 'z1', lastScan: null,
    sync: null
  };

  const available = (v) => S.status(v) === 'Disponible';
  const withExperience = (v) => S.levelOf(v) !== 'Sin experiencia';
  function trainingBadge(v) { return S.trained(v) ? A.badge('Completada', 'green') : A.badge('Sin capacitar', 'orange'); }
  function statusBadge(v) { const s = S.status(v); return A.badge(s, A.TONES.volunteer[s]); }

  /* ======================================================================
     Panel de la emergencia (W10)
     ====================================================================== */
  A.view('panel', {
    roles: COORD, title: 'Panel',
    render: function () {
      const vols = S.state.volunteers;
      const disponibles = vols.filter(available);
      const ready = disponibles.filter((v) => S.trained(v) && v.registered);
      const asignados = vols.filter((v) => v.taskId && !v.inside);
      const dentro = vols.filter((v) => v.inside);
      const activeTasks = S.state.tasks.filter((t) => t.status !== 'Finalizada');
      const stat = (ic, label, value, note, tone) => '<div class="card stat"><p class="stat__label"><span class="icon-chip">' + icon(ic) + '</span>' + label + '</p><p class="stat__value ' + (tone || 't-blue') + '">' + value + '</p><p class="muted">' + note + '</p></div>';
      return U.pageHead({ title: 'Panel de la emergencia', lead: 'Derrame de hidrocarburos · Ventanilla · día 3 de la respuesta', actions: '<span class="muted">Actualizado ' + A.time(ui.panelRefreshed) + '</span><button class="btn btn--outline" type="button" data-action="panel-refresh">Actualizar' + icon('refresh') + '</button>' }) +
        '<div class="stats">' +
          stat('users', 'Registrados', vols.length, 'Voluntarios en la emergencia') +
          stat('check-circle', 'Disponibles', disponibles.length, ready.length + ' listos para asignar', 't-green') +
          stat('clipboard', 'Asignados', asignados.length, 'En ' + activeTasks.length + (activeTasks.length === 1 ? ' tarea activa' : ' tareas activas')) +
          stat('log-in', 'Activos en zona', dentro.length, 'Con ingreso registrado', 't-green') +
        '</div>' +
        '<div class="grid grid--2-1 grid--top">' +
          '<section class="card"><header class="card__head"><h2 class="card__title">Mapa de la emergencia</h2><span class="muted">' + S.state.zones.length + ' zonas</span></header>' + U.zoneMap(S.state.zones, { action: 'open-zone' }) + '</section>' +
          '<section class="card"><h2 class="card__title">Estado de las zonas</h2><ul class="zone-status">' +
            S.state.zones.map((z) => { const n = S.state.volunteers.filter((v) => v.inside && v.inside.zoneId === z.id).length; return '<li><button type="button" data-action="open-zone" data-zone="' + z.id + '"><span><b>' + esc(z.name) + '</b><small>' + (z.status === 'No apta' ? 'Actividades suspendidas · ' : '') + n + ' dentro · riesgo ' + esc(z.risk.toLowerCase()) + (z.changed ? ' · actualizada ' + A.ago(z.updatedAt) : '') + '</small></span>' + A.zoneBadge(z) + '</button></li>'; }).join('') +
          '</ul></section>' +
        '</div>' +
        '<div class="grid grid--2-1 grid--top">' +
          '<section class="card"><header class="card__head"><h2 class="card__title">Tareas activas</h2><a class="link" href="#/tareas">Ver todas</a></header><ul class="task-rows">' +
            activeTasks.map((t) => { const n = S.assignedTo(t).length; return '<li><button type="button" data-action="open-task" data-task="' + t.id + '"><span><b>' + esc(t.name) + '</b><small>' + esc(S.zone(t.zoneId).name) + ' · ' + esc(t.start) + ' – ' + esc(t.end) + '</small></span><span class="task-rows__progress"><small>' + n + ' de ' + t.capacity + '</small><span class="bar"><i style="width:' + Math.min(100, n / t.capacity * 100) + '%"></i></span></span>' + A.badge(t.status, t.status === 'En curso' ? 'blue' : 'gray') + '</button></li>'; }).join('') +
          '</ul></section>' +
          '<section class="card"><h2 class="card__title">Accesos rápidos</h2><div class="quick">' +
            '<a class="quick__item" href="#/accesos">' + icon('scan') + 'Escanear QR</a>' +
            '<a class="quick__item" href="#/nueva-tarea">' + icon('plus') + 'Nueva tarea</a>' +
            '<a class="quick__item" href="#/epp">' + icon('helmet') + 'Entregar EPP</a>' +
            '<a class="quick__item" href="#/voluntarios">' + icon('users') + 'Voluntarios</a>' +
          '</div></section>' +
        '</div>';
    }
  });
  A.on('panel-refresh', () => { ui.panelRefreshed = Date.now(); A.render(); A.toast('Panel actualizado con los últimos cambios.'); });
  A.on('open-task', (el) => { S.state.selectedTask = el.dataset.task; ui.selected = []; ui.assignMsg = null; S.save(); A.go('asignar'); });

  /* ======================================================================
     Voluntarios (W11)
     ====================================================================== */
  function filteredVolunteers() {
    const q = ui.search.trim().toLowerCase();
    return S.state.volunteers.filter((v) => {
      if (q && !(v.name.toLowerCase().includes(q) || v.dni.includes(q))) return false;
      if (ui.filters.disponibles && !available(v)) return false;
      if (ui.filters.capacitados && !S.trained(v)) return false;
      if (ui.filters.experiencia && !withExperience(v)) return false;
      return true;
    });
  }
  function volunteerRows() {
    const list = filteredVolunteers();
    if (!list.length) return '<tr><td colspan="5">' + U.emptyState('search', 'Sin resultados', 'Prueba con otro nombre, DNI o quita algún filtro.') + '</td></tr>';
    return list.map((v) => '<tr class="' + (v.id === S.state.selectedVolunteer ? 'is-selected' : '') + '">' +
      '<th scope="row"><button class="person" type="button" data-action="vol-select" data-vol="' + v.id + '" aria-label="Ver perfil de ' + esc(v.name) + '"><span class="avatar avatar--sm">' + A.initials(v.name) + '</span><span><b>' + esc(v.short) + '</b><small>DNI ' + esc(v.dni) + '</small></span></button></th>' +
      '<td>' + esc(S.experienceLabel(v)) + '</td><td>' + trainingBadge(v) + '</td><td>' + statusBadge(v) + '</td><td>' + icon('chevron-right') + '</td></tr>').join('');
  }
  function profilePanel(v) {
    const t = v.taskId ? S.task(v.taskId) : null;
    const done = v.training.done.length;
    return '<aside class="card profile" aria-labelledby="profile-name">' +
      '<header class="card__head"><h2 class="card__title">Perfil</h2></header>' +
      '<div class="profile__who"><span class="avatar avatar--lg">' + A.initials(v.name) + '</span><div><h3 id="profile-name">' + esc(v.name) + '</h3>' + statusBadge(v) + '</div></div>' +
      '<dl class="data-list data-list--compact"><div><dt>DNI</dt><dd>' + esc(v.dni) + '</dd></div><div><dt>Celular</dt><dd>' + esc(v.phone || '—') + '</dd></div>' +
        '<div><dt>Contacto de emergencia</dt><dd>' + esc(v.contactName || '—') + (v.contactPhone ? ' · ' + esc(v.contactPhone) : '') + '</dd></div>' +
        '<div><dt>Disponibilidad</dt><dd>' + (v.days.length ? esc(v.days.join(', ')) + (v.from ? ' · ' + esc(v.from) + ' – ' + esc(v.until) : '') : 'Sin registrar') + '</dd></div>' +
        (t ? '<div><dt>Tarea</dt><dd>' + esc(t.name) + '</dd></div>' : '') + '</dl>' +
      '<h4 class="card__subtitle">Experiencia</h4><p>' + (v.hasExperience === true ? esc((v.expAreas.length ? v.expAreas.join(', ') + ' · ' : '') + v.expTime) + (v.lastParticipation ? '. Última: ' + esc(v.lastParticipation) + '.' : '') : v.hasExperience === false ? 'Sin experiencia previa' : 'Aún no la registra') + '</p>' +
      '<h4 class="card__subtitle">Habilidades</h4><p class="tags">' + (v.skills.length ? v.skills.map((s) => A.badge(s, 'gray', 'badge--plain')).join('') : '<span class="muted">Sin habilidades registradas</span>') + '</p>' +
      (S.trained(v)
        ? '<div class="training-box training-box--ok">' + icon('check-circle') + '<div><b>Capacitación completada</b><small>3 de 3 módulos · confirmada el ' + esc(v.training.completedAt) + '</small></div></div>'
        : '<div class="training-box training-box--pending">' + icon('alert') + '<div><b>Sin capacitar</b><small>' + done + ' de 3 módulos · no se puede asignar a tareas</small></div></div>') +
      '<div class="profile__actions"><button class="btn btn--primary btn--block" type="button" data-action="vol-assign" data-vol="' + v.id + '">Asignar a una tarea' + icon('chevron-right') + '</button>' +
        '<button class="btn btn--outline btn--block" type="button" data-action="vol-activities" data-vol="' + v.id + '">Ver sus actividades</button></div>' +
    '</aside>';
  }

  A.view('voluntarios', {
    roles: COORD, title: 'Voluntarios',
    render: function () {
      const vols = S.state.volunteers;
      const v = S.volunteer(S.state.selectedVolunteer) || vols[0];
      const ready = vols.filter((x) => available(x) && S.trained(x)).length;
      const chip = (key, label) => '<button class="chip" type="button" aria-pressed="' + ui.filters[key] + '" data-action="vol-filter" data-filter="' + key + '">' + icon('check') + label + '</button>';
      return U.pageHead({ crumb: 'Voluntarios', title: 'Voluntarios', lead: vols.length + ' registrados · ' + ready + ' disponibles para asignar' }) +
        '<div class="grid grid--2-1 grid--top">' +
          '<section class="stack" aria-label="Lista de voluntarios">' +
            '<div class="toolbar"><div class="search"><label class="sr-only" for="vol-search">Buscar por nombre o DNI</label><input class="input" id="vol-search" type="search" placeholder="Buscar por nombre o DNI" value="' + esc(ui.search) + '" data-input="vol-search" autocomplete="off">' + icon('search', 'search__icon') + '</div>' +
              '<div class="chips" role="group" aria-label="Filtros">' + chip('disponibles', 'Disponibles') + chip('capacitados', 'Capacitados') + chip('experiencia', 'Con experiencia') + '</div></div>' +
            '<div class="card card--flush"><div class="table-wrap"><table class="table table--people"><caption class="sr-only">Voluntarios registrados</caption><thead><tr><th scope="col">Voluntario</th><th scope="col">Experiencia</th><th scope="col">Capacitación</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Abrir</span></th></tr></thead>' +
              '<tbody id="vol-rows">' + volunteerRows() + '</tbody></table></div>' +
              '<p class="table-foot muted" id="vol-count" aria-live="polite">Mostrando ' + filteredVolunteers().length + ' de ' + vols.length + '</p></div>' +
          '</section>' +
          profilePanel(v) +
        '</div>';
    }
  });
  A.on('vol-search', (el) => {
    ui.search = el.value;
    document.getElementById('vol-rows').innerHTML = volunteerRows();
    document.getElementById('vol-count').textContent = 'Mostrando ' + filteredVolunteers().length + ' de ' + S.state.volunteers.length;
    hydrateIcons(document.getElementById('vol-rows'));
  });
  A.on('vol-filter', (el) => { const k = el.dataset.filter; ui.filters[k] = !ui.filters[k]; A.render(); });
  A.on('vol-select', (el) => { S.state.selectedVolunteer = el.dataset.vol; A.update(); const p = document.querySelector('.profile'); if (p && window.innerWidth < 1100) p.scrollIntoView({ behavior: 'smooth' }); });
  A.on('vol-assign', (el) => {
    const v = S.volunteer(el.dataset.vol);
    if (v.taskId) { A.toast(v.short + ' ya está asignado a «' + S.task(v.taskId).name + '».'); return; }
    const t = S.state.tasks.find((x) => x.status !== 'Finalizada' && S.assignedTo(x).length < x.capacity) || S.state.tasks[0];
    S.state.selectedTask = t.id;
    ui.selected = []; ui.assignMsg = null;
    const elig = S.eligibility(v, t);
    if (elig.ok) ui.selected = [v.id];
    else ui.assignMsg = { name: v.short, reason: elig.reason };
    A.update();
    A.go('asignar');
  });
  A.on('vol-activities', (el) => {
    const v = S.volunteer(el.dataset.vol);
    const t = v.taskId ? S.task(v.taskId) : null;
    const recs = S.state.records.filter((r) => r.volunteerId === v.id).sort((a, b) => b.at - a.at);
    const epp = S.state.equipmentHistory.filter((h) => h.volunteerId === v.id).sort((a, b) => b.at - a.at);
    A.dialog({ icon: 'user',
      title: 'Actividades de ' + v.short, subtitle: 'ID ' + v.code,
      body: '<h3 class="card__subtitle">Tarea</h3>' + (t ? '<p><b>' + esc(t.name) + '</b><br><span class="muted">' + esc(S.zone(t.zoneId).name) + ' · ' + esc(t.start) + ' – ' + esc(t.end) + ' · ' + esc(v.taskState || 'Asignada') + '</span></p>' : '<p class="muted">Sin tarea asignada.</p>') +
        '<h3 class="card__subtitle">Ingresos y salidas</h3>' + (recs.length ? '<ul class="timeline">' + recs.map((r) => '<li><span class="timeline__icon">' + icon(r.type === 'Ingreso' ? 'log-in' : 'log-out', 'icon--sm') + '</span><div><b>' + A.dayTime(r.at) + ' · ' + r.type + '</b><small>' + esc(S.zone(r.zoneId).name) + (r.synced ? '' : ' · por sincronizar') + '</small></div></li>').join('') + '</ul>' : '<p class="muted">Sin movimientos registrados.</p>') +
        '<h3 class="card__subtitle">Movimientos de EPP</h3>' + (epp.length ? '<ul class="timeline">' + epp.map((h) => '<li><span class="timeline__icon">' + icon('helmet', 'icon--sm') + '</span><div><b>' + A.dayTime(h.at) + ' · ' + h.type + '</b><small>' + esc(h.items.join(', ')) + '</small></div></li>').join('') + '</ul>' : '<p class="muted">Sin entregas registradas en esta sesión.</p>'),
      cancel: 'Cerrar'
    });
  });

  /* ======================================================================
     Tareas · lista
     ====================================================================== */
  A.view('tareas', {
    roles: COORD, title: 'Tareas',
    render: function () {
      const tasks = S.state.tasks.slice().sort((a, b) => b.createdAt - a.createdAt);
      return U.pageHead({ crumb: 'Tareas', title: 'Tareas', lead: tasks.length + ' tareas en la emergencia', actions: '<a class="btn btn--primary" href="#/nueva-tarea">' + icon('plus') + 'Nueva tarea</a>' }) +
        '<div class="card card--flush"><div class="table-wrap"><table class="table"><caption class="sr-only">Tareas</caption><thead><tr><th scope="col">Tarea</th><th scope="col">Zona</th><th scope="col">Horario</th><th scope="col">Asignados</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Abrir</span></th></tr></thead><tbody>' +
        tasks.map((t) => { const n = S.assignedTo(t).length; const z = S.zone(t.zoneId); return '<tr><th scope="row"><button class="table__link" type="button" data-action="open-task" data-task="' + t.id + '">' + esc(t.name) + '</button><small class="muted">' + esc(t.activity) + ' · ' + esc(t.group) + '</small></th>' +
          '<td>' + esc(z.name) + ' ' + A.zoneBadge(z) + '</td><td>' + A.dateLabel(t.date) + ' · ' + esc(t.start) + ' – ' + esc(t.end) + '</td>' +
          '<td><span class="task-rows__progress"><small>' + n + ' de ' + t.capacity + '</small><span class="bar"><i style="width:' + Math.min(100, n / t.capacity * 100) + '%"></i></span></span></td>' +
          '<td>' + A.badge(t.status, t.status === 'En curso' ? 'blue' : t.status === 'Finalizada' ? 'green' : 'gray') + '</td><td>' + icon('chevron-right') + '</td></tr>'; }).join('') +
        '</tbody></table></div></div>';
    }
  });

  /* ======================================================================
     Nueva tarea (W12)
     ====================================================================== */
  function zoneCheck(activityName, zoneId) {
    const z = S.zone(zoneId);
    const a = z ? S.zoneActivity(z, activityName) : null;
    const ok = !!(z && a && a.allowed && ['Activa', 'Restringida'].includes(z.status));
    return { ok: ok, zone: z, activity: a };
  }
  function requirementsPanel(activityName, zoneId) {
    const c = zoneCheck(activityName, zoneId);
    const z = c.zone; const a = c.activity;
    const blocked = S.state.zones.filter((x) => !zoneCheck(activityName, x.id).ok);
    let body;
    if (!c.ok) {
      body = '<p class="muted">' + (z.status === 'No apta' ? esc(z.name) + ' no es apta: actividades suspendidas.' : z.status === 'Sin evaluación' ? esc(z.name) + ' aún no tiene evaluación del especialista.' : '«' + esc(activityName) + '» no está permitida en ' + esc(z.name) + (a && a.reason ? ' por ' + esc(a.reason) : '') + '.') + '</p>';
    } else {
      body = '<p class="muted">Definidos por ' + esc(z.updatedBy) + ' para ' + esc(activityName.toLowerCase()) + ' en ' + esc(z.name) + '.</p>' +
        '<dl class="data-list data-list--compact"><div><dt>Riesgo</dt><dd>' + A.riskBadge(z.risk) + '</dd></div>' +
        '<div><dt>Experiencia</dt><dd>' + (a.experience === 'Sin experiencia' ? 'No requerida' : esc(a.experience)) + '</dd></div>' +
        '<div><dt>Capacitación</dt><dd>Obligatoria</dd></div></dl>' +
        '<p class="field__label">EPP obligatorio</p><p class="tags">' + (a.epp.length ? a.epp.map((id) => A.badge(S.eppItem(id).name, 'gray')).join('') : '<span class="muted">Sin EPP</span>') + '</p>';
    }
    return '<section class="card" aria-labelledby="zr-h"><h2 class="card__title" id="zr-h">Requisitos de la zona</h2>' + body + '</section>' +
      (blocked.length ? U.notice('orange', 'alert', blocked.length === 1 ? '1 zona no permite esta actividad' : blocked.length + ' zonas no permiten esta actividad', esc(blocked.map((x) => x.name + ' (' + x.status.toLowerCase() + ')').join(', ')) + ' no se pueden asociar a esta tarea.') : '');
  }

  A.view('nueva-tarea', {
    roles: COORD, title: 'Nueva tarea', parent: 'tareas',
    render: function () {
      const d = ui.taskDraft || { name: '', activity: 'Limpieza de arena', zoneId: 'z1', date: S.isoToday(), start: '09:30', end: '12:30', capacity: 5, instructions: '' };
      ui.taskDraft = d;
      const e = ui.taskErrors;
      const check = zoneCheck(d.activity, d.zoneId);
      return U.pageHead({ crumb: '<a href="#/tareas">Tareas</a> / Nueva tarea', title: 'Nueva tarea', lead: 'Crea la actividad y asóciala a una zona evaluada por el especialista.' }) +
        '<div class="grid grid--2-1 grid--top">' +
          '<form class="card form" data-submit="task-create" novalidate aria-label="Datos de la tarea">' +
            '<div id="task-form-msg" aria-live="assertive">' + (e.name ? U.notice('red', 'alert', 'No se creó la tarea', 'Completa el campo nombre de la tarea.') : e.zone ? U.notice('red', 'alert', 'No se creó la tarea', 'La actividad o zona no está habilitada.') : '') + '</div>' +
            U.field({ name: 'name', label: 'Nombre de la tarea', required: true, value: d.name, placeholder: 'Ej.: Limpieza de arena · sector norte', state: e.name ? 'error' : '', msg: e.name ? 'Completa el campo nombre de la tarea.' : '', attrs: ' maxlength="60" data-input="task-draft"' }) +
            '<div class="form-grid">' +
              U.select({ name: 'activity', label: 'Actividad', required: true, value: d.activity, options: S.ACTIVITIES, attrs: ' data-change="task-zone"' }) +
              U.select({ name: 'zoneId', label: 'Zona', required: true, value: d.zoneId, options: S.state.zones.map((z) => [z.id, z.name + ' · ' + z.status.toLowerCase()]), state: check.ok ? 'ok' : 'error', msg: check.ok ? 'La zona permite esta actividad' : 'La actividad o zona no está habilitada', msgTone: check.ok ? 'ok' : '', attrs: ' data-change="task-zone"' }) +
              U.field({ name: 'date', label: 'Fecha', type: 'date', required: true, value: d.date, attrs: ' data-input="task-draft"' }) +
              '<div class="form-grid form-grid--tight">' + U.field({ name: 'start', label: 'Inicio', type: 'time', required: true, value: d.start, attrs: ' data-input="task-draft"' }) + U.field({ name: 'end', label: 'Fin', type: 'time', required: true, value: d.end, state: e.time ? 'error' : '', msg: e.time || '', attrs: ' data-input="task-draft"' }) + '</div>' +
            '</div>' +
            '<div class="field"><label class="field__label" for="f-capacity">Voluntarios necesarios <span aria-hidden="true">*</span></label><div class="stepper-input"><button type="button" class="icon-btn" data-action="cap-step" data-delta="-1" aria-label="Quitar un voluntario">' + icon('minus') + '</button><input class="input" id="f-capacity" name="capacity" type="number" min="1" max="50" value="' + d.capacity + '" data-input="task-draft"><button type="button" class="icon-btn" data-action="cap-step" data-delta="1" aria-label="Añadir un voluntario">' + icon('plus') + '</button></div></div>' +
            '<div class="field"><label class="field__label" for="f-instructions">Instrucciones para los voluntarios</label><textarea class="input" id="f-instructions" name="instructions" rows="2" placeholder="Ej.: Retirar arena con crudo en bolsas rojas; no tocar fauna afectada." data-input="task-draft">' + esc(d.instructions) + '</textarea></div>' +
            '<div class="form__actions"><a class="btn btn--ghost" href="#/tareas">Cancelar</a><button class="btn btn--primary" type="submit"' + (check.ok ? '' : ' aria-disabled="true"') + '>Crear tarea' + icon('check') + '</button></div>' +
          '</form>' +
          '<div class="stack" id="zone-reqs">' + requirementsPanel(d.activity, d.zoneId) + '</div>' +
        '</div>';
    }
  });
  function readTaskForm(form) {
    const fd = new FormData(form);
    return { name: (fd.get('name') || '').trim(), activity: fd.get('activity'), zoneId: fd.get('zoneId'), date: fd.get('date'), start: fd.get('start'), end: fd.get('end'), capacity: Math.max(1, Number(fd.get('capacity')) || 1), instructions: (fd.get('instructions') || '').trim() };
  }
  A.on('task-draft', (el) => {
    ui.taskDraft = readTaskForm(el.form);
    if (el.name === 'name' && el.value.trim() && ui.taskErrors.name) { delete ui.taskErrors.name; el.classList.remove('is-error'); document.getElementById('f-name-msg').textContent = ''; document.getElementById('task-form-msg').innerHTML = ''; }
  });
  A.on('task-zone', (el) => { ui.taskDraft = readTaskForm(el.form); delete ui.taskErrors.zone; A.render(); });
  A.on('cap-step', (el) => {
    const input = document.getElementById('f-capacity');
    input.value = Math.min(50, Math.max(1, (Number(input.value) || 1) + Number(el.dataset.delta)));
    ui.taskDraft = readTaskForm(input.form);
  });
  A.on('task-create', (form) => {
    const d = readTaskForm(form);
    ui.taskDraft = d;
    ui.taskErrors = {};
    if (!d.name) ui.taskErrors.name = true;
    if (d.start >= d.end) ui.taskErrors.time = 'La hora de fin debe ser posterior al inicio.';
    if (!zoneCheck(d.activity, d.zoneId).ok) ui.taskErrors.zone = true;
    if (Object.keys(ui.taskErrors).length) {
      A.render();
      const first = document.querySelector('.form .input.is-error'); if (first && ui.taskErrors.name) first.focus();
      A.toast(ui.taskErrors.name ? 'Completa el campo nombre de la tarea' : ui.taskErrors.zone ? 'La actividad o zona no está habilitada' : 'Revisa el horario', 'error');
      return;
    }
    const letter = String.fromCharCode(65 + S.state.tasks.length);
    const t = Object.assign({ id: S.uid('t'), group: 'Grupo ' + letter, status: 'Pendiente', createdAt: Date.now() }, d);
    if (!t.instructions) t.instructions = 'Sigue las indicaciones del coordinador y del especialista.';
    S.state.tasks.push(t);
    S.state.selectedTask = t.id;
    ui.taskDraft = null; ui.selected = []; ui.assignMsg = null;
    A.toast('Tarea creada con estado «Pendiente». Ahora asigna voluntarios.');
    S.save();
    A.go('asignar');
  });

  /* ======================================================================
     Asignar voluntarios (W13)
     ====================================================================== */
  function candidates(t) {
    const q = ui.candSearch.trim().toLowerCase();
    return S.state.volunteers.filter((v) => {
      if (q && !(v.name.toLowerCase().includes(q) || v.dni.includes(q))) return false;
      if (ui.candFilters.disponibles && !available(v)) return false;
      if (ui.candFilters.capacitados && !S.trained(v)) return false;
      return true;
    }).map((v) => ({ v: v, e: S.eligibility(v, t) }))
      .sort((a, b) => Number(b.e.ok) - Number(a.e.ok));
  }
  function candidateRows(t) {
    const list = candidates(t);
    if (!list.length) return '<li>' + U.emptyState('search', 'Sin candidatos', 'Quita algún filtro para ver más voluntarios.') + '</li>';
    return list.map(({ v, e }) => {
      const checked = ui.selected.includes(v.id) || v.taskId === t.id;
      const disabled = !e.ok;
      return '<li class="cand' + (checked ? ' is-checked' : '') + (disabled ? ' is-disabled' : '') + '">' +
        '<label class="cand__label"' + (disabled ? ' data-action="cand-blocked" data-vol="' + v.id + '"' : '') + '>' +
          '<input type="checkbox" value="' + v.id + '"' + (checked ? ' checked' : '') + (disabled ? ' disabled aria-describedby="why-' + v.id + '"' : ' data-change="cand-toggle"') + '>' +
          '<span class="check__box" aria-hidden="true">' + icon('check') + '</span>' +
          '<span class="avatar avatar--sm">' + A.initials(v.name) + '</span>' +
          '<span class="cand__text"><b>' + esc(v.short) + '</b><small id="why-' + v.id + '" class="' + (e.tone === 'red' ? 't-red' : '') + '">' + esc(e.reason) + '</small></span>' +
          A.badge(e.label, e.tone) +
        '</label></li>';
    }).join('');
  }
  A.view('asignar', {
    roles: COORD, title: 'Asignar voluntarios', parent: 'tareas',
    render: function () {
      const t = S.task(S.state.selectedTask) || S.state.tasks[0];
      const z = S.zone(t.zoneId);
      const act = S.taskActivity(t);
      const assigned = S.assignedTo(t).length;
      const free = Math.max(0, t.capacity - assigned);
      const sel = ui.selected.length;
      const chip = (key, label) => '<button class="chip" type="button" aria-pressed="' + ui.candFilters[key] + '" data-action="cand-filter" data-filter="' + key + '">' + icon('check') + label + '</button>';
      const remaining = free - sel;
      return U.pageHead({ crumb: '<a href="#/tareas">Tareas</a> / ' + esc(t.name), title: 'Asignar voluntarios' }) +
        '<section class="card task-summary" aria-label="Resumen de la tarea"><span class="icon-chip icon-chip--lg">' + icon('link') + '</span>' +
          '<div><h2>' + esc(t.name) + '</h2><p class="muted">' + esc(z.name) + ' · ' + A.dateLabel(t.date) + ' · ' + esc(t.start) + ' – ' + esc(t.end) + ' · ' + A.badge(t.status, t.status === 'En curso' ? 'blue' : 'gray') + '</p>' +
          '<p class="tags">' + A.badge('Capacitación obligatoria', 'blue') + A.badge(act ? (act.experience === 'Sin experiencia' ? 'Sin experiencia requerida' : S.LEVEL_SHORT[act.experience]) : '—', 'gray') + A.badge((act ? act.epp.length : 0) + ' EPP', 'gray') + '</p></div>' +
          '<div class="task-summary__count"><small>Asignados</small><b>' + assigned + ' de ' + t.capacity + ' asignados</b><span class="bar"><i style="width:' + Math.min(100, assigned / t.capacity * 100) + '%"></i></span></div>' +
        '</section>' +
        '<div class="grid grid--2-1 grid--top">' +
          '<section class="card" aria-label="Candidatos">' +
            '<div class="toolbar"><div class="search"><label class="sr-only" for="cand-search">Buscar voluntario</label><input class="input" id="cand-search" type="search" placeholder="Buscar voluntario" value="' + esc(ui.candSearch) + '" data-input="cand-search" autocomplete="off">' + icon('search', 'search__icon') + '</div>' +
              '<div class="chips" role="group" aria-label="Filtros">' + chip('disponibles', 'Disponibles') + chip('capacitados', 'Capacitados') + '</div></div>' +
            '<ul class="cand-list" id="cand-list">' + candidateRows(t) + '</ul>' +
          '</section>' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="sel-h"><h2 class="card__title" id="sel-h">Seleccionados (' + sel + ')</h2>' +
              (sel ? '<ul class="sel-list">' + ui.selected.map((id) => '<li>' + esc(S.volunteer(id).short) + '</li>').join('') + '</ul>' : '') +
              '<p class="muted">' + (free === 0 ? 'La tarea ya tiene todos sus cupos cubiertos.' : remaining > 0 ? 'Faltan ' + remaining + (remaining === 1 ? ' voluntario' : ' voluntarios') + ' para completar la tarea.' : 'Con esta selección se completan los cupos.') + '</p>' +
              '<button class="btn btn--primary btn--block btn--lg" type="button" data-action="assign"' + (sel ? '' : ' disabled') + '>Asignar (' + sel + ')' + icon('check') + '</button>' +
            '</section>' +
            '<div id="assign-msg" aria-live="assertive">' + (ui.assignMsg ? U.notice('red', 'alert', 'No se puede asignar a ' + esc(ui.assignMsg.name), 'El voluntario no cumple con los requisitos: ' + esc(ui.assignMsg.reason.toLowerCase()) + '.') : '') + '</div>' +
          '</div>' +
        '</div>';
    }
  });
  A.on('cand-search', (el) => {
    ui.candSearch = el.value;
    const list = document.getElementById('cand-list');
    list.innerHTML = candidateRows(S.task(S.state.selectedTask));
    hydrateIcons(list);
  });
  A.on('cand-filter', (el) => { const k = el.dataset.filter; ui.candFilters[k] = !ui.candFilters[k]; A.render(); });
  A.on('cand-toggle', (el) => {
    const t = S.task(S.state.selectedTask);
    const free = t.capacity - S.assignedTo(t).length;
    if (el.checked) {
      if (ui.selected.length >= free) { el.checked = false; A.toast('No puedes superar los ' + t.capacity + ' cupos de la tarea.', 'error'); return; }
      ui.selected.push(el.value);
    } else ui.selected = ui.selected.filter((id) => id !== el.value);
    ui.assignMsg = null;
    A.render();
  });
  A.on('cand-blocked', (el, event) => {
    const t = S.task(S.state.selectedTask);
    const v = S.volunteer(el.dataset.vol);
    const e = S.eligibility(v, t);
    if (e.tone !== 'red') { A.toast(v.short + ': ' + e.reason + '.'); return; }
    event.preventDefault();
    ui.assignMsg = { name: v.short, reason: e.reason };
    const box = document.getElementById('assign-msg');
    box.innerHTML = U.notice('red', 'alert', 'No se puede asignar a ' + esc(v.short), 'El voluntario no cumple con los requisitos: ' + esc(e.reason.toLowerCase()) + '.');
    hydrateIcons(box);
  });
  A.on('assign', () => {
    const t = S.task(S.state.selectedTask);
    const chosen = ui.selected.map(S.volunteer).filter((v) => S.eligibility(v, t).ok);
    if (!chosen.length) return;
    chosen.forEach((v) => {
      v.taskId = t.id; v.taskState = 'Asignada';
      S.pushAlert({ kind: 'task', title: 'Nueva tarea asignada', message: t.name + ' en ' + S.zone(t.zoneId).name + ', ' + A.dateLabel(t.date).toLowerCase() + ' de ' + t.start + ' a ' + t.end + '.', zoneId: null, by: 'Rosa Paredes, coordinadora', to: v.id });
    });
    ui.selected = []; ui.assignMsg = null;
    A.toast(chosen.length + (chosen.length === 1 ? ' voluntario asignado' : ' voluntarios asignados') + '. Cada uno recibió el aviso «Nueva tarea asignada».');
    A.update();
  });

  /* ======================================================================
     Entrega y verificación de EPP (W14)
     ====================================================================== */
  function verification(v) {
    const r = S.requirements(v);
    if (!r.task) return { ok: false, title: 'No puede ingresar a la zona', text: 'No tiene una tarea asignada.' };
    if (!r.epp.complete) return { ok: false, title: 'No puede ingresar a la zona', text: 'Falta ' + r.epp.missing.length + ' EPP obligatorio' + (r.epp.missing.length > 1 ? 's' : '') + ': ' + A.joinList(r.epp.missing.map((id) => S.eppItem(id).name.toLowerCase())) + '. Entrégalo y vuelve a verificar.' };
    if (!S.trained(v)) return { ok: false, title: 'No puede ingresar a la zona', text: 'Tiene el EPP completo, pero su capacitación está pendiente.' };
    return { ok: true, title: 'Puede ingresar a la zona', text: 'Tiene los ' + r.epp.required.length + ' EPP obligatorios verificados.' };
  }

  A.view('epp', {
    roles: COORD, title: 'EPP',
    render: function () {
      const v = S.volunteer(S.state.eppVolunteer) || S.me();
      const r = S.requirements(v);
      const t = r.task;
      const ver = verification(v);
      const verifiedAt = ui.verified[v.id];
      const recent = S.state.volunteers.filter((x) => x.taskId);
      let eppCard;
      if (!t) {
        eppCard = '<section class="card">' + U.emptyState('helmet', 'Sin EPP requerido', v.short + ' no tiene una tarea asignada. Asígnale una tarea para saber qué EPP necesita.') + '</section>';
      } else {
        eppCard = '<form class="card" data-submit="epp-deliver" aria-labelledby="epp-h"><header class="card__head"><h2 class="card__title" id="epp-h">EPP requerido para la tarea</h2><span class="muted">' + r.epp.delivered.length + ' de ' + r.epp.required.length + ' entregados</span></header>' +
          '<ul class="epp-list">' + r.epp.required.map((id) => {
            const it = S.eppItem(id); const got = v.epp[id];
            return '<li><label class="epp-row' + (got ? ' is-done' : '') + '"><input type="checkbox" name="items" value="' + id + '"' + (got ? ' checked disabled' : '') + '><span class="check__box" aria-hidden="true">' + icon('check') + '</span>' +
              '<span class="epp-row__text"><b>' + esc(it.name) + '</b><small>' + esc(it.size) + '</small></span>' +
              A.badge(got ? 'Entregada · ' + it.size.toLowerCase() : 'Pendiente', got ? 'green' : 'orange') + '<span class="epp-row__time">' + (got ? A.time(got.at) : '—') + '</span></label></li>';
          }).join('') + '</ul>' +
          '<p class="field__msg" id="epp-msg" aria-live="assertive">' + (ui.eppMsg || '') + '</p>' +
          '<div class="form__actions"><button class="btn btn--ghost" type="button" data-action="epp-return">Registrar devolución</button><button class="btn btn--primary" type="submit"' + (r.epp.complete ? ' disabled' : '') + '>Registrar entrega' + icon('check') + '</button></div>' +
        '</form>';
      }
      return U.pageHead({ crumb: 'EPP', title: 'Entrega y verificación de EPP', lead: 'Registra lo que entregas y verifica que cada voluntario tenga su EPP antes de ingresar.' }) +
        '<div class="grid grid--2-1 grid--top">' +
          '<div class="stack">' +
            '<section class="card person-card"><span class="avatar">' + A.initials(v.name) + '</span><div><h2>' + esc(v.name) + '</h2><p class="muted">' + (t ? esc(t.name) + ' · ' + esc(r.zone.name) : 'Sin tarea asignada') + '</p></div><button class="btn btn--ghost" type="button" data-action="epp-choose">Cambiar voluntario' + icon('search') + '</button></section>' +
            eppCard +
            '<section class="card" aria-labelledby="ver-h"><header class="card__head"><h2 class="card__title" id="ver-h">Verificación antes del ingreso</h2><button class="btn btn--outline" type="button" data-action="epp-verify">' + (verifiedAt ? 'Verificar de nuevo' : 'Verificar antes del ingreso') + icon('refresh') + '</button></header>' +
              (verifiedAt ? U.notice(ver.ok ? 'green' : 'red', ver.ok ? 'check-circle' : 'alert', ver.title, esc(ver.text) + ' <span class="muted">Verificado a las ' + A.time(verifiedAt) + '.</span>') : '<p class="muted">Pulsa «Verificar antes del ingreso» para comprobar el EPP, la capacitación y la tarea.</p>') +
              '<div class="ver-tiles">' +
                '<div class="ver-tile ' + (S.trained(v) ? 'is-ok' : 'is-bad') + '">' + icon(S.trained(v) ? 'check-circle' : 'x') + '<b>Capacitación</b><small>' + (S.trained(v) ? 'Completada' : 'Pendiente') + '</small></div>' +
                '<div class="ver-tile ' + (t ? 'is-ok' : 'is-bad') + '">' + icon(t ? 'check-circle' : 'x') + '<b>Tarea asignada</b><small>' + (t ? esc(t.activity) : 'Sin tarea') + '</small></div>' +
                '<div class="ver-tile ' + (t && r.epp.complete ? 'is-ok' : 'is-bad') + '">' + icon(t && r.epp.complete ? 'check-circle' : 'x') + '<b>EPP</b><small>' + (t ? r.epp.delivered.length + ' de ' + r.epp.required.length : '—') + '</small></div>' +
              '</div>' +
            '</section>' +
          '</div>' +
          '<section class="card" aria-labelledby="rec-h"><header class="card__head"><h2 class="card__title" id="rec-h">Entregas recientes</h2><button class="btn btn--ghost btn--sm" type="button" data-action="epp-history">Historial</button></header><ul class="deliveries">' +
            recent.map((x) => { const es = S.eppStatus(x, S.task(x.taskId)); const tone = es.complete ? 'green' : es.delivered.length ? 'orange' : 'gray'; const label = es.complete ? 'Completo' : es.delivered.length ? 'Pendiente' : 'Sin entregar'; const last = Object.values(x.epp).map((e) => e.at).sort().pop();
              return '<li><button type="button" data-action="epp-pick" data-vol="' + x.id + '"' + (x.id === v.id ? ' aria-current="true"' : '') + '><span class="avatar avatar--sm">' + A.initials(x.name) + '</span><span><b>' + esc(x.short) + '</b><small>' + es.delivered.length + ' de ' + es.required.length + (last ? ' · ' + A.time(last) : '') + '</small></span>' + A.badge(label, tone) + '</button></li>'; }).join('') +
          '</ul></section>' +
        '</div>';
    }
  });
  A.on('epp-pick', (el) => { S.state.eppVolunteer = el.dataset.vol; ui.eppMsg = null; A.update(); });
  A.on('epp-choose', () => {
    const current = S.state.eppVolunteer;
    A.dialog({ icon: 'users',
      title: 'Cambiar voluntario', subtitle: 'Elige a quién entregas o verificas el EPP.',
      body: '<fieldset class="choice-list"><legend class="sr-only">Voluntarios</legend>' + S.state.volunteers.map((v) => '<label class="choice"><input type="radio" name="vol" value="' + v.id + '"' + (v.id === current ? ' checked' : '') + '><span class="avatar avatar--sm">' + A.initials(v.name) + '</span><span><b>' + esc(v.name) + '</b><small>' + (v.taskId ? esc(S.task(v.taskId).name) : 'Sin tarea asignada') + '</small></span></label>').join('') + '</fieldset>',
      submit: 'Seleccionar',
      onSubmit: function (form) { S.state.eppVolunteer = form.elements.vol.value; ui.eppMsg = null; A.update(); }
    });
  });
  A.on('epp-deliver', (form) => {
    const v = S.volunteer(S.state.eppVolunteer);
    const items = new FormData(form).getAll('items').filter((id) => !v.epp[id]);
    if (!items.length) { ui.eppMsg = 'Marca el EPP que estás entregando.'; A.render(); return; }
    const now = Date.now();
    items.forEach((id) => { v.epp[id] = { at: now }; });
    S.state.equipmentHistory.push({ id: S.uid('h'), volunteerId: v.id, type: 'Entrega', items: items.map((id) => S.eppItem(id).name + ' (' + S.eppItem(id).size.toLowerCase() + ')'), at: now });
    ui.eppMsg = null;
    delete ui.verified[v.id];
    if (v.id === 'v1') S.pushAlert({ kind: 'task', title: 'EPP recibido', message: 'Se registró la entrega de ' + A.joinList(items.map((id) => S.eppItem(id).name.toLowerCase())) + '.', zoneId: null, by: 'Rosa Paredes, coordinadora', to: 'v1' });
    A.toast('Entrega registrada: ' + A.joinList(items.map((id) => S.eppItem(id).name)) + '. ' + v.short + ' ya la ve como «Recibido».');
    A.update();
  });
  A.on('epp-verify', () => {
    const v = S.volunteer(S.state.eppVolunteer);
    ui.verified[v.id] = Date.now();
    const ver = verification(v);
    A.toast(ver.title + '.', ver.ok ? null : 'error');
    A.render();
  });
  A.on('epp-return', () => {
    const v = S.volunteer(S.state.eppVolunteer);
    const owned = Object.keys(v.epp);
    if (!owned.length) { A.toast(v.short + ' no tiene EPP entregado.'); return; }
    if (v.taskState === 'En curso') { A.toast('No se puede registrar la devolución mientras la tarea está en curso.', 'error'); return; }
    if (v.inside) { A.toast('Registra primero la salida de la zona antes de la devolución.', 'error'); return; }
    A.dialog({ icon: 'package',
      title: 'Registrar devolución', subtitle: v.name,
      body: '<fieldset class="choice-list"><legend class="field__label">EPP que devuelve</legend>' + owned.map((id) => '<label class="choice"><input type="checkbox" name="items" value="' + id + '" checked><span><b>' + esc(S.eppItem(id).name) + '</b><small>' + esc(S.eppItem(id).size) + '</small></span></label>').join('') + '</fieldset>',
      submit: 'Registrar devolución',
      onSubmit: function (form) {
        const items = new FormData(form).getAll('items');
        if (!items.length) return false;
        items.forEach((id) => { delete v.epp[id]; });
        S.state.equipmentHistory.push({ id: S.uid('h'), volunteerId: v.id, type: 'Devolución', items: items.map((id) => S.eppItem(id).name), at: Date.now() });
        delete ui.verified[v.id];
        A.toast('Devolución registrada.');
        A.update();
      }
    });
  });
  A.on('epp-history', () => {
    const hist = S.state.equipmentHistory.slice().sort((a, b) => b.at - a.at);
    A.dialog({ icon: 'clock',
      title: 'Historial de EPP', subtitle: 'Entregas y devoluciones de esta sesión',
      body: hist.length ? '<ul class="timeline">' + hist.map((h) => '<li><span class="timeline__icon">' + icon('helmet', 'icon--sm') + '</span><div><b>' + A.dayTime(h.at) + ' · ' + h.type + ' · ' + esc(S.volunteer(h.volunteerId).short) + '</b><small>' + esc(h.items.join(', ')) + '</small></div></li>').join('') + '</ul>' : U.emptyState('helmet', 'Aún no hay movimientos', 'Las entregas y devoluciones que registres aparecerán aquí.'),
      cancel: 'Cerrar'
    });
  });

  /* ======================================================================
     Control de ingreso y salida (W15)
     ====================================================================== */
  function writeAccess(code) {
    const st = S.state;
    const zoneId = ui.accessZone;
    const z = S.zone(zoneId);
    const v = st.volunteers.find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
    const now = Date.now();
    if (!v) return { tone: 'red', icon: 'alert', title: 'Código no reconocido', text: '«' + code + '» no corresponde a ningún voluntario registrado.' };
    if (ui.mode === 'Ingreso') {
      if (v.inside) return { tone: 'orange', icon: 'alert', title: 'Ingreso ya registrado', text: v.short + ' tiene un ingreso activo en ' + S.zone(v.inside.zoneId).name + ' desde ' + A.time(v.inside.since) + '. Registra primero su salida.' };
      const blockers = S.entryBlockers(v, zoneId);
      if (blockers.length) return { tone: 'red', icon: 'x', title: 'Ingreso bloqueado', text: v.short + ' no puede ingresar: ' + A.joinList(blockers) + '.' };
      st.records.push({ id: S.uid('rec'), volunteerId: v.id, type: 'Ingreso', zoneId: zoneId, at: now, synced: !st.offline, syncedAt: st.offline ? null : now, by: 'Rosa Paredes' });
      v.inside = { zoneId: zoneId, since: now };
      if (st.offline) return { tone: 'blue', icon: 'clock', title: 'Ingreso registrado por sincronizar', text: v.short + ' · ' + A.time(now) + ' · ' + z.name + '. Se guardó en este dispositivo y se enviará al volver la señal.' };
      return { tone: 'green', icon: 'check-circle', title: 'Ingreso registrado', text: A.time(now) + ' · ' + z.name + ' · ' + v.short };
    }
    if (!v.inside || v.inside.zoneId !== zoneId) return { tone: 'red', icon: 'alert', title: 'El voluntario no tiene un ingreso activo', text: v.short + ' no tiene un ingreso registrado en ' + z.name + '.' };
    const stay = A.duration(v.inside.since);
    st.records.push({ id: S.uid('rec'), volunteerId: v.id, type: 'Salida', zoneId: zoneId, at: now, synced: !st.offline, syncedAt: st.offline ? null : now, by: 'Rosa Paredes' });
    v.inside = null;
    if (st.offline) return { tone: 'blue', icon: 'clock', title: 'Salida registrada por sincronizar', text: v.short + ' · ' + A.time(now) + ' · permaneció ' + stay + '. Se enviará al volver la señal.' };
    return { tone: 'green', icon: 'check-circle', title: 'Salida registrada', text: A.time(now) + ' · ' + z.name + ' · ' + v.short + ' permaneció ' + stay + '.' };
  }

  A.view('accesos', {
    roles: COORD, title: 'Ingresos y salidas',
    render: function () {
      const st = S.state;
      const z = S.zone(ui.accessZone);
      const inside = st.volunteers.filter((v) => v.inside && v.inside.zoneId === z.id);
      const history = st.records.filter((r) => r.zoneId === z.id).sort((a, b) => b.at - a.at).slice(0, 8);
      const res = ui.lastScan;
      return U.pageHead({ crumb: 'Ingresos y salidas', title: 'Control de ingreso y salida', lead: 'Escanea el código QR del voluntario cuando entra y cuando sale de la zona.' }) +
        '<div class="grid grid--1-2 grid--top">' +
          '<form class="card form" data-submit="access-code" aria-label="Registrar movimiento">' +
            '<fieldset class="tabs-toggle"><legend class="sr-only">Tipo de movimiento</legend>' +
              ['Ingreso', 'Salida'].map((m) => '<label><input type="radio" name="mode" value="' + m + '"' + (ui.mode === m ? ' checked' : '') + ' data-change="access-mode">' + icon(m === 'Ingreso' ? 'log-in' : 'log-out') + m + '</label>').join('') +
            '</fieldset>' +
            U.select({ name: 'zone', label: 'Zona', value: z.id, options: st.zones.map((x) => [x.id, x.name]), attrs: ' data-change="access-zone"' }) +
            '<div class="scan-box">' + icon('qr', 'icon--xl') + '<p>Apunta la cámara al código QR del voluntario</p><button class="btn btn--primary" type="button" data-action="access-scan">Simular escaneo' + icon('scan') + '</button></div>' +
            '<p class="divider"><span>o escribe el código</span></p>' +
            '<div class="field"><label class="field__label" for="f-code">Código del voluntario</label><div class="inline-add"><input class="input" id="f-code" name="code" value="' + esc(ui.code || 'ECQ-0248') + '" autocomplete="off" spellcheck="false"><button class="btn btn--outline" type="submit">Registrar</button></div>' +
              '<p class="field__hint"><button class="link" type="button" data-action="access-codes">Ver códigos de prueba</button></p></div>' +
            '<div id="scan-result" aria-live="assertive">' + (res ? U.notice(res.tone, res.icon, esc(res.title), esc(res.text)) : U.notice('gray', 'info', 'Listo para registrar ' + ui.mode.toLowerCase() + 's', 'Aún no hay movimientos registrados en este turno.')) + '</div>' +
          '</form>' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="in-h"><header class="card__head"><h2 class="card__title" id="in-h">Dentro de ' + esc(z.name) + '</h2>' + A.badge(inside.length + (inside.length === 1 ? ' persona' : ' personas'), 'blue') + '</header>' +
              '<div class="table-wrap"><table class="table"><caption class="sr-only">Voluntarios con ingreso activo</caption><thead><tr><th scope="col">Voluntario</th><th scope="col">Ingreso</th><th scope="col">Tiempo en zona</th><th scope="col">Tarea</th></tr></thead><tbody>' +
                (inside.length ? inside.map((v) => '<tr><th scope="row"><span class="person person--static"><span class="avatar avatar--sm">' + A.initials(v.name) + '</span><b>' + esc(v.short) + '</b></span></th><td>' + A.time(v.inside.since) + '</td><td>' + A.duration(v.inside.since) + '</td><td>' + (v.taskId ? esc(S.task(v.taskId).activity) : '—') + '</td></tr>').join('') : '<tr><td colspan="4" class="muted">Nadie tiene un ingreso activo en esta zona.</td></tr>') +
              '</tbody></table></div></section>' +
            '<section class="card" aria-labelledby="hist-h"><h2 class="card__title" id="hist-h">Historial de ingresos y salidas</h2>' +
              '<div class="table-wrap"><table class="table"><caption class="sr-only">Últimos movimientos en la zona</caption><thead><tr><th scope="col">Hora</th><th scope="col">Voluntario</th><th scope="col">Tipo</th><th scope="col">Estado</th></tr></thead><tbody>' +
                (history.length ? history.map((r) => '<tr><td>' + A.dayTime(r.at) + '</td><th scope="row">' + esc(S.volunteer(r.volunteerId).short) + '</th><td>' + A.badge(r.type, r.type === 'Ingreso' ? 'green' : 'gray') + '</td><td>' + (r.synced ? '<span class="muted">Sincronizado ' + A.time(r.syncedAt) + '</span>' : A.badge('Por sincronizar', 'orange')) + '</td></tr>').join('') : '<tr><td colspan="4" class="muted">Sin movimientos en esta zona.</td></tr>') +
              '</tbody></table></div></section>' +
          '</div>' +
        '</div>';
    }
  });
  A.on('access-mode', (el) => { ui.mode = el.value; ui.lastScan = null; A.render(); });
  A.on('access-zone', (el) => { ui.accessZone = el.value; ui.lastScan = null; A.render(); });
  function doScan(code) {
    if (!code.trim()) { A.toast('Escribe o escanea un código.', 'error'); return; }
    ui.code = code.trim().toUpperCase();
    ui.lastScan = writeAccess(code);
    A.update();
  }
  A.on('access-scan', () => doScan(document.getElementById('f-code').value || 'ECQ-0248'));
  A.on('access-code', (form) => doScan(form.elements.code.value));
  A.on('access-codes', () => {
    A.dialog({ icon: 'qr',
      title: 'Códigos de prueba', subtitle: 'Copia uno en «Código del voluntario».',
      body: '<ul class="codes">' + S.state.volunteers.map((v) => '<li><code>' + v.code + '</code><span>' + esc(v.short) + '</span>' + (S.entryBlockers(v, ui.accessZone).length ? A.badge('No apto', 'red') : A.badge('Apto', 'green')) + '<button class="btn btn--ghost btn--sm" type="button" data-action="use-code" data-code="' + v.code + '">Usar</button></li>').join('') + '</ul>',
      cancel: 'Cerrar'
    });
  });
  A.on('use-code', (el) => { A.closeDialog(); const input = document.getElementById('f-code'); if (input) { input.value = el.dataset.code; input.focus(); } });

  /* ======================================================================
     Sincronización (W16)
     ====================================================================== */
  const STATUS_TONE = { 'Por sincronizar': 'orange', 'Enviando': 'blue', 'Enviado': 'green', 'No enviado': 'red' };

  /** Envía los registros pendientes en orden de captura (del más antiguo al más reciente). */
  function startSync() {
    const st = S.state;
    if (st.offline || (ui.sync && ui.sync.running)) return;
    const queue = S.pendingRecords().sort((a, b) => a.at - b.at);
    if (!queue.length) return;
    ui.sync = { running: true, ids: queue.map((r) => r.id), status: {}, sent: 0, total: queue.length };
    queue.forEach((r) => { ui.sync.status[r.id] = 'Por sincronizar'; });
    let i = 0;
    const refresh = () => { if (['sincronizacion', 'accesos', 'panel'].includes(location.hash.replace(/^#\/?/, ''))) A.render(); };
    refresh();
    const tick = () => {
      if (S.state.offline) { ui.sync.running = false; ui.sync.status[queue[i] && queue[i].id] = 'Por sincronizar'; S.save(); refresh(); A.toast('Se perdió la conexión. Los registros restantes se enviarán en el siguiente intento.'); return; }
      if (i >= queue.length) {
        ui.sync.running = false;
        st.lastSync = Date.now();
        st.syncHistory.unshift({ at: st.lastSync, count: queue.length, status: 'Completa' });
        S.save(); refresh();
        A.toast('Sincronización completa: ' + queue.length + (queue.length === 1 ? ' registro enviado.' : ' registros enviados.'));
        return;
      }
      const rec = queue[i];
      ui.sync.status[rec.id] = 'Enviando';
      refresh();
      setTimeout(() => {
        if (S.state.offline) { tick(); return; }
        rec.synced = true; rec.syncedAt = Date.now();
        ui.sync.status[rec.id] = 'Enviado';
        ui.sync.sent += 1; i += 1;
        S.save();
        tick();
      }, 900);
    };
    setTimeout(tick, 400);
  }
  A.startSync = startSync;
  A.on('sync-now', () => {
    if (S.state.offline) { A.toast('Sin conexión: desactiva «Simular sin conexión» para sincronizar.', 'error'); return; }
    if (!S.pendingRecords().length) { A.toast('No hay registros pendientes.'); return; }
    startSync();
  });

  A.view('sincronizacion', {
    roles: COORD, title: 'Sincronización', ownOfflineBanner: true,
    render: function () {
      const st = S.state;
      const pending = S.pendingRecords().sort((a, b) => a.at - b.at);
      const sync = ui.sync;
      const syncing = !!(sync && sync.running);
      const rows = (sync && (syncing || sync.sent)) ? sync.ids.map((id) => st.records.find((r) => r.id === id)).filter(Boolean) : pending;
      const statusOf = (r) => (sync && sync.status[r.id]) || (r.synced ? 'Enviado' : 'Por sincronizar');
      const sent = sync ? sync.sent : 0;
      const total = sync ? sync.total : pending.length;
      let banner, title, subtitle, ic;
      if (st.offline) { banner = U.notice('orange', 'wifi-off', 'Sin conexión · los registros se guardan aquí', pending.length + (pending.length === 1 ? ' registro en cola.' : ' registros en cola.') + ' Se enviarán solos cuando vuelva la señal.'); title = 'Sin conexión'; subtitle = 'Se sincronizará sola al volver la señal.'; ic = 'wifi-off'; }
      else if (syncing) { banner = U.notice('blue', 'refresh', 'En línea · enviando registros', 'Enviando ' + sent + ' de ' + total + '. Mantén la app abierta hasta terminar.'); title = 'Sincronizando'; subtitle = 'Enviando ' + sent + ' de ' + total; ic = 'refresh'; }
      else if (pending.length) { banner = U.notice('blue', 'wifi', 'En línea', 'Conexión disponible. Puedes sincronizar los registros pendientes.'); title = 'Listo para sincronizar'; subtitle = pending.length + ' registros esperan envío.'; ic = 'refresh'; }
      else { banner = sync && sync.sent ? U.notice('green', 'check-circle', 'Sincronización completa', sync.sent + (sync.sent === 1 ? ' registro enviado' : ' registros enviados') + ' a las ' + A.time(st.lastSync) + '. Ya aparecen en «Ingresos y salidas».') : ''; title = 'Todo sincronizado'; subtitle = 'No hay registros pendientes.'; ic = 'check-circle'; }

      return banner + U.pageHead({ crumb: 'Sincronización', title: 'Sincronización', lead: 'Registros guardados sin conexión y su envío al servidor.' }) +
        '<div class="grid grid--2-1 grid--top">' +
          '<section class="card" aria-labelledby="pend-h"><header class="card__head"><h2 class="card__title" id="pend-h">Registros pendientes</h2>' + A.badge(pending.length + ' en cola', pending.length ? 'orange' : 'green') + '</header>' +
            '<div class="table-wrap"><table class="table"><caption class="sr-only">Registros guardados en el dispositivo</caption><thead><tr><th scope="col">Tipo</th><th scope="col">Voluntario</th><th scope="col">Zona</th><th scope="col">Hora</th><th scope="col">Estado</th></tr></thead><tbody>' +
              (rows.length ? rows.map((r) => '<tr><td>' + A.badge(r.type, r.type === 'Ingreso' ? 'green' : 'gray') + '</td><th scope="row">' + esc(S.volunteer(r.volunteerId).short) + '</th><td>' + esc(S.zone(r.zoneId).name) + '</td><td>' + A.time(r.at) + '</td><td>' + A.badge(statusOf(r), STATUS_TONE[statusOf(r)]) + '</td></tr>').join('') : '<tr><td colspan="5" class="muted">No hay registros pendientes.</td></tr>') +
            '</tbody></table></div>' +
            '<p class="muted small">' + icon('info', 'icon--sm') + 'Los registros se conservan en este dispositivo hasta que se envíen. Si un envío falla, se reintenta sin perder datos.</p>' +
          '</section>' +
          '<div class="stack">' +
            '<section class="card sync-card" aria-labelledby="sync-h"><div class="sync-card__head"><span class="sync-card__icon' + (st.offline ? ' is-off' : '') + '">' + icon(ic) + '</span><div><h2 class="card__title" id="sync-h">' + title + '</h2><p class="muted">' + subtitle + '</p></div></div>' +
              '<dl class="data-list data-list--compact"><div><dt>Última sincronización</dt><dd>' + A.dayTime(st.lastSync) + '</dd></div><div><dt>Pendientes</dt><dd>' + pending.length + ' registros</dd></div><div><dt>Enviados</dt><dd>' + sent + ' de ' + total + '</dd></div></dl>' +
              '<span class="bar" role="progressbar" aria-label="Progreso de envío" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + sent + '"><i style="width:' + (total ? sent / total * 100 : 0) + '%"></i></span>' +
              '<button class="btn btn--primary btn--block" type="button" data-action="sync-now"' + (st.offline || syncing || !pending.length ? ' disabled' : '') + '>Sincronizar ahora' + icon('refresh') + '</button>' +
              (st.offline ? '<p class="muted small">Desactiva «Simular sin conexión» para enviar.</p>' : '') +
            '</section>' +
            '<section class="card" aria-labelledby="sh-h"><h2 class="card__title" id="sh-h">Historial de envíos</h2><ul class="sync-history">' +
              st.syncHistory.slice(0, 5).map((h) => '<li><b>' + A.time(h.at) + '</b><span>' + (h.note ? esc(h.note) : h.count + (h.count === 1 ? ' registro enviado' : ' registros enviados')) + '</span>' + A.badge(h.status, h.status === 'Completa' ? 'green' : 'orange') + '</li>').join('') +
            '</ul></section>' +
          '</div>' +
        '</div>';
    }
  });
})();
