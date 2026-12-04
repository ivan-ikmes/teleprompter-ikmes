# Ikmes Teleprompter

Un teleprompter gratuito con seguimiento de voz que funciona desde el navegador del teléfono:
escribes o importas tu guion, lo lees frente a la cámara y el texto avanza contigo.

Sin registro, sin cuentas, sin publicidad y sin costo.

## Por qué existe

¡Gracias por usar esta aplicación! Esta fue creada para solucionar un problema que tuve con mis clientes. Traté de grabar videos con ellos de manera ágil, pero ellos no terminaban de aprenderse los guiones debido a que no tenían experiencia frente a cámara. Esta aplicación fue creada a través de vibecoding. La mantengo sin ningún tipo de costo, ya que busco soluciones a personas como yo.

## Qué puedes hacer

- **Seguimiento de voz:** el texto avanza a medida que lees y lo ya leído se atenúa.
- **Escribir guiones** dentro de la aplicación, con nombre y descripción opcional.
- **Importar archivos** Markdown, Word (`.docx`) y PDF con texto.
- **Organizar en carpetas** tus guiones.
- **Ajustar el tamaño del texto** con dos dedos, sin que las palabras se corten.
- **Elegir fuente y grosor**, pensados para leerse bien.
- **Modo espejo** para teleprompters físicos con cristal.
- **Modo claro u oscuro**, en vertical u horizontal.

## Cómo se usa

1. Abre la aplicación en **Chrome** (Android) o **Safari** (iPhone).
2. Toca el botón **+** para escribir un guion o importar un archivo, y guárdalo.
3. Toca el guion para abrir el teleprompter.
4. Toca **Voz**, permite el micrófono y empieza a leer.

En el teleprompter:

| Control | Para qué sirve |
|---|---|
| Volver | Regresa a tus guiones |
| Inicio | Vuelve al principio del texto |
| Ojo | Oculta o muestra los controles |
| Claro / Oscuro | Cambia los colores |
| Voz / Pausar | Activa o detiene el seguimiento de voz |
| Tocar una palabra | Continúa la lectura desde ahí |
| Pellizcar con dos dedos | Agranda o reduce el texto |

Para organizar, usa **Nueva carpeta**. El botón **⋮** de cada guion permite editarlo, moverlo o
eliminarlo. La fuente, el grosor y el modo espejo están en **Configuración** (el engranaje).

### Ponerla en la pantalla de inicio (opcional)

- **Android (Chrome):** menú ⋮ › *Instalar app* o *Añadir a pantalla principal*.
- **iPhone (Safari):** *Compartir* › *Añadir a pantalla de inicio*. Antes de hacerlo, lee las
  advertencias sobre iPhone.

## Privacidad: qué pasa con tus datos

**Tus guiones se quedan en tu dispositivo.** La aplicación no tiene servidor propio, cuentas, base de
datos, publicidad ni herramientas de seguimiento. Quien la creó no puede ver, recibir ni recuperar lo
que escribes o importas.

- **Guiones y ajustes:** se guardan en el almacenamiento del navegador de tu teléfono.
- **Archivos importados:** se leen dentro del teléfono. No se suben a ningún sitio.

Hay servicios externos que sí intervienen, y conviene que lo sepas:

- **Voz:** mientras el seguimiento de voz está activo, el audio lo procesa el servicio de
  reconocimiento de tu navegador o sistema (Google en Chrome, Apple en Safari), según sus propias
  políticas de privacidad; puede enviarse a sus servidores. La aplicación no graba ni guarda el audio.
  Si no quieres que ocurra, no actives **Voz**.
- **Alojamiento:** la página se sirve desde GitHub Pages. Como cualquier servidor web, GitHub puede
  registrar datos técnicos de la visita, como la dirección IP.
- **PDF:** para importar un PDF se descarga la biblioteca [pdf.js](https://github.com/mozilla/pdf.js)
  desde jsDelivr, que puede registrar esos mismos datos técnicos. Tu PDF no se envía.

## Advertencias

### Cuida tus guiones
- **No hay copia de seguridad ni sincronización.** Guarda aparte el original de lo que sea importante.
- Se pierden si borras los datos del navegador, cambias de teléfono o usas navegación privada.
- Safari puede borrar los datos de páginas que no visitas en varios días.
- En iPhone, el icono de la pantalla de inicio puede no compartir los guiones con Safari.
- Los guiones no están cifrados: quien use tu teléfono y tu navegador puede verlos.

### Seguimiento de voz
- Necesita permiso de micrófono y, en general, conexión a internet.
- Usa el idioma de tu teléfono. El ruido y la pronunciación afectan al reconocimiento.
- Pruébalo antes de una grabación importante.

### iPhone
- Activa el **Dictado** en *Ajustes › General › Teclado*.
- La voz puede ser **inestable**. Hay un
  [fallo abierto de iOS](https://bugs.webkit.org/show_bug.cgi?id=321436): según varios usuarios con
  iOS 27, la voz funciona la primera vez y después puede dejar de oír hasta cerrar Safari por completo.
- Desde el icono de la pantalla de inicio la voz
  [puede fallar más](https://bugs.webkit.org/show_bug.cgi?id=225298): usa Safari.
- Si la voz no responde, puedes usar **Avance automático**, que aparece en el aviso y permite ajustar
  la velocidad.

### General
- Los PDF escaneados (imágenes de texto) no se pueden importar. De Word solo se admite `.docx`.
- La aplicación se ofrece tal cual, sin garantías.

## Prueba de voz propia (experimental)

La página [`voz-prueba.html`](voz-prueba.html) es un experimento de reconocimiento de voz que funciona
**dentro del teléfono**, sin usar los servicios de Apple ni de Google. Todavía no forma parte de la
aplicación.

- La primera vez descarga un modelo en español de unos 34 MB: usa wifi.
- El audio no sale de tu dispositivo ni se guarda.
- La biblioteca que ejecuta el modelo se descarga desde jsDelivr, que puede registrar datos técnicos
  como la dirección IP.
- Puede consumir bastante memoria y batería, y no funcionar en todos los teléfonos.

## Créditos y licencias

| Componente | Autor | Licencia |
|---|---|---|
| [Vosk](https://github.com/alphacep/vosk-api), motor de reconocimiento | Alpha Cephei | Apache 2.0 |
| Modelo `vosk-model-small-es-0.3`, incluido en `models/` | Alpha Cephei (proyecto Vosk) | Apache 2.0 ([según su lista de modelos](https://alphacephei.com/vosk/models)) |
| [vosk-browser](https://github.com/ccoreilly/vosk-browser) 0.0.8, versión para navegador | Ciaran O'Reilly | Apache 2.0 |
| [pdf.js](https://github.com/mozilla/pdf.js) 4.10.38, lectura de PDF | Mozilla | Apache 2.0 |

El modelo se distribuye sin cambios en su contenido, dividido en dos partes. El texto de la licencia y
los detalles de procedencia están en [`models/`](models/NOTICE.txt). Estas licencias corresponden a
los componentes de terceros y sus autores no respaldan esta aplicación.

---

**Made with love by ikmes**
