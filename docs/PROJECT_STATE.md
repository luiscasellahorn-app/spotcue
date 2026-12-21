# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2026-12-21
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 15`)
- **Último build verificado:** `npm run build` OK (`0` errores, PWA precache de 15 entradas) en `9efa2d3` + `21a1624` (`docs/design_rules.md`)

---

## Estado Módulo por Módulo

| Módulo | Ubicación | Estado | Notas clave |
| :--- | :--- | :--- | :--- |
| **Cue Sheet** | `src/components/cuesheet/` | 🔒 **Congelado** | Pozos oscuros, acciones completas en MAYÚSCULAS, `0s` fade → `Snap`, secciones sticky, duplicados jerárquicos (`1.1`, `1.1.1`), selección acumulativa. |
| **Timeline** | `src/components/timeline/` | 🔒 **Congelado** | `Q#` centrado, estela roja de salida, snap full-height, doble clic → inspector, edición batch multiselección, cabecera de `114px`. |
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación en vivo + edición manual / batch. |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | `TopBar` (`h-11`, Cast popover, versión/estado sin recuadro) + `StatusBar` inferior estilo QLab (`EDIT \| SHOW` + LED externo). |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Ficha compacta, switches `FROST` (difuso) / `CTO`, Boomerang con `Open` movible y gel dual custom, duplicar/nuevo seguidor, Crew con foto 1:1 y privacidad segregada. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Elencos rotativos (giras/cruceros), fechas `DD MMM YYYY`, historial/archivo, creación bidireccional desde cues, categorías globales, sellado al exportar. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs (`General`, `Team`, `Comms`, `Libraries`), doble logo (App Icon 1:1 + Production Logo apaisado), Comms sin `"Ch "` con `Units` y matriz sincronizada. |
| **Default Values (2 niveles)** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | ✅ **Estable** | Botones `Defaults` por bloque + presets personales capturables desde cualquier show. |
| **Persistencia, Privacidad y PWA** | `src/utils/storage.js`, `src/utils/privacy.js`, `vite.config.js` | ✅ **Estable** | `localStorage` + `IndexedDB`, `alignSnapshotEntityIds` (`layoutRev: 15`), sanitización estricta de crew, `vite-plugin-pwa` offline. |
| **Print & Export Pro** | `src/components/print/` | 🔧 **En curso (Prioridad #1)** | Motor técnico completo (5 papeles, Auto-Fit/Split `1A`/`1B`, 3 modos paginación + tijeras `no-print`, CSV/JSON con auto-sellado). **Pendiente:** rediseño visual editorial de Carátula, Ficha Técnica, Panel Izquierdo y logos demo (`src/data/demoArtwork.js`) usando flujo *boceto primero*. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente post-Print** | Funcionales; falta barrido final de pulido visual y verificación de instalación PWA en computadora real. |

---

## Próximos 3 Pasos Concretos

1. **Rediseño visual de `Print & Export Pro` (boceto HTML primero, SIN tocar React hasta aprobación):**
   - Presentar 2 propuestas editoriales reales para **Carátula** (sin duplicar título debajo de un logo que ya lo contiene, sin cajas SaaS ni tarjetas con espacio muerto) y **Ficha Técnica** (columnas proporcionadas al dato real, cero relleno `"Followspot"`, cero truncamiento DMX).
   - Revisar jerarquía y compactación del **Panel Izquierdo** de Print.
2. **Implementar la propuesta aprobada de Print + pulir activos demo (`src/data/demoArtwork.js`):**
   - Auditar cada captura con la checklist de Director de Arte de `docs/design_rules.md` antes de pushear a `main` para revisión en Vercel.
3. **Barrido final de Etapa 1:**
   - Pulido rápido de vistas secundarias y prueba de compilación/instalación PWA offline para cerrar versión instalable v1.0.
