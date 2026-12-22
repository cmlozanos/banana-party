# Banana Party 2.0.0

## Expediciones · expedition1

Elige una de nueve modalidades. Con las flechas cambia el mundo inicial y pulsa Jugar o Elegir nivel (1–50). **Inicio** vuelve a Modos y **Pistas** a la selección de niveles. Los ocho mundos son Isla del tesoro, Valle perdido, Castillo encantado, Aventura espacial, Expedición al desierto, Montaña helada, Tierra de lava y Ciudad de robots. Avanzan en ciclo y responden a Día/Noche.

- **Aventura clásica** mantiene el salto libre, las flechas y los 50 recorridos originales. La dificultad escolar no altera su física.
- En las actividades educativas, toca la plataforma para que el mono salte. **Atrapa las letras** empieza con vocales en los primeros cinco niveles de Aprendiz y después forma palabras. **Sílabas** usa divisiones explícitas de 94 palabras. **Aprendo a leer** muestra tres pictogramas y cambia palabra e imágenes al fallar. Banco de 100 palabras, hasta 3/4/5 letras en lectura y letras según dificultad. [Pictogramas](READING_ASSETS.md): Sergio Palao, ARASAAC, Gobierno de Aragón, CC BY-NC-SA 4.0.
- **Saltos matemáticos** combina sumas y restas sin negativos. **Aprende a contar**: recoge bananas, quita las que sobren con −1 y pulsa Comprobar. Los máximos son 5, 10 y 20 para Aprendiz, Explorador y Aventurero. **Colores y formas** combina ambos atributos. En **Memoria**, mira la serie, pulsa ¡Listo! y repítela; Ver serie permite consultarla de nuevo.
- **Gran aventura** alterna las siete actividades durante 50 misiones. No hay tiempo límite ni pérdida de puntos por errores. Cada misión educativa completada da una medalla y 10 puntos una vez por modalidad, dificultad y nivel durante la partida. Las medallas y elecciones son de la sesión de página; los retos de entrada y diez minutos, preferencias y puntos familiares siguen su propio contrato. No se guardan respuestas.

`make check` incluye el generador de actividades (`tools/lessons-check.cjs`). `make test` comprueba también la campaña, reintentos, medallas, cesta y navegación con el paquete offline. No implica completar todas las combinaciones en hardware físico.

## Base de plataformas · jungle2

- Phaser 3.70 Canvas, sin nuevos paquetes. El lienzo ocupa el área visible sin bandas ni franja superior. El selector adapta sus columnas al ancho. La textura de fondo se repinta al cambiar de tamaño, mundo o tema, con un máximo de 1024 píxeles por eje.
- `src/monkey.js` dibuja siete poses originales; `src/art.js` prepara texturas de plataformas, plátanos y meta. Se conservan el cuerpo de 70 × 90, los saltos, los 50 niveles y sus posiciones. El movimiento reducido evita los adornos y mantiene la distinción entre subida y caída.
- La barra superior muestra nivel, altura en metros (una sola conversión) y plátanos. Pistas vuelve a niveles e Inicio a modos. El contador de plátanos se conserva al volver al menú de la misma sesión de juego; no equivale a los puntos de logro.
- `make build check test` reconstruye y comprueba el paquete, simula una ruta con física real hasta nivel 2, comprueba el contador, las poses aéreas, la reentrada y la selección del nivel 50 sin red. No implica completar todos los niveles ni medir una tablet física.

## Cambios de esta versión

