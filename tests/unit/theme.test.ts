/**
 * El tema se guarda también en localStorage para que el script de
 * `index.html` lo aplique antes de pintar. Si las dos mitades no usan la misma
 * clave y los mismos valores, vuelve el parpadeo sin que nada falle.
 */

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PALETTE_STORAGE_KEYS, THEME_STORAGE_KEY, applyTheme } from '../../src/lib/utils/theme';

function fakeDom(stored: Record<string, string>, systemDark = false, storageThrows = false) {
  const classes = new Set<string>();
  const root = {
    classList: {
      toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
    },
    style: {} as Record<string, string>,
    dataset: {} as Record<string, string>,
  };
  vi.stubGlobal('document', { documentElement: root });
  const listeners: ((event: { matches: boolean }) => void)[] = [];
  const media = () => ({
    matches: systemDark,
    addEventListener: (_: string, fn: (event: { matches: boolean }) => void) => listeners.push(fn),
    removeEventListener: () => {},
  });
  vi.stubGlobal('window', { matchMedia: media });
  vi.stubGlobal('matchMedia', media);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => {
      if (storageThrows) throw new Error('bloqueado');
      return stored[key] ?? null;
    },
    setItem: (key: string, value: string) => {
      if (storageThrows) throw new Error('bloqueado');
      stored[key] = value;
    },
  });
  const systemChanges = (dark: boolean) => listeners.forEach((fn) => fn({ matches: dark }));
  return { classes, root, systemChanges };
}

function runBootScript(): void {
  const html = readFileSync('index.html', 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  expect(script).toBeDefined();
  new Function(script!)();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('copia del tema para el arranque', () => {
  it('aplicar un tema lo guarda en la clave que lee index.html', () => {
    const stored: Record<string, string> = {};
    fakeDom(stored);
    applyTheme('light');
    expect(stored[THEME_STORAGE_KEY]).toBe('light');
  });

  it('el script de arranque pinta el tema guardado', () => {
    for (const [mode, systemDark, expected] of [
      ['light', true, 'light'],
      ['dark', false, 'dark'],
      ['system', true, 'dark'],
      ['system', false, 'light'],
    ] as const) {
      const { classes, root } = fakeDom({ [THEME_STORAGE_KEY]: mode }, systemDark);
      runBootScript();
      expect([...classes], mode).toEqual([expected]);
      expect(root.style.colorScheme).toBe(expected);
    }
  });

  it('sin nada guardado arranca en oscuro, como el tema por defecto', () => {
    const { classes } = fakeDom({});
    runBootScript();
    expect([...classes]).toEqual(['dark']);
  });

  it('sin almacenamiento disponible no rompe ni el arranque ni el cambio de tema', () => {
    const { classes } = fakeDom({}, false, true);
    expect(() => runBootScript()).not.toThrow();
    expect(() => applyTheme('light')).not.toThrow();
    expect([...classes]).toEqual(['light']);
  });
});

describe('la paleta', () => {
  const elegidas = { dark: 'tierra', light: 'salvia' } as const;

  it('pone la paleta del tema que se ve', () => {
    const { root } = fakeDom({});
    applyTheme('dark', elegidas);
    expect(root.dataset.palette).toBe('tierra');
    applyTheme('light', elegidas);
    expect(root.dataset.palette).toBe('salvia');
  });

  it('sin elegir nada, Grafito en oscuro y Piedra en claro', () => {
    const { root } = fakeDom({});
    applyTheme('dark');
    expect(root.dataset.palette).toBe('grafito');
    applyTheme('light');
    expect(root.dataset.palette).toBe('piedra');
  });

  it('en modo sistema cambia de paleta cuando el sistema pasa a oscuro', () => {
    const { root, classes, systemChanges } = fakeDom({}, false);
    applyTheme('system', elegidas);
    expect(root.dataset.palette).toBe('salvia');
    systemChanges(true);
    expect([...classes]).toEqual(['dark']);
    expect(root.dataset.palette).toBe('tierra');
  });

  it('guarda las dos paletas en las claves que lee index.html', () => {
    const stored: Record<string, string> = {};
    fakeDom(stored);
    applyTheme('dark', elegidas);
    expect(stored[PALETTE_STORAGE_KEYS.dark]).toBe('tierra');
    expect(stored[PALETTE_STORAGE_KEYS.light]).toBe('salvia');
  });

  it('el script de arranque pinta la paleta guardada del tema que toca', () => {
    for (const [mode, systemDark, expected] of [
      ['light', false, 'salvia'],
      ['dark', false, 'tierra'],
      ['system', true, 'tierra'],
      ['system', false, 'salvia'],
    ] as const) {
      const { root } = fakeDom(
        {
          [THEME_STORAGE_KEY]: mode,
          [PALETTE_STORAGE_KEYS.dark]: 'tierra',
          [PALETTE_STORAGE_KEYS.light]: 'salvia',
        },
        systemDark,
      );
      runBootScript();
      expect(root.dataset.palette, mode).toBe(expected);
    }
  });

  it('el script de arranque ignora paletas desconocidas o cruzadas', () => {
    const { root } = fakeDom({
      [THEME_STORAGE_KEY]: 'dark',
      [PALETTE_STORAGE_KEYS.dark]: 'salvia',
    });
    runBootScript();
    expect(root.dataset.palette).toBe('grafito');

    const claro = fakeDom({ [THEME_STORAGE_KEY]: 'light', [PALETTE_STORAGE_KEYS.light]: 'azulejo' });
    runBootScript();
    expect(claro.root.dataset.palette).toBe('piedra');
  });

  it('sin almacenamiento el script de arranque pone Grafito', () => {
    const { root } = fakeDom({}, false, true);
    runBootScript();
    expect(root.dataset.palette).toBe('grafito');
  });
});
