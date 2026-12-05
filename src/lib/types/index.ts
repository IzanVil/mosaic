/**
 * Tipos compartidos con el backend: espejo literal de los structs de Rust, en `snake_case`
 * como las columnas SQL. Un cambio aquí va con el mismo cambio en `src-tauri/src/`.
 */

import type { LangPreference } from '../i18n';

/** Espejo de `model::project::Project`. */
export interface Project {
  id: number;
  name: string;
  /** Ruta absoluta y canónica. Es la clave natural del proyecto. */
  path: string;
  is_git_repo: boolean;
  primary_language: string | null;
  /** Segundos desde el epoch Unix. */
  last_opened_at: number | null;
  pinned: boolean;
  notes: string | null;
  /** El último escaneo de su raíz no encontró la carpeta en disco. */
  missing: boolean;
  last_seen_at: number | null;
  created_at: number;
  updated_at: number;
}

/** Espejo de `model::tag::Tag`. */
export interface Tag {
  id: number;
  /** Nombre tal y como lo escribió el usuario. Único ignorando mayúsculas. */
  name: string;
  /** Color en formato `#RRGGBB`, siempre en mayúsculas. */
  color: string;
  created_at: number;
}

/** Espejo de `model::tag::TagWithCount`, aplanado: `project_count` va junto a los campos. */
export interface TagWithCount extends Tag {
  /** Proyectos que tienen la etiqueta asignada. */
  project_count: number;
}

/** Espejo de `db::repositories::projects::ProjectWithTags`, con el `Project` aplanado. */
export interface ProjectWithTags extends Project {
  /** Etiquetas asignadas, ordenadas por nombre. Vacío si no tiene ninguna. */
  tags: Tag[];
  /** `null` si el proyecto no es repositorio o si nunca se refrescó. */
  git_status: GitStatusEntry | null;
}

/** Espejo de `db::repositories::scan_paths::ScanPath`. */
export interface ScanPath {
  id: number;
  path: string;
  enabled: boolean;
  created_at: number;
  last_scan_at: number | null;
}

/** Espejo de `core::scanner::ScanSummary`. */
export interface ScanSummary {
  roots_scanned: number;
  roots_unavailable: number;
  entries_visited: number;
  projects_found: number;
  projects_new: number;
  projects_updated: number;
  projects_missing: number;
  /** Alguna raíz alcanzó el tope de entradas y quedó incompleta. */
  truncated: boolean;
  elapsed_ms: number;
}

/** Espejo de `db::repositories::git_status::GitStatusEntry`, con el `GitStatus` aplanado. */
export interface GitStatusEntry {
  project_id: number;
  /** Cuándo se leyó el repositorio, en segundos desde el epoch Unix. */
  refreshed_at: number;
  /** Rama actual. `null` si el HEAD está separado. */
  branch: string | null;
  /** Commits por delante del upstream. `null` si la rama no tiene upstream. */
  ahead: number | null;
  /** Commits por detrás del upstream. `null` si la rama no tiene upstream. */
  behind: number | null;
  /** Hay cambios sin commitear, con el mismo criterio que `git status`. */
  is_dirty: boolean;
  last_commit_sha: string | null;
  /** Primera línea del mensaje del último commit. */
  last_commit_msg: string | null;
  last_commit_at: number | null;
  remote_url: string | null;
}

/** Espejo de `core::git::GitRefreshSummary`. */
export interface GitRefreshSummary {
  refreshed: number;
  failed: number;
  elapsed_ms: number;
  /** Entradas cuyo estado cambió, tal y como han quedado en la caché. */
  changed: GitStatusEntry[];
  /** Proyectos que se han quedado sin estado porque no se pudieron leer. */
  removed: number[];
}

/** Espejo de `core::git::CommitInfo`. */
export interface CommitInfo {
  sha: string;
  /** Los siete primeros caracteres del sha, que es como se citan a mano. */
  short_sha: string;
  /** Primera línea del mensaje. */
  summary: string;
  author_name: string;
  /** Segundos desde el epoch Unix. */
  committed_at: number;
}

/** Espejo de `core::git::BranchInfo`. */
export interface BranchInfo {
  /** Nombre corto: `main`, o `origin/main` para las remotas. */
  name: string;
  /** Es la rama a la que apunta HEAD. Siempre `false` en las remotas. */
  is_head: boolean;
}

/** Espejo de `core::git::Branches`. */
export interface Branches {
  local: BranchInfo[];
  /** Remotas conocidas localmente: las que dejó el último `fetch` del usuario. */
  remote: BranchInfo[];
}

/** Espejo de `core::readme::ReadmePreview`. */
export interface ReadmePreview {
  /** Nombre del fichero encontrado, tal y como está en disco. */
  file_name: string;
  /** HTML ya saneado en el backend, listo para insertar. */
  html: string;
  /** El fichero pasaba de 512 KiB y se ha recortado. */
  truncated: boolean;
  /** Imágenes que no se cargan (del Markdown o del HTML), sin las insignias. */
  images_omitted: number;
  /** Insignias (licencia, versión, CI…) que no se cargan. */
  badges_omitted: number;
  /** Vídeos, iframes, SVG y otros elementos que no se muestran. */
  media_omitted: number;
}

