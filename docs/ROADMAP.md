# Roadmap

Estado de las fases de construcción de Mosaic. Se actualiza al cerrar cada fase.

---

## Fase 1 — Esqueleto y escaneo básico ✅

Objetivo: configurar rutas y ver una lista de proyectos detectados.

- [x] Proyecto Tauri 2 + Svelte 5 + TypeScript + Tailwind 4
- [x] SQLite con migración inicial (`001_initial.sql`)
- [x] `add_scan_path(path)`
- [x] `list_scan_paths()`
- [x] `scan_all_paths()`: recorrido con `walkdir` hasta profundidad 4, detección
      por ficheros marcadores, upsert por ruta y detección de lenguaje primario
- [x] `list_projects()`
- [x] Vista Dashboard con la lista de proyectos
- [x] Vista Ajustes para añadir y quitar rutas de escaneo
- [x] Logs con `tracing` a stdout, nivel configurable con `MOSAIC_LOG`
- [x] Tests de `core/` y de los repositorios, más un test de integración del
      flujo completo
- [x] CI en Linux: `fmt --check`, `clippy -D warnings`, `cargo test`

**Extras sobre lo planeado:** `remove_scan_path` y `set_scan_path_enabled`;
columnas `missing` y `last_seen_at` en `projects` para no borrar los proyectos
que desaparecen del disco; tope de entradas por escaneo con aviso.

---

## Fase 2 — Integración Git ✅

Objetivo: mostrar el estado Git en vivo de cada proyecto.

- [x] `core/git.rs` con `read_git_status(path) -> GitStatus` usando `git2`
- [x] Leer rama actual, ahead/behind, dirty y último commit
- [x] `refresh_git_status(project_id)` y `refresh_all_git_status()`
- [x] Persistir en `git_status_cache`
- [x] Refresco automático en segundo plano cada N minutos (por defecto 5)
- [x] `GitStatusBadge.svelte`: rama, indicador dirty, flechas ↑↓ y tooltip con el
      último mensaje de commit
- [x] Repositorios Git de prueba, creados con `git2` dentro de los propios tests
      en lugar de commitearlos en `tests/fixtures/`

**Extras sobre lo planeado:** `list_git_status()` y un store propio, para no
cambiar el contrato de `list_projects`; botón de refresco manual en la cabecera;
evento `git-status-refreshed` para que la interfaz se entere del refresco de
fondo; primer refresco a los 5 s del arranque, porque la caché de la sesión
anterior puede estar muy desactualizada.

---

## Fase 3 — Tarjetas visuales y grid ✅

Objetivo: la experiencia visual principal.

- [x] `ProjectCard.svelte` con acciones rápidas al pasar el ratón
- [x] `ProjectGrid.svelte`: grid responsivo con `auto-fill` y mínimo de 280 px
- [x] Abrir en IDE, en terminal y en el explorador de archivos
- [x] `open_in(kind, project_id)` y `commands/system.rs`
- [x] Detección automática de los IDEs y terminales disponibles
- [x] Marcar como favorito

Las etiquetas en la tarjeta quedan para la Fase 4, que es cuando existen.

**Extras sobre lo planeado:** selector de editor y terminal preferidos en los
ajustes, porque detectar varios y no poder elegir no sirve de nada; registro de
`last_opened_at` al abrir un proyecto, visible en la propia tarjeta; las acciones
se deshabilitan en los proyectos que ya no están en el disco.

---

## Fase 4 — Etiquetas, búsqueda y filtros ✅

Objetivo: organizar cientos de proyectos.

- [x] CRUD de etiquetas con paleta de 16 colores y hexadecimal libre
- [x] Asignar y quitar etiquetas a proyectos (N:M)
- [x] `TagPicker.svelte` con autocompletado y creación en línea
- [x] Búsqueda difusa en el frontend con `fuse.js`, sobre el nombre y la ruta
- [x] Filtros por etiqueta, lenguaje, estado Git, destacados y ausentes
- [x] Ordenación por nombre, última apertura, fecha de alta y última
      actualización, con dirección invertible
