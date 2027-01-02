# SpotCue — Reglas Innegociables de Diseño Visual, UX y Editorial

> **Fuente complementaria a `docs/spotcue_arquitectura_ui_ux.md`.**
> Este documento consolida las decisiones reales tomadas durante la construcción de SpotCue y las reglas obligatorias que cualquier sesión futura debe respetar antes de proponer o escribir código de UI.

---

## 1. Flujo de Trabajo Obligatorio (Anti-Bucle de UI)

Toda modificación visual, de layout o de documentos impresos sigue **estrictamente** este orden:

1. **Boceto / maqueta visual primero:** antes de tocar componentes React, presentar **1 o 2 propuestas visuales concretas** (artefacto HTML interactivo o maqueta fiel con datos y proporciones reales) para alinear jerarquía, densidad y composición.
2. **Aprobación del usuario:** recién al aprobar la composición se implementa en React + Tailwind.
3. **Implementación limpia y modular:** respetando el árbol de `src/components/` y los tokens del sistema.
4. **Auditoría de Director de Arte sobre capturas reales antes de pushear:** nunca aprobar un cambio solo por `"0 errores de consola"` o `"build verde"`; revisar cada captura contra la checklist de la Sección 6.

- **Revisión del usuario:** el usuario prueba interactivamente en **Vercel** (`https://spotcue-nu.vercel.app/`), que despliega desde `origin/main`. Todo push a `main` debe llegar auditado visualmente.
- **Vistas congeladas:** prohibido alterar módulos marcados como **🔒 Congelados** sin instrucción explícita.

---

## 1.5. Contrato Maestro de Homogeneidad UI/UX (Cierre Etapa 1)

Seis leyes obligatorias para todos los Sprints de cierre de Etapa 1:

1. **Geometría y Control de Ancho:** Las vistas operativas densas (`Cue Sheet`, `Timeline`, lienzo de `Imprimir`) usan el 100% del viewport. Las vistas de configuración y formularios (`Followspots`, `Crew`, `Cast`, `Show Settings`, `Versions`, `Preferencias`) usan jerarquía **escalonada lineal** (título + bajada de 1 línea arriba a la izquierda y tarjeta debajo con ancho controlado `max-w-3xl` / `780px–840px`, permitiendo `max-w-5xl` solo en bloques reales de 2 columnas densas como `Biblioteca ↔ Asignados`). Prohibido estirar inputs cortos o filas `justify-between` a ancho libre. Todo campo es *sized-to-content*; los selectores de `Intercom` y `Radio` deben garantizar `12–18` caracteres visibles sin truncar.
2. **Sistema Único de Listas Laterales Izquierdas (`280px`):** Mismo ancho, superficie y bordes en toda la app, con el botón `+ Sustantivo` ubicado **inmediatamente debajo del último ítem de la lista** (nunca duplicado arriba en `ModuleHeader` ni aislado en un zócalo fijo inferior). Dos variantes sobre la misma base:
   - **Variante A Técnica** (`Followspots`, `Elencos`): sin tiradores `⋮⋮` fijos (reordenamiento tras botón discreto `Ordenar`) y archivados colapsados al pie solo si existen.
   - **Variante B Personas/Roles** (`Crew`, `Personajes`, `Intérpretes`): fila compacta con buscador + filtro de etiquetas arriba, avatar circular 1:1 para personas reales y cuadrado redondeado para personajes.
3. **Unificación de Selectores (Solo 2 Patrones):**
   - **`Select` directo sin buscador** para listas cerradas de `<= 15` opciones (`max-h-80`, mostrando todas las opciones sin scroll).
   - **`Combobox` inline** (tipeo directo sobre el mismo campo, igual que en `Cue Sheet`) cuando hay búsqueda en directorio o creación al vuelo.
