# language: es
# US09–US11 y US13 · Capacitación (W04) y Voluntarios (W11)
Característica: Capacitación de seguridad por módulos
  Como voluntario espontáneo
  quiero completar una capacitación breve y visual
  para conocer los riesgos y el EPP antes de ingresar a mi zona.

  # US09, US10
  Escenario: Revisar un módulo de capacitación
    Dado que abro la demostración como voluntaria
    Cuando entro a "Capacitación" y abro el primer módulo
    Entonces veo las instrucciones de seguridad paso a paso
    Y el módulo solo se completa al marcar "Revisé el contenido obligatorio de este módulo"

  # US11
  Escenario: Intentar confirmar la capacitación con módulos pendientes
    Dado que completé 1 de 3 módulos
    Cuando presiono "Confirmar capacitación"
    Entonces se me indica que debo completar los 3 módulos antes de ingresar a mi zona de trabajo

  # US11
  Escenario: Confirmar la capacitación completa
    Dado que completé los 3 módulos
    Cuando presiono "Confirmar capacitación"
    Entonces veo "3 de 3 módulos · confirmada" con la fecha de confirmación

  # US13
  Escenario: Verificar la capacitación de un voluntario
    Dado que abro la demostración como coordinadora
    Cuando consulto el perfil de un voluntario en "Voluntarios"
    Entonces veo si está "Capacitado" o "Sin capacitar"
    Y un voluntario "Sin capacitar" no se puede asignar a tareas