- [x] `Sidebar.svelte` con las vistas y las etiquetas, plegable
- [x] `TagManager.svelte`: renombrar, recolorear y borrar con confirmación
- [x] La última vista (búsqueda, filtros, orden, sidebar) se recuerda entre
      sesiones

**Decisiones:** las etiquetas de un filtro múltiple se combinan en OR y el resto
de filtros en AND; el filtrado vive entero en el frontend, sobre la lista que ya
está en memoria, y se revisará en la Fase 7 si con miles de proyectos duele.

**Extras sobre lo planeado:** migración `002` con un índice único sobre
`lower(name)`, porque el `UNIQUE` de la `001` es sensible a mayúsculas y
«Cliente» y «cliente» habrían convivido; `list_projects_with_tags`, que trae
proyectos, etiquetas y estado Git en dos consultas para que el tablero se pinte
con una sola llamada; `get_view_state` / `set_view_state` para persistir la
vista; y el estado Git del tablero, que ahora se mezcla por proyecto en lugar de
reemplazar la lista, para que el refresco automático no haga parpadear las
tarjetas.

---

## Fase 5 — Detalle de proyecto ✅ HECHA

Objetivo: vista en profundidad.

**En curso desde el 2026-10-03**, después de cerrar el rediseño. Estuvo
congelada del 2026-09-20 al 2026-10-03 mientras se usaba la aplicación; de
entonces son las dos piezas de backend que ya tenían tests.

Terminado:

- [x] `core/readme.rs`: localiza el README en la raíz y lo convierte a HTML
      seguro. Ninguna imagen se carga: las de origen `https` pasan a enlace y
      el resto a texto alternativo. 13 tests. (El HTML literal se descartaba
      entero; desde el 2026-10-06 pasa por una lista blanca, ver abajo.)
- [x] `core/git.rs`: `read_history` y `read_branches`, sin red. 7 tests.

Hecho el 2026-10-03, en la Sesión C:

- [x] Los cinco comandos: `get_project_readme`, `get_project_history` (los
      diez últimos commits), `get_project_branches`, `set_project_notes` y
      `open_external`
- [x] `open_external` con lista blanca de `http` y `https`, parseada con el
      crate `url`, que sigue el estándar de los navegadores. 4 tests
- [x] Notas en `projects.notes`: vacías se guardan como `NULL`, el mismo texto
      no se reescribe, y mueven `updated_at` solo cuando cambian. La
      documentación de `projects.rs` y de `ARCHITECTURE.md` se corrigió en el
      mismo commit. 7 tests
- [x] Plugin del portapapeles: crate en la serie 2 (2.3.3), paquete de npm
      fijado a la misma versión menor y solo permiso de escritura
- [x] `stores/navigation.ts` (unión discriminada) y `stores/projectDetail.ts`
      (las cuatro reglas de las notas). 6 tests
- [x] `ProjectView.svelte` con `ReadmeView`, `CommitList`, `BranchList`,
      `NotesEditor` y `CopyPathButton`, todo sobre los tokens
- [x] El nombre de la tarjeta abre el detalle; Escape vuelve con el foco en la
      tarjeta, salvo si se pasó por Ajustes

Verificada a mano por el usuario el 2026-10-05 con la versión de release
instalada: README, ramas, últimos commits, notas, copiar la ruta y volver con
Escape. Durante la prueba se vio que abrir el detalle no se descubría (se buscó
con doble clic), y se añadió un aviso que se cierra y no vuelve a salir.

HTML del README, cambiado el 2026-10-06 a petición del usuario: ya no se
descarta entero, sino que pasa por una lista blanca de `ammonia` (portadas
centradas, tablas, `details`, `sub`…; nada de scripts, estilos, iframes ni
manejadores de eventos). Las imágenes siguen sin cargarse y, con los vídeos e
iframes, se cuentan: un aviso encima del README dice qué falta y ofrece abrirlo
en la web del repositorio o en el editor. 6 tests más en `core/readme.rs` y 5
de `remoteWebUrl`.

Decisiones ya cerradas, para no volver a discutirlas: README renderizado en
Rust; enlaces del README abiertos en el navegador con lista blanca `http` y
`https`; imágenes no cargadas; portapapeles con el plugin oficial; notas con
autoguardado de 1,5 s más volcado inmediato al salir de la vista; navegación
con unión discriminada, sin router y sin persistir el detalle.