- Kit Family V2 local: fuente, tema claro/oscuro/sistema, viewport y puntos de sesión de una hora.
- Inicio vuelve al selector de este juego: no cambia la URL ni borra datos. El catálogo queda en el panel adulto.
- Pausa de adultos independiente del reto educativo y de la pausa manual; puntos únicamente en la llegada nativa, 10 por nivel y sin premiar el selector.
- Ajustes existentes trasladados sin clonar controles ni perder listeners. Audio apagado en cada carga; modo ligero por defecto (la preferencia explícita de Jump se conserva).
- Caché PWA v2.0.0 con los cuatro recursos locales exactos del kit, incluida la licencia OFL. Sin módulos ni CDN de ejecución.
- Corregida la colisión unidireccional: Phaser entrega GameObjects al callback; antes se interpretaba su velocidad como ausente y el mono chocaba desde abajo con la primera plataforma. Ahora asciende a través de ella y aterriza al caer.
- Corregidos toques de salto muy rápidos: soltar antes del siguiente frame ya no borra el salto pendiente. Caer al suelo y volver a saltar tiene regresión de navegador.
- HUD sin diagnóstico permanente (disponible con `?debug`), controles separados de la barra y fuente manuscrita local.
- Regresión: ruta con física Phaser real, movimiento de flechas y eventos del control de salto hasta completar la primera misión y entrar al nivel 2. No se teletransporta el jugador ni se invoca la meta desde la prueba.
- Los 50 presets siguen disponibles. Las alturas se validan estructuralmente; no se afirma que se hayan completado las 50 misiones.

## Uso reproducible

```sh
make install       # npm ci, dependencias de desarrollo del lockfile
make build check   # generados locales, sintaxis, recursos y regresiones
make test          # navegador real: controles, pausas, Home local y offline
make run           # servidor local; PORT y HOST opcionales
```

`make build` solo escribe los generados propios del repositorio. No necesita otro checkout.
`make check` valida localmente los retos y sus 100 imágenes. No sincroniza desde otros repositorios.
El kit se distribuye en `family-v2/`; no hay copia automática desde el repositorio canónico durante el build.

## Límites de validación

Pruebas automatizadas en Chromium 151 de escritorio con emulación táctil; no equivalen a medir CPU/GPU ni gestos nativos en una tablet Android física. El código mantiene formato clásico compatible con Chrome 95, pero esta entrega no incluye una ejecución en ese motor. No hay afirmación de juego libre de fallos.

El historial anterior del README describe versiones previas y no sustituye estas notas.

# 🍌 Banana Party - Videojuego 2D para Niños

El perfil de la tablet se configura desde Games: permite seleccionar cualquier
combinación de sumas, restas, trazos y lectura, con al menos un tipo activo.
El juego respeta esa selección al entrar y cada diez minutos. Sin perfil válido
mantiene los retos predeterminados; no modifica la preferencia de sonido ni la partida.

## Compatibilidad y acceso educativo (25 septiembre 2026)

Adaptación aprobada: funciona como sitio estático de GitHub Pages, sin Ubuntu,
CDN ni fuentes remotas. Salir conduce a https://cmlozanos.github.io/games/.
Phaser 3.70.0 se distribuye localmente sin modificaciones y con su licencia MIT
en `vendor/LICENSE-Phaser.txt`. Los recursos gráficos del juego siguen siendo propios.

- Retos del sistema compartido al entrar y cada 10 minutos de reloj real; se
  pausa el motor completo y se limpian teclas y dedos antes de reanudar.
- Botones táctiles independientes ← → ↑, teclado conservado y selector de
  niveles desplazable con el dedo. Pistas vuelve a niveles e Inicio a modos; el catálogo está en Adultos.
- La cámara muestra al menos 960 unidades verticales frente a 600. El mundo conserva
  6000 unidades de alto. Al girar, la velocidad horizontal, las coordenadas y el ancho
  de las plataformas cambian en la misma proporción; ni el salto ni los logros se reinician.
- El redondeo queda en el render: el contacto puede quedar a medio píxel. Sin rebote
  residual se comprueba la estabilidad del mono y la cámara durante 90 fotogramas
  después de aterrizar, además de los dos bordes con entrada táctil.
- PWA instalable y arranque sin red tras la primera carga completa. El service
  worker borra únicamente cachés con prefijo `banana-party-`. Sonido apagado
  (este juego no utiliza pistas de audio).

Herramientas: `npm install`, `make build`, `make icons`, `make check`, `make test`.
`CHROME95_PATH=/ruta/a/Chromium make test` ejecuta la misma prueba en ese navegador.
`make build` genera el script clásico versionado desde `src/`; no requiere
import maps ni descarga módulos en ejecución. `make test` levanta un servidor
temporal local y comprueba la interfaz real, retos, pausa, controles y offline.
La compatibilidad del motor Chromium 95 no sustituye una prueba física de la
tablet Android 5.0.2 SM-T530NU.

