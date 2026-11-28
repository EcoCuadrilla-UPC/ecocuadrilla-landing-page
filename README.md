# EcoCuadrilla · landing page y demo web

Landing y demo web en HTML, CSS y JavaScript. Sin instalación de paquetes ni compilación.

## Ejecutar en Windows

En la carpeta del proyecto:

```powershell
py -m http.server 5500 --directory public
```

Abre http://localhost:5500. También funciona con Live Server, y como ya no se cargan
fragmentos HTML con `fetch`, `public/index.html` y `public/demo.html` pueden abrirse
directamente con doble clic.

## Estructura

```
public/
├── index.html                  Landing page (escritorio y móvil con media queries)
├── demo.html                   Demo web: carcasa de la aplicación
├── favicon.ico
└── assets/
    ├── fonts/                  Inter 400–700 (licencia OFL)
    ├── images/                 logo.svg y logo-white.svg
    ├── styles/
    │   ├── base.css            Variables de color, tipografía, botones, chips y etiquetas
    │   ├── landing.css         Estilos de la landing
    │   └── app.css             Estilos de la demo
    └── scripts/
        ├── icons.js            Iconos SVG de trazo y función icon()
        ├── landing.js          Menú móvil, enlace activo y avisos de la landing
        ├── qr.js               Generador de QR (versión 1-L) en SVG
        ├── data.js             Datos de demostración, reglas de negocio y sessionStorage
        ├── app.js              Carcasa, enrutador por hash, diálogos, avisos y acciones
        ├── views-common.js     Elegir rol (W01), Alertas y componentes de formulario
        ├── views-volunteer.js  Inicio, Mi registro (W02–W03), Capacitación (W04),
        │                       Mi tarea (W05), Mi código QR (W06)
        ├── views-specialist.js Inicio, Zonas (W07), Riesgos (W08), Comunicar
        │                       actualización (W09), Recomendaciones
        └── views-coordinator.js Panel (W10), Voluntarios (W11), Tareas, Nueva tarea (W12),
                                Asignar (W13), EPP (W14), Ingresos y salidas (W15),
                                Sincronización (W16)
features/                       Escenarios de aceptación en Gherkin
docs/                           Mapa de pantallas, correcciones y verificación
```

## Convenciones

- HTML con etiquetas semánticas (`header`, `nav`, `main`, `section`, `article`, `details`,
  `dialog`, `fieldset`, `table`) y `lang="es"`.
- Controles nativos: casillas, radios, `select`, `input type="date|time"`, interruptores con
  `role="switch"`. Ningún control "falso" hecho con `div`.
- CSS con variables en `base.css` (`--green`, `--blue`, `--orange`, `--red`, …) y media
  queries en 1180, 1024, 960 y 640 px.
- JavaScript con `const`/`let`, camelCase, `UPPER_CASE` para catálogos, y delegación de
  eventos mediante atributos `data-action`, `data-change`, `data-input` y `data-submit`.

## Recorrido sugerido

1. **Probar la demo → Voluntaria.** En *Mi registro* completa el celular del contacto,
   acepta el uso de datos y continúa. Indica experiencia, habilidades y disponibilidad.
2. Completa los tres módulos de *Capacitación* y confirma la capacitación.
3. *Mi tarea* muestra que falta 1 EPP y «Iniciar tarea» está deshabilitado.
4. Cambia de rol (botón ⇄ del menú). **Coordinadora → EPP**: entrega las botas a María y
   pulsa «Verificar antes del ingreso».
5. **Ingresos y salidas**: «Simular escaneo» registra el ingreso de ECQ-0248. Activa
   «Simular sin conexión», registra la salida y desactívalo: la sincronización empieza sola.
6. **Tareas → Nueva tarea**: prueba Humedal (no habilitada) y luego asigna voluntarios.
7. **Especialista**: registra una zona, edita riesgos y condiciones, y comunica una
   actualización de riesgo. La voluntaria y la coordinadora la ven en *Alertas*.

Los datos son ficticios y se guardan en `sessionStorage`: sobreviven a la recarga y se borran
al cerrar la pestaña («Reiniciar datos» en la pantalla de roles los restablece).

## Reparto del equipo

| Parte | Responsable | Alcance |
|---|---|---|
| 1 | Alvar Lucas Córdova | Integración general y despliegue |
| 2 | Stefano Valentino Erazo Huapaya | Landing de escritorio y móvil |
| 3 | Luis Chaupis Romani | Registro de voluntarios y capacitación |
| 4 | Jethro Ander Aliaga Romero | Zonas, riesgos y alertas |
| 5 | Diego Armando Cortez Benites | Creación y asignación de tareas |
| 6 | Daniel Ruben Gutierrez Galvez | EPP, credencial QR, accesos y sincronización |