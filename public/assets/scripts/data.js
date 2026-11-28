/* ==========================================================================
   EcoCuadrilla · datos de demostración y reglas de negocio
   Todos los roles comparten el mismo estado, guardado en sessionStorage.
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'ecocuadrilla-demo-v2';

  /* ---------- Catálogos ---------- */
  const EPP = [
    { id: 'guantes', name: 'Guantes de nitrilo', short: 'Guantes', icon: 'hand', size: 'Talla M' },
    { id: 'mascarilla', name: 'Mascarilla N95', short: 'Mascarilla N95', icon: 'mask', size: 'Talla única' },
    { id: 'botas', name: 'Botas de jebe', short: 'Botas de jebe', icon: 'boot', size: 'Talla 39' },
    { id: 'lentes', name: 'Lentes de seguridad', short: 'Lentes', icon: 'glasses', size: 'Talla única' },
    { id: 'tyvek', name: 'Traje Tyvek', short: 'Traje Tyvek', icon: 'shirt', size: 'Talla M' }
  ];
  const LEVELS = ['Sin experiencia', 'Básica', 'Intermedia', 'Avanzada', 'Especializada'];
  const LEVEL_SHORT = { 'Sin experiencia': 'Sin experiencia', 'Básica': 'Exp. básica', 'Intermedia': 'Exp. intermedia', 'Avanzada': 'Exp. avanzada', 'Especializada': 'Exp. especializada' };
  const SKILLS = ['Primeros auxilios', 'Natación', 'Comunicación', 'Logística', 'Manejo de fauna', 'Conducción', 'Cocina'];
  const EXP_AREAS = ['Limpieza de playas', 'Primeros auxilios', 'Rescate de fauna', 'Brigada de emergencia', 'Manejo de residuos'];
  const EXP_TIMES = ['Menos de 1 año', '1 a 3 años', 'Más de 3 años'];
  const DAYS = [['L', 'Lunes'], ['M', 'Martes'], ['M', 'Miércoles'], ['J', 'Jueves'], ['V', 'Viernes'], ['S', 'Sábado'], ['D', 'Domingo']];
  const DISTRICTS = ['Ventanilla', 'Callao', 'Mi Perú', 'Santa Rosa', 'Ancón', 'Puente Piedra', 'Los Olivos'];
  const ACTIVITIES = ['Limpieza de arena', 'Contener crudo', 'Rescate de fauna', 'Ingreso al mar'];
  const EMERGENCY_TYPES = ['Derrame de hidrocarburos', 'Contaminación química', 'Incendio forestal', 'Inundación', 'Varamiento de fauna'];
  const RISK_CATEGORIES = ['Contaminación', 'Oleaje y mar', 'Terreno', 'Fauna', 'Clima', 'Otro'];
  const RISK_LEVELS = ['Bajo', 'Medio', 'Alto'];
  const ZONE_STATUSES = ['Activa', 'Restringida', 'No apta'];
  const RISK_HINTS = {
    Bajo: 'Bajo: se pueden realizar las actividades permitidas con el EPP básico.',
    Medio: 'Medio: actividades permitidas con EPP obligatorio y supervisión del coordinador.',
    Alto: 'Alto: solo actividades con EPP completo y personal con experiencia.'
  };
  const COORDINATORS = 3;

  /* ---------- Utilidades de tiempo ---------- */
  function todayAt(hhmm, dayOffset) {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date();
    d.setDate(d.getDate() + (dayOffset || 0));
    d.setHours(h, m, 0, 0);
    return d.getTime();
  }
  function uid(prefix) { return (prefix || 'id') + '-' + Math.random().toString(36).slice(2, 9); }
  function isoToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- Módulos de capacitación (editables por el especialista) ---------- */
  function trainingModules() {
    return [
      {
        id: 'm1', title: 'Riesgos de la zona', meta: '4 min · infografía', icon: 'alert', updatedAt: todayAt('07:30'),
        steps: [
          { icon: 'droplet', title: 'Crudo en arena y rocas', text: 'No toques el crudo con las manos descubiertas. Sus vapores irritan los ojos y la garganta.' },
          { icon: 'waves', title: 'Oleaje fuerte', text: 'No ingreses al mar aunque veas fauna afectada. Respeta las banderas y las áreas delimitadas.' },
          { icon: 'fish', title: 'Fauna afectada', text: 'Si encuentras un animal con crudo, no lo manipules: avisa al coordinador para que lo atienda personal especializado.' }
        ]
      },
      {
        id: 'm2', title: 'Uso correcto del EPP', meta: '5 min · 6 pasos visuales', icon: 'helmet', updatedAt: todayAt('07:50'),
        steps: [
          { icon: 'hand', title: 'Ponte los guantes de nitrilo', text: 'Verifica que no tengan roturas y que cubran tus muñecas por completo.' },
          { icon: 'mask', title: 'Ajusta la mascarilla N95', text: 'Cubre nariz y boca, y presiona la tira metálica sobre la nariz hasta que no entre aire por los lados.' },
          { icon: 'boot', title: 'Calza las botas de jebe', text: 'El pantalón va por fuera de la bota para que no entre arena con crudo.' },
          { icon: 'glasses', title: 'Usa lentes si hay salpicaduras', text: 'En rocas o al contener crudo, protege tus ojos con lentes de seguridad.' },
          { icon: 'eye', title: 'Revisa a tu compañero', text: 'Antes de entrar, revisen juntos que el equipo esté bien colocado y sin daños.' },
          { icon: 'check-circle', title: 'Colócate todo tu EPP', text: 'Revisa que los guantes cubran tus muñecas y que la mascarilla quede ajustada. Si te falta algún equipo, pídelo al coordinador y no ingreses a la zona.' }
        ]
      },
      {
        id: 'm3', title: 'Rutas de evacuación', meta: '3 min · mapa y puntos seguros', icon: 'route', updatedAt: todayAt('07:30'),
        steps: [
          { icon: 'flag', title: 'Ubica el punto de encuentro', text: 'En Playa Costa Azul el punto seguro es la caseta de salvavidas norte.' },
          { icon: 'route', title: 'Sigue la ruta señalizada', text: 'Camina por la ruta indicada por el coordinador, lejos de la orilla y de las rocas con crudo.' },
          { icon: 'megaphone', title: 'Ante una alerta, detente', text: 'Deja la tarea, dirígete al punto seguro y espera instrucciones del coordinador.' }
        ]
      }
    ];
  }

  function activity(name, allowed, experience, epp, reason) {
    return { id: uid('a'), name: name, allowed: allowed, experience: experience, epp: epp, reason: reason || '', updatedAt: null };
  }

  function standardActivities() {
    return [
      activity('Limpieza de arena', true, 'Sin experiencia', ['guantes', 'mascarilla', 'botas']),
      activity('Contener crudo', true, 'Intermedia', ['tyvek', 'guantes', 'mascarilla', 'botas']),
      activity('Rescate de fauna', false, 'Especializada', ['guantes', 'mascarilla', 'botas'], 'oleaje fuerte'),
      activity('Ingreso al mar', false, 'Especializada', [], 'oleaje fuerte')
    ];
  }

  /* ---------- Estado inicial ---------- */
  function initialState() {
    const zones = [
      {
        id: 'z1', name: 'Playa Costa Azul', sector: 'Sector norte y centro', coords: '-11.8590, -77.1480', emergency: 'Derrame de hidrocarburos',
        description: 'Crudo en la orilla y en las rocas; olor intenso.', risk: 'Alto', status: 'Restringida', safePoint: 'caseta de salvavidas norte',
        updatedAt: todayAt('11:20'), updatedBy: 'Javier Castro', changed: false, x: 44, y: 18,
        risks: [
          { id: uid('r'), name: 'Crudo en arena', category: 'Contaminación', level: 'Alto', note: 'evita el contacto directo', recommendation: 'Usa guantes y botas; no toques el crudo con la piel.' },
          { id: uid('r'), name: 'Oleaje fuerte', category: 'Oleaje y mar', level: 'Alto', note: 'no ingreses al mar', recommendation: 'Mantente a más de 10 m de la orilla.' }
        ],
        activities: standardActivities()
      },
      {
        id: 'z2', name: 'Playa Cavero', sector: 'Sector centro', coords: '-11.8712, -77.1525', emergency: 'Derrame de hidrocarburos',
        description: 'Manchas dispersas en la arena seca.', risk: 'Medio', status: 'Activa', safePoint: 'módulo de serenazgo', updatedAt: todayAt('08:10'), updatedBy: 'Javier Castro', changed: false, x: 38, y: 37,
        risks: [{ id: uid('r'), name: 'Exposición solar', category: 'Clima', level: 'Medio', note: 'turnos de máx. 3 horas', recommendation: 'Usa bloqueador y mantente hidratado.' }],
        activities: standardActivities()
      },
      {
        id: 'z3', name: 'Playa Márquez', sector: 'Sector sur', coords: '-11.8840, -77.1561', emergency: 'Derrame de hidrocarburos',
        description: 'Residuos de crudo en la línea de marea.', risk: 'Medio', status: 'Activa', safePoint: 'ingreso principal', updatedAt: todayAt('08:15'), updatedBy: 'Javier Castro', changed: false, x: 40, y: 56,
        risks: [{ id: uid('r'), name: 'Rocas con crudo', category: 'Terreno', level: 'Medio', note: 'superficie resbaladiza', recommendation: 'Camina despacio y evita las rocas.' }],
        activities: standardActivities()
      },
      {
        id: 'z4', name: 'Bahía Blanca', sector: 'Sector sur', coords: '-11.8962, -77.1598', emergency: 'Derrame de hidrocarburos',
        description: 'Crudo en la orilla, acceso por escaleras.', risk: 'Medio', status: 'Activa', safePoint: 'mirador de la bahía', updatedAt: todayAt('07:45'), updatedBy: 'Javier Castro', changed: false, x: 36, y: 74,
        risks: [{ id: uid('r'), name: 'Escaleras resbaladizas', category: 'Terreno', level: 'Medio', note: 'baja con apoyo', recommendation: 'Usa el pasamanos y baja de uno en uno.' }],
        activities: standardActivities()
      },
      {
        id: 'z5', name: 'Humedal', sector: 'Humedal de Ventanilla', coords: '-11.8650, -77.1300', emergency: 'Derrame de hidrocarburos',
        description: 'Pendiente de evaluación por el especialista.', risk: 'Sin evaluar', status: 'Sin evaluación', safePoint: 'por definir', updatedAt: todayAt('07:00'), updatedBy: 'Javier Castro', changed: false, x: 80, y: 70,
        risks: [], activities: standardActivities().map(function (a) { a.allowed = false; a.reason = 'zona sin evaluar'; return a; })
      }
    ];

    const tasks = [
      { id: 't1', name: 'Limpieza de arena · sector norte', activity: 'Limpieza de arena', zoneId: 'z1', date: isoToday(), start: '09:30', end: '12:30', capacity: 5, group: 'Grupo A', status: 'Pendiente', instructions: 'Retira la arena con crudo en bolsas rojas y llévalas al punto de acopio. No toques fauna afectada: avísale al coordinador.', createdAt: todayAt('07:00') },
      { id: 't2', name: 'Contener crudo · rocas', activity: 'Contener crudo', zoneId: 'z1', date: isoToday(), start: '08:00', end: '13:00', capacity: 3, group: 'Grupo B', status: 'En curso', instructions: 'Coloca barreras absorbentes en las rocas del sector centro. Trabaja siempre en pareja.', createdAt: todayAt('06:45') }
    ];

    function base(overrides) {
      return Object.assign({
        gender: 'f', phone: '', birth: '', district: 'Ventanilla', email: '', contactName: 'Contacto de prueba', contactPhone: '986111222', consent: true,
        hasExperience: false, expAreas: [], expTime: '', lastParticipation: '', skills: [], days: ['Lunes', 'Miércoles', 'Viernes'], from: '08:00', until: '14:00',
        periodFrom: isoToday(), periodTo: '', registered: true, level: 'Sin experiencia',
        training: { done: [0, 1, 2], steps: {}, completedAt: '30 sep · 18:20' }, epp: {}, taskId: null, taskState: null, inside: null
      }, overrides);
    }

    const volunteers = [
      base({
        id: 'v1', name: 'María Quispe Rojas', short: 'María Quispe', code: 'ECQ-0248', dni: '74652318', phone: '987654321', birth: '1998-03-14', email: 'maria.quispe@correo.pe',
        contactName: 'Rosa Rojas', contactPhone: '', consent: false, hasExperience: null, days: [], from: '', until: '', periodFrom: '', periodTo: '',
        registered: false, personalSaved: false, otherSkills: [],
        training: { done: [0], steps: { 1: 2 }, current: 1, completedAt: null },
        epp: { guantes: { at: todayAt('08:05') }, mascarilla: { at: todayAt('08:05') } }, taskId: 't1', taskState: 'Asignada'
      }),
      base({ id: 'v2', name: 'Jorge Huamán', short: 'Jorge Huamán', gender: 'm', code: 'ECQ-0249', dni: '70123456', phone: '987222333', training: { done: [0], steps: {}, completedAt: null } }),
      base({ id: 'v3', name: 'Carla Mendoza', short: 'Carla Mendoza', code: 'ECQ-0250', dni: '72345678', phone: '987111222', skills: ['Comunicación'], epp: { guantes: { at: todayAt('08:10') }, mascarilla: { at: todayAt('08:10') } } }),
      base({ id: 'v4', name: 'Luis Ramírez', short: 'Luis Ramírez', gender: 'm', code: 'ECQ-0251', dni: '71234567', phone: '987444555', hasExperience: true, expTime: '1 a 3 años', level: 'Intermedia', skills: ['Logística'], taskId: 't2', taskState: 'Asignada', epp: { guantes: { at: todayAt('08:20') }, mascarilla: { at: todayAt('08:20') }, botas: { at: todayAt('08:20') } } }),
      base({ id: 'v5', name: 'Ana Torres', short: 'Ana Torres', code: 'ECQ-0252', dni: '73456789', phone: '987666777', hasExperience: true, expTime: '1 a 3 años', level: 'Intermedia', skills: ['Primeros auxilios'], epp: { guantes: { at: todayAt('08:12') }, mascarilla: { at: todayAt('08:12') }, botas: { at: todayAt('08:12') } } }),
      base({ id: 'v6', name: 'Renato Gómez', short: 'Renato Gómez', gender: 'm', code: 'ECQ-0253', dni: '74567890', phone: '987888999', hasExperience: true, expTime: 'Más de 3 años', level: 'Avanzada', skills: ['Natación', 'Primeros auxilios'], taskId: 't2', taskState: 'En curso', inside: { zoneId: 'z1', since: todayAt('08:30') }, epp: { guantes: { at: todayAt('07:58') }, mascarilla: { at: todayAt('07:58') }, botas: { at: todayAt('07:58') }, tyvek: { at: todayAt('07:58') } } }),
      base({ id: 'v7', name: 'Diego Salazar', short: 'Diego Salazar', gender: 'm', code: 'ECQ-0254', dni: '75678901', phone: '987000111', hasExperience: true, expTime: '1 a 3 años', level: 'Intermedia', training: { done: [0, 1], steps: {}, completedAt: null } })
    ];

    return {
      version: 2,
      role: null,
      offline: false,
      offlineSince: null,
      lastSync: todayAt('10:15'),
      syncHistory: [
        { at: todayAt('10:15'), count: 5, status: 'Completa' },
        { at: todayAt('10:02'), count: 0, status: 'Reintentado', note: 'Falló; reintento a las 10:05' }
      ],
      selectedVolunteer: 'v1',
      selectedZone: 'z1',
      selectedTask: 't1',
      eppVolunteer: 'v1',
      volunteers: volunteers,
      zones: zones,
      tasks: tasks,
      training: trainingModules(),
      records: [
        { id: uid('rec'), volunteerId: 'v1', type: 'Ingreso', zoneId: 'z2', at: todayAt('09:05', -1), synced: true, syncedAt: todayAt('09:06', -1), by: 'Rosa Paredes' },
        { id: uid('rec'), volunteerId: 'v1', type: 'Salida', zoneId: 'z2', at: todayAt('16:40', -1), synced: true, syncedAt: todayAt('16:41', -1), by: 'Rosa Paredes' },
        { id: uid('rec'), volunteerId: 'v6', type: 'Ingreso', zoneId: 'z1', at: todayAt('08:30'), synced: true, syncedAt: todayAt('08:30'), by: 'Rosa Paredes' }
      ],
      equipmentHistory: [],
      alerts: [
        { id: uid('al'), kind: 'risk', title: 'Alerta de seguridad · Oleaje fuerte', message: 'No ingreses al mar en Playa Costa Azul. La limpieza en arena continúa.', zoneId: 'z1', at: todayAt('11:20'), by: 'Javier Castro, especialista ambiental', to: ['volunteer', 'coordinator'] }
      ],
      seen: { volunteer: 0, coordinator: 0, specialist: Date.now() }
    };
  }

  /* ---------- Persistencia ---------- */
  let state;
  try { state = JSON.parse(sessionStorage.getItem(STORAGE_KEY)); } catch (e) { state = null; }
  if (!state || state.version !== 2) state = initialState();

  function save() {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* almacenamiento no disponible */ }
  }
  function reset() { state = initialState(); save(); return state; }

  /* ---------- Consultas ---------- */
  const byId = (list, id) => list.find((item) => item.id === id);
  const volunteer = (id) => byId(state.volunteers, id);
  const zone = (id) => byId(state.zones, id);
  const task = (id) => byId(state.tasks, id);
  const me = () => volunteer('v1');
  const eppItem = (id) => EPP.find((e) => e.id === id);
  const levelIndex = (level) => Math.max(0, LEVELS.indexOf(level));

  function zoneActivity(zoneObj, activityName) {
    return zoneObj ? zoneObj.activities.find((a) => a.name === activityName) : null;
  }
  function taskActivity(t) { return t ? zoneActivity(zone(t.zoneId), t.activity) : null; }

  function trained(v) { return v.training.done.length === 3 && !!v.training.completedAt; }

  /** Nivel de experiencia que se usa para comparar con lo que exige la actividad. */
  function levelOf(v) {
    if (v.id !== 'v1') return v.level;
    if (v.hasExperience !== true) return 'Sin experiencia';
    return { 'Menos de 1 año': 'Básica', '1 a 3 años': 'Intermedia', 'Más de 3 años': 'Avanzada' }[v.expTime] || 'Básica';
  }
  function experienceLabel(v) {
    if (v.hasExperience === true) return v.expTime || levelOf(v);
    if (v.hasExperience === false) return 'Sin experiencia';
    return 'Sin registrar';
  }
  function status(v) {
    if (v.inside) return 'En zona';
    if (v.taskId) return v.gender === 'm' ? 'Asignado' : 'Asignada';
    return 'Disponible';
  }
  function assignedTo(t) { return state.volunteers.filter((v) => v.taskId === t.id); }

  function eppStatus(v, t) {
    const act = taskActivity(t);
    const required = act ? act.epp : [];
    const delivered = required.filter((id) => v.epp[id]);
    const missing = required.filter((id) => !v.epp[id]);
    return { required: required, delivered: delivered, missing: missing, complete: required.length > 0 ? missing.length === 0 : true };
  }

  /** Requisitos de una tarea para un voluntario (Mi tarea, EPP, ingreso). */
  function requirements(v, t) {
    t = t || task(v.taskId);
    const z = t ? zone(t.zoneId) : null;
    const act = taskActivity(t);
    const epp = eppStatus(v, t);
    return {
      task: t, zone: z, activity: act, epp: epp,
      registered: !!v.registered,
      training: trained(v),
      experience: act ? levelIndex(levelOf(v)) >= levelIndex(act.experience) : false,
      zoneEnabled: !!(z && act && act.allowed && ['Activa', 'Restringida'].includes(z.status))
    };
  }
  function canStart(v) {
    const r = requirements(v);
    return !!r.task && r.training && r.experience && r.epp.complete && r.zoneEnabled;
  }

  /** Elegibilidad para asignar a una tarea (US13 y US26). */
  function eligibility(v, t) {
    if (v.taskId === t.id) return { ok: false, label: 'En esta tarea', tone: 'green', reason: 'Ya forma parte de esta tarea' };
    if (v.taskId) { const other = task(v.taskId); return { ok: false, label: v.gender === 'm' ? 'Asignado' : 'Asignada', tone: 'blue', reason: 'Ya asignado a «' + (other ? other.activity : 'otra tarea') + '»' }; }
    if (!v.registered) return { ok: false, label: 'No cumple', tone: 'red', reason: 'Registro incompleto' };
    if (!trained(v)) return { ok: false, label: 'No cumple', tone: 'red', reason: 'Capacitación pendiente' };
    const act = taskActivity(t);
    if (act && levelIndex(levelOf(v)) < levelIndex(act.experience)) return { ok: false, label: 'No cumple', tone: 'red', reason: 'Requiere ' + LEVEL_SHORT[act.experience].toLowerCase() };
    return { ok: true, label: 'Cumple', tone: 'green', reason: 'Capacitada · ' + (levelOf(v) === 'Sin experiencia' ? 'sin experiencia' : 'experiencia ' + levelOf(v).toLowerCase()) };
  }

  /** Requisitos para ingresar a una zona (US42). Devuelve la lista de motivos que lo impiden. */
  function entryBlockers(v, zoneId) {
    const reasons = [];
    const r = requirements(v);
    if (!v.registered) reasons.push('registro incompleto');
    if (!trained(v)) reasons.push('capacitación pendiente');
    if (!r.task) reasons.push('sin tarea asignada');
    else if (r.task.zoneId !== zoneId) reasons.push('su tarea es en ' + r.zone.name);
    if (r.task && !r.epp.complete) reasons.push('falta EPP: ' + r.epp.missing.map((id) => eppItem(id).name.toLowerCase()).join(', '));
    const z = zone(zoneId);
    if (z && !['Activa', 'Restringida'].includes(z.status)) reasons.push('la zona está ' + z.status.toLowerCase());
    return reasons;
  }

  function alertsFor(role) {
    const myZone = me().taskId ? task(me().taskId).zoneId : null;
    return state.alerts.filter((a) => {
      if (Array.isArray(a.to)) {
        if (!a.to.includes(role)) return false;
        if (role === 'volunteer' && a.zoneId && a.zoneId !== myZone) return false;
        return true;
      }
      return role === 'volunteer' && a.to === 'v1';
    }).sort((a, b) => b.at - a.at);
  }
  function unreadAlerts(role) { return alertsFor(role).filter((a) => a.at > (state.seen[role] || 0)).length; }
  function pendingRecords() { return state.records.filter((r) => !r.synced); }

  function pushAlert(alert) {
    state.alerts.push(Object.assign({ id: uid('al'), at: Date.now() }, alert));
  }

  window.Store = {
    get state() { return state; },
    save: save, reset: reset, uid: uid, todayAt: todayAt, isoToday: isoToday,
    EPP: EPP, LEVELS: LEVELS, LEVEL_SHORT: LEVEL_SHORT, SKILLS: SKILLS, EXP_AREAS: EXP_AREAS, EXP_TIMES: EXP_TIMES, DAYS: DAYS, DISTRICTS: DISTRICTS,
    ACTIVITIES: ACTIVITIES, EMERGENCY_TYPES: EMERGENCY_TYPES, RISK_CATEGORIES: RISK_CATEGORIES, RISK_LEVELS: RISK_LEVELS, ZONE_STATUSES: ZONE_STATUSES,
    RISK_HINTS: RISK_HINTS, COORDINATORS: COORDINATORS,
    volunteer: volunteer, zone: zone, task: task, me: me, eppItem: eppItem, levelIndex: levelIndex, standardActivities: standardActivities,
    zoneActivity: zoneActivity, taskActivity: taskActivity, trained: trained, levelOf: levelOf, experienceLabel: experienceLabel, status: status,
    assignedTo: assignedTo, eppStatus: eppStatus, requirements: requirements, canStart: canStart, eligibility: eligibility, entryBlockers: entryBlockers,
    alertsFor: alertsFor, unreadAlerts: unreadAlerts, pendingRecords: pendingRecords, pushAlert: pushAlert
  };
})();