Comprobado el 25/09/2026: `make check` y pruebas de navegador correctos en
Chromium 151.0.7922.34 y 95.0.4630.0, a 1280×800 y 360×740: entrada bloqueada,
reto resuelto por su interfaz, movimiento táctil, vencimiento a diez minutos,
simulación congelada y reanudada, nuevo acceso offline y enlace al portal.
`npm audit` sin vulnerabilidades. Los 50 presets originales se mantienen y el
check comprueba sus alturas y alcance vertical con las constantes existentes.

Las secciones históricas siguientes describen la primera versión; ya no se usa CDN
ni es necesario servir módulos ES6 individuales.

Un videojuego 2D de ascensión vertical diseñado especialmente para niños de 5 años. El objetivo es hacer que un mono salte de plataforma en plataforma hacia arriba, recolectando bananas mientras asciende.

## 🎮 Características

- **Diseño amigable**: Estilo cartoon con colores vivos y personajes simpáticos
- **Fácil de jugar**: Controles simples con las flechas del teclado
- **Sin presión**: El mono nunca muere, solo continúa jugando
- **Progresivo**: La dificultad aumenta gradualmente mientras subes
- **Recursos SVG**: Todos los gráficos están en formato SVG escalable

## 🎯 Objetivo del Juego

- Controla al mono con las flechas del teclado
- Salta de plataforma en plataforma hacia arriba
- Recolecta todas las bananas que puedas
- Alcanza la mayor altura posible

## ⌨️ Controles

- **Flecha Izquierda** (←): Mover el mono a la izquierda
- **Flecha Derecha** (→): Mover el mono a la derecha
- **Flecha Arriba** (↑): Saltar

El mono puede moverse lateralmente incluso mientras está saltando.

## 🚀 Cómo Ejecutar el Juego

### Opción 1: Usando Make (Recomendado)

La forma más sencilla de ejecutar el juego:

1. Descomprime el archivo ZIP del juego
2. Abre una terminal en la carpeta raíz del proyecto
3. **Primera vez:** Instala las dependencias:
```bash
make install
```

Esto creará un entorno virtual de Python y instalará las dependencias de Node.js.

4. Ejecuta el servidor:
```bash
make run
```

El Makefile usará automáticamente el entorno virtual si existe, o detectará Python/Node.js instalado.

5. Abre tu navegador y ve a: `http://localhost:8000`

**Opciones adicionales:**
```bash
# Ejecutar en un puerto diferente
PORT=8080 make run

# Escuchar en todas las interfaces (útil para acceso desde otros dispositivos)
HOST=0.0.0.0 make run

# Ver ayuda
make help

# Solo crear entorno virtual (sin instalar dependencias)
make venv
```

### Opción 2: Servidor Local Manual

Si prefieres ejecutar el servidor manualmente:

1. Descomprime el archivo ZIP del juego
2. Abre una terminal en la carpeta raíz del proyecto
3. Ejecuta uno de estos comandos según tu sistema:

**Python 3:**
```bash
python -m http.server 8000
```

**Python 2:**
```bash
python -m SimpleHTTPServer 8000
```

**Node.js:**
```bash
npx http-server -p 8000
```

4. Abre tu navegador y ve a: `http://localhost:8000`

### Opción 3: Servidor Web Local

Si tienes un servidor web local (como XAMPP, WAMP, o MAMP), simplemente coloca la carpeta del proyecto en el directorio de tu servidor web y accede a través del navegador.

### Opción 3: Abrir Directamente (Limitado)

Puedes intentar abrir `index.html` directamente en el navegador, pero algunas funciones pueden no funcionar debido a las restricciones CORS. Se recomienda usar un servidor local.

## 📁 Estructura del Proyecto

```
banana-party/
├── assets/
│   ├── sprites/
│   │   ├── monos/          # Sprites de los 5 monos con animaciones
│   │   ├── plataformas/    # Variaciones de plataformas
│   │   └── bananas/        # Sprite de banana
│   └── backgrounds/        # Fondo con cielo y montañas
├── src/
│   ├── game.js             # Lógica principal del juego
│   ├── player.js           # Control del personaje
│   ├── physics.js          # Gestión de físicas
│   └── ui.js               # Interfaz de usuario
├── venv/                   # Entorno virtual de Python (se crea con make install)
├── node_modules/            # Dependencias de Node.js (se crea con make install)
├── index.html              # Archivo HTML principal
├── style.css               # Estilos CSS
├── Makefile                # Makefile para ejecutar el servidor
├── package.json            # Configuración de Node.js
├── requirements.txt        # Dependencias de Python
└── README.md               # Este archivo
```