4. **Separación Estado vs. Botón, Foco y Controles Deshabilitados:** Una etiqueta/cápsula informa el estado actual (`Consolidada`, `Abierto`, `Guardado`, `Editado`) y nunca actúa como botón mutador disfrazado; eliminar cápsulas redundantes `✓ Changes applied` / `✓ Cambios aplicados` cuando el bloque está limpio. Todo botón tiene estética de botón y verbo positivo/descriptivo (`Proteger asignaciones`, `Desbloquear para editar`, `Aplicar cambios`). Prohibido dejar controles deshabilitados solo con cursor bloqueado: deben informar mediante tooltip/micro-ayuda **por qué** están inactivos y **qué acción los habilita**. Prohibido el `outline` nativo crudo en tabs/botones (`focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/60`).
5. **Modelo Único de Privacidad en 3 Niveles:**
   - **Nivel 1 — Público del Guion:** nombres, apodos, roles, equipo creativo (se imprime y exporta).
   - **Nivel 2 — Contacto Laboral y Sala:** teléfonos/emails laborales, internos, camarines, accesos de sala (local, excluido de `.spotcue`/CSV públicos, incluible en Imprimir con `Incluir contactos laborales`).
   - **Nivel 3 — Privado del Caller:** contacto personal de urgencia, cumpleaños, buena onda y notas profesionales del operador (100% local, jamás se imprime ni exporta).
6. **Vocabulario Consistente:** El módulo de salida se llama **`Imprimir`** (ES) / **`Print`** (EN) en `TopBar`, `Sidebar` y encabezado del módulo. El campo de sala se llama **`Venue`** en EN y ES (sin `/ Theater / Ship`). Cero paréntesis artificiales `(UI)`, `(PRINT & COVERS)`, `(Stage 1)` y cero abreviaturas truncadas como `Indiv.`.

---

## 2. Sistema de Diseño Global y Convenciones Aprobadas

### Shell de la Aplicación
- **`TopBar` (`src/components/layout/TopBar.jsx`, `h-11`):**
  - Palabra `SpotCue` + `ProjectAvatar` (App Icon 1:1) + título y sala/venue.
  - Selector de `Cast` en recuadro con popover pre-show (cambio rápido de elenco y asignación de operadores del día).
  - Versión en texto limpio (`v1.1`, sin recuadro) + estado `Saved` / `Edited` (sin recuadro) + botones `Save` y `Export`.
- **`StatusBar` (`src/components/layout/StatusBar.jsx`, `h-7`, referencia QLab):**
  - Switch `EDIT | SHOW` **solo texto** (sin íconos) con LED rojo externo a la derecha (encendido y pulsante en `SHOW`).
  - El selector de idioma **NO** va en la barra inferior; vive exclusivamente en `Preferences`.
  - Centro/derecha reservados para futura telemetría de consola/timecode/red (Etapa 2).

### Encabezados y Navegación (`src/components/ui/ModuleHeader.jsx`)
- Dos arquetipos consistentes: `structured` (`max-w-5xl` centrado) y `split` (ancho completo con rail izquierdo fijo).
- **Sub-tabs en línea base** con borde inferior `#0A84FF` (`border-b-2`). Prohibido usar switches deslizantes para sub-módulos y prohibido nombrar pestañas con barra `/` (ej.: usar `Followspots` y `Crew`, nunca `Operators / Crew`).

### Formularios, Controles y Guardado
- **Edición en borrador con confirmación (`SettingsSection.jsx`, `BlockApplyFooter.jsx`, `SettingsApplyBar.jsx`):** en módulos de configuración (`Show Settings`, `Followspots`, `Cast`, `Default Values`), los cambios no mutan el proyecto en vivo al tipear; se confirman explícitamente con **Aplicar cambios / Descartar**.
- **Botón `+` sin redundancia:** si un botón lleva ícono `<Plus />`, el texto es **solo el sustantivo** (`Role`, `Channel`, `Station`, `Position`, `Category`, `Rol`, `Canal`, `Estación`), jamás `"Add Role"` ni `"Agregar Rol"`.
- **Fechas universales (`src/utils/dates.js`):** siempre formato **`DD MMM YYYY`** con mes en 3 letras (`01 May 2026`, `21 Dic 2026`).
- **Valores por defecto en 2 niveles (`src/utils/defaultPresets.js`, `UserDefaultsView.jsx`):** botón `Defaults` por bloque (`ResetDefaultsButton.jsx`) + presets personales del usuario capturables desde cualquier show.
- **Drag & Drop:** siempre con indicador azul de inserción y cápsulas de estado/sincronización agrupadas en el encabezado del bloque.

