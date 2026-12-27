# SpotCue — Bitácora de Decisiones de Diseño y Arquitectura (`DECISIONS.md`)

> Registro liviano (ADR) del **por qué** detrás de cada decisión clave de producto, UX, operación teatral y arquitectura. Sirve para evitar regresiones entre chats y como base documental para el **Manual de Usuario** y el **Artículo Académico**.

---

### ADR-01 — Arquitectura Etapa 1 Offline-First PWA con Persistencia Desacoplada
- **Contexto:** Cabinas de seguidores en teatros, giras y barcos (cruceros) frecuentemente operan sin conexión a Internet confiable.
- **Decisión:** Implementar Etapa 1 100% local-first con `vite-plugin-pwa` (`registerType: 'autoUpdate'`), precache completo del bundle y catálogos LEE/Rosco, y una capa única de repositorio en `src/utils/storage.js` (`localStorage` + `IndexedDB`, `schemaVersion: 1`, UUIDs con `generateId()`).
- **Motivo / Impacto:** Ningún componente UI toca almacenamiento directamente, dejando el camino limpio para Cloud Sync en Etapa 2/3. Las migraciones (`layoutRev`) alinean IDs de snapshots (`alignSnapshotEntityIds`) para no marcar proyectos intactos como editados.

### ADR-02 — Frontera Estricta de Privacidad del Crew (`src/utils/privacy.js`)
- **Contexto:** Los diseñadores/callers guardan datos humanos útiles para el equipo (cumpleaños, equipo deportivo, bebida preferida, notas de camarín) que no pertenecen a documentos técnicos compartidos.
- **Decisión:** Segregar y filtrar centralmente `birthday`, `teamSport`, `drink`, `vibesNotes` y `avatarImage` en `src/utils/privacy.js`. Los contactos internos (`phone`, `whatsapp`, `venueExt`, `email`) se excluyen de CSV/`.spotcue` y vienen apagados por defecto al imprimir.
- **Motivo / Impacto:** Garantiza que ningún PDF, hoja de cabina, CSV o archivo `.spotcue` filtre información personal.

### ADR-03 — `StatusBar` Inferior Estilo QLab e Idioma en `Preferences`
- **Contexto:** El usuario necesita reconocer instantáneamente si está editando o en operación en vivo (`SHOW`), siguiendo el patrón mental de software estándar de la industria (QLab).
- **Decisión:** Mover el switch `EDIT | SHOW` a la esquina inferior izquierda en `StatusBar.jsx`, solo texto (sin íconos) con LED rojo externo a la derecha. Sacar el selector de idioma de la barra (moverlo a `Preferences`) y reservar el resto de la barra para futura telemetría (consola, timecode, red).
- **Motivo / Impacto:** Reduce ruido en `TopBar`, evita cambios accidentales de idioma durante el show y alinea la ergonomía con estándares teatrales.

### ADR-04 — Ergonomía Operativa en `Cue Sheet` y `Timeline`
- **Contexto:** Durante ensayos técnicos y funciones, los datos críticos son **Action** y **Target**; las grillas pesadas saturan la lectura en oscuridad.
- **Decisión:** Pozos oscuros sin bordes pesados, texto alineado a la izquierda, acciones completas en MAYÚSCULAS (`STANDBY`, `SNAP IN`, `FADE OUT`), conversión automática `Fade 0s → Snap`, duplicación jerárquica (`1.1`, `1.1.1`), selección acumulativa de spots y, en `Timeline`, `Q#` centrado al inicio del cue, estela roja de salida, snap full-height, doble clic para inspector y edición batch multiselección.
- **Motivo / Impacto:** Máxima legibilidad en sala oscura y velocidad de edición. Ambos módulos quedaron **🔒 Congelados**.

### ADR-05 — Modelo de `Cast` para Repertorio, Giras y Cruceros
- **Contexto:** En producciones de larga duración (ej. cruceros con recambio de elenco cada 6 meses: Cast 1…Cast 15), cualquier sustitución parcial crea técnicamente una configuración de elenco distinta que requiere trazabilidad.
- **Decisión:** Implementar `Cast` con tres vistas (`Elencos`, `Personajes`, `Artistas`), fechas universales `DD MMM YYYY`, historial/archivo de elencos, creación bidireccional desde cues, categorías editables desde `Show Settings` y sellado automático del elenco al exportar.
- **Motivo / Impacto:** Soporta desde teatro tradicional (Cast A/B) hasta repertorio rotativo y contratos de cruceros sin perder trazabilidad histórica.

