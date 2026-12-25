# SpotCue — Estado Vivo del Proyecto (`PROJECT_STATE.md`)

- **Última actualización:** 2026-12-25
- **Repositorio:** `luiscasellahorn-app/spotcue` (rama `main`)
- **Preview en producción (Vercel):** `https://spotcue-nu.vercel.app/`
- **Etapa actual:** Etapa 1 — 100% local-first / offline PWA (`schemaVersion: 1`, `layoutRev: 15`)
- **Último build verificado:** `npm run build` OK (`0` errores, PWA precache de 15 entradas, `1184.41 KiB`, `✓ built in 6.29s`) en `baa12c8`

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
| **Print & Export** | `src/components/print/` | ✅ **Estable (Fase A cerrada)** | Rediseño modular v7 completado y cerrado en `087feef`..`baa12c8`, desplegado y verificado en Vercel (`c35c27a`). 4 acordeones (`Papel`, `Portada`, `Ficha Técnica`, `Cue Sheet`) con selectores apilados `size="stacked"` y gráficos ampliados en `Distribución de seguidores` / `Paginación de secciones`, `Formato de Color` unificado en `SegmentedControl`, siempre a color, sin Matriz de Comms (`ADR-13`), edición modular acotada 12 cols con asas de borde/esquina y drag-and-drop, tabla `Equipos` de 13 columnas separadas redimensionables, `Boomerang` agrupado/individual, orígenes separados (`NOTAS DE ELENCO` vs `NOTAS DE SALA Y CABINA`), encabezados de sección negros (`bg-zinc-900 text-white`) con tipografía y altura ampliadas (`secHeaderCost: 0.95 * rowScale`), `FIN DEL GUION` único. Verificado con `npm run build` (`0`), Playwright EN/ES (`0` errores consola/página, `0` fugas de privacidad con `Contactos Internos` ON, `0` desbordamientos) y capturas reales. **Pendiente fuera de Fase A:** `Calling Script` (Fase B) y renovación opcional de `src/data/demoArtwork.js`. |
| **Vistas Secundarias** | `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView`, `AccountView` | 📋 **Pendiente post-Print** | Funcionales; falta barrido final de pulido visual y verificación de instalación PWA en computadora real. |

---

## Próximos 3 Pasos Concretos

1. **Fase B — Motor de `Calling Script` (`Guion de Llamada`) + Hoja Impresa + Evolución de `Show Mode` (Live Calling):**
   - Construir motor puro compartido (`src/utils/callingScript.js`) con alertas configurables (*Warning / Standby / GO*), orden personalizable de fraseo y agrupación inteligente de seguidores (total o parcial con diferencial), habilitando el 3.er tab de Print (`Master | Individual | Calling Script`, hoy deshabilitado con badge `Fase B`) y la futura vista en vivo al descongelar `ShowModeView.jsx` (siempre *boceto HTML primero*).
2. **Vistas secundarias y activos demo:**
   - Pulido visual de `ProjectsLibraryView`, `VersionsView`, `BackupsView`, `PreferencesView` y `AccountView`, más renovación de logos demo en `src/data/demoArtwork.js`.
3. **Cierre de Etapa 1 (v1.0):**
   - Prueba real de instalación y actualización PWA offline en computadora/tablet (verificando Service Worker sin red) antes de abrir entregables satélite (Manual, Paper, Web).