---

## 3. Leyes Innegociables de Proporción, Espacio y Composición (*Sized-to-Content*)

1. **Ancho acorde al dato real:** campos cortos de 3–10 caracteres (nombre de seguidor, código de posición, ID de canal, cantidad, tiro, ángulo, duración) **jamás** se estiran a lo ancho. Se agrupan en la misma línea o usan anchos fijos razonables.
2. **Cero brechas `justify-between`:** prohibido empujar la etiqueta a la izquierda y el valor a la derecha dentro de contenedores anchos dejando cientos de píxeles vacíos en el medio. Etiqueta y valor siempre juntos (apilados verticalmente o par compacto).
3. **Cero espacio muerto (>40%) en tarjetas o columnas de tablas:** si un dato es breve, compactar columnas, combinar en flujo horizontal o rediseñar la grilla.
4. **Cero truncamiento (`...`) en datos técnicos críticos:** nunca recortar direcciones DMX, circuitos de energía, canales de comms, códigos de gelatina o nombres de personajes/operadores.
5. **Cero datos repetitivos o de relleno:**
   - No repetir el título del show debajo de un logo apaisado que ya contiene ese nombre.
   - No escribir texto obvio de relleno (ej. `"Followspot"` en la columna *Notas* cuando la estación ya dice `FS 1 · FOH Port`).
   - No prefijar `"Ch "` dentro de campos que ya pertenecen a columnas `Intercom` o `Radio` (solo `A · Spots`, `4 · LX`).
6. **Coherencia de chrome:** todos los inputs y desplegables editables dentro de una misma fila o tabla comparten exactamente el mismo borde, fondo, radio y altura.

---

## 3.5. Reglas de Nomenclatura y Claridad en Controles UI

- **Estándar universal de impresión:** usar nombres convencionales del diálogo de impresión del SO/navegador (`Horizontal / Vertical`, `Márgenes: Estrecho / Normal / Ancho`, `Anillado: Ninguno / Izquierda / Superior`, `Zoom: Ajustar / 100% / − / +`). Prohibido inventar términos crípticos o ambiguos (`Dossier`, `Encab. P.1`, `Carpeta` como margen, `Flujo de Secciones`, `Balance`, `Por Zona`, `Manual ✂`, `escenas`).
- **Lenguaje positivo, descriptivo + ayuda de 1 línea:** toda opción cuya acción no sea 100% obvia usa un nombre literal y consistente con el Cue Sheet (`Visual / Resumen / Encabezado`, `Distribución de seguidores: Auto-ajustar / Dividir`, `División de seguidores: Parejo / Por ubicación / Manual`, `Paginación de secciones: Continuo / Agrupadas / 1 por hoja`, `Campos del Cue`, `Restablecer`) acompañado de 1 línea concisa explicando qué hace.
- **Verificación obligatoria antes de entregar cualquier boceto o pantalla:** auditar cada etiqueta del panel y barras superiores contra esta sección antes de mostrarlo al usuario.

---

## 4. Mapa de Módulos: Congelados, Estables y Pendientes

### 🔒 CONGELADOS (NO modificar diseño ni layout salvo pedido expreso)
- **`Cue Sheet` (`src/components/cuesheet/`):** pozos oscuros sin grillas pesadas, texto alineado a la izquierda, acciones completas en MAYÚSCULAS (`STANDBY`, `SNAP IN`, `FADE OUT`), regla automática `Fade 0s → Snap`, secciones sticky, numeración jerárquica de duplicados (`1.1`, `1.1.1`), selección acumulativa de spots, columnas anchas priorizando `Action` y `Target`.
- **`Timeline` (`src/components/timeline/`):** `Q#` centrado al inicio del cue, estela roja de salida, snap full-height, inspector manual / doble clic, edición batch multiselección, cabecera izquierda compacta (`114px`).
- **`CueInspector` y `ShowModeView`.**