### ADR-06 — Doble Identidad Gráfica de Producción (App Icon vs Production Logo)
- **Contexto:** Un ícono cuadrado pequeño funciona bien en la interfaz oscura de la app, pero resulta ridículo como protagonista en la carátula impresa de un guion.
- **Decisión:** Soportar dos activos independientes por show: `logoImage` (App Icon 1:1 para `TopBar`, sidebar y tarjetas) y `productionLogo` (logo apaisado full-size con fondo transparente para carátulas y encabezados impresos), ambos validados por `SAFE_DATA_IMAGE_RE` (PNG/JPEG/WebP).
- **Motivo / Impacto:** Permite respetar la identidad gráfica real de cada producción tanto en pantalla como en papel.

### ADR-07 — Comms Centralizados Sin Prefijo `"Ch "` y Sincronizados con Followspots
- **Contexto:** Escribir `"Ch A"` dentro de una columna que ya se llama `Intercom` es redundante y desperdicia espacio; además los canales de seguidores deben reflejarse automáticamente en la matriz de comunicaciones.
- **Decisión:** Catálogo único de canales Intercom y Radio en `Show Settings -> Comms` (ID puro + departamento + `Units`), reutilizado en Followspots, Crew, Team y Matriz (`Assigned`, `Qty`, resumen de carga asignada).
- **Motivo / Impacto:** Una sola fuente de verdad para comunicaciones de cabina y escenario.

### ADR-08 — Edición en Borrador (`Apply / Discard`), Botones `+` Limpios y `Defaults` en 2 Niveles
- **Contexto:** Mutar configuraciones en vivo al tipear genera errores accidentales; los botones `+ Add Role` son visualmente redundantes; y cada diseñador tiene sus propios estándares técnicos.
- **Decisión:** Confirmación explícita (`Aplicar cambios / Descartar`) en formularios de configuración, botones `+` con solo el sustantivo, y sistema de valores por defecto en 2 niveles (fábrica + `UserDefaultsView` capturable desde cualquier show).
- **Motivo / Impacto:** Flujo más seguro, limpio y adaptable a cada LD/Caller.

### ADR-09 — Motor de Impresión (`Print & Export Pro`) y Cero Jerga en Papel
- **Contexto:** Las hojas impresas de cabina deben ser directas, legibles en papel real (A4, Letter, Legal, Oficio, A3) y libres de estados internos del software.
- **Decisión:** Soportar `Auto-Fit` vs `Split` (`1A`/`1B` emparejados para carpeta abierta), `All Spots Packet` en modo Individual, 3 modos de paginación de secciones + cortes manuales con tijeras externas `no-print`, zoom `Fit` en la barra de sub-tabs, auto-sellado al exportar y prohibición estricta de imprimir `"Active Cast"`, `"Version v1.1"`, `"DRAFT"`, `"SEALED"` o `"Defaults"`.
- **Motivo / Impacto:** Base técnica lista para producción; el siguiente hito es el pulido editorial visual de Carátula, Ficha Técnica y Panel Izquierdo.

### ADR-10 — Metodología *Boceto Primero → Aprobación → Código → Auditoría de Director de Arte*
- **Contexto:** Iterar diseño visual directamente en Tailwind/React sin validar composición produjo cajas SaaS con espacio muerto y títulos duplicados.
- **Decisión:** Documentar en `docs/design_rules.md` y `AGENTS.md` la obligación de presentar maqueta visual HTML con datos reales antes de tocar React, y auditar capturas reales contra la checklist editorial antes de pushear.
- **Motivo / Impacto:** Elimina bucles de corrección visual y mantiene consistencia estética entre sesiones.

