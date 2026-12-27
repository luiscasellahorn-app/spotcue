# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2026-12-26
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 15`)
- **Último build verificado:** `npm run build` OK (`0` errores, `1668` módulos, PWA precache de 15 entradas, `1252.79 KiB`, `✓ built in 9.23s`) en `de0eaae`

---

## Estado Módulo por Módulo

| Módulo | Ubicación | Estado | Notas clave |
| :--- | :--- | :--- | :--- |
| **Cue Sheet** | `src/components/cuesheet/` | 🔒 **Congelado** | Pozos oscuros, acciones completas en MAYÚSCULAS, `0s` fade → `Snap`, secciones sticky, duplicados jerárquicos (`1.1`, `1.1.1`), selección acumulativa. Sin modificaciones en Fase A ni Fase B Parte 1. |
| **Timeline** | `src/components/timeline/` | 🔒 **Congelado** | `Q#` centrado, estela roja de salida, snap full-height, doble clic → inspector, edición batch multiselección, cabecera de `114px`. Sin modificaciones en Fase A ni Fase B Parte 1. |
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación en vivo + edición manual / batch. Sin modificaciones; evolución a Live Calling consumiendo `src/utils/callingScript.js` reservada para Fase B Parte 2 (previo descongelado explícito). |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | `TopBar` (`h-11`, Cast popover, versión/estado sin recuadro) + `StatusBar` inferior estilo QLab (`EDIT \| SHOW` + LED externo). |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Ficha compacta, switches `FROST` (difuso) / `CTO`, Boomerang con `Open` movible y gel dual custom, duplicar/nuevo seguidor, Crew con foto 1:1 y privacidad segregada. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Elencos rotativos (giras/cruceros), fechas `DD MMM YYYY`, historial/archivo, creación bidireccional desde cues, categorías globales, sellado al exportar. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs (`General`, `Team`, `Comms`, `Libraries`), doble logo (App Icon 1:1 + Production Logo apaisado), Comms sin `"Ch "` con `Units` y matriz sincronizada. |
| **Default Values (2 niveles)** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | ✅ **Estable** | Botones `Defaults` por bloque + presets personales capturables desde cualquier show. Actualizado en `de0eaae` para aceptar `docType: 'calling'` y `callingOptions` (`normalizeCallingOptions`). |
| **Persistencia, Privacidad y PWA** | `src/utils/storage.js`, `src/utils/privacy.js`, `vite.config.js` | ✅ **Estable** | `localStorage` + `IndexedDB`, `alignSnapshotEntityIds` (`layoutRev: 15`), sanitización estricta de crew, `vite-plugin-pwa` offline. Sin modificaciones en `storage.js` durante `de0eaae`. |
| **Print & Export** | `src/components/print/`, `src/utils/callingScript.js` | 🔧 **En curso — Fase B Parte 1 en revisión en Vercel** | **Fase A (`Master`, `Individual`, `Portada`, `Ficha Técnica`)** cerrada y estable en `baa12c8`. **Fase B Parte 1 (`Guion de Llamada` / `Calling Script`)** implementada en `de0eaae` (`src/utils/callingScript.js`, `PrintCallingRailControls.jsx`, `PrintCallingScriptPages.jsx`, `MicroGroupingIcon`, `highContrastBlack` en `PrintPageChrome.jsx`, CSV cronológico, i18n ES/EN). Verificado: `npm run build` OK (`0` errores), test Node del motor (`0` colisiones, `0` fugas de privacidad, compensación de lectura exacta), auditoría visual en navegador EN/ES (`0` errores consola/página, `0` clases grises en `[data-preview-kind="calling"]`, `rowspan="2"` = 12, `Fin del guion` = 1, sin barras negras ping-pong en anticipos cruzados). **Pendientes abiertos (honestos):** (1) aprobación interactiva del usuario en Vercel antes de pasar `Calling Script` a `✅ Estable`; (2) 3 pills segmentados previos de Fase A en ES con leve desborde dentro del rail de `300px` (`Portada -> FORMATO: "Encabezado"` +8.9px, `Ficha Técnica -> Páginas: "2 Hojas"` +7.7px, `Papel -> Anillado: "Superior"` +1.1px); (3) flechas `↑`/`↓` del editor de frase legibles pero algo tenues en estado deshabilitado; (4) `ShowModeView.jsx` Live Calling (Fase B Parte 2). |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente post-Print** | Funcionales; falta barrido final de pulido visual y verificación de instalación PWA en computadora real. |

---

## Próximos 3 Pasos Concretos

1. **Revisión de `Guion de Llamada` (`de0eaae`) en Vercel y ajuste fino de pills ES:**
   - Validar en `https://spotcue-nu.vercel.app/` la nueva pestaña `Guion de Llamada` / `Calling Script` (incluyendo impresión real a PDF) y corregir los 3 leves desbordes ES heredados de Fase A (`Encabezado`, `2 Hojas`, `Superior`) para cerrar Fase B Parte 1 como `✅ Estable`.
2. **Fase B Parte 2 — Evolución de `ShowModeView.jsx` (Live Calling):**
   - Con descongelado explícito y boceto HTML aprobado, conectar `ShowModeView.jsx` al mismo motor `src/utils/callingScript.js` (`fleetAfter`, `spokenText`, alertas y compensación de lectura).
3. **Vistas secundarias, activos demo y cierre Etapa 1 (v1.0):**
   - Pulido visual de `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView` y `AccountView`, renovación de logos demo (`src/data/demoArtwork.js`), y prueba real de instalación y actualización PWA offline en computadora/tablet.
