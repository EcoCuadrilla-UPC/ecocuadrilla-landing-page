/* ==========================================================================
   EcoCuadrilla · pantallas de la voluntaria (María Quispe)
   Inicio/Mi perfil · Mi registro (W02, W03) · Capacitación (W04)
   Mi tarea (W05) · Mi código QR (W06)
   ========================================================================== */
(function () {
  'use strict';

  const S = window.Store;
  const A = window.App;
  const U = window.UI;
  const esc = A.esc;
  const VOL = ['volunteer'];

  /* Estado temporal de la interfaz (no se guarda). */
  const ui = { regStep: null, step1Errors: {}, step1Submitted: false, step2Errors: {}, trainingMsg: null, trainingConfirmMsg: null, review: {} };

  /* ======================================================================
     Inicio · Mi perfil (M42, M43)
     ====================================================================== */
  A.view('inicio', {
    roles: VOL, title: 'Inicio',
    render: function () {
      const v = S.me();
      const r = S.requirements(v);
      const done = v.training.done.length;
      const trained = S.trained(v);
      const z = r.zone;
      const steps = [
        { ok: v.registered, title: 'Registro', text: v.registered ? 'Completado' : (v.personalSaved ? 'Falta tu perfil de voluntario' : 'Completa tus datos personales'), route: 'registro' },
        { ok: trained, title: 'Capacitación', text: trained ? 'Completada · ' + esc(v.training.completedAt) : done + ' de 3 módulos', route: 'capacitacion' },
        { ok: S.canStart(v) || v.taskState === 'En curso' || v.taskState === 'Finalizada', title: 'Mi tarea', text: r.task ? esc(r.task.activity) + ' · ' + (v.taskState === 'Asignada' ? 'por iniciar' : v.taskState.toLowerCase()) : 'Sin tarea asignada', route: 'mi-tarea' },
        { ok: !!v.inside, title: 'Ingreso a la zona', text: v.inside ? 'Ingreso activo · ' + esc(S.zone(v.inside.zoneId).name) + ' · desde ' + A.time(v.inside.since) : 'Sin ingreso activo', route: 'mi-qr' }
      ];
      const skills = v.skills.length ? v.skills.map((s) => A.badge(s, 'gray', 'badge--plain')).join('') : '<span class="muted">Aún no registras habilidades.</span>';
      const days = v.days.length ? esc(v.days.join(', ')) : 'Sin días registrados';
      const hours = v.from && v.until ? esc(v.from) + ' – ' + esc(v.until) : '';
      const period = v.periodFrom && v.periodTo ? A.dateLabel(v.periodFrom).replace('Hoy · ', '') + ' – ' + A.dateLabel(v.periodTo).replace('Hoy · ', '') : 'Sin período registrado';

      return U.pageHead({ crumb: 'Inicio', title: 'Hola, María', lead: 'Este es tu avance para participar en la emergencia.', actions: '<a class="btn btn--outline" href="#/registro">' + icon('edit') + 'Editar mi registro</a>' }) +
        '<div class="grid grid--2-1">' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="avance-title"><h2 class="card__title" id="avance-title">Tu avance</h2>' +
              '<ol class="progress-list">' + steps.map((s, i) =>
                '<li><a href="#/' + s.route + '" class="progress-list__item">' +
                  '<span class="progress-list__mark ' + (s.ok ? 'is-ok' : '') + '">' + (s.ok ? icon('check', 'icon--sm') : (i + 1)) + '</span>' +
                  '<span><b>' + s.title + '</b><small>' + s.text + '</small></span>' + icon('chevron-right') + '</a></li>').join('') +
              '</ol></section>' +
            '<section class="card" aria-labelledby="perfil-title"><h2 class="card__title" id="perfil-title">Mi perfil</h2>' +
              '<dl class="data-list">' +
                '<div><dt>Nombre</dt><dd>' + esc(v.name) + '</dd></div>' +
                '<div><dt>DNI</dt><dd>' + esc(v.dni) + '</dd></div>' +
                '<div><dt>Celular</dt><dd>' + esc(v.phone || '—') + '</dd></div>' +
                '<div><dt>Contacto de emergencia</dt><dd>' + esc(v.contactName || '—') + (v.contactPhone ? ' · ' + esc(v.contactPhone) : '') + '</dd></div>' +
              '</dl>' +
              '<h3 class="card__subtitle">Experiencia</h3><p>' + (v.hasExperience === true ? esc(v.expAreas.join(', ') || 'Experiencia en emergencias') + ' · ' + esc(v.expTime) + (v.lastParticipation ? '. Última: ' + esc(v.lastParticipation) + '.' : '') : v.hasExperience === false ? 'Sin experiencia previa' : '<span class="muted">Aún no registras tu experiencia.</span>') + '</p>' +
              '<h3 class="card__subtitle">Habilidades</h3><p class="tags">' + skills + '</p>' +
              '<h3 class="card__subtitle">Disponibilidad</h3><p>' + days + (hours ? ' · ' + hours : '') + '<br><span class="muted">' + period + '</span></p>' +
            '</section>' +
          '</div>' +
          '<div class="stack">' +
            '<section class="card card--mint"><h2 class="card__title">Mi credencial</h2><p class="muted">ID ' + esc(v.code) + '</p><div class="qr qr--sm">' + window.qrSvg(v.code) + '</div><a class="btn btn--outline btn--block" href="#/mi-qr">' + icon('qr') + 'Ver mi código QR</a></section>' +
            (z ? '<section class="card"><h2 class="card__title">Mi zona</h2><p><b>' + esc(z.name) + '</b></p><p class="tags">' + A.zoneBadge(z) + A.riskBadge(z.risk) + '</p><a class="link" href="#/mi-tarea">Ver tarea y riesgos ' + icon('chevron-right', 'icon--sm') + '</a></section>' : '') +
          '</div>' +
        '</div>';
    }
  });

  /* ======================================================================
     Mi registro · Paso 1 (W02) y Paso 2 (W03)
     ====================================================================== */
  const STEP1 = [
    { name: 'name', label: 'Nombres y apellidos', required: true },
    { name: 'dni', label: 'DNI', required: true },
    { name: 'phone', label: 'Celular', required: true },
    { name: 'birth', label: 'Fecha de nacimiento', required: true },
    { name: 'district', label: 'Distrito de residencia', required: true },
    { name: 'email', label: 'Correo electrónico', required: false },
    { name: 'contactName', label: 'Nombre del contacto', required: true },
    { name: 'contactPhone', label: 'Celular del contacto', required: true }
  ];

  /** Valida un campo del paso 1. Devuelve { state, msg } para pintar el campo. */
  function validate1(name, raw, submitted) {
    const value = (raw || '').trim();
    const def = STEP1.find((f) => f.name === name);
    if (!value) {
      if (def.required && submitted) return { state: 'error', msg: 'Dato obligatorio pendiente.' };
      return { state: '', msg: '' };
    }
    if (name === 'dni') return /^\d{8}$/.test(value) ? { state: 'ok', msg: 'DNI verificado', tone: 'ok' } : { state: 'error', msg: 'El DNI debe tener 8 dígitos.' };
    if (name === 'phone' || name === 'contactPhone') return /^9\d{8}$/.test(value.replace(/\s/g, '')) ? { state: '', msg: '' } : { state: 'error', msg: 'Ingresa un celular de 9 dígitos que empiece con 9.' };
    if (name === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? { state: '', msg: '' } : { state: 'error', msg: 'Revisa el formato del correo.' };
    if (name === 'birth') {
      const age = (Date.now() - new Date(value).getTime()) / (365.25 * 864e5);
      return age >= 18 ? { state: '', msg: '' } : { state: 'error', msg: 'Debes ser mayor de 18 años para participar.' };
    }
    return { state: '', msg: '' };
  }

  function paintField(input, result) {
    input.classList.toggle('is-error', result.state === 'error');
    input.classList.toggle('is-ok', result.state === 'ok');
    if (result.state === 'error') input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    const msg = document.getElementById(input.id + '-msg');
    if (msg) { msg.textContent = result.msg || ''; msg.className = 'field__msg' + (result.tone === 'ok' ? ' field__msg--ok' : ''); }
    input.closest('.field').classList.toggle('show-icon', result.state === 'ok');
  }

  function stepper(step, v) {
    const items = [['Datos personales', v.personalSaved], ['Perfil de voluntario', v.registered], ['Confirmación', v.registered]];
    return '<ol class="stepper" aria-label="Pasos del registro">' + items.map((it, i) => {
      const n = i + 1;
      const state = n === step ? 'is-current' : it[1] ? 'is-done' : '';
      const content = '<span class="stepper__num">' + (it[1] && n !== step ? icon('check', 'icon--sm') : n) + '</span><span>' + it[0] + '</span>';
      const clickable = n === 1 || (n === 2 && v.personalSaved);
      return '<li class="stepper__item ' + state + '"' + (n === step ? ' aria-current="step"' : '') + '>' +
        (clickable && n !== step && n < 3 ? '<button type="button" data-action="reg-step" data-step="' + n + '">' + content + '</button>' : '<span class="stepper__static">' + content + '</span>') + '</li>';
    }).join('') + '</ol>';
  }

  function step1(v) {
    const e = ui.step1Errors;
    const val = (n) => v[n] || '';
    const st = (n) => (e[n] ? e[n].state : (n === 'dni' && /^\d{8}$/.test(val('dni')) ? 'ok' : ''));
    const ms = (n) => (e[n] ? e[n].msg : (n === 'dni' && /^\d{8}$/.test(val('dni')) ? 'DNI verificado' : ''));
    const tone = (n) => (st(n) === 'ok' ? 'ok' : '');
    const missing = STEP1.filter((f) => e[f.name] && e[f.name].state === 'error');
    const consentError = ui.step1Submitted && !v.consent;

    const summary = missing.length || consentError
      ? U.notice('red', 'alert', missing.length ? 'Falta un dato obligatorio' : 'Falta tu autorización', missing.length ? 'Completa el campo ' + esc(missing[0].label) + (missing[0].name === 'contactPhone' ? '.' : '.') : 'Acepta el uso de tus datos para coordinar esta emergencia.')
      : '';
    return '<div class="grid grid--2-1">' +
      '<form class="card form" data-submit="reg-step1" novalidate aria-labelledby="paso1">' +
        '<h2 class="sr-only" id="paso1">Paso 1 de 3 · Datos personales</h2>' +
        '<div class="form-grid">' +
          U.field({ name: 'name', label: 'Nombres y apellidos', required: true, value: val('name'), state: st('name'), msg: ms('name'), attrs: ' autocomplete="name" data-input="reg-input"' }) +
          U.field({ name: 'dni', label: 'DNI', required: true, value: val('dni'), state: st('dni'), msg: ms('dni'), msgTone: tone('dni'), icon: 'check', className: st('dni') === 'ok' ? 'show-icon' : '', attrs: ' inputmode="numeric" maxlength="8" data-input="reg-input"' }) +
          U.field({ name: 'phone', label: 'Celular', required: true, type: 'tel', value: val('phone'), state: st('phone'), msg: ms('phone'), attrs: ' inputmode="numeric" maxlength="9" autocomplete="tel" data-input="reg-input"' }) +
          U.field({ name: 'birth', label: 'Fecha de nacimiento', required: true, type: 'date', value: val('birth'), state: st('birth'), msg: ms('birth'), attrs: ' data-input="reg-input"' }) +
          U.select({ name: 'district', label: 'Distrito de residencia', required: true, value: val('district'), options: S.DISTRICTS, placeholder: 'Selecciona', state: st('district'), msg: ms('district'), attrs: ' data-input="reg-input"' }) +
          U.field({ name: 'email', label: 'Correo electrónico (opcional)', type: 'email', value: val('email'), state: st('email'), msg: ms('email'), attrs: ' autocomplete="email" data-input="reg-input"' }) +
        '</div>' +
        '<h3 class="form__section">Contacto de emergencia</h3>' +
        '<div class="form-grid">' +
          U.field({ name: 'contactName', label: 'Nombre del contacto', required: true, value: val('contactName'), state: st('contactName'), msg: ms('contactName'), attrs: ' data-input="reg-input"' }) +
          U.field({ name: 'contactPhone', label: 'Celular del contacto', required: true, type: 'tel', value: val('contactPhone'), placeholder: 'Ingresa un celular', state: st('contactPhone'), msg: ms('contactPhone'), attrs: ' inputmode="numeric" maxlength="9" data-input="reg-input"' }) +
        '</div>' +
        '<label class="check' + (consentError ? ' is-error' : '') + '"><input type="checkbox" name="consent"' + (v.consent ? ' checked' : '') + ' data-change="reg-consent"><span class="check__box" aria-hidden="true">' + icon('check') + '</span><span>Acepto que mis datos se usen solo para coordinar esta emergencia.</span></label>' +
        '<div class="form__actions"><button class="btn btn--ghost" type="button" data-action="reg-cancel">Cancelar</button><button class="btn btn--primary" type="submit">Continuar' + icon('chevron-right') + '</button></div>' +
      '</form>' +
      '<div class="stack"><div id="reg-summary" aria-live="assertive">' + summary + '</div>' +
        '<aside class="card"><h2 class="card__title">¿Por qué pedimos estos datos?</h2><ul class="reason-list">' +
          '<li>' + icon('qr') + 'Para identificarte con tu código QR al entrar y salir de la zona.</li>' +
          '<li>' + icon('shield') + 'Para avisar a tu contacto si te ocurre algo durante la actividad.</li>' +
          '<li>' + icon('clipboard') + 'Para asignarte tareas acordes a tu perfil.</li>' +
        '</ul></aside></div>' +
    '</div>';
  }

  function step2(v) {
    const e = ui.step2Errors;
    const hasExp = v.hasExperience;
    const skillsAll = S.SKILLS.concat(v.otherSkills || []);
    const dayButtons = S.DAYS.map(([abbr, full]) => '<label class="day"><input type="checkbox" name="days" value="' + full + '"' + (v.days.includes(full) ? ' checked' : '') + '><span title="' + full + '" aria-hidden="true">' + abbr + '</span><span class="sr-only">' + full + '</span></label>').join('');
    return '<form class="grid grid--2-1" data-submit="reg-step2" novalidate>' +
      '<div class="stack">' +
        '<fieldset class="card" aria-describedby="exp-msg">' +
          '<legend class="card__title card__title--legend">Experiencia previa</legend>' +
          '<div class="radio-cards">' +
            '<label class="radio-card"><input type="radio" name="hasExperience" value="yes"' + (hasExp === true ? ' checked' : '') + ' data-change="reg-exp"><span class="radio-card__dot" aria-hidden="true"></span><span><b>Tengo experiencia</b><small>En emergencias o voluntariados anteriores</small></span></label>' +
            '<label class="radio-card"><input type="radio" name="hasExperience" value="no"' + (hasExp === false ? ' checked' : '') + ' data-change="reg-exp"><span class="radio-card__dot" aria-hidden="true"></span><span><b>No tengo experiencia</b><small>Igual puedes participar en tareas básicas</small></span></label>' +
          '</div>' +
          '<p class="field__msg" id="exp-msg">' + (e.exp || '') + '</p>' +
          '<div class="exp-details" id="exp-details"' + (hasExp === true ? '' : ' hidden') + '>' +
            '<fieldset class="field"><legend class="field__label">¿En qué tienes experiencia? <span aria-hidden="true">*</span></legend><div class="chips">' + S.EXP_AREAS.map((a) => U.checkChip('expAreas', a, v.expAreas.includes(a))).join('') + '</div><p class="field__msg">' + (e.areas || '') + '</p></fieldset>' +
            '<div class="form-grid">' +
              U.select({ name: 'expTime', label: 'Tiempo de experiencia', required: true, value: v.expTime, options: S.EXP_TIMES, placeholder: 'Selecciona', state: e.time ? 'error' : '', msg: e.time || '' }) +
              U.field({ name: 'lastParticipation', label: 'Última participación', value: v.lastParticipation, placeholder: 'Ej.: Huaicos de Chosica · 2023' }) +
            '</div>' +
          '</div>' +
        '</fieldset>' +
        '<fieldset class="card">' +
          '<legend class="card__title card__title--legend card__title--row">Habilidades <span class="muted" id="skills-count" aria-live="polite">' + v.skills.length + ' seleccionadas</span></legend>' +
          '<div class="chips" id="skills">' + skillsAll.map((s) => U.checkChip('skills', s, v.skills.includes(s), { change: 'reg-skill' })).join('') +
            '<button class="chip chip--dashed" type="button" data-action="reg-other-skill" id="other-skill-btn">' + icon('plus') + '<span>Otra habilidad</span></button>' +
          '</div>' +
          '<div class="inline-add" id="other-skill" hidden><label class="sr-only" for="f-otherSkill">Otra habilidad</label><input class="input" id="f-otherSkill" placeholder="Ej.: Quechua básico" maxlength="40"><button class="btn btn--outline" type="button" data-action="reg-add-skill">Agregar</button></div>' +
        '</fieldset>' +
      '</div>' +
      '<div class="stack">' +
        '<fieldset class="card">' +
          '<legend class="card__title card__title--legend">Disponibilidad</legend>' +
          '<fieldset class="field"><legend class="field__label">Días <span aria-hidden="true">*</span></legend><div class="days">' + dayButtons + '</div><p class="field__msg">' + (e.days || '') + '</p></fieldset>' +
          '<div class="form-grid form-grid--tight">' +
            U.field({ name: 'from', label: 'Desde', type: 'time', required: true, value: v.from || '08:00', state: e.hours ? 'error' : '' }) +
            U.field({ name: 'until', label: 'Hasta', type: 'time', required: true, value: v.until || '14:00', state: e.hours ? 'error' : '' }) +
          '</div><p class="field__msg">' + (e.hours || '') + '</p>' +
          '<fieldset class="field"><legend class="field__label">Período <span aria-hidden="true">*</span></legend><div class="form-grid form-grid--tight">' +
            U.field({ name: 'periodFrom', label: 'Desde', type: 'date', value: v.periodFrom, state: e.period ? 'error' : '' }) +
            U.field({ name: 'periodTo', label: 'Hasta', type: 'date', value: v.periodTo, state: e.period ? 'error' : '' }) +
          '</div><p class="field__msg">' + (e.period || '') + '</p></fieldset>' +
        '</fieldset>' +
        U.notice('green', 'check-circle', 'Datos personales guardados', 'Puedes volver al paso 1 para editarlos.') +
        '<div class="form__actions form__actions--stack"><button class="btn btn--primary btn--lg btn--block" type="submit">' + (v.registered ? 'Guardar cambios' : 'Guardar y continuar') + icon('chevron-right') + '</button><button class="btn btn--ghost btn--block" type="button" data-action="reg-step" data-step="1">' + icon('chevron-left') + 'Volver al paso 1</button></div>' +
      '</div>' +
    '</form>';
  }

  A.view('registro', {
    roles: VOL, title: 'Mi registro',
    onEnter: function () { if (!ui.regStep) ui.regStep = S.me().personalSaved ? 2 : 1; },
    render: function () {
      const v = S.me();
      const step = ui.regStep;
      const lead = step === 1 ? 'Completa tus datos para participar en la emergencia. Los campos con * son obligatorios.' : 'Cuéntanos qué sabes hacer y cuándo puedes ayudar. Así el coordinador te asigna una tarea adecuada.';
      return U.pageHead({ crumb: 'Mi registro', title: 'Registro de voluntario', lead: lead }) + stepper(step, v) + (step === 1 ? step1(v) : step2(v));
    }
  });

  A.on('reg-step', (el) => { ui.regStep = Number(el.dataset.step); A.render(); });

  /* Validación en vivo: el estado del campo siempre refleja su valor actual
     (corrige que «DNI verificado» y los colores persistieran tras borrar). */
  A.on('reg-input', (el) => {
    const result = validate1(el.name, el.value, ui.step1Submitted);
    let shown = result;
    if (!ui.step1Submitted) {
      if (el.name === 'dni') shown = el.value.trim().length >= 8 ? result : { state: '', msg: '' };
      else if (!ui.step1Errors[el.name]) shown = { state: '', msg: '' };
    }
    paintField(el, shown);
    if (shown.state === 'error') ui.step1Errors[el.name] = shown; else delete ui.step1Errors[el.name];
    refreshSummary();
  });
  A.on('reg-consent', (el) => {
    S.me().consent = el.checked;
    el.closest('.check').classList.toggle('is-error', ui.step1Submitted && !el.checked);
    refreshSummary();
  });
  function refreshSummary() {
    const box = document.getElementById('reg-summary');
    if (!box) return;
    const form = box.closest('.grid').querySelector('form');
    const missing = STEP1.find((f) => ui.step1Errors[f.name] && ui.step1Errors[f.name].state === 'error');
    const consent = form.elements.consent.checked;
    if (missing) box.innerHTML = U.notice('red', 'alert', 'Falta un dato obligatorio', 'Completa el campo ' + esc(missing.label) + '.');
    else if (ui.step1Submitted && !consent) box.innerHTML = U.notice('red', 'alert', 'Falta tu autorización', 'Acepta el uso de tus datos para coordinar esta emergencia.');
    else box.innerHTML = '';
    hydrateIcons(box);
  }
  A.on('reg-cancel', () => {
    ui.step1Errors = {}; ui.step1Submitted = false;
    A.render();
    A.toast('Se descartaron los cambios sin guardar.');
  });
  A.on('reg-step1', (form) => {
    ui.step1Submitted = true;
    const v = S.me();
    const errors = {};
    STEP1.forEach((f) => {
      const result = validate1(f.name, form.elements[f.name].value, true);
      if (result.state === 'error') errors[f.name] = result;
    });
    const consent = form.elements.consent.checked;
    // Se conserva lo escrito aunque haya errores.
    STEP1.forEach((f) => { v[f.name] = form.elements[f.name].value.trim(); });
    v.consent = consent;
    ui.step1Errors = errors;
    if (Object.keys(errors).length || !consent) {
      A.render();
      const first = document.querySelector('.input.is-error') || document.querySelector('input[name=consent]');
      if (first) first.focus();
      return;
    }
    v.personalSaved = true;
    ui.step1Submitted = false; ui.step1Errors = {}; ui.regStep = 2;
    S.save();
    A.toast('Datos personales guardados.');
    A.render();
  });

  A.on('reg-exp', (el) => {
    const details = document.getElementById('exp-details');
    details.hidden = el.value !== 'yes';
    const msg = document.getElementById('exp-msg');
    if (msg) msg.textContent = '';
  });
  A.on('reg-skill', () => {
    const count = document.querySelectorAll('#skills input:checked').length;
    document.getElementById('skills-count').textContent = count + (count === 1 ? ' seleccionada' : ' seleccionadas');
  });
  A.on('reg-other-skill', () => {
    const box = document.getElementById('other-skill');
    box.hidden = false;
    box.querySelector('input').focus();
  });
  A.on('reg-add-skill', () => {
    const input = document.getElementById('f-otherSkill');
    const value = input.value.trim();
    if (!value) { input.focus(); return; }
    const exists = Array.from(document.querySelectorAll('#skills input')).some((i) => i.value.toLowerCase() === value.toLowerCase());
    if (!exists) {
      const holder = document.createElement('span');
      holder.innerHTML = U.checkChip('skills', value, true, { change: 'reg-skill' });
      document.getElementById('other-skill-btn').before(holder.firstChild);
      hydrateIcons(document.getElementById('skills'));
    }
    input.value = '';
    document.getElementById('other-skill').hidden = true;
    const count = document.querySelectorAll('#skills input:checked').length;
    document.getElementById('skills-count').textContent = count + (count === 1 ? ' seleccionada' : ' seleccionadas');
  });
  document.addEventListener('keydown', (event) => {
    if (event.target.id === 'f-otherSkill' && event.key === 'Enter') { event.preventDefault(); document.querySelector('[data-action="reg-add-skill"]').click(); }
  });

  A.on('reg-step2', (form) => {
    const v = S.me();
    const fd = new FormData(form);
    const exp = fd.get('hasExperience');
    const errors = {};
    const areas = fd.getAll('expAreas');
    const days = fd.getAll('days');
    const skills = fd.getAll('skills');
    const from = fd.get('from'); const until = fd.get('until');
    const pFrom = fd.get('periodFrom'); const pTo = fd.get('periodTo');
    if (!exp) errors.exp = 'Indica si tienes experiencia previa.';
    if (exp === 'yes' && !areas.length) errors.areas = 'Selecciona al menos una actividad.';
    if (exp === 'yes' && !fd.get('expTime')) errors.time = 'Selecciona el tiempo de experiencia.';
    if (!days.length) errors.days = 'Selecciona al menos un día.';
    if (!from || !until || from >= until) errors.hours = 'La hora «Hasta» debe ser posterior a «Desde».';
    if (!pFrom || !pTo) errors.period = 'Indica las fechas «Desde» y «Hasta».';
    else if (pFrom > pTo) errors.period = 'La fecha «Hasta» no puede ser anterior a «Desde».';

    // Se guarda lo elegido para no perderlo si hay errores.
    v.hasExperience = exp === 'yes' ? true : exp === 'no' ? false : null;
    v.expAreas = exp === 'yes' ? areas : [];
    v.expTime = exp === 'yes' ? (fd.get('expTime') || '') : '';
    v.lastParticipation = exp === 'yes' ? (fd.get('lastParticipation') || '').trim() : '';
    v.otherSkills = skills.filter((s) => !S.SKILLS.includes(s));
    v.skills = skills;
    v.days = days; v.from = from; v.until = until; v.periodFrom = pFrom; v.periodTo = pTo;
    ui.step2Errors = errors;
    if (Object.keys(errors).length) {
      S.save();
      A.render();
      A.toast('Revisa los campos marcados.', 'error');
      return;
    }
    const wasRegistered = v.registered;
    v.registered = true;
    v.level = S.levelOf(v);
    S.save();
    if (wasRegistered) {
      A.toast('Cambios guardados. Tu disponibilidad se actualizó en tu perfil.');
      A.go('inicio');
    } else {
      A.toast('Registro completado. Continúa con la capacitación de seguridad.');
      A.go('capacitacion');
    }
  });

  /* ======================================================================
     Capacitación (W04)
     ====================================================================== */
  function moduleStatus(v, i) {
    if (v.training.done.includes(i)) return 'Completado';
    if (v.training.steps[i] !== undefined) return 'En curso';
    return 'Pendiente';
  }
  const STATUS_TONE = { 'Completado': 'green', 'En curso': 'blue', 'Pendiente': 'gray' };

  function illustration(module, step, index) {
    const isFinalEpp = module.id === 'm2' && index === module.steps.length - 1;
    if (isFinalEpp) {
      return '<figure class="illustration"><figcaption>Antes de ingresar a la zona</figcaption><div class="illustration__items">' +
        [['hand', 'Guantes', 'De nitrilo, cubriendo las muñecas'], ['mask', 'Mascarilla', 'N95, bien ajustada a la nariz'], ['boot', 'Botas', 'De jebe, por encima del tobillo']].map((it) =>
          '<div><span class="illustration__icon">' + icon(it[0], 'icon--xl') + '<span class="illustration__ok">' + icon('check', 'icon--sm') + '</span></span><b>' + it[1] + '</b><small>' + it[2] + '</small></div>').join('') +
        '</div></figure>';
    }
    return '<figure class="illustration"><span class="illustration__icon illustration__icon--big">' + icon(step.icon, 'icon--xl') + '</span><figcaption>' + esc(step.title) + '</figcaption></figure>';
  }

  A.view('capacitacion', {
    roles: VOL, title: 'Capacitación',
    onEnter: function () {
      const v = S.me();
      const t = v.training;
      // Retoma el módulo en curso donde se quedó; si no hay, el primer pendiente.
      if (t.current === undefined || t.done.includes(t.current)) {
        const inProgress = Object.keys(t.steps).map(Number).find((i) => !t.done.includes(i));
        const pending = [0, 1, 2].find((i) => !t.done.includes(i));
        t.current = inProgress !== undefined ? inProgress : (pending !== undefined ? pending : 0);
      }
      if (!t.done.includes(t.current) && t.steps[t.current] === undefined) t.steps[t.current] = 0;
      S.save();
    },
    render: function () {
      const v = S.me();
      const t = v.training;
      const mods = S.state.training;
      const done = t.done.length;
      const completed = S.trained(v);
      const current = t.current;
      const mod = mods[current];
      const isDone = t.done.includes(current);
      if (isDone && ui.review[current] === undefined) ui.review[current] = 0;
      const stepIndex = isDone ? ui.review[current] : (t.steps[current] || 0);
      const step = mod.steps[stepIndex];
      const last = stepIndex === mod.steps.length - 1;
      const othersPending = [0, 1, 2].filter((i) => i !== current && !t.done.includes(i));
      const recentlyUpdated = Date.now() - mod.updatedAt < 6 * 3600e3;

      const list = mods.map((m, i) => {
        const st = moduleStatus(v, i);
        return '<li><button type="button" class="module' + (i === current ? ' is-active' : '') + '" data-action="train-open" data-index="' + i + '"' + (i === current ? ' aria-current="true"' : '') + '>' +
          '<span class="module__icon">' + icon(m.icon) + '</span><span class="module__text"><b>' + esc(m.title) + '</b><small>' + esc(m.meta.replace(/\d+ pasos visuales/, m.steps.length + ' pasos visuales')) + '</small>' + A.badge(st, STATUS_TONE[st]) + '</span></button></li>';
      }).join('');

      const segments = mod.steps.map((s, i) => '<span class="' + (i <= stepIndex ? 'is-on' : '') + '"></span>').join('');
      let footer;
      if (isDone) {
        footer = U.notice('green', 'check-circle', 'Módulo completado', 'Puedes repasarlo cuando quieras.') +
          '<div class="viewer__nav"><button class="btn btn--outline" type="button" data-action="train-prev"' + (stepIndex === 0 ? ' disabled' : '') + '>' + icon('chevron-left') + 'Anterior</button>' +
          '<button class="btn btn--outline" type="button" data-action="train-next"' + (last ? ' disabled' : '') + '>Siguiente' + icon('chevron-right') + '</button></div>';
      } else if (last) {
        const label = othersPending.length ? 'Completar módulo' : 'Confirmar capacitación';
        footer = '<label class="check check--card' + (ui.trainingMsg ? ' is-error' : '') + '"><input type="checkbox" id="train-check" data-change="train-check"><span class="check__box" aria-hidden="true">' + icon('check') + '</span><span>Revisé el contenido obligatorio de este módulo</span></label>' +
          '<p class="field__msg" id="train-msg" aria-live="assertive">' + (ui.trainingMsg || '') + '</p>' +
          '<div class="viewer__nav"><button class="btn btn--outline" type="button" data-action="train-prev"' + (stepIndex === 0 ? ' disabled' : '') + '>' + icon('chevron-left') + 'Anterior</button>' +
          '<button class="btn btn--primary" type="button" data-action="train-complete">' + label + icon('check') + '</button></div>';
      } else {
        footer = '<div class="viewer__nav"><button class="btn btn--outline" type="button" data-action="train-prev"' + (stepIndex === 0 ? ' disabled' : '') + '>' + icon('chevron-left') + 'Anterior</button>' +
          '<button class="btn btn--primary" type="button" data-action="train-next">Siguiente' + icon('chevron-right') + '</button></div>';
      }

      const progress = '<div class="progress-box"><p>Tu avance <b>' + done + ' de 3 módulos</b></p><span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow="' + done + '" aria-label="Avance de la capacitación"><i style="width:' + (done / 3 * 100) + '%"></i></span></div>';

      return U.pageHead({ crumb: 'Capacitación', title: 'Capacitación de seguridad', lead: 'Completa los 3 módulos antes de ingresar a tu zona de trabajo.', actions: progress }) +
        (completed ? U.notice('green', 'check-circle', 'Capacitación completada', '3 de 3 módulos · confirmada el ' + esc(t.completedAt) + '. Ya puedes recibir tareas.') : '') +
        (ui.trainingConfirmMsg ? U.notice('orange', 'alert', 'La capacitación sigue pendiente', ui.trainingConfirmMsg) : '') +
        '<div class="grid grid--1-2">' +
          '<section class="card" aria-labelledby="mods-title"><h2 class="card__title" id="mods-title">Módulos</h2><ul class="module-list">' + list + '</ul>' +
            (!completed ? '<button class="btn btn--outline btn--block" type="button" data-action="train-confirm-all">Confirmar capacitación</button>' : '') +
          '</section>' +
          '<section class="card viewer" aria-labelledby="viewer-title">' +
            '<header class="viewer__head"><h2 class="card__title" id="viewer-title">Módulo ' + (current + 1) + ' · ' + esc(mod.title) + '</h2>' + A.badge('Actualizado ' + A.day(mod.updatedAt).toLowerCase() + ' ' + A.time(mod.updatedAt), recentlyUpdated ? 'blue' : 'gray') + '</header>' +
            '<div class="viewer__progress"><span>Paso ' + (stepIndex + 1) + ' de ' + mod.steps.length + '</span><span class="segments" aria-hidden="true">' + segments + '</span></div>' +
            illustration(mod, step, stepIndex) +
            '<h3 class="viewer__title">' + esc(step.title) + '</h3><p class="viewer__text">' + esc(step.text) + '</p>' +
            footer +
          '</section>' +
        '</div>';
    }
  });

  /** Avanza o retrocede un paso. En un módulo completado solo se repasa, sin cambiar su estado. */
  function setStep(delta) {
    const t = S.me().training;
    const mod = S.state.training[t.current];
    const clamp = (n) => Math.min(mod.steps.length - 1, Math.max(0, n));
    if (t.done.includes(t.current)) ui.review[t.current] = clamp((ui.review[t.current] || 0) + delta);
    else t.steps[t.current] = clamp((t.steps[t.current] || 0) + delta);
    ui.trainingMsg = null;
    A.update();
  }
  A.on('train-next', () => setStep(1));
  A.on('train-prev', () => setStep(-1));
  A.on('train-open', (el) => {
    const t = S.me().training;
    const i = Number(el.dataset.index);
    t.current = i;
    if (!t.done.includes(i) && t.steps[i] === undefined) t.steps[i] = 0;
    ui.trainingMsg = null; ui.trainingConfirmMsg = null;
    A.update();
  });
  A.on('train-check', (el) => {
    if (el.checked) { ui.trainingMsg = null; const m = document.getElementById('train-msg'); if (m) m.textContent = ''; el.closest('.check').classList.remove('is-error'); }
  });
  A.on('train-complete', () => {
    const v = S.me();
    const t = v.training;
    const box = document.getElementById('train-check');
    if (!box || !box.checked) {
      ui.trainingMsg = 'Marca «Revisé el contenido obligatorio» para confirmar. Tu capacitación sigue pendiente.';
      A.render();
      return;
    }
    if (!t.done.includes(t.current)) t.done.push(t.current);
    delete t.steps[t.current];
    ui.trainingMsg = null; ui.trainingConfirmMsg = null;
    const next = [0, 1, 2].find((i) => !t.done.includes(i));
    if (next === undefined) {
      const now = new Date();
      t.completedAt = now.getDate() + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][now.getMonth()] + ' · ' + A.time(now.getTime());
      A.toast('Capacitación confirmada. Ya puedes recibir tareas.');
    } else {
      t.current = next;
      t.steps[next] = 0;
      A.toast('Módulo completado. Continúa con «' + S.state.training[next].title + '».');
    }
    A.update();
  });
  A.on('train-confirm-all', () => {
    const v = S.me();
    const pending = [0, 1, 2].filter((i) => !v.training.done.includes(i)).map((i) => '«' + S.state.training[i].title + '»');
    if (pending.length) {
      ui.trainingConfirmMsg = 'Aún te falta completar: ' + A.joinList(pending) + '.';
      A.render();
      return;
    }
    if (!v.training.completedAt) {
      v.training.completedAt = A.day(Date.now()) + ' · ' + A.time(Date.now());
      A.toast('Capacitación confirmada.');
    }
    ui.trainingConfirmMsg = null;
    A.update();
  });

  /* ======================================================================
     Mi tarea (W05)
     ====================================================================== */
  function eppChips(v, r) {
    return r.epp.required.map((id) => {
      const it = S.eppItem(id);
      return A.badge(it.short, v.epp[id] ? 'green' : 'orange');
    }).join('');
  }
  function basicInstructions(r) {
    const items = [];
    if (r.epp.required.length) items.push(['helmet', 'Usa ' + A.joinList(r.epp.required.map((id) => S.eppItem(id).short.toLowerCase())) + ' todo el tiempo.']);
    r.zone.risks.forEach((risk) => items.push([risk.category === 'Oleaje y mar' ? 'waves' : 'alert', risk.name + ': ' + risk.note + '.']));
    items.push(['flag', 'Punto seguro: ' + r.zone.safePoint + '.']);
    return items;
  }

  A.view('mi-tarea', {
    roles: VOL, title: 'Mi tarea',
    render: function () {
      const v = S.me();
      const r = S.requirements(v);
      const st = S.state;
      if (!r.task) {
        return U.pageHead({ crumb: 'Mi tarea', title: 'Mi tarea' }) + '<div class="card">' + U.emptyState('clipboard', 'Aún no tienes una tarea asignada', 'Cuando el coordinador te asigne una tarea, verás aquí la actividad, la zona y el horario.') + '</div>';
      }
      const t = r.task; const z = r.zone; const act = r.activity;
      const trained = r.training;
      const alert = S.alertsFor('volunteer').find((a) => a.kind === 'risk' && a.zoneId === z.id);
      const assigned = S.assignedTo(t).length;
      const eppOk = r.epp.complete;
      const missingNames = r.epp.missing.map((id) => S.eppItem(id).name.toLowerCase());
      const expText = act.experience === 'Sin experiencia' ? 'Esta tarea no requiere experiencia' : 'Requiere ' + S.LEVEL_SHORT[act.experience].toLowerCase() + (r.experience ? ' · cumples el requisito' : ' · no cumples el requisito');
      const reqs = [
        { ok: trained, title: 'Capacitación de seguridad', text: trained ? 'Completada el ' + esc(v.training.completedAt) : 'Pendiente de completar · ' + v.training.done.length + ' de 3 módulos', link: trained ? '' : '<a class="link" href="#/capacitacion">Ir a capacitación</a>' },
        { ok: r.experience, title: 'Experiencia', text: expText },
        { ok: eppOk, title: 'EPP · ' + r.epp.delivered.length + ' de ' + r.epp.required.length + ' recibidos', text: eppOk ? 'EPP obligatorio completo.' : 'Pide tus ' + A.joinList(missingNames) + ' al coordinador.', extra: '<span class="tags">' + eppChips(v, r) + '</span>' }
      ];
      const okCount = reqs.filter((q) => q.ok).length;
      const can = S.canStart(v);
      let startReason = '';
      if (!can) {
        if (!trained) startReason = 'Podrás iniciar cuando completes tu capacitación.';
        else if (!eppOk) startReason = 'Podrás iniciar cuando tengas todo tu EPP.';
        else if (!r.experience) startReason = 'No cumples la experiencia que exige esta actividad.';
        else if (!r.zoneEnabled) startReason = 'La zona no permite esta actividad por ahora.';
      }
      const stateBadge = v.taskState === 'En curso' ? A.badge('En ejecución', 'blue') : v.taskState === 'Finalizada' ? A.badge('Finalizada', 'green') : A.badge('Asignada · por iniciar', 'blue');
      let action;
      if (v.taskState === 'En curso') action = '<button class="btn btn--primary btn--lg" type="button" data-action="task-finish">' + icon('check') + 'Finalizar tarea</button><p class="muted">Registra tu salida con el coordinador al terminar.</p>';
      else if (v.taskState === 'Finalizada') action = U.notice('green', 'check-circle', 'Tarea finalizada', 'Gracias por tu apoyo. Devuelve tu EPP al coordinador.');
      else action = '<button class="btn btn--primary btn--lg" type="button" data-action="task-start"' + (can ? '' : ' disabled aria-describedby="start-reason"') + '>' + icon('play') + 'Iniciar tarea</button>' + (startReason ? '<p class="muted" id="start-reason">' + startReason + '</p>' : '<p class="ok-text">' + icon('check-circle', 'icon--sm') + 'Cumples todos los requisitos.</p>');

      const zoneUpdated = z.changed && Date.now() - z.updatedAt < 12 * 3600e3;
      return (!trained ? U.notice('orange', 'alert', 'Capacitación pendiente', 'No podrás iniciar tu tarea hasta completar los módulos obligatorios.', '<a class="btn btn--outline btn--sm" href="#/capacitacion">Ir a capacitación</a>') : '') +
        (alert ? U.notice('red', 'alert', esc(alert.title), esc(alert.message) + ' Publicado por ' + esc(alert.by) + ', a las ' + A.time(alert.at) + '.', '<a class="link" href="#/alertas">Ver alertas</a>') : '') +
        U.pageHead({ crumb: 'Mi tarea', title: 'Mi tarea', lead: 'Revisa tu actividad y cumple los requisitos antes de iniciar.', actions: '<a class="btn btn--outline" href="#/mi-qr">Ver mi código QR' + icon('qr') + '</a>' }) +
        '<div class="grid grid--2-1">' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="task-title">' + stateBadge +
              '<h2 class="task-title" id="task-title">' + esc(t.name) + '</h2>' +
              '<dl class="facts">' +
                '<div>' + icon('pin') + '<dt>Zona</dt><dd>' + esc(z.name) + ' · ' + esc(t.name.split('·')[1] ? t.name.split('·')[1].trim() : z.sector) + '</dd></div>' +
                '<div>' + icon('clock') + '<dt>Horario</dt><dd>' + A.dateLabel(t.date).split(' · ')[0] + ' · ' + esc(t.start) + ' – ' + esc(t.end) + '</dd></div>' +
                '<div>' + icon('user') + '<dt>Coordinadora</dt><dd>Rosa Paredes · 987 111 222</dd></div>' +
                '<div>' + icon('users') + '<dt>Grupo</dt><dd>' + esc(t.group) + ' · ' + assigned + (assigned === 1 ? ' voluntario' : ' voluntarios') + '</dd></div>' +
              '</dl>' +
              '<p class="task-instructions">' + esc(t.instructions) + '</p>' +
            '</section>' +
            '<section class="card" aria-labelledby="req-title"><header class="card__head"><h2 class="card__title" id="req-title">Requisitos para iniciar</h2><span class="muted">' + okCount + ' de 3 cumplidos</span></header>' +
              '<ul class="req-list">' + reqs.map((q) => '<li class="req ' + (q.ok ? 'is-ok' : 'is-pending') + '">' + icon(q.ok ? 'check-circle' : 'alert') + '<div><b>' + q.title + '</b><small>' + q.text + '</small>' + (q.link || '') + '</div>' + (q.extra || '') + '</li>').join('') + '</ul>' +
              '<div class="task-action">' + action + '</div>' +
            '</section>' +
            '<section class="card" aria-labelledby="myepp-title"><h2 class="card__title" id="myepp-title">Mis EPP</h2><ul class="epp-mini">' +
              r.epp.required.map((id) => { const it = S.eppItem(id); const got = v.epp[id]; return '<li><span class="epp-mini__icon">' + icon(it.icon) + '</span><div><b>' + esc(it.name) + '</b><small>' + esc(it.size) + (got ? ' · entregado ' + A.dayTime(got.at).toLowerCase() : '') + '</small></div>' + A.badge(got ? 'Recibido' : 'Pendiente', got ? 'green' : 'orange') + '</li>'; }).join('') +
            '</ul></section>' +
          '</div>' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="zone-title"><header class="card__head"><h2 class="card__title" id="zone-title">Mi zona</h2>' + A.zoneBadge(z) + '</header>' +
              (st.offline ? '<div class="map-off">' + icon('map') + '<div><b>Mapa de la zona no disponible</b><small>No se guardó antes de perder la conexión.</small></div></div>' : U.zoneMap([z, S.zone('z2')].filter((x, i, arr) => arr.indexOf(x) === i), { selected: z.id, compact: true })) +
              '<p class="zone-name"><b>' + esc(z.name) + '</b> · ' + esc(t.name.split('·')[1] ? t.name.split('·')[1].trim() : z.sector) + '</p>' +
              '<p class="muted">Asignada por Rosa Paredes · riesgo ' + esc(z.risk.toLowerCase()) + '</p>' +
              '<p class="safe-point">' + icon('flag', 'icon--sm') + '<span>Punto de encuentro: ' + esc(z.safePoint) + '.</span></p>' +
              '<p class="muted small">Ubicación: ' + esc(z.coords) + '</p>' +
            '</section>' +
            '<section class="card" aria-labelledby="risks-title"><header class="card__head"><h2 class="card__title" id="risks-title">Riesgos de mi zona</h2><span class="muted">' + (zoneUpdated ? A.badge('Actualizado ' + A.time(z.updatedAt), 'blue') : A.day(z.updatedAt) + ' ' + A.time(z.updatedAt)) + '</span></header>' +
              (z.risks.length ? '<ul class="risk-list">' + z.risks.map((k) => '<li><span class="risk-list__icon">' + icon(k.category === 'Oleaje y mar' ? 'waves' : 'droplet') + '</span><div><b>' + esc(k.name) + '</b><small>' + esc(k.note) + '</small></div>' + A.riskBadge(k.level) + '</li>').join('') + '</ul>' : '<p class="muted">Sin riesgos registrados.</p>') +
            '</section>' +
            '<section class="card" aria-labelledby="basic-title"><h2 class="card__title" id="basic-title">Indicaciones básicas</h2><ul class="basic-list">' + basicInstructions(r).map((it) => '<li>' + icon(it[0]) + '<span>' + esc(it[1]) + '</span></li>').join('') + '</ul>' +
              '<p class="muted small">' + icon('check-circle', 'icon--sm') + 'Guardadas en este dispositivo: disponibles sin conexión.</p></section>' +
          '</div>' +
        '</div>';
    }
  });

  A.on('task-start', () => {
    const v = S.me();
    if (!S.canStart(v)) { A.toast('Aún no cumples todos los requisitos para iniciar.', 'error'); return; }
    v.taskState = 'En curso';
    S.task(v.taskId).status = 'En curso';
    A.toast('Tarea iniciada. Recuerda registrar tu ingreso con tu código QR.');
    A.update();
  });
  A.on('task-finish', () => {
    const v = S.me();
    v.taskState = 'Finalizada';
    const t = S.task(v.taskId);
    if (S.assignedTo(t).every((x) => x.taskState === 'Finalizada')) t.status = 'Finalizada';
    A.toast('Tarea finalizada. ¡Gracias por tu apoyo!');
    A.update();
  });

  /* ======================================================================
     Mi código QR (W06)
     ====================================================================== */
  A.view('mi-qr', {
    roles: VOL, title: 'Mi código QR',
    render: function () {
      const v = S.me();
      const records = S.state.records.filter((r) => r.volunteerId === v.id).sort((a, b) => b.at - a.at).slice(0, 5);
      const inside = v.inside;
      const saved = S.state.offlineSince || S.todayAt('08:40');
      return U.pageHead({ crumb: 'Mi código QR', title: 'Mi código QR', lead: 'Muéstralo al coordinador para registrar tu ingreso y tu salida de la zona.' }) +
        '<div class="grid grid--1-1">' +
          '<section class="card qr-card" aria-labelledby="qr-name">' +
            '<h2 id="qr-name">' + esc(v.name) + '</h2><p class="muted">Voluntaria · ID ' + esc(v.code) + ' · DNI ' + esc(v.dni) + '</p>' +
            '<div class="qr">' + window.qrSvg(v.code) + '</div>' +
            '<p class="qr-card__hint">Muéstralo al coordinador para registrar tu ingreso y salida de la zona.</p>' +
            '<p class="qr-card__offline">' + icon('wifi-off', 'icon--sm') + 'Disponible aunque no tengas conexión</p>' +
            '<div class="qr-card__actions"><button class="btn btn--outline" type="button" data-action="qr-download">Descargar QR' + icon('download') + '</button><button class="btn btn--ghost" type="button" data-action="qr-full">Ver a pantalla completa</button></div>' +
          '</section>' +
          '<div class="stack">' +
            '<section class="card" aria-labelledby="entry-title"><header class="card__head"><h2 class="card__title" id="entry-title">Estado de ingreso</h2>' + (inside ? A.badge('Ingreso activo', 'green') : A.badge('Sin ingreso activo', 'gray')) + '</header>' +
              '<p class="entry-state ' + (inside ? 'is-in' : '') + '">' + (inside ? 'Dentro de la zona' : 'Fuera de la zona') + '</p>' +
              (inside ? '<p class="muted">' + esc(S.zone(inside.zoneId).name) + ' · desde ' + A.time(inside.since) + '</p>' : '') +
              (records.length ? '<ul class="timeline">' + records.map((r) => '<li>' + '<span class="timeline__icon">' + icon(r.type === 'Ingreso' ? 'log-in' : 'log-out', 'icon--sm') + '</span><div><b>' + A.dayTime(r.at) + ' · ' + r.type + '</b><small>' + esc(S.zone(r.zoneId).name) + ' · registrado por ' + esc(r.by) + (r.synced ? '' : ' · por sincronizar') + '</small></div></li>').join('') + '</ul>' : '<p class="muted">Aún no tienes ingresos ni salidas registrados.</p>') +
            '</section>' +
            '<section class="card" aria-labelledby="saved-title"><h2 class="card__title" id="saved-title">Guardado en este dispositivo</h2><ul class="saved-list">' +
              '<li>' + icon('check-circle') + '<div><b>Mi tarea y requisitos</b><small>Guardado hoy a las ' + A.time(saved) + '</small></div></li>' +
              '<li>' + icon('check-circle') + '<div><b>Indicaciones de seguridad</b><small>Guardado hoy a las ' + A.time(saved) + '</small></div></li>' +
              '<li>' + icon('check-circle') + '<div><b>Mi código QR</b><small>Siempre disponible</small></div></li>' +
            '</ul></section>' +
          '</div>' +
        '</div>';
    }
  });
  A.on('qr-full', () => {
    const v = S.me();
    A.dialog({ icon: 'qr', title: 'Mi código QR', subtitle: v.name + ' · ' + v.code, body: '<div class="qr qr--full">' + window.qrSvg(v.code) + '</div><p class="center muted">Sube el brillo de tu pantalla para que se lea mejor.</p>', cancel: 'Cerrar' });
  });
  A.on('qr-download', () => {
    const v = S.me();
    const blob = new Blob([window.qrSvg(v.code)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ecocuadrilla-' + v.code + '.svg';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    A.toast('Se descargó tu código QR (' + v.code + ').');
  });
})();