### ✅ ESTABLES (funcionales y estructurados — solo pulido menor al final)
- **`Followspots` (`Followspots` + `Crew`):** ficha técnica compacta, color de columna (4 presets + `+` custom), switches ópticos (`FROST` con swatch difuso, `CTO`), Boomerang con `Open` movible y gel dual custom, biblioteca a la izquierda / rack del seguidor a la derecha, duplicar seguidor, nuevo seguidor hereda configuración técnica y limpia identidad. `Crew` con avatar 1:1 (zero-shift), tarjeta intermedia de contacto/ubicación en teatro y notas personales separadas.
- **`Cast` (`Elencos` / `Personajes` / `Artistas`):** pensado para giras y cruceros con historial y archivo, fechas `DD MMM YYYY`, creación bidireccional desde cues, categorías editables en `Show Settings`, sellado al exportar.
- **`Show Settings` (`General`, `Team`, `Comms`, `Libraries`):** doble identidad gráfica (`App Icon 1:1` para UI oscura vs `Production Logo` apaisado para impresión), catálogo de canales Intercom/Radio sin `"Ch "` con `Units`, matriz de comunicaciones sincronizada con Followspots (`Assigned`, `Qty`, carga asignada). *(Nota `ADR-13`: en Etapa 1 se descarta la Matriz de Estaciones Comms impresa y del flujo prioritario hasta rediseñar la topología real en un módulo aparte).*

