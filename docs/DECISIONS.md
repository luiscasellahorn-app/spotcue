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
