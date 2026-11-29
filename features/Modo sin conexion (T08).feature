# language: es
# US53–US56 · Ingresos y salidas (W15) y Sincronización (W16)
# La conexión es simulada con el interruptor "Simular sin conexión".
Característica: Registro sin conexión y sincronización
  Como coordinadora de crisis
  quiero seguir registrando ingresos y salidas sin señal
  para no perder el control de quién está dentro de la zona.

  # US54
  Escenario: Registrar un ingreso sin conexión
    Dado que activé "Simular sin conexión"
    Cuando registro el ingreso del código "ECQ-0248"
    Entonces veo "Ingreso registrado por sincronizar"
    Y el registro queda en "Registros pendientes" de "Sincronización"

  # US55
  Escenario: Registrar una salida sin conexión
    Dado que activé "Simular sin conexión"
    Y el voluntario tiene un ingreso activo
    Cuando registro su salida
    Entonces veo "Salida registrada por sincronizar"

  # US56
  Escenario: Sincronizar al recuperar la conexión
    Dado que hay registros pendientes
    Cuando desactivo "Simular sin conexión"
    Entonces la sincronización empieza sola y muestra "Enviando k de n"
    Y al terminar veo "Todo sincronizado"

  # US53
  Escenario: Consultar mi tarea sin conexión
    Dado que abro la demostración como voluntaria y activé "Simular sin conexión"
    Cuando entro a "Mi tarea"
    Entonces sigo viendo mi tarea, mi zona y sus indicaciones de seguridad guardadas