### 🔧 EN CURSO (implementado — en revisión en Vercel)
- **`Print & Export` (`src/components/print/` — Fase A cerrada en `baa12c8`, Fase B Parte 1 en `de0eaae`):**
  - `PrintExportView.jsx` — shell split, `ModuleHeader` (`Master | Individual | Guion de Llamada / Calling Script` + filtro `Ver:`), toolbar con resumen + stats de eventos/hint contextual + zoom (`Ajustar / 100% / − / +`), `@page` dinámico por tamaño/margen, exportación CSV (incluyendo CSV cronológico para Calling Script) y `.spotcue` con auto-sellado.
  - `PrintLeftRail.jsx` — 4 acordeones independientes (`Papel`, `Portada` con switch, `Ficha Técnica` con switch, `Cue Sheet` o `Guion de Llamada` siempre incluido), siempre a color (sin toggle `B&N`), selectores con gráficos/previews apilados verticalmente sobre `SegmentedControl` (`size="stacked"`, gráfico/preview arriba y etiqueta abajo; `min-w-0` solo en `stacked` para evitar recortes en `sm`/`md`) y pie de privacidad.
  - `PrintCallingRailControls.jsx` — controles de `Guion de Llamada` ordenados por prioridad de cabina: Seguidores → Tiempos de llamado (`Prevenido`, `Aviso`, `Cálculo del reloj` con `Ritmo`, `Orden de los llamados`) → Qué dice cada llamado (`Estilo del GO`, chips, editor interactivo de frase en 2 líneas) → Cómo se agrupan y nombran (`MicroGroupingIcon` en `SegmentedControl size="stacked"` + nombre) → Información adicional y formato (`Referencia LX`, `Pie de entrada`, `Nota general del cue`, `Casillas de control`, `Paginación de secciones`, `Formato de Color`).
  - `PrintCallingScriptPages.jsx` + `src/utils/callingScript.js` — hoja impresa de `Guion de Llamada` en **tinta 100% negra** (cero clases grises; jerarquía por tamaño, peso `800` en seguidor/target vs `400` cuerpo, ubicación, sangría y bordes), columna **`Tiempo y pie`** fiel al bloque global de `CueRow.jsx` (tiempo + `VISUAL` arriba izq, `[LX | #]` partido arriba der, `Pie de entrada` medio, `Nota general del cue` abajo), columna **`Guion de llamada` 100% pura** (solo instrucciones a seguidores), cues mixtos con `rowSpan={2}` (`GO` fila 1 + `PREVENIDO → Cue N` fila 2), `GO Breve` sin repetir `Nota del seguidor` ni línea técnica secundaria, y prevención de barras negras ping-pong en anticipos cruzados de sección (`→ <Sección>` en negro dentro de `Tiempo y pie`).
  - `PrintModularWidget.jsx` — grilla acotada de 12 columnas estilo widgets de iOS (`1/3 · 1/2 · 2/3 · 100%`), drag-and-drop y redimensionado arrastrando borde derecho o esquina curva inferior derecha (cero chrome cuando no está en modo edición ni al imprimir).
  - `PrintCoverAndTechPages.jsx` — Portada `Visual` limpia sin cabecera/pie (no duplica título si hay `productionLogo`), `Resumen` modular, hoja `Elenco` dedicada automática/forzada, `Ficha Técnica` 1/2 hojas con tabla `Equipos` de 13 columnas separadas redimensionables (`.col-resizer`), `Boomerang` agrupado o individual, `NOTAS DE ELENCO` y `NOTAS DE SALA Y CABINA` estrictamente separadas, glosario rápido y `+ Texto libre` en vivo.
  - `PrintSheetPreview.jsx` y `PrintPageChrome.jsx` — manifiesto unificado (`hidden print:block` al filtrar vista previa), barra de tijeras de columna (`no-print`), encabezados de columna claros `#eef2f6` combinados con **encabezados de sección negros de alto contraste (`bg-zinc-900 text-white`)**, prop opcional `highContrastBlack` para tinta 100% negra en `Calling Script`, tijeras externas de sección/cue en el margen izquierdo, modo tabular de 1 spot con `Notas` y `Dur.` separados, y `FIN DEL GUION` / `Fin del guion` únicamente en la última hoja de cues/guion.
  - *Convenciones bloqueadas (Fase A + Fase B Parte 1):* (a) en paneles angostos, todo selector multi-opción con gráfico o vista previa usa `SegmentedControl` `size="stacked"` (elemento visual arriba, etiqueta abajo); (b) en el Cue Sheet y Guion de Llamada impresos, `thead` claro `#eef2f6` + barras de sección oscuras `bg-zinc-900 text-white`; (c) en guiones de lectura (`Calling Script`), **cero texto en gris en papel** (tinta 100% negra; jerarquía por tamaño, peso `800`/`400`, ubicación y bordes/acentos); (d) **espejo del bloque global de `CueRow.jsx`**: `Tiempo y pie` aloja tiempo, `VISUAL`, `[LX | #]` arriba a la derecha, `Pie de entrada` y `Nota general del cue`; la columna `Guion de llamada` solo contiene instrucciones habladas a seguidores; (e) **monolingüe estricto y nomenclatura explícita**: sin siglas crípticas (`PREV · MAN`, `STBY · MAN`, `L1/L2`, `VIS`), sin doble idioma simultáneo (`Aviso (Warning)`, `Pie / Trigger`), separando siempre `Nota general del cue` vs `Nota del seguidor`.
  - *Pendientes fuera de Fase B Parte 1:* `ShowModeView.jsx` (Live Calling, Parte 2 al descongelar), ajuste menor en 3 pills segmentados previos de ES (`Encabezado`, `2 Hojas`, `Superior` con leve desborde en rail de `300px`) y renovación opcional de `src/data/demoArtwork.js`.

- **`Import` (`src/components/import/`, `src/utils/import*.js`, `src/utils/ooxmlZip.js` — implementado en `64e3e71`, en revisión en Vercel):**
  - Acceso único desde **Proyectos** (sin ítem nuevo en `Sidebar`). `ModuleHeader` split con 3 sub-tabs `#0A84FF` sin `/` (`Planillas`, `Asistente IA`, `Paquete SpotCue`) y stepper a la derecha.
  - Selectores de disposición de planilla con `SegmentedControl` `size="stacked"` + esquemas SVG (`Por columnas`, `Por fila`, `1 seguidor`), diferenciación explícita `Nota general del cue` vs `Nota del seguidor`, confirmación obligatoria en `Reemplazar cues`, vista previa fiel al `Cue Sheet` (mismos `CommandIcon`, colores de `COMMANDS_META` y `FrameSwatch` difuso para `FROST` / `CTO`) y omisión de cues vacíos conservando encabezados de sección (`Sin cues` / `No cues`).