---

## Rediseño visual · CERRADO

Trabajo fuera del plan de fases, a partir de la auditoría visual del
2026-09-20, que listó diez problemas por gravedad. Se congeló del 20 de
septiembre al 1 de octubre y se cerró ese día; el problema 1 (densidad) se
resolvió en la Sesión G de la Fase 6.

Terminado:

- [x] `src/lib/styles/tokens.css`: color, tipografía, espaciado, radios,
      sombras, movimiento e iconografía, en oklch y con los dos temas.
- [x] `docs/DESIGN.md` con el porqué de cada decisión.
- [x] Tipografías empaquetadas: Inter Variable y JetBrains Mono, subconjunto
      latino, 96 KB, con su licencia. Antes se declaraban sin incluirlas y la
      aplicación caía a la fuente del sistema.
- [x] Rueda de etiquetas rehecha con medidas en oklab. Resuelve el problema 6
      y un fallo que no estaba en la lista: `turquesa` y `cian` eran el mismo
      color con dos nombres. Se retiró en la Sesión G porque no la usaba
      ningún componente; el contraste se resolvió mezclando el texto del chip
      con una tinta.
- [x] `ProjectCard` migrado, con ranura de etiquetas reservada.
- [x] `ProjectGrid` con dos densidades y `Dashboard` con el fondo migrado, que
      es lo que hace visible el contraste entre lienzo y tarjeta.
- [x] Aviso de pocos resultados bajo la barra de filtros, sin mover la rejilla.
- [x] Sesión A: `Sidebar`, `SearchBar`, `FilterBar`, `SortMenu`,
      `GitStatusBadge` y `EmptyState` migrados a los tokens.
- [x] Problema 7: el contador del botón «Filtros» cuenta solo los chips. La
      búsqueda vive en su campo y no entra en la cuenta, aunque sigue contando
      para «Limpiar filtros» y el aviso de pocos resultados.
- [x] Problema 8: una sola gramática de chip, la tintada con borde. Desaparece
      la variante rellena, que con etiquetas claras daba texto blanco a ~2:1.
- [x] Problema 10, la cabecera: Mosaic como marca, pestañas con subrayado de
      acento, metadatos en una línea terciaria y las acciones en un grupo.
- [x] Las fuentes de `tokens.css` apuntaban a Geist, que nunca se incluyó, y
      la aplicación caía a la del sistema. Ahora apuntan a Inter y JetBrains
      Mono; medido en WebKitGTK antes y después.
- [x] `TagChip` lee `--tag-chip-*` en lugar de alfas fijos en `tagColors.ts`.
- [x] Un solo «Limpiar filtros» a la vista y `GitStatusBadge`, sin uso,
      borrado.
- [x] Sesión B: `TagPicker`, `TagManager`, `Settings` y el botón de densidad
      migrados. Los desplegables de ajustes eran ilegibles en oscuro (control
      nativo de GTK) y ya no.
- [x] Cierre de la migración: `ScanSummaryBar`, el armazón de `App.svelte`,
      los avisos de `Dashboard` y `TagChip`. `app.css` ya no tiene tokens
      propios ni puente con `@theme`; Tailwind queda para la maquetación.
- [x] Conmutador de tema en la cabecera: oscuro, claro y sistema. Se guarda
      en `ui.view_state` y se aplica antes de montar la aplicación.
- [x] **Problema 1, densidad.** Cerrado en la Sesión G: en compacto la
      tarjeta pierde la ruta y el pie, y en una ventana de 1370x890 se ven 18
      tarjetas enteras y 4 cortadas, frente a 11 antes; el objetivo eran 17

Deuda conocida del rediseño:

