# SpotCue — Contrato Operativo de Agentes (`AGENTS.md`)

Este archivo es descubierto automáticamente por Antigravity al iniciar cualquier chat sobre el repositorio `luiscasellahorn-app/spotcue`.

## 1. Idioma y Estilo
- Respondé siempre al usuario en **español** (conciso, directo y honesto).
- Enlazá siempre archivos y símbolos tocados con links `file://`.

## 2. Lectura Obligatoria al Arrancar un Chat
1. **`docs/PROJECT_STATE.md`** — estado real módulo por módulo y próximos pasos exactos.
2. **`docs/design_rules.md`** — obligatorio antes de cualquier cambio de UI, layout o impresión.
3. **`docs/DECISIONS.md`** — bitácora del *por qué* de cada decisión (evita regresiones y sirve de base para manual/paper).
4. **`docs/IDEAS_BACKLOG.md`** — ideas a futuro y entregables satélite (Manual, Artículo Académico, Web, Etapa 2).
5. **`docs/spotcue_arquitectura_ui_ux.md`** — documento fundacional de visión y modelo de datos.

## 3. Módulos Congelados (`🔒`)
**NO modificar diseño ni layout** sin pedido explícito del usuario:
- `src/components/cuesheet/` (`Cue Sheet`)
- `src/components/timeline/` (`Timeline`)
- `src/components/cuesheet/CueInspector.jsx` (`CueInspector`)
- `src/components/show/ShowModeView.jsx` (`Show Mode`)

## 4. Flujo Obligatorio para Cambios Visuales / UI / Impresión
1. **Boceto / maqueta HTML primero** (con datos reales del show, antes de tocar React).
2. **Aprobación explícita del usuario.**
3. **Implementación modular** respetando `docs/design_rules.md`.
4. **Auditoría visual de Director de Arte** sobre capturas reales (checklist en `docs/design_rules.md`) + `npm run build` en `0` antes de pushear.

- El usuario revisa interactivamente en **Vercel**: `https://spotcue-nu.vercel.app/` (despliega automáticamente desde `origin/main`).

## 5. Invariantes Técnicos No Negociables
- **Persistencia (`src/utils/storage.js`):** ningún componente UI toca `localStorage` ni `IndexedDB` directamente. Usar `generateId()`. Toda migración debe alinear IDs de snapshots (`alignSnapshotEntityIds`) para no ensuciar proyectos sin editar. `SAFE_DATA_IMAGE_RE` solo acepta `data:image/(png|jpeg|jpg|webp);base64,...` (no SVG).
- **Privacidad (`src/utils/privacy.js`):** `birthday`, `teamSport`, `drink`, `vibesNotes` y `avatarImage` **jamás** se exponen en Impresión, PDF, CSV ni `.spotcue`. Los contactos internos van apagados por defecto al imprimir.
- **Etapa 1:** 100% local-first / offline PWA (`vite-plugin-pwa`), sin backend ni WebSockets todavía.

## 6. Mantenimiento Continuo de Memoria (Rigor Factual Estricto)
- Al cerrar cada hito o bloque relevante, al tomar una decisión estructural nueva o al surgir una idea fuera del alcance inmediato, activá el skill **`project-memory`** (`.agents/skills/project-memory/SKILL.md`) para mantener sincronizados `docs/PROJECT_STATE.md`, `docs/DECISIONS.md` y `docs/IDEAS_BACKLOG.md` antes de cerrar o pasar a un chat nuevo.
- **Veracidad estricta:** registrá únicamente hechos verificados en código, `npm run build`, capturas reales o commits concretos. Documentá abiertamente lo que quedó pendiente, incompleto o con defectos — **jamás** adornes, supongas ni inventes funcionalidades o métricas (estos documentos también alimentan el Manual de Usuario y el Artículo Académico).
- Nunca marques un módulo como `✅ Estable` o `🔒 Congelado` sin verificación real y aprobación explícita del usuario.
