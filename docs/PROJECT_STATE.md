# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2027-01-02
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 16`)
- **Estado de build:** `npm run build` OK (`0` errores) tras Sprint 0.

---

## Estado Módulo por Módulo

| Módulo | Ubicación | Estado | Notas clave |
| :--- | :--- | :--- | :--- |
| **Cue Sheet** | `src/components/cuesheet/` | 🔒 **Congelado** | Sin cambios en Sprint 0; ajustes puntuales previstos en Sprint 3. |
| **Timeline** | `src/components/timeline/` | 🔒 **Congelado** | Sin cambios en Sprint 0; ajustes puntuales previstos en Sprint 3. |
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación local; evolución a Live Calling queda fuera de estos sprints salvo descongelado explícito. |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | `TopBar` (`h-11`) + `StatusBar` inferior estilo QLab; pendiente homogeneizar en Sprint 1. |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Funcional; rediseño según Contrato de Homogeneidad previsto en Sprint 4. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Funcional; `Combobox` inline y ajustes de bloqueo previstos en Sprint 5. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs actuales; ajustes de identidad, `Equipo` y `Libraries` previstos en Sprint 5. |
| **Default Values** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | ✅ **Estable** | Presets en 2 niveles; se unifica en vista única `Preferencias` en Sprint 2. |
| **Persistencia, Privacidad y Seguridad** | `src/utils/storage.js`, `src/utils/privacy.js`, `src/utils/ooxmlZip.js`, `vercel.json` | ✅ **Estable** | Sprint 0: CSP/cabeceras en `vercel.json`, anti-Zip Bomb en `ooxmlZip.js`, sanitización estricta de imágenes/snapshots en `privacy.js` y limpieza de `appPreferences` demo (`layoutRev: 16`). |
| **Print & Export (`Imprimir`)** | `src/components/print/`, `src/utils/callingScript.js` | 🔧 **En curso** | Fase A (`baa12c8`), Fase B Parte 1 (`de0eaae`) y fixes PDF (`4aff213`). Pendiente ajustes finales en Sprint 6 y validación interactiva en Vercel. |
| **Import (`Importar`)** | `src/components/import/`, `src/utils/import*.js`, `src/utils/ooxmlZip.js` | 🔧 **En curso** | Implementado en `64e3e71` / `61492aa` y endurecido contra Zip Bombs en Sprint 0. Pendiente ajustes puntuales en Sprint 6 y validación en Vercel. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente** | Integración de `Respaldos` en `Proyectos`, vista única `Preferencias` y `Versions` lineal previstos en Sprint 2. |

---

## Hoja de Ruta — Cierre Etapa 1 (7 Bloques)

- **`Sprint 0` (✅ Completado):** Memoria documental sin contradicciones, Contrato Maestro de Homogeneidad UI/UX, cabeceras CSP (`vercel.json`), protección anti-Zip Bomb (`ooxmlZip.js`), sanitización de snapshots en `privacy.js` y limpieza de `appPreferences` demo (`layoutRev: 16`).
- **`Sprint 1` (Pendiente):** App Shell (`TopBar` + `Sidebar`), atajos `⌘P`/`⌘,`, persistencia de vista activa al recargar y primitivas UI (`ModuleHeader`, `SelectPopover`, footers de guardado).
- **`Sprint 2` (Pendiente):** `Proyectos` (con `Respaldos` integrados), vista única de `Preferencias` (Perfil + Interfaz + Plantilla Obras Nuevas), `Versions` lineal y modo `Imprimir borrador (sin consolidar)`.
- **`Sprint 3` (Pendiente):** `Cue Sheet` (columnas elásticas 1–4+ spots, contraste de pozos, tracking sin `↳`, `Frame 1` → `F1`, detector de colisiones en vivo) + `Timeline` (inicio en Cue 1, regla `MM:SS`, fix de secciones vacías en `Fit`).
- **`Sprint 4` (Pendiente):** `Followspots` (nueva Ficha Técnica con Consumo/Circuito/Zoom/Foco, cascada y recuperación en `Beam Sizes`) + `Crew` (etiquetas, notas profesionales, asignación a obra activa, contacto personal vs. laboral, archivar vs. borrado total).
- **`Sprint 5` (Pendiente):** `Cast` (`Combobox` inline, layout sin brecha central, bloqueo claro, `Imprimir con este elenco →` recordando `lastPrintOptions`) + `Show Settings` (`Logo → Ícono → Badge` con compresor y color sugerido, `Equipo` precargado con `Assistant LD`, reubicación de `Libraries`).
- **`Sprint 6` (Pendiente):** `Importar` (cierres automáticos `-5s` en misma sección, slots `F1..Fn` en prompt IA, limpieza de `"OFF"` en salidas) + ajustes puntuales de `Imprimir` (jerarquía de `Acción`, secciones `NO SPOT`, pie fijo en PDF y filtro de `STANDBY` inválidos en `Calling Script`).
