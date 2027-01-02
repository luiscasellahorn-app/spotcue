# SpotCue — Documento Ancla de Arquitectura, UI/UX y Especificación Técnica

> **⚠️ DOCUMENTO HISTÓRICO DE VISIÓN FUNDACIONAL:** Este archivo se conserva exclusivamente como referencia conceptual y fuente de contexto para futuros entregables académicos o el manual. **Ningún wireframe, barra, pestaña o detalle de UI de este documento debe usarse como especificación vigente.** Ante cualquier contradicción, prevalecen siempre [`docs/design_rules.md`](./design_rules.md) y [`docs/PROJECT_STATE.md`](./PROJECT_STATE.md).

> **Propósito original:** Visión estratégica, funcional y técnica inicial de **SpotCue**, una aplicación profesional *offline-first* para diseñar, editar, versionar, imprimir y operar guiones de seguidores (*followspot cue sheets*) en espectáculos en vivo.

---

## 0. Visión del Producto, Usuarios, Etapas e Infraestructura

### 0.1 Qué es SpotCue y qué problema resuelve

**SpotCue** reemplaza las planillas de Excel/Google Sheets frágiles, los PDFs desactualizados y las anotaciones sueltas en papel que suelen usarse en teatro, musicales, ópera, conciertos, giras y cruceros para coordinar seguidores (*followspots*).

Resuelve cuatro dolores reales de producción y cabina:

1. **Cambios de elenco y rotación de operadores sin rehacer guiones a mano:** Cambiar el elenco activo (`Cast A / B / C`) o el operador asignado a un puesto actualiza instantáneamente toda la app y las hojas de impresión.
2. **Trazabilidad 1 a 1 entre pantalla y papel:** El versionado con **auto-sellado al imprimir o exportar** asegura que el guion en mano de cada operador coincida con una revisión exacta e inmutable.
3. **Visibilidad temporal y motor de *tracking*:** Permite ver en tabla o en línea de tiempo qué seguidor está encendido, a quién sigue, con qué filtro LEE/Rosco y dónde existen huecos, solapamientos o prevenciones (`Standby`).
4. **Legibilidad en cabina a oscuras y equipos internacionales:** Estética de alto contraste sin encandilamiento y operación bilingüe nativa (**Inglés principal + Español en vivo**, con idioma independiente para exportación).

### 0.2 Potenciales Usuarios y Escenarios de Uso

| Perfil de usuario | Rol principal en SpotCue | Necesidades clave |
| :--- | :--- | :--- |
| **Diseñador de Iluminación / Asociado / Programador (LD / ALD)** | Crea y edita el `Cue Sheet`, define filtros LEE/Rosco y tamaños de haz, revisa el balance global en el `Timeline`, gestiona elencos y emite versiones selladas. | Velocidad de carga por teclado, catálogo offline de filtros, *tracking* automático, `Undo/Redo` fiable y cero fricción al reordenar cues o seguidores. |
| **Spot Caller / Stage Manager** | Opera el guion en ensayos y funciones (modo `SHOW`), canta preventivos y pies visuales, actualiza el operador del día antes de imprimir y mantiene la buena dinámica con la crew. | Modo `SHOW` blindado contra ediciones accidentales, visibilidad clara de pies visuales (`👁`) y notas privadas de `Operators / Crew` que nunca salen impresas. |
| **Operador de Seguidor (Followspot Operator)** | Recibe hojas individuales limpias (Etapa 1) y, en Etapa 2, su pantalla individual en teléfono/tablet sincronizada en vivo solo con sus propios cues. | Información técnica exacta del puesto (modelo de equipo, lentes, boomerang `F# ■ Código`, intensidad, tamaño, ubicación) sin ruido ajeno ni notas privadas del caller. |
| **Producciones / Venues objetivo** | Teatro de repertorio (múltiples elencos), musicales y giras (alta rotación de operadores locales y venues), ópera/conciertos con Timecode SMPTE y cruceros/residencias bilingües. | Funcionamiento 100% offline en cabinas sin señal, portabilidad de proyectos (`.spotcue` / respaldos JSON) e impresión clara A4/Letter. |

### 0.3 Hoja de Ruta por Etapas (Roadmap Completo)

