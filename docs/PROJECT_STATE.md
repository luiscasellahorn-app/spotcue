# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2026-12-22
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
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación en vivo + edición manual / batch. (Evolución futura a Live Calling vinculada al motor de Calling Script en Fase B, pendiente de descongelado explícito.) |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | `TopBar` (`h-11`, Cast popover, versión/estado sin recuadro) + `StatusBar` inferior estilo QLab (`EDIT \| SHOW` + LED externo). |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Ficha compacta, switches `FROST` (difuso) / `CTO`, Boomerang con `Open` movible y gel dual custom, duplicar/nuevo seguidor, Crew con foto 1:1 y privacidad segregada. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Elencos rotativos (giras/cruceros), fechas `DD MMM YYYY`, historial/archivo, creación bidireccional desde cues, categorías globales, sellado al exportar. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs (`General`, `Team`, `Comms`, `Libraries`), doble logo (App Icon 1:1 + Production Logo apaisado), Comms sin `"Ch "` con `Units` y matriz sincronizada. |
| **Default Values (2 niveles)** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | ✅ **Estable** | Botones `Defaults` por bloque + presets personales capturables desde cualquier show. |
| **Persistencia, Privacidad y PWA** | `src/utils/storage.js`, `src/utils/privacy.js`, `vite.config.js` | ✅ **Estable** | `localStorage` + `IndexedDB`, `alignSnapshotEntityIds` (`layoutRev: 15`), sanitización estricta de crew, `vite-plugin-pwa` offline. |
| **Print & Export Pro** | `src/components/print/` | 🔧 **En curso (Prioridad #1)** | Motor técnico completo (5 papeles, Auto-Fit/Split `1A`/`1B`, 3 modos paginación + tijeras `no-print`, CSV/JSON con auto-sellado). **Pendiente (Fase A):** rediseño visual y elástico (Carátula, Ficha Técnica, Cue Sheets y Panel Izquierdo) validado sobre **4 Casos Testigo** (`1`, `2`, `5` y `10` seguidores) dejando reservado el slot para `Calling Script` (Fase B) + renovar logos demo (`src/data/demoArtwork.js`), siempre con flujo *boceto HTML primero*. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente post-Print** | Funcionales; falta barrido final de pulido visual y verificación de instalación PWA en computadora real. |

---

## Próximos 3 Pasos Concretos

1. **Fase A — Rediseño elástico de `Print & Export Pro` sobre 4 Casos Testigo (`1`, `2`, `5` y `10` seguidores):**
   - Cerrar reglas de elasticidad por documento (Carátula/Cast, Ficha Técnica 1 vs 2 hojas + agrupación de Boomerangs, Cue Sheets y Panel Izquierdo con *smart defaults*, reservando el slot para `Calling Script`), validar en maqueta HTML interactiva con los 4 casos en vivo, aprobar e implementar en React + renovar `src/data/demoArtwork.js`.
2. **Fase B — Motor de `Calling Script` (`Guion de Llamada`) + Hoja Impresa + Evolución de `Show Mode` (Live Calling):**
   - Construir motor puro compartido (`src/utils/callingScript.js`) con alertas configurables (*Warning / Standby / GO*), orden personalizable de fraseo y agrupación inteligente de seguidores (total o parcial con diferencial), alimentando el 3.er tab de Print (`Master | Individual | Calling Script`) y la futura vista en vivo al descongelar `ShowModeView.jsx`.
3. **Barrido final de Etapa 1:**
   - Pulido visual de vistas secundarias (`Projects`, `Versions`, `Backups`, `Preferences`, `Account`) y prueba real de compilación/instalación PWA offline para cerrar v1.0.
