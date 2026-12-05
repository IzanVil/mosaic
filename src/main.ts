import { mount } from 'svelte'
import { derived } from 'svelte/store'
import './app.css'
import App from './App.svelte'
import { lang } from './lib/i18n'
import { darkPalette, lightPalette, loadViewState, theme } from './lib/stores/filters'
import { applyTheme } from './lib/utils/theme'

/** Lee la vista guardada antes de montar: sin reordenar el tablero y con el tema ya puesto. */
async function start() {
  await loadViewState()

  let stopTheme = () => {}
  // Cualquiera de los tres cambia lo que se pinta: el tema y la paleta de cada tema.
  derived([theme, darkPalette, lightPalette], (actual) => actual).subscribe(
    ([mode, dark, light]) => {
      stopTheme()
      stopTheme = applyTheme(mode, { dark, light })
    },
  )
  lang.subscribe((language) => {
    document.documentElement.lang = language
  })

  mount(App, {
    target: document.getElementById('app')!,
  })
}

void start()
