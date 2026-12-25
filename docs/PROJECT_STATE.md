# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2026-12-25
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 15`)
- **Último build verificado:** `npm run build` OK (`0` errores, PWA precache de 15 entradas, `1183.81 KiB`, `✓ built in 6.38s`)

---

## Estado Módulo por Módulo

| Módulo | Ubicación | Estado | Notas clave |
| :--- | :--- | :--- | :--- |
| **Cue Sheet** | `src/components/cuesheet/` | 🔒 **Congelado** | Pozos oscuros, acciones completas en MAYÚSCULAS, `0s` fade → `Snap`, secciones sticky, duplicados jerárquicos (`1.1`, `1.1.1`), selección acumulativa. Sin modificaciones en v7. |
| **Timeline** | `src/components/timeline/` | 🔒 **Congelado** | `Q#` centrado, estela roja de salida, snap full-height, doble clic → inspector, edición batch multiselección, cabecera de `114px`. Sin modificaciones en v7. |
| **Cue Inspector & Show Mode** | `src/components/cuesheet/CueInspector.jsx`, `src/components/show/` | 🔒 **Congelado** | Operación en vivo + edición manual / batch. (Evolución futura a Live Calling vinculada al motor de Calling Script en Fase B, pendiente de descongelado explícito.) |
| **App Shell** | `src/components/layout/` | ✅ **Estable** | `TopBar` (`h-11`, Cast popover, versión/estado sin recuadro) + `StatusBar` inferior estilo QLab (`EDIT \| SHOW` + LED externo). |
| **Followspots & Crew** | `src/components/followspots/` | ✅ **Estable** | Ficha compacta, switches `FROST` (difuso) / `CTO`, Boomerang con `Open` movible y gel dual custom, duplicar/nuevo seguidor, Crew con foto 1:1 y privacidad segregada. |
| **Cast** | `src/components/cast/` | ✅ **Estable** | Elencos rotativos (giras/cruceros), fechas `DD MMM YYYY`, historial/archivo, creación bidireccional desde cues, categorías globales, sellado al exportar. |
| **Show Settings** | `src/components/settings/` | ✅ **Estable** | 4 tabs (`General`, `Team`, `Comms`, `Libraries`), doble logo (App Icon 1:1 + Production Logo apaisado), Comms sin `"Ch "` con `Units` y matriz sincronizada. |
| **Default Values (2 niveles)** | `src/components/views/UserDefaultsView.jsx`, `src/utils/defaultPresets.js` | ✅ **Estable** | Botones `Defaults` por bloque + presets personales capturables desde cualquier show. Actualizado en v7 sin `printTheme`, con `coverLayout` (`Visual | Resumen | Encabezado`), `dur` y nuevo orden de `sectionFlow`. |
| **Persistencia, Privacidad y PWA** | `src/utils/storage.js`, `src/utils/privacy.js`, `vite.config.js` | ✅ **Estable** | `localStorage` + `IndexedDB`, `alignSnapshotEntityIds` (`layoutRev: 15`), sanitización estricta de crew, `vite-plugin-pwa` offline. |
| **Print & Export** | `src/components/print/` | 🔧 **Implementado (v7 — pendiente validación interactiva del usuario en Vercel)** | Rediseño modular v7 implementado en 14 archivos (`PrintLeftRail`, `PrintModularWidget`, `PrintPageChrome`, `PrintCoverAndTechPages`, `PrintSheetPreview`, `PrintExportView`, `PrintOptionSchematics`, `printLayout.js`, `defaultPresets.js`, `UserDefaultsView.jsx`, `ModuleHeader.jsx`, `es.js`, `en.js`, `index.css`). 4 acordeones (`Papel`, `Portada`, `Ficha Técnica`, `Cue Sheet`), siempre a color, sin Matriz de Comms, `Calling Script` reservado (`Fase B`), edición modular acotada 12 cols con asas de borde/esquina y drag-and-drop, tabla `Equipos` con 13 columnas separadas redimensionables, `Boomerang` agrupado/individual, orígenes separados (`NOTAS DE ELENCO` vs `NOTAS DE SALA Y CABINA`), `FIN DEL GUION` único. Verificado con `npm run build` (`0`), Playwright (`0` errores consola/página, `0` fugas de privacidad con `Contactos Internos` ON, `0` desbordamientos) y auditoría visual de 6 capturas reales. **Pendiente:** prueba interactiva del usuario en Vercel y eventual renovación de `src/data/demoArtwork.js`. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente post-Print** | Funcionales; falta barrido final de pulido visual y verificación de instalación PWA en computadora real. |

---

## Próximos 3 Pasos Concretos

1. **Validación interactiva de `Print & Export` (v7) en Vercel:**
   - El usuario revisa `https://spotcue-nu.vercel.app/` en escritorio/impresión real (PDF/Chrome Print) con shows chicos y grandes; aplicar ajustes puntuales que surjan antes de marcar `Print & Export` como `✅ Estable`, y evaluar renovación de `src/data/demoArtwork.js`.
2. **Fase B — Motor de `Calling Script` (`Guion de Llamada`) + Hoja Impresa + Evolución de `Show Mode` (Live Calling):**
   - Construir motor puro compartido (`src/utils/callingScript.js`) con alertas configurables (*Warning / Standby / GO*), orden personalizable de fraseo y agrupación inteligente de seguidores (total o parcial con diferencial), habilitando el 3.er tab de Print (`Master | Individual | Calling Script`, hoy deshabilitado con badge `Fase B`) y la futura vista en vivo al descongelar `ShowModeView.jsx`.
3. **Barrido final de Etapa 1:**
   - Pulido visual de vistas secundarias (`Projects`, `Versions`, `Backups`, `Preferences`, `Account`) y prueba real de compilación/instalación PWA offline para cerrar v1.0.