### 📋 PENDIENTE
- **Fase B Parte 2:** evolución de `ShowModeView.jsx` a Live Calling reutilizando `src/utils/callingScript.js` (previo descongelado explícito y boceto HTML).
- Pulido visual de vistas secundarias (`ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView`), corrección menor de 3 pills ES en `PrintLeftRail.jsx` (`Encabezado`, `2 Hojas`, `Superior`), renovación de logos demo (`src/data/demoArtwork.js`) y verificación final de compilación/instalación PWA offline.
- Opcional al final de todo: minijuego / entrenador de seguidor (no prioritario ahora).

---

## 5. Reglas Duras de Impresión, Privacidad y Arquitectura

- **Cero jerga de software en papel:** jamás imprimir `"Active Cast"` / `"Elenco Activo"`, `"Version v1.1"` (doble versión), `"DRAFT"`, `"SEALED"`, columna `"Defaults"` en Ficha Técnica ni prefijos redundantes como `"Short Throw"`.
- **Tinta 100% negra en guiones de lectura (`Calling Script`):** prohibido degradar jerarquía con texto gris (`text-zinc-300..700`, `text-gray-*`, `text-slate-*`) sobre papel impreso; solo se admiten negros puros, blanco sobre negro y colores semánticos de insignias de comando/alerta.
- **Frontera estricta de privacidad (`src/utils/privacy.js`):** `birthday`, `teamSport`, `drink`, `vibesNotes` y `avatarImage` jamás deben aparecer en Impresión, PDF, CSV ni `.spotcue`. Los contactos internos (`phone`, `whatsapp`, `venueExt`, `email`) van **apagados por defecto** en impresión.
- **Persistencia desacoplada (`src/utils/storage.js`):** ningún componente UI accede a `localStorage` ni `IndexedDB` directamente. IDs generados con `generateId()`. Toda migración en `storage.js` debe alinear IDs de snapshots (`alignSnapshotEntityIds`) para que proyectos no editados permanezcan en estado `Saved`. `SAFE_DATA_IMAGE_RE` solo acepta `data:image/(png|jpeg|jpg|webp);base64,...` (no SVG).

---

## 6. Checklist Obligatoria de Auditoría Visual (Director de Arte) Antes de Pushear

Antes de hacer `git push origin main` en cualquier cambio de UI o impresión, verificar **todos** los puntos mirando las capturas reales:

- [ ] ¿Se presentó boceto/maqueta visual y fue aprobado antes de codear el layout definitivo?
- [ ] ¿Cero etiquetas crípticas o ambiguas (`Dossier`, `Encab. P.1`, `Carpeta`, `Balance`, `Por Zona`, `Manual ✂`, `Auto` sin contexto), respetando Sección 3.5?
- [ ] ¿Hay cero títulos, versiones (`Version v1.1`) o etiquetas duplicadas?
- [ ] ¿Ninguna tarjeta ni columna tiene >40% de espacio muerto sin intención editorial?
- [ ] ¿Cero textos técnicos recortados con `...` (DMX, circuitos, canales, códigos de gel)?
- [ ] ¿Cero datos de relleno obvios (ej. `"Followspot"` en notas de `FS 1`)?
- [ ] ¿Los documentos impresos parecen diseño editorial de teatro/producción y no un dashboard SaaS?
- [ ] ¿Carátula y Ficha Técnica entran limpiamente en 1 página A4 Horizontal?
- [ ] ¿`npm run build` pasa con 0 errores y 0 errores de consola en navegador?
- [ ] ¿Se respetaron la privacidad (`src/utils/privacy.js`) y las vistas congeladas (`Cue Sheet`, `Timeline`)?
