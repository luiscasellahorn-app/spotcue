# SpotCue — Backlog de Ideas, Entregables Satélite y Futuro (`IDEAS_BACKLOG.md`)

> Estacionamiento vivo de ideas, entregables paralelos y mejoras futuras. Permite capturar todo lo que surge en las sesiones **sin desviar el foco actual** ni perder buenas ideas al cambiar de chat.

---

## A. Cierre de Etapa 1 (Corto Plazo — Chat de Producto)
- [x] **Fase A — Rediseño visual y modular de `Print & Export` (v7)** (`087feef`, `c35c27a`, `0da490c`, `baa12c8`): 4 acordeones en rail izquierdo con selectores apilados `size="stacked"` y `Color Format` unificado, edición modular acotada 12 cols, tabla `Equipos` de 13 columnas redimensionables, `Boomerang` agrupado/individual, encabezados de sección negros de alto contraste, `FIN DEL GUION` único, sin Matriz de Comms ni `B&N`, y slot reservado para `Calling Script`. Validado en Vercel.
- [ ] **Renovación de logos demo (`src/data/demoArtwork.js`)** (logos PNG de alta calidad estética, sin typos ni aspecto genérico, cumpliendo `SAFE_DATA_IMAGE_RE`).
- [x] **Fase B Parte 1 — Motor compartido `src/utils/callingScript.js` + Hoja impresa `Guion de Llamada` / `Calling Script`** (`de0eaae`): 3.er tab habilitado en `Print & Export` con tiempos configurables (*Aviso / Prevenido / GO*), compensación por tiempo de lectura, cues mixtos `rowSpan={2}`, `GO Breve`/`Completo`, editor de frase en 2 líneas, agrupación inteligente con esquemas SVG, tinta 100% negra en papel, espejo del bloque global de `CueRow.jsx` y CSV cronológico. En revisión interactiva en Vercel (`https://spotcue-nu.vercel.app/`).
- [x] **Módulo unificado de `Importación` (`ImportView`, `64e3e71`):** `Planillas` (`.xlsx`/`.docx` zero-deps, CSV/TSV RFC-4180, pegado HTML/TSV, enlace público Google Sheets), `Asistente IA` offline (prompt v2 con `cues: []`, fallback portapapeles de 3 niveles) y `Paquete SpotCue` (obra nueva o fusión en obra activa, privacidad y confirmación en reemplazo). Reglas validadas con JSON real de *SYMPHONY* (omisión de cues vacíos conservando secciones, `Auto OFF` en `NO SPOT`, limpieza `"00:00"`, targets numéricos desmarcados). En revisión interactiva en Vercel.
- [ ] **Importadores dedicados de consolas (ETC Eos / grandMA3):** pendiente de contar con archivos CSV reales de exportación para validar el mapeo fehacientemente sin suponer esquemas.
- [ ] **Fase B Parte 2 — Evolución de `Show Mode` (`ShowModeView.jsx`) a Live Calling:** consumir el mismo motor `src/utils/callingScript.js` (previo descongelado explícito y boceto HTML aprobado).
- [ ] **Pulido menor en `PrintLeftRail.jsx` (ES):** ajustar los 3 pills segmentados heredados de Fase A con leve desborde en rail de `300px` (`Encabezado`, `2 Hojas`, `Superior`).
- [ ] **Pulido visual de vistas secundarias:** `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView`.
- [ ] **Prueba real de compilación e instalación PWA offline** en computadora/tablet (verificación de Service Worker, actualización y uso sin red).
- [ ] **Rediseño del logotipo propio de la marca SpotCue** (reemplazar el icono genérico actual cuando la Etapa 1 esté cerrada).

---

## B. Entregables Satélite (Abrir en Chats Independientes Dedicados)
- [ ] **Manual de Usuario (ES / EN):**
  - *Cuándo:* al cerrar la UI de Etapa 1.
  - *Fuentes:* código real + `docs/PROJECT_STATE.md` + `docs/design_rules.md`.
  - *Contenido:* guías por perfil (LD/ALD, Spot Caller, Operador), atajos de teclado, flujo de elencos, impresión y backup `.spotcue`.
- [ ] **Artículo Académico / Paper sobre SpotCue:**
  - *Cuándo:* se puede iniciar en un chat paralelo en cualquier momento.
  - *Fuentes:* `docs/DECISIONS.md` + `docs/spotcue_arquitectura_ui_ux.md` + casos reales de operación en teatro/cruceros.
  - *Ejes:* operación de seguidores en espectáculos en vivo, gestión de elencos rotativos, arquitectura offline-first PWA, ergonomía dark-mode en cabina, modelo de tracking/diff de cues y privacidad de crew.
- [ ] **Sitio Web / Landing Page de SpotCue:**
  - *Cuándo:* chat propio (en carpeta separada o repositorio independiente para no mezclar marketing con la PWA operativa).
  - *Contenido:* propuesta de valor, capturas reales de la app cerrada, descarga/instalación PWA y documentación.

---

## C. Roadmap Etapa 2 y Etapa 3 (Arquitectura Futura)
- [ ] **Sincronización en tiempo real (WebSockets / QR):** conexión en vivo entre Spot Caller y operadores en cabina; seguimiento en tiempo real del cue activo.
- [ ] **Telemetría en `StatusBar`:** estado de red, vinculación con consola de luces (OSC / MIDI / Art-Net / sACN) y timecode en vivo (espacio ya reservado en `StatusBar.jsx`).
- [ ] **Cloud Sync y Cuentas de Usuario:** sincronización multi-dispositivo aprovechando `src/utils/storage.js` desacoplado e IDs UUID.
- [ ] **Rediseño Integral de Comms y Radios (Topología Real):** descartada la matriz plana en Etapa 1 (`ADR-13`), diseñar desde cero en un ciclo dedicado el modelo real de comunicaciones (partyline vs. punto a punto, dual-channel, quién escucha/habla, distribución por puestos y stock) antes de volver a incluir una matriz en Print.

---

## D. Ideas y Extras (*Nice-to-Have* al Final)
- [ ] **Minijuego / Entrenador de Operador de Seguidor:**
  - Pantalla con escenario en vista de cabina 2D plana/caricaturesca (estilo teatral simpático, sin 3D pesado).
  - Control con mouse (clic sostenido = haz encendido; soltar = apagado) + atajos de teclado para color y tamaño.
  - **Modo Random:** personajes aleatorios para ratos muertos en programación/mesa de trabajo, con puntaje por precisión.
  - **Modo Entrenamiento / Previsualización:** lee los cues reales cargados en el show, lanza prevenidos y "VA" con línea de tiempo, y puntúa si tomás/soltás al personaje en tiempo y forma.

---

## E. Referencias e Inspiración (`docs/references/`)
- Guardar capturas, PDFs de guiones reales, carátulas teatrales o referencias de software (QLab, Notion, etc.) en `docs/references/` para consultarlas directamente antes de diseñar nuevos módulos.