## 🎨 Recursos Gráficos

Todos los recursos gráficos están en formato SVG, lo que permite:
- Escalado sin pérdida de calidad
- Archivos pequeños y optimizados
- Fácil modificación

### Personajes
- 5 monos diferentes, cada uno con 4 animaciones:
  - Idle (reposo)
  - Caminar
  - Salto
  - Aterrizaje

### Plataformas
- 6 variaciones diferentes de plataformas flotantes
- Diseño único para cada plataforma

### Otros Elementos
- Banana con animación de flotación
- Fondo con cielo, nubes y montañas para scroll vertical

## 🛠️ Tecnologías Utilizadas

- **JavaScript ES6+**: Lenguaje de programación
- **Phaser 3**: Motor de juego 2D con físicas Arcade
- **HTML5 Canvas**: Renderizado del juego
- **SVG**: Formato de gráficos vectoriales
- **CSS3**: Estilos y animaciones

## 📝 Notas Técnicas

- El juego utiliza módulos ES6, por lo que requiere un servidor web para funcionar correctamente
- Phaser 3 se carga desde CDN para facilitar la ejecución
- Las físicas utilizan el motor Arcade de Phaser 3
- El scroll vertical es continuo y se genera contenido dinámicamente

## 🎯 Características de Diseño para Niños

- **Sin violencia**: El juego es completamente pacífico
- **Sin presión**: No hay temporizadores ni penalizaciones
- **Colores vivos**: Paleta de colores alegre y llamativa
- **Tipografía infantil**: Uso de Comic Sans MS para texto amigable
- **Feedback visual**: Efectos visuales al recolectar bananas
- **Progreso visible**: Contador grande de bananas y altura

## 🐛 Solución de Problemas

### El juego no carga
- Asegúrate de estar usando un servidor web local
- Verifica que todos los archivos estén en sus ubicaciones correctas
- Abre la consola del navegador (F12) para ver errores

### Los gráficos no se ven
- Verifica que la carpeta `assets` esté completa
- Asegúrate de que el servidor web pueda servir archivos SVG

### Los controles no funcionan
- Asegúrate de que la ventana del juego tenga el foco
- Verifica que estés usando las flechas del teclado

## 📄 Licencia

Este juego fue creado como proyecto educativo y de entretenimiento para niños.

## 👨‍💻 Créditos

Desarrollado como un videojuego 2D profesional para niños de 5 años, utilizando JavaScript moderno y Phaser 3.

---

¡Diviértete saltando y recolectando bananas! 🍌🐵

## Pulsación larga — 20260927-2

La UI del juego bloquea los menús táctiles, callouts y selección; los campos editables conservan selección y edición. La protección de contexto solo actúa con un evento táctil o durante los dos segundos posteriores, sin cancelar globalmente los gestos.

`make test` incluye `tools/touch-check.cjs`, teclado y una pulsación táctil de 800 ms con liberación. Admite `CHROME95_PATH`. La emulación no sustituye comprobar el menú nativo en una tablet física.

## Separación de los gestos de Android — 20260928-2

Ajuste aprobado el 28/09/2026 para Banana Party: los controles se elevan desde
12 px hasta 64 px más `safe-area-inset-bottom`, conservando tamaños, posición
horizontal y funcionamiento. El margen base también se aplica cuando el
navegador no informa de una zona segura. No se modifican físicas ni retos y
no se intenta bloquear la navegación del sistema operativo.

`make check` comprueba el margen CSS y que la versión del estilo esté incluida
en la caché offline. `make test` verifica los tres botones a 1280×800, 800×1280,
360×740 y 740×360, también tras rotar durante la partida y volver a entrar sin
conexión. Se mantienen las pruebas de pulsación larga, movimiento, teclado y
retos. `SCREENSHOT_DIR=/ruta make test` guarda las cuatro capturas.
La prueba en navegador no sustituye la comprobación física de gestos en Lenovo.
