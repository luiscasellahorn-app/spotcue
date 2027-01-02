# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2027-01-02
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 16`)
- **Estado de build:** `npm run build` OK (`0` errores) tras Sprint 2.

---

## Estado Módulo por Módulo

| Módulo | Ubicación | Estado | Notas clave |
| :--- | :--- | :--- | :--- |
| **Cue Sheet** | `src/components/cuesheet/` | 🔒 **Congelado** | Sin cambios en Sprint 0–2; ajustes puntuales previstos en Sprint 3. |
| **Timeline** | `src/components/timeline/` | 🔒 **Congelado** | Sin cambios en Sprint 0–2; ajustes puntuales previstos en Sprint 3. |
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación local; evolución a Live Calling queda fuera de estos sprints salvo descongelado explícito. |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | Sprint 1–2: `TopBar` unificado (cápsula `Consolidada` sin punto interno), `Sidebar` solo con `Preferencias` bajo `APP`, `StatusBar` localizado, persistencia de vista con normalización de rutas legadas (`spotcue_ui_nav_v1`), `⌘P`/`⌘,` y PWA `window-controls-overlay`. |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Funcional; rediseño según Contrato de Homogeneidad previsto en Sprint 4. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Funcional; `Combobox` inline y ajustes de bloqueo previstos en Sprint 5. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs actuales; ajustes de identidad, `Equipo` y `Libraries` previstos en Sprint 5. |
| **Default Values** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | 🔧 **En curso** | Sprint 2: embebido dentro de `Preferencias` (`max-w-3xl`, stepper `1–12`, diccionarios *button-first* sin scroll interno, `Master | Individual | Guion de Llamada`). Verificado en Chromium; pendiente revisión en Vercel. |
| **Persistencia, Privacidad y Seguridad** | `src/utils/storage.js`, `src/utils/privacy.js`, `src/utils/ooxmlZip.js`, `vercel.json` | ✅ **Estable** | Sprint 0–2: CSP en `vercel.json`, anti-Zip Bomb, sanitización estricta de imágenes/snapshots, normalización de rutas legadas (`account`/`userDefaults`/`backups`) y limpieza demo (`layoutRev: 16`). |
| **Print & Export (`Imprimir`)** | `src/components/print/`, `src/utils/callingScript.js` | 🔧 **En curso** | Fase A (`baa12c8`), Fase B Parte 1 (`de0eaae`), fixes PDF (`4aff213`) y modo `Imprimir/Exportar borrador (sin consolidar)` en Sprint 2. Pendiente ajustes finales en Sprint 6 y validación en Vercel. |
| **Import (`Importar`)** | `src/components/import/`, `src/utils/import*.js`, `src/utils/ooxmlZip.js` | 🔧 **En curso** | Implementado en `64e3e71` / `61492aa` y endurecido contra Zip Bombs en Sprint 0. En Sprint 2 `onGoToBackups` abre `Proyectos` con panel `Respaldos`. Pendiente ajustes en Sprint 6 y validación en Vercel. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `PreferencesView`, `ExportSealModal`, `NewProjectModal` | 🔧 **En curso** | Sprint 2 implementado y verificado en build + Playwright ES/EN (`0` errores): `Proyectos` + `Respaldos` integrados, lote/DnD, `Preferencias` unificada (`max-w-3xl`), `Versiones` lineal, modo borrador y `NewProjectModal` (`1–12`, `Ícono` + `Logo de la Producción`). Pendiente revisión en Vercel. |

---

## Hoja de Ruta — Cierre Etapa 1 (7 Bloques)

- **`Sprint 0` (✅ Completado):** Memoria documental sin contradicciones, Contrato Maestro de Homogeneidad UI/UX, cabeceras CSP (`vercel.json`), protección anti-Zip Bomb (`ooxmlZip.js`), sanitización de snapshots en `privacy.js` y limpieza de `appPreferences` demo (`layoutRev: 16`).
- **`Sprint 1` (✅ Completado):** App Shell homogeneizado (`TopBar` con `SpotCueLogo`, insignia `Cast` navegable sin popover, cápsula `Consolidada` solo si `isSealed`, `Imprimir`/`Print` único a la derecha; `Sidebar` sin `PROYECTO ACTIVO` ni candado en `Versiones`; `StatusBar` localizado), persistencia de vista al recargar (`spotcue_ui_nav_v1`), título dinámico, `⌘P`/`⌘,`, PWA `window-controls-overlay` y primitivas UI limpias.
- **`Sprint 2` (✅ Completado — pendiente revisión en Vercel):** `TopBar` sin punto interno en `Consolidada`, `Sidebar` solo con `Preferencias` bajo `APP`, rutas legadas normalizadas en `storage.js`, `Proyectos` modernizado (`Respaldos` integrados sin `Restaurar Datos Demo`, `ProjectAvatar` corregido, selección múltiple, DnD a carpetas, `Historial (N)` desplegable e ícono `Download`), `Preferencias` unificada escalonada (`max-w-3xl`, Perfil + Interfaz instantánea con `warnTrackingCollisions` + Plantilla `1–12` *button-first* y `Master | Individual | Guion de Llamada`), `Versiones` lineal, `ExportSealModal` con modo borrador sin consolidar y `NewProjectModal` (`Venue`, `1–12` seguidores, `Ícono` 128px + `Logo de la Producción` 512px). Verificado con `npm run build` y Chromium headless (`0` errores).
- **`Sprint 3` (Pendiente):** `Cue Sheet` (columnas elásticas 1–4+ spots, contraste de pozos, tracking sin `↳`, `Frame 1` → `F1`, detector de colisiones en vivo) + `Timeline` (inicio en Cue 1, regla `MM:SS`, fix de secciones vacías en `Fit`).
- **`Sprint 4` (Pendiente):** `Followspots` (nueva Ficha Técnica con Consumo/Circuito/Zoom/Foco, cascada y recuperación en `Beam Sizes`) + `Crew` (etiquetas, notas profesionales, asignación a obra activa, contacto personal vs. laboral, archivar vs. borrado total).
- **`Sprint 5` (Pendiente):** `Cast` (`Combobox` inline, layout sin brecha central, bloqueo claro, `Imprimir con este elenco →` recordando `lastPrintOptions`) + `Show Settings` (`Logo → Ícono → Badge` con compresor y color sugerido, `Equipo` precargado con `Assistant LD`, reubicación de `Libraries`).
- **`Sprint 6` (Pendiente):** `Importar` (cierres automáticos `-5s` en misma sección, slots `F1..Fn` en prompt IA, limpieza de `"OFF"` en salidas) + ajustes puntuales de `Imprimir` (jerarquía de `Acción`, secciones `NO SPOT`, pie fijo en PDF y filtro de `STANDBY` inválidos en `Calling Script`).