/** Espejo de `config::settings::AdvancedSettings`. */
export interface AdvancedSettings {
  /** Profundidad máxima del escaneo; la raíz es el nivel 0. */
  max_depth: number;
  /** Nombres de carpeta que el escáner nunca recorre. */
  excluded_dirs: string[];
  /** Entradas visitadas por escaneo antes de detenerse con aviso. */
  max_entries_per_scan: number;
  scan_on_startup: boolean;
  /** Minutos entre refrescos de Git. `0` los desactiva. */
  git_refresh_interval_minutes: number;
}

/** Espejo de `config::settings::SettingsLimits`. */
export interface SettingsLimits {
  max_depth_min: number;
  max_depth_max: number;
  max_entries_min: number;
  max_entries_max: number;
  git_refresh_max_minutes: number;
  excluded_dirs_max: number;
  excluded_dir_max_chars: number;
}

/** Espejo de `config::settings::AdvancedSettingsView`. */
export interface AdvancedSettingsView {
  current: AdvancedSettings;
  /** Los de fábrica, para «Restaurar». */
  defaults: AdvancedSettings;
  limits: SettingsLimits;
}

/** Espejo de `core::launcher::AppKind`. */
export type AppKind = 'ide' | 'terminal' | 'file_manager';

/** Espejo de `core::launcher::DetectedApp`. */
export interface DetectedApp {
  /** Nombre del ejecutable; es el identificador que se guarda en los ajustes. */
  id: string;
  name: string;
  kind: AppKind;
}

/** Espejo de `commands::system::PreferredApps`. Cadena vacía = el primero disponible. */
export interface PreferredApps {
  ide: string;
  terminal: string;
}

/*
 * Los tipos de aquí abajo son estado de la interfaz: no tienen struct
 * equivalente en Rust. El backend guarda [`ViewState`] como un JSON opaco en
 * la clave `ui.view_state` y solo comprueba que sea JSON válido.
 */

/** Estado Git por el que se puede filtrar el tablero. */
export type GitStateFilter = 'all' | 'dirty' | 'clean' | 'no_repo';

/** Criterio de ordenación del tablero. */
export type SortOption = 'name' | 'last_opened' | 'last_commit' | 'created' | 'updated';

/** Meses sin commits a partir de los cuales un proyecto cuenta como inactivo. `0` no filtra. */
export type IdleMonths = 0 | 1 | 3 | 6 | 12;

/** Dirección del orden. */
export type SortDirection = 'asc' | 'desc';

/** Búsqueda, filtros y orden: etiquetas en OR entre sí, lenguajes también, y el resto en AND. */
export interface FilterState {
  query: string;
  tag_ids: number[];
  languages: string[];
  git_state: GitStateFilter;
  pinned_only: boolean;
  /** `false` oculta los proyectos que el escáner ya no encuentra en disco. */
  include_missing: boolean;
  /** Deja solo los repositorios cuyo último commit es más antiguo que esto. */
  idle_months: IdleMonths;
  sort: SortOption;
  sort_dir: SortDirection;
}

/** Densidad del tablero. `comodo` es la de siempre. */
export type Density = 'comodo' | 'compacto';

/** Tema elegido. `system` sigue la preferencia del sistema operativo. */
export type ThemeMode = 'dark' | 'light' | 'system';

/** Paleta del tema oscuro. `grafito` es la de por defecto. */
export type DarkPalette = 'grafito' | 'tierra';

/** Paleta del tema claro. `piedra` es la de por defecto. */
export type LightPalette = 'piedra' | 'salvia';

/** Lo que se persiste entre sesiones para recuperar la última vista. */
export interface ViewState {
  filters: FilterState;
  sidebar_collapsed: boolean;
  density: Density;
  theme: ThemeMode;
  /** Paleta que se usa cuando el tema es oscuro. */
  dark_palette: DarkPalette;
  /** Paleta que se usa cuando el tema es claro. */
  light_palette: LightPalette;
  /** Idioma de la interfaz; `system` sigue al del sistema. */
  lang: LangPreference;
}

/** Espejo de `core::backup::ExportSummary`. */
export interface ExportSummary {
  scan_paths: number;
  tags: number;
  projects: number;
}

/** Espejo de `core::backup::ImportPlan`. */
export interface ImportPlan {
  exported_at: number;
  app_version: string;
  has_work: boolean;
  settings_changed: string[];
  git_interval_changed: boolean;
  scan_paths_added: number;
  /** No existen en este equipo y no se añaden. */
  scan_paths_missing: string[];
  tags_added: number;
  tags_existing: number;
  projects_matched: number;
  projects_not_found: number;
  pins_added: number;
  assignments_added: number;
  notes_added: number;
  /** Nombres de proyecto cuyas notas difieren; se quedan las de aquí. */
  notes_conflicts: string[];
}

/** Espejo de `errors::CommandError`: lo que llega cuando un comando falla. */
export interface CommandError {
  /** Código estable; los textos en otros idiomas se buscan por él. */
  code: string;
  /** Datos del texto. En los errores de librería, `detail`; en una copia dañada, `cause`. */
  params: Record<string, unknown>;
  /** El mensaje en español, tal y como lo escribe el backend. */
  message: string;
}