### ADR-11 — Diseño Elástico de Print Validado sobre 4 Casos Testigo (1 a 10 Seguidores)
- **Contexto:** Diseñar `Print & Export Pro` tomando como única referencia un show medio de 4 seguidores (*Oceanic Gala*) deja puntos ciegos tanto en escalas mínimas (1 seguidor con tablas vacías) como en musicales de alta densidad vertical (5 seguidores, ~18 personajes, 150+ cues) y conciertos/estadios (10 seguidores en grupos con 16–18 filas de Comms).
- **Decisión:** No imponer un límite artificial de seguidores. Establecer una *Benchmark Suite* de 4 Casos Testigo obligatorios antes de codear el rediseño de Print: **Caso 1 (Chico):** `1` FS sin `productionLogo` ni radio, 1–2 targets, ~10 cues; **Caso 2 (Intermedio):** `2` FS, 5–6 personajes (`Cast A/B`), 3 creativos, 4–5 estaciones Comms, ~35 cues; **Caso 3 (Musical complejo):** `5` FS (prueba el quiebre de 4→5 en A4 Horizontal), ~18 personajes con vestuario largo, 6–8 creativos, 10+ estaciones Comms, ~150 cues con micro-detalle; **Caso 4 (Estadio / Gran Recital):** `10` FS agrupados (ej. Truss/FOH/Torres) con boomerangs compartidos, targets musicales sin elenco teatral, 16–18 filas Comms, ~80 cues.
- **Motivo / Impacto:** Obliga a que la elasticidad documental (1 vs 2 hojas técnicas, salto limpio de elenco numeroso, agrupación de boomerangs, `Split` automático y *smart defaults* en el Panel Izquierdo) se resuelva por arquitectura y no con decenas de perillas manuales.

### ADR-12 — Arquitectura Compartida para `Calling Script` (Print) y Live Calling (`Show Mode`) en Fase B
- **Contexto:** Además de las planillas tabulares (`Master` e `Individual`), el Spot Caller necesita un guion cronológico en prosa operativa (*Warning / Standby / GO*) listo para leer en voz alta por intercom sin decodificar columnas ni tracking en vivo — exactamente el mismo motor que requiere la evolución de `Show Mode`.
- **Decisión:** Dividir el trabajo en **Fase A** (rediseño elástico de `Print & Export Pro` sobre los 4 Casos Testigo, dejando reservado el 3.er sub-tab `Master | Individual | Calling Script`) y **Fase B** (motor determinista desacoplado `src/utils/callingScript.js` con tiempos previos configurables de *Warning / Standby / GO* y respaldo sin timecode, orden personalizable de campos y fusión inteligente de seguidores —agrupación total `"1 al 4"` o parcial con diferencial `"1 y 2 en LS1 — 1 en L201, 2 en L205"`— consumido tanto por la vista imprimible de Print como por el futuro descongelado de `ShowModeView.jsx`).
- **Motivo / Impacto:** Mantiene una única fuente de verdad entre papel y cabina en vivo, evita sobrecargar el rediseño actual de Print y resuelve la lectura de grandes flotas de seguidores (4–10 spots).

### ADR-13 — Descarte de Matriz de Comms en Etapa 1 (Solo Canal por Seguidor)
- **Contexto:** La matriz de estaciones Comms y el catálogo de unidades actuales (`src/utils/comms.js`) no modelan topología real de producción (quién habla con quién, líneas *partyline* vs. punto a punto, *beltpacks* dual-channel ni stock de alquiler), por lo que al imprimir generan ruido y datos forzados.
- **Decisión:** Descartar por ahora la **Matriz de Estaciones Comms** de la aplicación y de la Ficha Técnica impresa en Etapa 1. Conservar únicamente el **canal asignado a cada seguidor** como columna directa dentro de la tabla `Equipos` (manteniendo el catálogo de canales de seguidores disponible en el show).
- **Motivo / Impacto:** Simplifica el flujo y evita relleno sin utilidad operativa hasta diseñar un modelo real de Comms en un ciclo dedicado.

### ADR-14 — Nomenclatura Estándar y Bloques Modulares Acotados (Estilo Widgets) en `Print & Export`
- **Contexto:** Etiquetas inventadas o abreviadas (`Dossier`, `Encab. P.1`, `Carpeta`, `Balance`, `Por Zona`, `Manual ✂`, `Auto` sin contexto) añaden fricción; al mismo tiempo, un editor libre tipo Canva rompe la consistencia al imprimir, mientras que un layout totalmente rígido no se adapta a cada producción.
- **Decisión:** (1) Renombrar el módulo a **`Print & Export`**, organizar el panel izquierdo en **4 acordeones independientes** (`Papel`, `Portada`, `Ficha Técnica`, `Cue Sheet`) y usar **nomenclatura universal de impresión** con ayudas de 1 línea (`Solo tapa`, `Con resumen`, `Encabezado`, `Parejo`, `Por ubicación`, `Corte manual`, `No dividir`, `Continuo`, `1 por hoja`, `Ancho`, `Restablecer`, zoom `Ajustar / 100% / ±`). (2) Incorporar **bloques modulares acotados** (referencia Notion / widgets de teléfono) en una grilla de 12 columnas: clic para seleccionar, tamaños predefinidos limitados según contenido (`1/3 · 1/2 · 2/3 · 100%`), reordenamiento por *drag-and-drop*, tijeras reales que parten/unen hojas y columnas de tabla ajustadas al contenido con redimensionado opcional desde los divisores.
- **Motivo / Impacto:** Versatilidad real para cada show sin perder rigor editorial ni generar desbordes al imprimir.