- [x] `ProjectCard` reestilizaba el disparador de `TagPicker` con
      `.anadir.fantasma :global(button)`, que alcanzaba también a los botones
      del panel ([#12](https://github.com/IzanVil/mosaic/issues/12)). No era
      solo fragilidad: Svelte 5 compila los selectores anidados con `:where()`,
      la defensa del panel pesaba menos y, en una tarjeta sin etiquetas, la
      lista salía con letra pequeña y el color elegido al crear no se marcaba.
      Ahora `TagPicker` tiene la prop `plain` y la tarjeta no toca sus botones
- Peculiaridad conocida, no es un fallo: en `pnpm tauri dev`, Vite puede
  registrar `window.__TAURI_INTERNALS__ undefined` al arrancar, antes de que
  el binario abra su ventana. Es una carrera entre Vite y el binario; no pasa
  en un build de release, que no usa Vite.

---

## Fase 6 — Pulido, atajos y ajustes avanzados · HECHA

Planificada el 2026-10-06 en cuatro sesiones (D, E, F y G) con las decisiones
ya cerradas por el usuario.

Sesión D, ajustes avanzados (hecha el 2026-10-07):

- [x] `get_advanced_settings` y `set_advanced_settings`, con valores de fábrica
      y límites como fuente única: profundidad de 1 a 8, tope de 1.000 a
      500.000 entradas, intervalo de Git de 0 a 60 minutos, hasta 100 carpetas
      excluidas sin barras ni repetidas
- [x] Ajustes tiene secciones de Escaneo y Git: cada campo se guarda al
      cambiarlo, dice «Guardado» y cuándo surte efecto
- [x] Escanear al arrancar, con su interruptor
- [x] El refresco de Git se despierta al cambiar el intervalo: antes, bajar de
      60 a 1 minuto tardaba hasta una hora en notarse. Comprobado en la app
      real: se relee en el mismo segundo

Pendiente:

- [x] Sesión E, atajos (hecha el 2026-10-07): Ctrl+K abre una paleta con
      acciones y proyectos (Enter abre el detalle, Ctrl+Enter el editor),
      Ctrl+R relee Git, Ctrl+, va a Ajustes, «/» busca y «?» enseña la ayuda.
      En macOS, Cmd. Probado con teclado en WebKit; falta comprobar a mano en
      la app instalada que Ctrl+R no recarga la ventana
- [x] Sesión F, copia de seguridad (hecha el 2026-10-07): Ajustes exporta a
      JSON los ajustes y las rutas y, con la casilla, las etiquetas, los
      fijados y las notas. Importar enseña antes un resumen y suma sin borrar:
      no desfija, no quita etiquetas, no pisa notas (las distintas se avisan) y
      salta las rutas que no existen. El fichero lleva formato y versión; uno
      ajeno, dañado o de una versión más nueva se rechaza sin tocar nada, y la
      importación va en una sola transacción. Falta probar a mano los diálogos
      de guardar y abrir en la app instalada
- [x] Sesión G (hecha el 2026-10-08): el modo compacto oculta la ruta y el
      pie de la tarjeta; el texto de las etiquetas se mezcla con una tinta y
      los dieciséis colores pasan de 4,5:1 en los dos temas (antes, 1,58:1 el
      amarillo en claro); la rueda `--tag-*`, que no usaba nadie, se retira; el
      selector de etiquetas se abre hacia arriba si no cabe abajo
- [x] Destello al arrancar (2026-10-09): un script en línea de `index.html`
      aplica el tema desde una copia en `localStorage` antes de pintar. Medido
      en WebKit: sin él, el primer fotograma con tema claro salía oscuro. Tauri
      añade el hash del script a la CSP al empaquetar (comprobado en el binario)
- [x] En compacto, el «+» oculto de la tarjeta ya no reserva una línea
- [x] El aviso de cómo abrir el detalle pasa a ser un tooltip en el nombre
- [x] Tema claro, oscuro y del sistema (adelantado con el rediseño)
- [x] IDE y terminal preferidos configurables (hecho desde la Fase 3; el
      roadmap lo daba por pendiente)
- La barra de título propia pasa a la Fase 7, por decisión del 2026-10-06.

---

## Fase 7 — Empaquetado y distribución · HECHA salvo la firma de Windows

- [x] Metadatos completos en `tauri.conf.json`
- [x] Iconos propios para todas las plataformas, generados con `tauri icon`
      a partir de `icons/source.png`
- [x] `release.yml`: compila en macOS, Windows y Linux, publica un borrador de
      release al etiquetar y deja artefactos descargables en las ejecuciones
      manuales
- [x] README con captura e instrucciones de instalación
- [x] Rutas verbatim de Windows (`\\?\C:\...`) normalizadas antes de guardarlas
- [x] Mosaic 0.1.0 publicado el 2026-10-06, con los seis instaladores y notas
      bilingües; el README enlaza cada uno
- [x] Barra de título (decidido el 2026-10-10 con dos experimentos en KDE
      Wayland): la del sistema la dibuja KWin y no obedece al tema de la app, y
      una ventana sin ella no se puede estirar en Wayland. Se queda la del
      sistema en Linux y Windows; en macOS la cabecera de Mosaic hace de barra,
      con los botones nativos (`tauri.macos.conf.json`)
- [x] **Los tres binarios arrancan en su sistema**: cada release abre la app
      en macOS (desde el `.dmg`), Windows y Linux (Xvfb con D-Bus), comprueba
      que la ventana aparece y sigue viva pasados 20 segundos, y guarda una
      captura. Es la primera vez que se ve Mosaic en macOS y Windows
- [x] La CSP no bloquea nada en los builds de release: en las tres capturas
      carga la interfaz con sus fuentes y estilos
- [x] Tests de backend y frontend en Linux, macOS y Windows (en Windows uno
      menos: el de enlaces simbólicos es solo de Unix)
- [x] `SHA256SUMS.txt` con las sumas de los seis instaladores en cada release
- [x] Firma *ad hoc* en macOS. No quita el aviso de Gatekeeper, que necesita
      el programa de desarrolladores de Apple (99 $/año), descartado por ahora
      ([#2](https://github.com/IzanVil/mosaic/issues/2), cerrada sin hacer el
      2026-10-22; los pasos para retomarla siguen en ella)
- [ ] Firma gratuita en Windows con SignPath Foundation: la política de firma
      ya está en la web; falta enviar la solicitud
      ([#1](https://github.com/IzanVil/mosaic/issues/1), cerrada sin hacer el
      2026-10-22; se reabre cuando se envíe)
- [ ] Probar la app a mano en macOS y Windows: cada release comprueba que
      arranca, pero nadie la ha usado todavía en esos sistemas. Qué probar:
      añadir una carpeta con el diálogo del sistema y escanear; el estado Git de
      un repositorio sucio y uno limpio; los botones de editor, terminal y
      carpeta (y qué apps detecta); los atajos con Cmd y con Ctrl; exportar e
      importar una copia; rutas con espacios y acentos (en Windows, también en
      otra unidad); y en macOS, arrastrar la ventana desde la cabecera
      ([#3](https://github.com/IzanVil/mosaic/issues/3), cerrada sin hacer el
      2026-10-22)
- [x] `CONTRIBUTING.md` en español e inglés
- [x] Mosaic 0.2.0 publicado el 2026-10-10, con los seis instaladores, sus
      sumas comprobadas una a una contra los ficheros publicados y notas
      bilingües; el README y la web enlazan la 0.2.0
- [x] Mosaic 0.2.1 publicado el 2026-10-13: el tablero solo monta las
      tarjetas que se ven, el escáner es lineal y los dos arreglos del día 11
      (orden por última apertura e insignias del README)

## Fase 8 — Inglés · HECHA

- [x] Diccionarios `src/lib/i18n/es.ts` y `en.ts`: el inglés está tipado con
      las claves del español, así que una clave que falte no compila
- [x] Toda la interfaz traducida: tablero, Ajustes, detalle, paleta, atajos,
      gestor de etiquetas y copia de seguridad
- [x] Idioma del sistema por defecto (inglés si no es ni español ni inglés) y
      selector «Idioma · Language» al principio de Ajustes, guardado con la
      vista
- [x] Errores del backend con código y datos (`CommandError`): en español se
      enseña el mensaje de siempre y en inglés se traduce por el código. Un
      test lee el código Rust y falla si un código no tiene texto en inglés
- [x] Instaladores de Windows en los dos idiomas: dos `.msi` (`es-ES` y
      `en-US`) y un `.exe` que pregunta el idioma al empezar
- [x] Descripción del paquete en inglés y el menú de aplicaciones de Linux en
      los dos idiomas (`Comment[es]`)
- [x] Capturas y GIF del README en inglés, con datos de demostración en
      inglés, en `docs/img/en` (`MOSAIC_IDIOMA=en` en los scripts de
      `scripts/demo`)
- [x] Mosaic 0.3.0 publicado el 2026-10-18 con los siete instaladores (dos
      `.msi`); el README en inglés usa sus capturas y ya no avisa de que la
      interfaz solo está en español, y los README y la web enlazan los dos `.msi`

## Rediseño «cartela de museo» · HECHO

Composición nueva sobre la misma paleta, tipografía y movimiento. El porqué está
en `docs/DESIGN.md`.

- [x] La tarjeta como cartela: sin caja, una regla fina encima, el nombre a
      17 px y la carpeta que lo contiene en vez de la ruta
- [x] Etiquetas como punto de color y nombre en neutro; fuera `--tag-chip-*`
- [x] Cabecera, panel lateral y barra de herramientas sin bordes; rótulos en
      minúscula
- [x] Botón principal en tinta; el turquesa queda para el estado
- [x] Ajustes y la ficha con el mismo sistema: campos rellenos, secundarios
      con contorno, el README sin caja
- [x] Sustituido el mismo día por Azulejo (abajo): se leía como la misma
      aplicación

## Azulejo · HECHO

Mundo visual nuevo: paleta, letra y tarjeta. El porqué está en `docs/DESIGN.md`.

- [x] Neutros con el matiz del cobalto, acento en cobalto y el lateral como
      una franja de ese color
- [x] Schibsted Grotesk en lugar de Inter
- [x] La tarjeta como azulejo, con una cenefa hecha de los colores de sus
      etiquetas (`tagBand`, con tests)
- [x] Etiquetas y muestras de color como teselas cuadradas; la marca con
      cuatro teselas
- [x] Capturas y GIF del README y de la web rehechos, con el marco de
      `scripts/demo/` en cobalto liso
- [x] Publicado en Mosaic 0.4.0 el 2026-11-19

## Para la 0.5 · HECHO

- [x] Ordenar por último commit: los que no tienen fecha (sin repositorio,
      sin commits o sin leer) van al final en las dos direcciones
- [x] Filtro «Inactividad»: 1, 3, 6 o 12 meses de calendario sin commits.
      Un proyecto sin fecha de commit no cuenta como inactivo, porque no se
      sabe
- [x] El pie de la tarjeta enseña la fecha por la que se ordena o se filtra:
      «Último commit hace…» en vez de «Abierto hace…». Antes la fecha del
      último commit no se veía en ningún sitio
- [x] Cuatro paletas en lugar del cobalto de Azulejo, elegibles en Ajustes →
      Apariencia: Grafito o Tierra para el tema oscuro, Piedra o Salvia para
      el claro. El botón de la cabecera sigue cambiando de tema
- [x] README y web con el filtro nuevo
- [x] Capturas, GIF y web con las paletas nuevas: la web pasa a Piedra y
      Grafito, con los bordes del tema claro más marcados
- [x] Publicado en Mosaic 0.5.0 el 2026-12-06

## Mantenimiento

- [x] Mosaic 0.5.1 publicado el 2026-12-20: `serde_json` 1.0.157
      (RUSTSEC-2026-0650: una copia preparada a propósito cerraba la app al
      importarla) y bordes más marcados en Piedra y Salvia
- [x] Mosaic 0.5.0 publicado el 2026-12-06: cuatro paletas elegibles, orden
      por último commit, filtro de inactividad y `url`/`cookie` al día
- [x] Mosaic 0.4.0 publicado el 2026-11-19: el aspecto Azulejo y `libz-sys`
      1.1.33
- [x] Mosaic 0.3.1 publicado el 2026-11-16: el botón de Git ya dice «sin
      cambios» y el refresco solo redibuja lo que cambió, el selector de
      etiquetas se ve bien en una tarjeta sin etiquetas, y SQLite 3.54.1,
      `ammonia` 4.2.5 y Tauri 2.12 al día
