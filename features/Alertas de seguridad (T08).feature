# language: es
# US59–US60 · Comunicar actualización (W09) y Alertas
Característica: Comunicación de alertas de seguridad
  Como especialista ambiental
  quiero publicar una actualización de riesgo
  para que coordinadores y voluntarios reciban la indicación sin distorsión.

  # US60
  Escenario: Publicar una actualización de riesgo
    Dado que abro la demostración como especialista
    Y estoy en la zona "Playa Costa Azul"
    Cuando presiono "Comunicar actualización", describo el cambio y presiono "Publicar actualización"
    Entonces la vista previa muestra a quiénes se avisará antes de publicar
    Y la alerta queda publicada para la zona

  # US60
  Escenario: Intentar publicar sin describir el cambio
    Dado que abrí "Comunicar actualización de riesgo"
    Cuando presiono "Publicar actualización" sin escribir el cambio
    Entonces veo "Describe qué cambió para publicar la alerta."

  # US59
  Escenario: Recibir la alerta como voluntaria
    Dado que el especialista publicó una alerta para mi zona
    Cuando entro a "Alertas" como voluntaria
    Entonces veo la "Alerta de seguridad" marcada como "Nueva" con la zona y quién la publicó