### ADR-15 — Implementación Modular y Cierre de `Print & Export` (v7 / Fase A) en React
- **Contexto:** Tras la aprobación explícita del usuario sobre el prototipo interactivo HTML v7 (18 ajustes finales de nomenclatura, separación de variables y edición modular), correspondía trasladar el diseño a React sin tocar módulos congelados (`cuesheet/`, `timeline/`, `show/`) ni alterar el esquema de `src/utils/storage.js`.
- **Decisión:** Implementar el módulo en 14 archivos desacoplados (`PrintLeftRail.jsx`, `PrintModularWidget.jsx`, `PrintPageChrome.jsx`, `PrintCoverAndTechPages.jsx`, `PrintSheetPreview.jsx`, `PrintExportView.jsx`, `PrintOptionSchematics.jsx`, `printLayout.js`, `defaultPresets.js`, `UserDefaultsView.jsx`, `ModuleHeader.jsx`, `es.js`, `en.js`, `index.css`). Se eliminó el selector `B&N` (`printTheme`), se dejó siempre en color, se separaron `NOTAS DE ELENCO` (`activeCastObj.notes`) de `NOTAS DE SALA Y CABINA` (`project.houseNotes`), se habilitaron asas de redimensionado de borde/esquina y columnas `.col-resizer`, y se acotó `FIN DEL GUION` a la única hoja final del manifiesto.
  - **`087feef`:** implementación base v7; en auditoría visual de capturas reales en Playwright se detectaron y corrigieron el doble prefijo `Ext Ext. 201` en tarjetas de contacto interno y el aviso azul de edición modular visible en `Cue Sheet`.
  - **`c35c27a`:** fijación de identidad local del repo (`git config --local` → `luiscasellahorn-app`) y commit disparador para desbloquear el despliegue automático en Vercel (`https://spotcue-nu.vercel.app/`), bloqueado antes por el autor fallback `Antigravity <noreply@github.com>`.
  - **`0da490c`:** selectores con gráficos/previews del rail izquierdo (`Distribución de seguidores`, `Paginación de secciones` y `Formato de Color`) unificados sobre `SegmentedControl` variante `size="stacked"` (gráfico/preview arriba, etiqueta abajo; `min-w-0` restringido a `stacked` para no comprimir controles `sm`/`md` como `Encabezado` y `Automático`) con iconos ampliados (`38×22` y `36×22`) de alto contraste.
  - **`baa12c8`:** restauración de encabezados de sección negros de alto contraste (`bg-zinc-900 text-white`) en el Cue Sheet impreso manteniendo el `thead` claro `#eef2f6`, con tipografía y padding ampliados (`compact` `9.5–10px / py-1`, `normal` `10.5–11.5px / py-1.5`, `large` `11.5–13px / py-2`) y `secHeaderCost` ajustado a `0.95 * rowScale`.
- **Motivo / Impacto:** Con aprobación explícita del usuario se cierra la **Fase A** y `Print & Export` pasa a `✅ Estable` (`npm run build` OK con `0` errores y precache PWA de 15 entradas / `1184.41 KiB` en `baa12c8`; Playwright EN/ES con `0` errores de consola/página, `0` desbordamientos, `0` fugas de privacidad con `Contactos Internos` ON y `0` archivos congelados tocados). Quedan fuera de Fase A: `Calling Script` (Fase B, `ADR-12`) y la renovación de `src/data/demoArtwork.js`.

