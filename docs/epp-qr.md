# EPP y códigos QR · mapa de la parte 6

Daniel Ruben Gutierrez Galvez. Pantallas W06 (Mi código QR), W14 (EPP), W15 (Ingresos y salidas) y W16 (Sincronización).

> Actualizado en el Sprint 2: después de la migración a HTML, CSS y JavaScript nativos
> (PR #2), las carpetas `js/` y `pages/` ya no existen. Las funciones de esta parte viven
> ahora en `public/assets/scripts/`.

## Archivos de esta parte

```
public/assets/scripts/views-coordinator.js  EPP (W14), Ingresos y salidas (W15), Sincronización (W16)
public/assets/scripts/views-volunteer.js    Mi código QR (W06) y estado de ingreso en Inicio
public/assets/scripts/qr.js                 Generador de QR (versión 1-L) en SVG
public/assets/scripts/data.js               Reglas de requisitos, registros y cola sin conexión
features/Gestion EPP y acceso(T06).feature  Escenarios de EPP e ingreso (Sprint 1)
features/Modo sin conexion (T08).feature    Escenarios sin conexión y sincronización (Sprint 2)
```

## Historias y dónde se demuestran

La numeración coincide con el Product Backlog del informe (sección 3.4).

| Historia | Nombre en el informe | Pantalla | Acción en el código |
|---|---|---|---|
| US35 | Definir EPP requerido | Especialista → Riesgos → Condiciones | `views-specialist.js` |
| US36 | Registrar entrega de EPP | W14 | `epp-deliver` |
| US37 | Consultar EPP recibido | W14 · Mi tarea | `epp-pick` |
| US38 | Verificar EPP antes del ingreso | W14 | `epp-verify` |
| US39 | Registrar devolución de EPP | W14 | `epp-return` |
| US40 | Consultar entregas de EPP | W14 | `epp-history` |
| US41 | Generar código QR | W06 | `qr.js` · `qr-full` · `qr-download` |
| US42 | Registrar ingreso con QR | W15 | `access-scan` · `access-code` |
| US43 | Registrar salida con QR | W15 | `access-mode` · `access-scan` |
| US44 | Consultar estado de ingreso | Inicio de la voluntaria | tarjeta «Ingreso a la zona» |
| US45 | Consultar voluntarios dentro de la zona | W15 | tabla «Dentro de …» |
| US46 | Consultar historial de ingreso y salida | W15 | tabla «Historial de ingresos y salidas» |
| US53 | Consultar información sin conexión | Mi tarea | interruptor «Simular sin conexión» |
| US54 | Registrar ingreso sin conexión | W15 | `access-scan` con `synced: false` |
| US55 | Registrar salida sin conexión | W15 | `access-scan` con `synced: false` |
| US56 | Sincronizar información pendiente | W16 | `sync-now` y envío automático |

## Reglas de negocio implementadas

- Un ingreso exige **registro, capacitación, asignación y EPP** completos. Si falta alguno,
  se rechaza con el motivo («Ingreso bloqueado»).
- No se admite un segundo ingreso sin una salida previa, ni una salida sin ingreso activo.
- Solo se entrega el EPP que la **actividad de la zona** exige y que el voluntario aún no tiene.
- No se admite devolución con la tarea «En curso» o con un ingreso activo.
- Sin conexión, el movimiento se guarda como «por sincronizar» y queda en la cola de W16.
  Al volver la señal, la sincronización empieza sola y muestra «Enviando k de n».

## Cómo probarlo

1. `py -m http.server 5500 --directory public` y abrir http://localhost:5500/demo.html?rol=coordinador
2. **EPP**: elegir a María, entregar las botas y pulsar «Verificar antes del ingreso».
3. **Ingresos y salidas**: «Simular escaneo» con el código ECQ-0248.
4. Activar «Simular sin conexión», registrar la salida y desactivarlo: la cola se envía sola.
