/**
 * Aplica el tema al documento, dejando siempre `.dark` o `.light` en `<html>`, también
 * en modo sistema: si `tokens.css` y Tailwind lo resolvieran cada uno, podrían discrepar.
 */

import type { DarkPalette, LightPalette, ThemeMode } from '../types';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Clave de la copia del tema que lee el script de `index.html` antes de pintar. */
export const THEME_STORAGE_KEY = 'mosaic.theme';

/** Claves de la copia de las paletas para el mismo script. */
export const PALETTE_STORAGE_KEYS = { dark: 'mosaic.palette.dark', light: 'mosaic.palette.light' };

/** La paleta elegida para cada tema. */
export interface Palettes {
  dark: DarkPalette;
  light: LightPalette;
}

/** Las de quien no ha elegido nada. */
export const DEFAULT_PALETTES: Palettes = { dark: 'grafito', light: 'piedra' };

/**
 * Pone la clase del tema y `data-palette` con la paleta de ese tema y, en `system`, los
 * sigue; devuelve cómo dejar de escuchar.
 */
export function applyTheme(mode: ThemeMode, palettes: Palettes = DEFAULT_PALETTES): () => void {
  const root = document.documentElement;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    localStorage.setItem(PALETTE_STORAGE_KEYS.dark, palettes.dark);
    localStorage.setItem(PALETTE_STORAGE_KEYS.light, palettes.light);
  } catch {
    // Sin almacenamiento solo se pierde el arranque sin parpadeo.
  }

  const paint = (dark: boolean) => {
    root.classList.toggle('dark', dark);
    root.classList.toggle('light', !dark);
    // Casillas, listas de `<select>` y barras de desplazamiento no leen los tokens: siguen esto.
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.dataset.palette = dark ? palettes.dark : palettes.light;
  };

  if (mode !== 'system') {
    paint(mode === 'dark');
    return () => {};
  }

  const query = window.matchMedia(DARK_QUERY);
  const onChange = (event: MediaQueryListEvent) => paint(event.matches);
  paint(query.matches);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