### ADR-16 — Motor Puro `src/utils/callingScript.js` y Hoja Impresa `Calling Script` (Fase B Parte 1)
- **Contexto:** Tras cerrar Fase A (`baa12c8`), correspondía ejecutar la Parte 1 de Fase B (`ADR-12`) sin descongelar `ShowModeView.jsx`: diseñar el motor determinista compartido y la hoja imprimible del 3.er tab (`Guion de Llamada` / `Calling Script`) validada mediante 6 iteraciones de maqueta HTML con datos reales antes de tocar React.
- **Decisión:** Implementar **`de0eaae`** (12 archivos, sin tocar `cuesheet/`, `timeline/`, `show/` ni `storage.js`):
  - **Motor puro (`src/utils/callingScript.js`):** reutiliza `tracking.js`, `timecode.js`, `intensity.js`, `printLayout.js`, `privacy.js`, `es.js` y `en.js` (cero React/DOM/storage). Maneja tiempos previos (`AVISO` `off|smart|all`, `PREVENIDO` configurable con `respectManualStandby`), **compensación por tiempo de lectura** (`slow: 1.8`, `normal: 2.4`, `fast: 3.2` palabras/s) para terminar `"en Xs segundos"` en el segundo exacto sin mover `GO`, agrupación inteligente (`smart` con hasta 2 diferencias / `identical` / `none`), etiquetas `FS N` con fallback seguro para nombres personalizados sin número, orden `interleaved` vs `grouped_by_cue`, `fleetAfter` para futuro `ShowModeView.jsx` y paginación física real (`continuous` / `keep_together` / `per_section` agrupado por `sectionId` único).
  - **Cues mixtos (`GO` + `Standby` en el mismo cue):** opción A — sin fila duplicada al mismo segundo; dos `<tr>` hermanos con `rowSpan={2}` en Casilla, `Cue` y `Tiempo y pie`, poniendo `GO` en fila 1 (prioridad 1) y `PREVENIDO → Cue N` en fila 2.
  - **Espejo del bloque global de `CueRow.jsx` + `Guion de llamada` puro:** columna `Tiempo y pie` (`w-[192px]` vertical / `w-[224px]` horizontal) aloja tiempo + `VISUAL` arriba izq, insignia partida `[LX | #]` arriba der, `Pie de entrada` medio y `Nota general del cue` abajo. La columna `Guion de llamada` arranca directo con la instrucción al seguidor (`● FS 1 [↗ FADE IN] Target`). En `GO Breve` (`goStyle: 'concise'` con `standbyEnabled`) se omiten la `Nota del seguidor` y la línea técnica secundaria ya leídas en `PREVENIDO`.
  - **Tinta 100% negra en papel (`PrintCallingScriptPages.jsx` + `PrintPageChrome.jsx` `highContrastBlack`):** cero clases grises en hojas de `Calling Script`. Jerarquía dada por tamaño, peso (`800` en seguidor/target vs `400` cuerpo), ubicación, sangría y bordes/insignias semánticas.
  - **Rail de 4 acordeones y UX writing monolingüe (`PrintCallingRailControls.jsx` + `PrintOptionSchematics.jsx` `MicroGroupingIcon`):** mantiene el orden de Fase A (`Papel`, `Portada`, `Ficha Técnica`, `Guion de Llamada`), separa explícitamente `Nota general del cue` vs `Nota del seguidor`, elimina siglas crípticas (`PREV · MAN`, `L1/L2`, `VIS`) y doble idioma simultáneo, e incluye editor de frase en 2 líneas y CSV cronológico.
  - **Prevención de barras negras "ping-pong":** detectado en captura real (`final_step_23.png`), `paginateCallingScriptEvents` mantiene `AVISO`/`PREVENIDO` anticipados de una sección próxima dentro de la sección activa y marca `isCrossSectionLookahead` para mostrar `→ <Sección>` en negro dentro de `Tiempo y pie` (verificado en `final_step_31.png`).
  - **Estado de despliegue:** `npm run build` OK (`1668` módulos, `9.23s`, precache PWA de `15` entradas / `1252.79 KiB`); test Node del motor con `0` colisiones y `0` fugas de privacidad; auditoría en navegador EN/ES con `0` errores de consola/página, `0` clases grises en `[data-preview-kind="calling"]` y `rowspan="2"` = 12. **Pendiente fuera de alcance:** `ShowModeView.jsx` sigue `🔒 Congelado` (Fase B Parte 2) y quedaron registrados 3 leves desbordes en pills ES heredados de Fase A (`Encabezado`, `2 Hojas`, `Superior`).
- **Motivo / Impacto:** Entrega la hoja cronológica de cabina compartiendo la misma fuente de verdad determinista que usará `ShowModeView.jsx` en la Parte 2 de Fase B, sin comprometer módulos congelados ni el esquema de persistencia.