* **Etapa 1 — Núcleo Local-First, Edición Profesional e Impresión *(ALCANCE A IMPLEMENTAR AHORA)*:**
  * App web **100% local-first / offline** (`React + Vite + Tailwind + localStorage` + respaldos `.json`).
  * Arquitectura bilingüe (`EN` principal + `ES` en vivo) e idioma independiente de exportación.
  * Biblioteca de proyectos por carpetas, versionado completo, vista previa histórica, restauración, `Undo/Redo` (30 pasos), estado real `Saved`/`Edited` y auto-sellado al exportar.
  * **Módulo 1:** `Cue Sheet` (grilla de 3 líneas + *tracking* + comboboxes + steppers/*scrub* + drag & drop), vista `Timeline` (bloques de sección + clips en 4 bandas sin superposición), `Inspector` lateral (`⌘I`) y modo `SHOW` local de solo lectura.
  * **Módulo 2:** `Followspots` (`Spots & Boomerang` con catálogo offline completo LEE/Rosco + `Fixture Model` + `Lens Setup` + `Beam Sizes`), `Operators / Crew` (directorio compartido global + toque humano estrictamente privado con alertas `🎂`) y `Cast` (elencos dinámicos `N`, `Target Display Mode` y renombrado en cascada).
  * **Vistas complementarias:** `Print / Export` funcional (hojas imprimibles A4/Letter, cambio rápido de operadores, `CSV`, `.spotcue`), `Show Settings`, `Preferences`, `Backups (JSON)` y `Account` (perfil local liviano).
* **Etapa 2 — Operación en Vivo (Live Sync / QR) & Nube Opcional *(NO implementar todavía, solo dejar preparada la arquitectura)*:**
  * Sesión en vivo por QR / PIN con sincronización en tiempo real (WebSockets / WebRTC / red local) hacia teléfonos/tablets de los operadores, mostrando únicamente los cues de su seguidor, cuenta regresiva, estados `STANDBY` / `GO` / `ESPERAR VISUAL` y sin exponer notas privadas del caller ni datos personales.
  * Reloj SMPTE Timecode (interno o externo) con ventana configurable de preventivo.
  * Cuentas reales, sincronización opcional en la nube y colaboración multi-dispositivo manteniendo soporte PWA offline.
* **Etapa 3 — Ecosistema Pro e Integraciones de Cabina *(Visión a futuro)*:**
  * Importación/exportación directa con consolas de iluminación (ETC Eos, grandMA3 vía CSV/OSC/MIDI/LTC).
  * Empaquetado de escritorio nativo (Tauri / Electron) o PWA instalable sin conexión, plantillas de impresión corporativas y analíticas de carga por seguidor.

### 0.4 Consideraciones de Infraestructura y Decisiones de Arquitectura

Aunque la **Etapa 1** corre 100% del lado del cliente con **costo de infraestructura cero** (ejecución local o hosting estático en Vercel / Netlify / Cloudflare Pages, sin backend, sin base de datos remota y sin login), el código debe respetar 5 principios estructurales para escalar limpio a las Etapas 2 y 3 sin reescrituras:

1. **Offline-first obligatorio en cabinas:** Los puentes y cabinas de seguidores suelen tener conectividad nula o inestable. Cero dependencias de APIs remotas en runtime; los catálogos `LEE` y `Rosco` viven empaquetados localmente como archivos JSON offline.
2. **Persistencia desacoplada (`Repository Pattern`):** Ningún componente React lee o escribe `localStorage` directamente. Todo acceso pasa por `src/utils/storage.js` (`loadWorkspace`, `saveWorkspace`, `exportBackup`, `importBackup`), permitiendo enchufar IndexedDB o sincronización Cloud en Etapa 2 sin tocar la UI.
3. **IDs estables (`crypto.randomUUID()`) y `schemaVersion`:** Todas las entidades usan identificadores únicos estables y el workspace guarda `schemaVersion: 1` para soportar futuras migraciones y sincronización multi-dispositivo sin colisiones.
4. **Frontera explícita de privacidad (`src/utils/privacy.js`):** Los campos personales de `Operator` (`birthday`, `teamSport`, `drink`, `vibesNotes`) y futuras notas privadas del caller pasan por un sanitizador centralizado que garantiza que nunca se filtren a `Print`, `PDF`, `CSV`, `.spotcue` ni a futuros streams de Etapa 2.
5. **Regla UX de escritorio profesional:** Prohibido usar `window.alert()`, `window.confirm()` o `window.prompt()` nativos del navegador; toda confirmación usa controles inline o modales propios del Design System.

### 0.5 Stack Técnico (Etapa 1)

* **Framework:** React 18+ + Vite + Tailwind CSS v3/v4.
* **Íconos:** `lucide-react` + SVG custom para el logo de SpotCue y los 9 comandos de seguidor.
* **Persistencia:** `localStorage` bajo clave versionada (`spotcue_workspace_v1`) a través de `src/utils/storage.js` + exportación/importación JSON.

---

## 1. Design System, Tokens Visuales y Tipografía

### 1.1 Superficies y Contraste (Cabina Oscura)

Diseñado para lectura limpia en ensayos y cabinas a oscuras sin encandilar:

| Token | Valor Tailwind / Hex | Uso |
| :--- | :--- | :--- |
| Fondo principal | `bg-zinc-950` (`#09090B`) | Lienzo base de la app y grilla |
| Superficie elevada | `bg-zinc-900` (`#18181B`) | Sidebar, paneles, tarjetas, Inspector |
| Encabezado de sección | `bg-zinc-800/85` + borde izq. `#0A84FF` | Barras separadoras de bloques/actos |
| Bordes estructurales | `border-zinc-800` / `border-zinc-700` | Divisores de columnas y controles |
| Acción primaria | `#0A84FF` (hover `#409CFF`) | Botón `Save` activo, foco de inputs, selecciones |
| Texto primario / secundario | `text-zinc-100` / `text-zinc-400` / `text-zinc-500` | Jerarquía clara de etiquetas y datos |

### 1.2 Colores Semánticos del Sistema

* **Timecode (`TC`):** Verde consola gMA `#4ADE80` (vs. blanco `#F4F4F5` para tiempo Relativo `REL`).
* **Estados de documento:** `Saved` = Esmeralda (`#10B981`) · `Edited` = Ámbar (`#FBBF24`) · Modo `SHOW` = Rojo (`#F43F5E`).
* **Banderas de Cue (`Flag`):** `none` (sin marca) · `attention` (Ámbar `#F59E0B`) · `critical` (Rojo `#F43F5E`).
* **Escala térmica de Intensidad (`INT`):**
  * `0%` / `OFF` → Gris apagado (`text-zinc-500`)
  * `1%–39%` → Rojo suave (`text-rose-400`)
  * `40%–74%` → Amarillo / Ámbar (`text-amber-300`)
  * `75%–100%` / `FULL` → Verde esmeralda (`text-emerald-400`)
* **Formato de Intensidad configurable por obra (`intensityFormat`):**
  * `off_full` *(defecto)*: `0` → `OFF`, `100` → `FULL`, `1–99` → `N%`.
  * `percent`: `0` → `0%`, `100` → `100%`, `1–99` → `N%`.

### 1.3 Paleta Exclusiva de Identidad por Seguidor

No compite con rojo/ámbar/verde semánticos:

* **`FS 1`:** Violeta `#A855F7`
* **`FS 2`:** Fucsia `#EC4899`
* **`FS 3`:** Índigo `#818CF8`
* **`FS 4`:** Turquesa `#14B8A6`
* **Seguidores adicionales (`FS 5+`):** Cian `#06B6D4`, Lavanda `#C084FC`, Azul `#3B82F6`, Rosa `#F472B6` + selector de color libre en `Followspots`.

### 1.4 Tipografía y Reglas de Alineación

* **UI / Nombres / Triggers:** Sans-serif (`Inter` / sistema), `11px–13px`.
* **Datos técnicos (`Q#`, `TC`, `LX Q#`, `INT`, `T(s)`, `F#`, códigos `L201`/`R302`):** Monoespaciada con dígitos tabulares (`font-mono tabular-nums`).
* **Regla de alineación normalizada:** Todas las micro-etiquetas de cabecera y cajas editables de cada seguidor (`Command`, `Target`, `POS`, `INT`, `T(s)`, `SIZE`, `FRAME / COLOR`) alinean **uniformemente a la izquierda** (`text-left`), salvo `Q#` (`24px`, centrado) y el valor de `Time (TC / REL)` (centrado dentro de su caja).

---

## 2. Arquitectura Bilingüe (`EN` principal + `ES` en vivo)

* **Idioma por defecto:** Inglés (**`EN`**).
* **Idioma secundario nativo:** Español (**`ES`**).
* **Cambio instantáneo:** Conmutador `EN / ES` fijo al pie del menú lateral y en `Preferences`. Cambiar el idioma **nunca** marca el proyecto como `Edited` ni entra en el stack de `Undo`.
* **Idioma de exportación independiente:** En `Print / Export` se elige `EN` o `ES` para el documento de salida sin alterar el idioma de la UI.

### Vocabulario Oficial de los 9 Comandos y Reglas de Motor

| ID | `EN` (Principal) | `ES` | Color semántico | Ícono SVG | Regla automática al seleccionar | Efecto en Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fade_in` | **Fade In** | **Fade In** | Verde (`emerald`) | Rampa ascendente | Si `INT` vacío → `FULL`/`100%`; si `T(s)` vacío → `2s` | Enciende con rampa `T(s)` |
| `snap_in` | **Snap In** | **Snap In** | Verde (`emerald`) | Escalón vertical ↑ | Fuerza `T(s) = 0s`; si `INT` vacío → `FULL`/`100%` | Enciende corte seco (`0s`) |
| `iris_in` | **Iris In** | **Iris In** | Verde agua (`teal`) | Apertura de círculo | Si `INT` vacío → `FULL`/`100%`; si `T(s)` vacío → `2s` | Enciende abriendo iris |
| `fade_out` | **Fade Out** | **Fade Out** | Rojo (`rose`) | Rampa descendente | Fuerza `INT = OFF`/`0%`; si `T(s)` vacío → `2s` | Apaga con rampa `T(s)` |
| `snap_out` | **Snap Out** | **Snap Out** | Rojo (`rose`) | Escalón vertical ↓ | Fuerza `INT = OFF`/`0%` y `T(s) = 0s` | Apaga corte seco (`0s`) |
| `iris_out` | **Iris Out** | **Iris Out** | Rojo (`rose`) | Cierre de círculo | Fuerza `INT = OFF`/`0%`; si `T(s)` vacío → `2s` | Apaga cerrando iris |
| `slide` | **Slide** | **Cambia** | Azul (`sky`) | Flecha horizontal `→` | Mantiene encendido; actualiza `Target`/`POS` | Continúa encendido cambiando objetivo |
| `standby` | **Standby** | **Prevenido** | Ámbar (`amber`) | Reloj / alerta previa | No requiere `INT` ni `T(s)` | **No enciende** el seguidor en tracking |
| `adjust` | **Adjust** | **Ajuste** | Cian (`cyan`) | Sliders / ajuste | Hereda `Target`/`POS`/`COLOR` si quedan vacíos | Modifica nivel/tamaño/color en vivo |

* **Tamaños de Haz (`Beam Sizes / Iris`):**
  * Valores base almacenados en inglés (traducidos al vuelo si la UI está en `ES`; los valores custom agregados por el usuario se muestran tal como los escribió):
  * `Pinspot` ↔ `Pinspot` · `Head` ↔ `Cabeza` · `Head & Shoulders` ↔ `Hombros` · `Bust` ↔ `Busto` · `Waist` ↔ `Medio` · `Three-Quarter` ↔ `Tres cuartos` · `Full Body` ↔ `Cuerpo entero` · `Full Stage` ↔ `Escenario`.

---

## 3. Modelo de Datos y Reglas de Persistencia (Esquema JSON)

El estado raíz separa la **configuración global de la app y el directorio compartido de operadores** de los **proyectos individuales**:

```ts
interface SpotCueWorkspace {
  schemaVersion: 1;
  appPreferences: {
    lang: 'en' | 'es';                 // Defecto: 'en'
    designerName: string;              // Firma local para impresiones
    defaultVenue: string;
    sidebarCollapsed: boolean;
  };
  operators: Operator[];               // COMPARTIDO entre todos los proyectos
  projects: Project[];
  activeProjectId: string | null;
}

interface Operator {
  id: string;                          // UUID estable
  name: string;                        // Se imprime en hojas
  callsign: string;                    // Apodo / intercom (opcional, se imprime)
  preferredBooth: string;
  role: 'Principal' | 'Swing' | 'Freelance';
  // --- Bloque privado: NUNCA se imprime ni exporta ---
  birthday: string;                    // 'YYYY-MM-DD' o ''
  teamSport: string;
  drink: string;
  vibesNotes: string;
}

interface Project {
  id: string;                          // UUID estable
  folder: string;                      // ej. 'Season 2026', 'Repertory'
  title: string;                       // Único (case-insensitive)
  venue: string;
  logoText: string;                    // 2 letras (ej. 'OG')
  logoColor: string;                   // Hex
  activeCast: string;                  // Nombre de uno de castGroups
  castGroups: string[];                // ej. ['Cast A', 'Cast B']
  targetDisplayMode: 'character' | 'actor' | 'both';
  defaultTimeMode: 'tc' | 'rel';
  intensityFormat: 'off_full' | 'percent';
  beamSizes: string[];
  globalWidth: number;                 // Ancho col. global en px (min 190, max 420, default 245)
  globalCols: ColumnConfig[];          // Visibilidad de timecode, lxQ, trigger, notes
  spotCols: SpotColumnConfig[];        // Visibilidad y orden dentro de filas 2/3/4
  spots: Followspot[];                 // Orden aquí = orden de columnas en Cue Sheet y pistas en Timeline
  characters: Character[];
  sections: Section[];
  cues: Cue[];
  versions: VersionSnapshot[];         // versions[0] es siempre la versión más reciente
  currentVersion: string;              // 'Draft' | 'v1.0' | 'v1.1'...
  currentVersionId: string | null;
  updatedAt: string;                   // ISO timestamp
}

interface Followspot {
  id: string;
  name: string;                        // ej. 'FS 1'
  location: string;                    // ej. 'FOH Port'
  accent: string;                      // Hex identificador
  fixtureModel: string;                // Opcional
  lensSetup: string;                   // Opcional
  operatorId: string;                  // Referencia a Operator.id o ''
  boothNotes: string;                  // Se imprime en hoja individual
  frames: BoomerangFrame[];            // Open + F1..Fn
}

interface BoomerangFrame {
  id: string;
  slot: string;                        // 'Open' | 'F1' | 'F2'...
  code: string;                        // 'Open' | 'L201' | 'R302' | custom
  brand: 'Open' | 'LEE' | 'Rosco' | 'Custom';
  name: string;
  hex: string;
}

interface Character {
  id: string;
  name: string;                        // Clave enlazada a SpotAction.target (renombrado en cascada)
  category: 'Principal' | 'Ensemble' | 'Musician' | 'Scenic / Prop';
  visualId: string;                    // Vestuario / referencia visual
  casts: Record<string, string>;       // { 'Cast A': 'Elena Vance', 'Cast B': 'Sofía Morales' }
}

interface Section {
  id: string;
  title: string;
  collapsed: boolean;
}

interface Cue {
  id: string;
  sectionId: string;
  num: string;                         // Editable manualmente o recalculable con Renumber
  flag: 'none' | 'attention' | 'critical';
  timeMode: 'tc' | 'rel';
  timecode: string;                    // 'MM:SS', 'HH:MM:SS' o ''
  isVisual: boolean;
  trigger: string;
  lxQ: string;
  notes: string;
  spots: Record<string, SpotAction>;   // Clave = Followspot.id
}

interface SpotAction {
  cmd: '' | 'fade_in' | 'snap_in' | 'iris_in' | 'fade_out' | 'snap_out' | 'iris_out' | 'slide' | 'standby' | 'adjust';
  target: string;                      // Enlaza con Character.name por match normalizado o texto libre
  pos: string;                         // ej. 'DSC', 'CS', 'USR' o texto libre
  intensity: string;                   // Formateado según intensityFormat
  size: string;                        // Valor de beamSizes o texto libre
  color: string;                       // Código de frame cargado (ej. 'L205') o ''
  time: string;                        // ej. '2s', '0s', '3.5s' o ''
  spotNotes: string;
}

interface VersionSnapshot {
  id: string;
  major: number;
  minor: number;
  label: string;                       // 'v1.0', 'v1.1'...
  tag: string;
  date: string;
  notes: string;
  isSealed: boolean;
  exportedAt: string | null;
  snapshot: ProjectEditableContent;    // Resultado de extractContent(project)
}
```

### Reglas de Integridad de Datos

* **Enlace `SpotAction.target` ↔ `Character`:** Se almacena el nombre en `target` (para admitir tanto personajes del elenco como objetivos libres sin duplicar campos). Al renderizar, `formatTargetDisplay()` busca coincidencia normalizada en `characters[]` y aplica `activeCast` + `targetDisplayMode`. Al renombrar un `Character`, se actualizan en cascada todos los `SpotAction.target` coincidentes.
* **Estado real `isDirty` (`Saved` vs. `Edited`):** Se calcula comparando `JSON.stringify(extractContent(project))` contra `versions.find(v => v.id === currentVersionId)?.snapshot`. Si `Undo` revierte todos los cambios al estado guardado, vuelve automáticamente a `Saved`.
* **Aislamiento de privacidad:** Ninguna rutina de exportación (`Print`, `PDF`, `CSV`, `.spotcue`) puede leer `birthday`, `teamSport`, `drink` o `vibesNotes` de `Operator`. Al exportar un `.spotcue`, solo se adjunta `{ name, callsign }` del operador asignado a cada seguidor.

---

## 4. App Shell — Layout Maestro y Navegación

### 4.1 Estructura General de Pantalla (Modo `EDIT`)

```text
+======================================================================================================+
| TOP BAR (40px fija)                                         Borde inferior reactivo (Gris/Ámbar/Rojo)|
| [↗ SpotCue] | [OG] Oceanic Gala · Royal Court · [Cast A] · v1.1 [● Saved]  [Save]  [● EDIT | SHOW]  |
+======================================================================================================+
| [Banner Solo Lectura si se inspecciona historial: "Viewing v1.0 · Read only"  [Restore][Back draft]] |
+----------------------+-------------------------------------------------------------------------------+
| SIDEBAR (188px / 48px| MAIN WORKSPACE (flex-1, overflow-hidden)                                      |
| colapsable con ⌘\)   |                                                                               |
|                      |  +-------------------------------------------------------------------------+  |
| ACTIVE PROJECT  [◧]  |  | Sub-barra contextual del módulo activo (Cue Sheet / Followspots / Cast) |  |
| +------------------+ |  +-------------------------------------------------------------------------+  |
| | [OG] Oceanic Gala| |  |                                                                         |  |
| | Cast: [Cast A ▾] | |  |                     Área de trabajo principal                           |  |
| +------------------+ |  |          (Table / Timeline + Inspector lateral opcional ⌘I)             |  |
|                      |  |                                                                         |  |
| ▸ Cue Sheet          |  |                                                                         |  |
|   Cast               |  |                                                                         |  |
|   Followspots        |  |                                                                         |  |
|   Versions     [v1.1]|  |                                                                         |  |
|   Print / Export     |  |                                                                         |  |
|   Show Settings      |  |                                                                         |  |
| -------------------- |  |                                                                         |  |
|   Projects           |  |                                                                         |  |
| -------------------- |  |                                                                         |  |
| ACCOUNT & APP        |  |                                                                         |  |
|   Preferences        |  |                                                                         |  |
|   Backups (JSON)     |  |                                                                         |  |
|   Account            |  |                                                                         |  |
| -------------------- |  |                                                                         |  |
| 🌐 EN/ES  [EN | ES]  |  |                                                                         |  |
+----------------------+--+----------------------------------------------------------------------------+
```

### 4.2 Reglas del App Shell

* **Top Bar (`40px`):**
  * Borde inferior `zinc-800` si `EDIT` guardado; `amber-400` con halo sutil si `Edited`; `rose-500` con LED pulsante si `SHOW`.
  * Si la versión vigente tiene `isSealed === true`, muestra el ícono de candado 🔒 junto al número de versión (`v1.0 🔒`).
  * En modo `SHOW`, el **Sidebar desaparece** por completo y el botón `Save` se oculta.
* **Sidebar colapsable (`188px` → `48px`):** Al colapsar muestra solo iconos con *tooltip*, insignia del proyecto y botón circular `EN`/`ES` al pie. Si no hay proyecto activo, redirige automáticamente a `Projects`.

---

## 5. Versionado, Trazabilidad y Auto-Sellado

* **Modal de Guardado (`⌘S` / `Ctrl+S`):**
  * **`Overwrite current`**: solo habilitado si existe `versions[0]` y `versions[0].isSealed === false`.
  * **`Minor revision`**: incrementa `minor` (`v1.1` → `v1.2`, o `v1.0` si es la primera).
  * **`Major milestone`**: incrementa `major` y reinicia `minor` (`v1.1` → `v2.0`).
  * Campos: `Tag` (ej. *Dress Rehearsal*) y `Notes`.
* **Auto-Sellado en Exportación/Impresión:**
  * Antes de imprimir o exportar (`PDF`, `CSV`, `.spotcue`), abre el **Modal de Confirmación y Sellado**.
  * Si el proyecto está `Edited` (`isDirty === true`) o sin versiones, crea automáticamente una nueva versión *minor* y la marca `isSealed = true`. Si ya estaba `Saved`, sella la versión actual (`isSealed = true`).
* **Vista `Versions`:** Lista cronológica de versiones con `label`, `tag`, `date`, `notes`, insignia 🔒 *Sealed* y acciones **`Preview (Read-only)`** (abre `Cue Sheet` con banner ámbar) y **`Restore`**.

---

## 6. Módulo 1A — `Cue Sheet` (Vista `Table` — Grilla de 3 Líneas)

### 6.1 Sub-barra de Herramientas (`36px`)

```text
[ ↩ Undo ][ ↪ Redo ] | [ ⊞ Table | ▬ Timeline ] | [ ▥ Columns / Order ] [ # Renumber ]     [ All (4) | ●FS1 | ●FS2 | ●FS3 | ●FS4 ] [ ◨ Inspector ]
```

* **`Columns / Order` (Modal):** Permite activar/desactivar columnas globales (`Time`, `LX Q#`, `Trigger`, `Notes`), campos de seguidor (`POS`, `INT`, `T(s)`, `SIZE`, `FRAME / COLOR`, `FS Note`) y reordenar los campos dentro de las filas 2 y 3.
* **`# Renumber`:** Recalcula secuencialmente `cue.num` (`1, 2, 3…`) respetando el orden actual de secciones y filas (acción registrable en `Undo`).

### 6.2 Encabezado de Columnas (Sticky) y Encabezado de Sección

```text
+--------+-------------------------+-----------------------------+-----------------------------+
|  Q#    | TIME (TC / REL)   LX Q# | ━━━ FS 1 · FOH Port ━━━━━━  | ━━━ FS 2 · FOH Stbd ━━━━━━  |
|        | Visual · Trigger / Cue  | POS       INT       T(s)    | POS       INT       T(s)    |
|        | (borde derecho resize ↔)| SIZE      FRAME / COLOR     | SIZE      FRAME / COLOR     |
+--------+-------------------------+-----------------------------+-----------------------------+
| ▌ ▼  01 - Overture [2 cues]                                                   [+ Cue] [🗑]   |
+----------------------------------------------------------------------------------------------+
```

* **Encabezado de Sección:**
  * Fondo diferenciado (`bg-zinc-800/85`), borde izquierdo `3px solid #0A84FF`, tipografía `14px font-extrabold`.
  * **Contador *snapeado* al píxel:** El título editable usa un contenedor `inline-grid` con un `<span>` invisible (*sizer*) que replica exactamente el texto + tipografía del `<input>` superpuesto, haciendo que el badge **`2 cues`** quede pegado al último carácter al escribir o borrar.
  * Botón **`+ Cue`** agrega un cue al final de esa sección; **`🗑`** elimina la sección (si tiene cues, pide confirmación inline).

### 6.3 Anatomía Exacta de una Fila de Cue (3 Líneas + Línea 4 Opcional)

```text
+--------+---+-------------------------+-----------------------------+-----------------------------+
| ⋮⋮     | █ | [TC| 00:45 ▲▼] [LX 10 ] | [↗ Fade In ▾] [Host       ] | [↳ track ▾] [             ] | <- Línea 1
|        | █ | [👁] Host enters DSC on | [DSC ▾]  [75% ▾]   [2s ▲▼]  |             ·               | <- Línea 2
|   1    | █ | [General note...      ] | [Waist ▾] [F1 ■ L201     ▾] |                             | <- Línea 3
|        | █ |                         | (Línea 4 opcional: FS Note) |                             | <- Línea 4*
+--------+---+-------------------------+-----------------------------+-----------------------------+
  ^        ^   ^                         ^
  |        |   |                         └─ Todas las micro-etiquetas y cajas alineadas a la IZQUIERDA
  |        |   └─ Bloque Global redimensionable (default 245px, min 190px, max 420px; arrastre ↔)
  |        └─ Marca de color Flag (4px, Ámbar/Rojo) pegada al borde derecho de Q#, 100% alto de fila
  └─ Tirador drag & drop (⋮⋮) a la izquierda + Q# grande centrado (24px mono tabular bold)
```

### 6.4 Especificaciones de Controles Especiales en Grilla

1. **Columna `Q#` (`64px`):**
   * Izquierda: tirador `⋮⋮` para arrastrar y reordenar cues dentro o entre secciones.
   * Centro: **`Q#`** grande (`24px`, `font-mono font-black tabular-nums`), clic para seleccionar en Inspector; doble clic o botón contextual para editar número o ciclar `Flag` (`none` → `attention` → `critical`).
   * Borde derecho: barra vertical `Flag` (`4px` de ancho, **100% de la altura de la fila**) pegada al borde derecho de la celda.
2. **Campo `Time (TC / REL)` (`StepperTimeInput`):**
   * Toggle interno `TC` (`#4ADE80`) ↔ `REL` (`#F4F4F5`).
   * Valor **centrado** dentro de la caja (`MM:SS` bajo 1h, `HH:MM:SS` desde 1h; parseo tolerante de entrada libre como `130` → `01:30`).
   * **Steppers integrados (`▲`/`▼`) + arrastre vertical (*scrub*):** visibles en *hover* o foco. Clic = `±1s`; mantener presionado sobre `▲`/`▼` y arrastrar verticalmente (`6px` por segundo) desliza el valor en vivo; teclas `↑`/`↓` = `±1s`.
3. **Campo `T(s)` (`StepperDurationInput`):**
   * Normaliza entrada numérica con sufijo `s` (`2` → `2s`, `0` → `0s`, `1.5` → `1.5s`).
   * **Steppers (`▲`/`▼`) + *scrub* vertical:** paso `1s` normal, `0.5s` manteniendo `Shift` (mínimo `0s`).
4. **`CommandCombobox` custom (nunca `<select>` nativo):**
   * Botón estilizado con ícono SVG + color semántico del comando activo.
   * Popover con buscador rápido (filtra por nombre en `EN` y `ES`), los 9 comandos con ícono y badge de color, navegación por teclado (`↑`/`↓`/`Enter`/`Esc`) y opción **`No action`** para limpiar.
5. **`CharacterCombobox` inteligente:**
   * Busca por personaje o por actor asignado en cualquier elenco.
   * Cuando no está enfocado muestra el resultado de `formatTargetDisplay()` (`Character` / `Actor` / `Both`).
   * Muestra herencia atenuada (`↳ LS1`) en `Adjust` o filas *tracked*.
   * Permite alta al vuelo **`+ Add "Nombre" to Cast`** sin abandonar el `Cue Sheet`.
6. **Campo `FRAME / COLOR`:**
   * Orden estricto e inmutable: **`F# ■ Código`** (ej. `F2 ■ L205`). Popover alimentado únicamente por los frames cargados en el boomerang de ese seguidor.
7. **Motor de *Tracking*:**
   * Evalúa los cues en el orden visual de secciones. Si un seguidor está encendido (`fade_in`, `snap_in`, `iris_in`, `slide`, `adjust`) y en el siguiente cue no tiene `cmd`, muestra `↳ track` y el estado heredado atenuado hasta recibir `fade_out`, `snap_out` o `iris_out`. Si el usuario edita un parámetro en una fila *tracked* sin elegir comando, promueve automáticamente esa celda a `adjust`.

---

## 7. Módulo 1B — Vista `Timeline` (Dentro del `Cue Sheet`)

Se activa con el toggle **`[ ⊞ Table | ▬ Timeline ]`** en la sub-barra del `Cue Sheet`. Es una vista de **inspección global del espectáculo**: hacer clic en cualquier clip, bloque `Standby`, salida externa o marcador `Q#` selecciona el cue y abre el **Inspector lateral derecho (`⌘I`)** para editar en vivo.

### 7.1 Barra de Controles del Timeline

```text
Axis: [ 🕒 Time | # Sequence Q# ]   Tracks: [ ⌖ Followspots | 👥 Characters ]   Zoom: [ − ━━●━━ + 120% ]   "Click any block, exit or Q# to edit in Inspector"
```

* **Auto-detección de eje:** Si ningún cue tiene `timecode` cargado, abre automáticamente en **`Sequence Q#`** (deshabilitando `Time`).
* **Modo `Time`:** Regla continua única que unifica `TC` (marcador verde `#4ADE80`) y `REL` (marcador blanco). Si un cue intermedio no tiene tiempo, se intercala proporcionalmente entre sus vecinos.
* **Zoom horizontal:** `60%` a `240%` (pasos de `20%`, defecto `100%`), con scroll horizontal sincronizado entre encabezados de sección, regla y pistas (columna izquierda de pistas fija `sticky left-0`).

### 7.2 Layout Global con Bloques de Sección de Altura Completa

```text
+---------------+-------------------------------------+-------------------------------------------------------+
| SECTIONS      | ▌ 01 - OVERTURE                     | ▌ 02 - ACT I: CENTRAL DUET                            |
| TIME / Q#     | Q1 (00:45 TC)         Q2 (01:30 TC) | Q3 (02:15 👁)   Q4 (03:05 TC 👁) Q5 (04:10)  Q6 (05:00)|
+---------------+░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░+▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒+
| ● FS 1        | ╔═══════════════════╗ [S.Out]       | ╔══════════════════════════════════════════╗ [I.Out]  |
| FOH Port      | ║ Bandas 1-4 abajo  ║               | ║   Fade In LS1 → Adjust 50% (rampa)       ║          |
|               | ╚═══════════════════╝               | ╚══════════════════════════════════════════╝          |
+---------------+░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░+▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒+
| ● FS 2        |                                     | ▓STDBY LS2▓╔═══════════┃═══════════════╗ [F.Out 2s] |
| FOH Stbd      |                                     | ▓▓▓USR▓▓▓▓▓║ S.In LS2  ┃ Slide → LS1   ║            |
|               |                                     | ▓▓▓▓▓▓▓▓▓▓▓╚═══════════┃═══════════════╝            |
+---------------+░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░+▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒+
```

* Cada sección proyecta una banda vertical sutil alternada (`bg-zinc-900/20` / `bg-sky-950/10`) con línea divisoria izquierda desde el encabezado hasta la última pista.
* **Vista inversa `Characters`:** Crea 1 pista por personaje presente en `Cast` o en cues; cada bloque se colorea con el `accent` del `Followspot` que lo cubre y muestra el badge **`FS#`** para detectar huecos o superposiciones.
* **Clips sin apagado final:** Si un seguidor permanece encendido al terminar el último cue, el clip se extiende abierto hasta el borde derecho de la pista sin pill de salida.

### 7.3 Anatomía de un Clip en 4 Bandas Independientes (Cero Superposición)

Cada clip (`92px` de alto) se divide estrictamente en **4 bandas horizontales separadas** + **salidas externas**:

```text
┌────────────────────────────────────────────────────────────────────────────┐  ┌───────────┐
│ BAND 1 (22px): [↗ Fade In 3s]  LS1 (Elena Vance)                  [ FULL ] │  │ [↘ F.Out] │ <- Pill externa
├────────────────────────────────────────────────────────────────────────────┤  │    2s     │    (fuera del
│ BAND 2 (20px): [ CS ]  [ Full Body ]  [ F2 ■ L205 ]                        │  └───────────┘     borde der.)
├────────────────────────────────────────────────────────────────────────────┤
│ BAND 3 (42px):        ●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━●╲                    │ <- Curva SVG pura
│  (Curva pura     ╱                                      ╲__●━━━━━━━━━━●    │    de intensidad 0-100%
│   sin texto)    ╱  - - - - - - - - 50% - - - - - - - - - - - - - - - -     │    con guía punteada 50%
├────────────────────────────────────────────────────────────────────────────┤
│ BAND 4 (6px):   ██████████████████████████████████████████████████████████ │ <- Color hex real LEE/Rosco
└────────────────────────────────────────────────────────────────────────────┘
```

* **Banda 1:** Badge del comando (`Fade In`, `Snap In`, `Slide`, `Adjust`…) + Objetivo formateado + Pill de Intensidad térmica.
* **Banda 2:** Chips con peso visual definido (`font-semibold`, `bg-zinc-900`, borde `zinc-700`) para **`POS`**, **`SIZE`** y **`F# ■ Código`**.
* **Banda 3:** Lienzo SVG puro con envolvente de intensidad (`0–100%`), línea guía de `50%`, nodos en cambios de nivel y divisor vertical azul en `Slide`. **Cero texto** sobre la curva.
* **Banda 4:** Franja inferior continua pintada con el hex real del filtro cargado.
* **Bloque `Standby`:** Bloque independiente rayado diagonalmente en **ámbar** ubicado en el cue previo al encendido (`Standby · Target · POS`).
* **Salidas (`Snap Out`, `Fade Out`, `Iris Out`):** Pills clicables ancladas **por fuera** del borde derecho del clip para no tapar nunca texto ni curvas en clips angostos.

---

## 8. Módulo 1C — Inspector Lateral (`⌘I`) y Modo `SHOW`

### 8.1 Inspector Lateral Derecho (`320px–340px`, plegable con `⌘I`)

Sincronizado en vivo con el cue seleccionado tanto en **`Table`** como en **`Timeline`**:

```text
+-----------------------------------+
| Cue Inspector   Q3  [< Prev][Next>][X] |
+-----------------------------------+
| GENERAL CUE DATA                  |
| [TC| 02:15 ▲▼]      [LX Q# 15  ]  |
| [👁 Visual] [Flag: None ▾]        |
| Trigger: [LS1 appears on riser  ] |
| Notes:   [                      ] |
+-----------------------------------+
| ● FS 1 · FOH Port                 |
| [↗ Fade In ▾] [LS1              ] |
| [CS ▾]    [FULL ▾]    [3s ▲▼]     |
| [Full Body ▾] [F2 ■ L205       ▾] |
| FS Note: [                      ] |
+-----------------------------------+
| ● FS 2 · FOH Stbd                 |
| [⏱ Standby ▾] [LS2              ] |
| ...                               |
+-----------------------------------+
```

### 8.2 Modo `SHOW` (Operación en Cabina — Solo Lectura)

* Sidebar oculto, borde superior rojo `#F43F5E`, edición 100% bloqueada.
* Muestra tarjetas grandes del **Active Cue**, franja de **Up Next / Standby**, cola de próximos 4 cues y controles **`Prev` (`↑`)** / **`GO / NEXT` (`Space` / `↓`)**.

```text
+======================================================================================+
| ACTIVE CUE: Q 3   [02:15 REL]  👁 LS1 appears on center riser             [LX 15]   |
| +-------------------+ +-------------------+ +-------------------+ +----------------+ |
| | ● FS 1            | | ● FS 2            | | ● FS 3            | | ● FS 4         | |
| | [Fade In 3s]      | | [Standby]         | | —                 | | —              | |
| | LS1 · CS · FULL   | | LS2 · USR         | |                   | |                | |
| | Full Body · L205  | | Waist · R302      | |                   | |                | |
| +-------------------+ +-------------------+ +-------------------+ +----------------+ |
+--------------------------------------------------------------------------------------+
| UP NEXT / STANDBY: Q 4 [03:05 TC] 👁 LS2 and choir enter duet                        |
|   FS 1: ↳ track LS1 · CS · FULL  |  FS 2: [Snap In] LS2 · FULL  |  FS 3/4: [Fade In] |
+--------------------------------------------------------------------------------------+
| UPCOMING QUEUE: Q 5 (04:10) · Q 6 (05:00)                                            |
+--------------------------------------------------------------------------------------+
|                  [ ← Prev ]          [ ▶ GO / NEXT (Space) ]                         |
+======================================================================================+
```

---

## 9. Módulo 2A — `Followspots` (`Spots & Boomerang` + `Operators / Crew`)

Vive en un solo ítem del menú lateral (`Followspots`) con dos sub-pestañas superiores: **`[ Spots & Boomerang | Operators / Crew ]`**.

### 9.1 Sub-pestaña 1: `Spots & Boomerang` (Maestro–Detalle `4 cols / 8 cols`)

```text
+----------------------------------+--------------------------------------------------------------------+
| FOLLOWSPOTS (4)   [+ Add Spot]   | TECHNICAL SHEET — FS 1                                             |
| ┌──────────────────────────────┐ | Name / ID: [FS 1        ]     Booth / Position: [FOH Port        ] |
| │ ⋮⋮ ● FS 1 · FOH Port         │ | Fixture Model:  [Robert Juliat Cyrano 2500W                      ] |
| │    Charly 🎂 · 5 cues        │ | Lens / Optics:  [Short Throw 7°–14.5° · Soft Frost F5            ] |
| └──────────────────────────────┘ | Assigned Operator: [Carlos Méndez ("Charly") ▾] [+Crew]            |
|   ⋮⋮ ● FS 2 · FOH Stbd           | Column Accent: [●][●][●][●][🎨]                                  |
|      Han · 4 cues                | Booth Notes: [Keep edge slightly soft during ballads.            ] |
|   ⋮⋮ ● FS 3 · Balcony Left       +--------------------------------------------------------------------+
|   ⋮⋮ ● FS 4 · Balcony Right      | BOOMERANG — FS 1 (5)   [+ Custom Filter] [Copy Boomerang to All]   |
+----------------------------------+ | Open  [■] Open   Open White                       [↑][↓][🗑]   |
| BEAM SIZES / IRIS                | | F1    [■] L201   Full C.T. Blue          [LEE]    [↑][↓][🗑]   |
| • Pinspot              [↑][↓][🗑]| | F2    [■] L205   Half C.T. Orange        [LEE]    [↑][↓][🗑]   |
| • Head                 [↑][↓][🗑]| | F3    [■] R302   Pale Bastard Amber      [Rosco]  [↑][↓][🗑]   |
| • Head & Shoulders     [↑][↓][🗑]| | F4    [■] L119   Dark Blue               [LEE]    [↑][↓][🗑]   |
| • Bust / Waist / ...             +--------------------------------------------------------------------+
| [Add beam size...     ] [+ Add]  | OFFLINE LEE / ROSCO CATALOG       [All | LEE | Rosco]              |
+----------------------------------+ | 🔍 [Search by code or name (e.g. L204, R302, Amber, CTB)...]     |
                                   | +------------------+ +------------------+ +------------------+     |
                                   | | [███] L201     + | | [███] L202     + | | [███] L204     + |     |
                                   | | [███] Full CTB   | | [███] Half CTB   | | [███] Full CTO   |     |
                                   | +------------------+ +------------------+ +------------------+     |
                                   | (Grilla 3 columnas compactas; swatch 28×28px = alto 2 líneas)      |
                                   +--------------------------------------------------------------------+
```

* **Reordenamiento (`⋮⋮`):** Sincroniza en tiempo real columnas de `Cue Sheet` y pistas de `Timeline`.
* **Borrado seguro:** Impide borrar si queda 1 solo seguidor; si tiene cues activos, pide confirmación inline antes de borrar.
* **Catálogo offline (`leeFilters.json` + `roscoFilters.json`):** Formato `{ code, brand, name, hex }`. Se cargan como archivos JSON separados en `src/data/` con los catálogos completos de LEE Filters y Roscolux / Supergel.

### 9.2 Sub-pestaña 2: `Operators / Crew` (Directorio Global + Toque Humano Privado)

```text
+-------------------------------------------------------------------------------------------------------+
| 🛡 Personal & good-vibes notes are strictly private to the designer/caller and never print/export.    |
+----------------------------------+--------------------------------------------------------------------+
| OPERATORS / CREW (4) [+ Operator]| [CM] Carlos Méndez · Principal · FOH Port                     [🗑] |
| ┌──────────────────────────────┐ | Full Name: [Carlos Méndez    ]   Callsign (Intercom): [Charly    ] |
| │ Carlos Méndez "Charly" 🎂    │ | Preferred Booth: [FOH Port   ]   Role: [Principal ▾]               |
| │ Principal · FOH Port · [FS1] │ +--------------------------------------------------------------------+
| └──────────────────────────────┘ | 💬 GOOD VIBES / CREW NOTES            [🔒 Private · Never prints]  |
|   Hannah Brooks "Han" · [FS2]    | 🎂 Birthday: [1991-12-19]  🏆 Sport: [River / Cycling] ☕ [Mate]   |
|   Mateo Álvarez "Mati" · [FS3]   | Chat Notes: [Always brings extra gaff tape. Loves 90s rock...]     |
|   Claire Dubois · [FS4]          +--------------------------------------------------------------------+
+----------------------------------+
```

* **Alerta de cumpleaños (`🎂`):** Se activa automáticamente cuando el cumpleaños cae entre `-1` y `+7` días respecto a la fecha actual (incluyendo cambio de año entre diciembre y enero).
* **Alcance global:** Editar un operador aquí actualiza su nombre/apodo en todos los proyectos que lo tengan asignado, sin ensuciar el `isDirty` de otros proyectos.

---

## 10. Módulo 2B — `Cast` (`Elenco / Cast`)

```text
+---------------------------------------------------------------------+---------------------------------+
| CAST GROUPS (2)                                                     | TARGET DISPLAY MODE             |
| [Cast A  ACTIVE  ❐ ✕]  [Cast B  ❐ ✕]  [Cast C...      ] [+ New]    | [ Character | Actor | Both ]    |
| (Click to activate · Double-click to rename)                        |    LS1     Elena   LS1 (Elena)  |
+---------------------------------------------------------------------+---------------------------------+
| [All] [Principal] [Ensemble] [Musician] [Scenic / Prop]    🔍 [Search...]  [New char...] [+ Character]|
+-------------------+-----------+-----------------+-----------------+-----------------------+------+----+
| CHARACTER/TARGET  | CATEGORY  | CAST A ●        | CAST B          | VISUAL ID / COSTUME   | CUES |    |
+-------------------+-----------+-----------------+-----------------+-----------------------+------+----+
| Host              | Principal | Arthur Pendelton| Diego Silva     | Navy tuxedo, silver.. |  1   | 🗑 |
|                   |           |                 |                 |                       | [FS1]|    |
| LS1               | Principal | Elena Vance     | Sofía Morales   | Emerald gown, gold..  |  2   | 🗑 |
|                   |           |                 |                 |                       |[FS1/2|    |
| New Dancer        | Ensemble  | [Unassigned]    | [Unassigned]    | Costume / visual...   |  1   | 🗑 |
| [Unassigned CastA]|           | (borde ámbar)   |                 |                       | [FS2]|    |
+-------------------+-----------+-----------------+-----------------+-----------------------+------+----+
```

* **Renombrado en cascada:** Editar el nombre de un personaje actualiza todos los `SpotAction.target` coincidentes en los cues del proyecto.
* **Borrado seguro:** Si el personaje está en uso en `>= 1` cue, ofrece inline **`Keep text in cues`** (lo elimina del elenco pero deja el texto en los cues) o **`Delete`** (lo limpia también en los cues).

---

## 11. Vistas Complementarias del Sidebar (Especificación Etapa 1)

| Vista | Contenido y Acciones Requeridas |
| :--- | :--- |
| **`Projects`** | Filtro por carpeta (`All`, `Season 2026`, `Repertory` + carpetas creadas), buscador por título/venue, tarjetas de proyecto (logo, título, venue, elenco activo, versión, estado `Saved`/`Edited`, fecha, botones `Open` y `Delete` con confirmación inline), botón `+ New Project` (modal con validación de título único) y botón `Back to active project`. |
| **`Print / Export`** | Selector de documento (`Master Sheet` o `Individual Spot Sheet` en modo `Compact` / `Aligned`), orientación (`Landscape` / `Portrait`), tamaño de fuente, idioma de exportación (`EN` / `ES`) independiente de la UI, **cambio rápido de operadores del día**, vista previa en hoja blanca A4/Letter (con Boomerang, Fixture Model, Lens Setup y Nombre/Callsign del operador — **nunca** datos personales), botones `Print / Save PDF` (`window.print()` con `@media print`), `Export CSV` (UTF-8 con BOM) y `Export .spotcue` (JSON del proyecto), todos disparando el modal de **Auto-Sellado**. |
| **`Show Settings`** | Edición de metadatos del proyecto (`Title`, `Venue`, `Folder`, `Logo Text`, `Logo Color`), `Default Time Mode` (`TC` / `REL`) y `Intensity Format` (`OFF/FULL` vs. `0%/100%`). |
| **`Preferences`** | Selector de idioma de interfaz (`EN` principal / `ES`), estado inicial del sidebar y preferencia de mostrar tooltips de ayuda. Nunca marca el proyecto como `Edited`. |
| **`Backups (JSON)`** | Exportar respaldo completo del `SpotCueWorkspace` (proyectos + operadores + preferencias) en un archivo `.json`, importar/restaurar un respaldo con validación de esquema y opción de restablecer datos demo con confirmación inline. |
| **`Account`** | Perfil local liviano (sin autenticación remota en Etapa 1): `Designer / Caller Name` y `Company / Default Venue` usados como valores por defecto en nuevos proyectos y pies de impresión. |

---

## 12. Mapa de Atajos de Teclado

| Atajo | Contexto | Acción |
| :--- | :--- | :--- |
| `⌘S` / `Ctrl+S` | Global (`EDIT`, no solo lectura) | Abrir modal de Guardar Versión |
| `⌘\` / `Ctrl+\` | Global (`EDIT`) | Colapsar / expandir Sidebar |
| `⌘I` / `Ctrl+I` | `Cue Sheet` (`Table` y `Timeline`) | Abrir / cerrar Inspector lateral |
| `⌘Z` / `Ctrl+Z` | Global (`EDIT`, fuera de inputs) | Undo (Deshacer) |
| `⌘⇧Z` / `Ctrl+Y` | Global (`EDIT`, fuera de inputs) | Redo (Rehacer) |
| `↑` / `↓` | Campos `Time` y `T(s)` | Sumar / restar `1s` (`Shift` = `0.5s` en `T(s)`) |
| `Enter` / `Tab` | Comboboxes (`Command`, `Character`, `Color`) | Confirmar selección y avanzar |
| `Esc` | Comboboxes / Modales | Cancelar edición y cerrar |
| `Space` / `↓` | Modo `SHOW` | `GO / NEXT` (avanzar cue activo) |
| `↑` | Modo `SHOW` | Retroceder al cue anterior |

---

## 13. Estructura Modular de Carpetas (React + Vite / Antigravity)

```text
spotcue/
├── docs/
│   └── spotcue_arquitectura_ui_ux.md   # Este documento ancla (fuente única de verdad)
├── src/
│   ├── data/
│   │   ├── leeFilters.json             # Catálogo completo LEE Filters (offline)
│   │   ├── roscoFilters.json           # Catálogo completo Rosco (offline)
│   │   └── defaults.js                 # Comandos, beam sizes y proyecto demo Oceanic Gala
│   ├── i18n/
│   │   ├── en.js                       # Inglés (principal)
│   │   ├── es.js                       # Español
│   │   └── LangContext.jsx
│   ├── utils/
│   │   ├── timecode.js                 # Parseo, formato adaptativo y lógica de stepper/scrub
│   │   ├── intensity.js                # Formato OFF/FULL vs 0%/100% y escala térmica
│   │   ├── tracking.js                 # Motor de herencia por seguidor y promoción a adjust
│   │   ├── versioning.js               # extractContent, isDirty, getNextVersionNumbers, sellado
│   │   ├── privacy.js                  # Sanitizador de operadores para Print/Export (y futura Etapa 2)
│   │   └── storage.js                  # Capa de repositorio desacoplada (localStorage + Backups JSON)
│   ├── components/
│   │   ├── layout/                     # TopBar, Sidebar, HistoryBanner
│   │   ├── inputs/                     # CommandCombobox, CharacterCombobox, StepperTimeInput, StepperDurationInput
│   │   ├── cuesheet/                   # CueSheetTable, CueRow, SectionHeader, CueInspector, ColumnsOrderModal
│   │   ├── timeline/                   # CueTimelineView, TimelineClip4Bands, SectionBands
│   │   ├── show/                       # ShowModeView
│   │   ├── followspots/                # SpotsBoomerangTab, OperatorsCrewTab, GelCatalogGrid3Col
│   │   ├── cast/                       # CastConfigView
│   │   ├── print/                      # PrintExportView, PrintSheetPreview
│   │   ├── views/                      # ProjectsLibraryView, VersionsView, ShowSettingsView, PreferencesView, BackupsView, AccountView
│   │   └── modals/                     # SaveVersionModal, ExportSealModal, NewProjectModal
│   └── App.jsx
```
