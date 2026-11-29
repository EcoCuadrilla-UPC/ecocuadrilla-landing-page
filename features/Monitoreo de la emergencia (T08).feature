# language: es
# US47 y US49–US52 · Panel de la emergencia (W10) y Voluntarios (W11)
Característica: Monitoreo de la emergencia
  Como coordinadora de crisis
  quiero ver un resumen de voluntarios, zonas y tareas
  para tomar decisiones rápidas durante la emergencia.

  # US47, US52
  Escenario: Ver el resumen de la emergencia
    Dado que abro la demostración como coordinadora
    Cuando entro al "Panel"
    Entonces veo los indicadores "Registrados", "Disponibles", "Asignados" y "Activos en zona"
    Y veo las "Tareas activas" de la emergencia

  # US50, US51
  Escenario: Ver el estado de las zonas y cuántas personas hay en cada una
    Dado que estoy en el "Panel de la emergencia"
    Cuando reviso "Estado de las zonas"
    Entonces cada zona muestra su estado, su nivel de riesgo y cuántos voluntarios están dentro

  # US49
  Escenario: Consultar las actividades de un voluntario
    Dado que estoy en "Voluntarios"
    Cuando abro las actividades de un voluntario
    Entonces veo su tarea, sus ingresos y salidas y sus movimientos de EPP
