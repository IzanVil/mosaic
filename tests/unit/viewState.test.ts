/**
 * La vista guardada tiene que sobrevivir al viaje de ida y vuelta completo.
 *
 * En la Fase 4 este mecanismo ya se rompió una vez: se añadió un campo al
 * estado y el guardado no lo incluía, así que la preferencia se perdía entre
 * sesiones sin que fallara nada. Estos tests cubren esa clase de error.
 */

import { describe, expect, it, beforeEach } from 'vitest';

import {
  DEFAULT_FILTERS,
  currentViewState,
  cycleTheme,
  darkPalette,
  density,
  filters,
  lightPalette,
  setGitState,
  sanitizeViewState,
  sidebarCollapsed,
  theme,
  toggleDensity,
  toggleSidebar,
  toggleTagFilter,
} from '../../src/lib/stores/filters';

beforeEach(() => {
  filters.set({ ...DEFAULT_FILTERS });
  sidebarCollapsed.set(false);
  density.set('comodo');
  theme.set('dark');
  darkPalette.set('grafito');
  lightPalette.set('piedra');
});

describe('lo que se guarda', () => {
  it('incluye todos los campos del estado de vista', () => {
    expect(Object.keys(currentViewState()).sort()).toEqual([
      'dark_palette',
      'density',
      'filters',
      'lang',
      'light_palette',
      'sidebar_collapsed',
      'theme',
    ]);
  });

  it('recoge la densidad después de cambiarla', () => {
    toggleDensity();
    expect(currentViewState().density).toBe('compacto');
  });

  it('recoge el resto de preferencias de la vista', () => {
    toggleSidebar();
    toggleTagFilter(7);
    setGitState('dirty');

    const guardado = currentViewState();
    expect(guardado.sidebar_collapsed).toBe(true);
    expect(guardado.filters.tag_ids).toEqual([7]);
    expect(guardado.filters.git_state).toBe('dirty');
  });
});

describe('lo que se recupera', () => {
  it('sobrevive al viaje completo por JSON', () => {
    toggleDensity();
    toggleSidebar();
    toggleTagFilter(3);

    const recuperado = sanitizeViewState(JSON.parse(JSON.stringify(currentViewState())));

    expect(recuperado).toEqual(currentViewState());
  });

  it('cae a la densidad cómoda cuando falta el campo', () => {
    expect(sanitizeViewState({ filters: {}, sidebar_collapsed: false }).density).toBe('comodo');
  });

  it('cae a la densidad cómoda con un valor inventado', () => {
    expect(sanitizeViewState({ density: 'enorme' }).density).toBe('comodo');
  });

  it('acepta la densidad compacta guardada', () => {
    expect(sanitizeViewState({ density: 'compacto' }).density).toBe('compacto');
  });

  it('cae al tema oscuro cuando falta el campo', () => {
    expect(sanitizeViewState({ density: 'compacto' }).theme).toBe('dark');
  });

  it('cae al tema oscuro con un valor inventado', () => {
    expect(sanitizeViewState({ theme: 'sepia' }).theme).toBe('dark');
  });

  it('acepta los tres temas guardados', () => {
    for (const mode of ['dark', 'light', 'system'] as const) {
      expect(sanitizeViewState({ theme: mode }).theme).toBe(mode);
    }
  });

  it('descarta un estado que no es un objeto sin perder los valores por defecto', () => {
    const recuperado = sanitizeViewState('esto no es una vista');
    expect(recuperado.filters).toEqual(DEFAULT_FILTERS);
    expect(recuperado.density).toBe('comodo');
    expect(recuperado.sidebar_collapsed).toBe(false);
  });
});

describe('el tema', () => {
  it('recorre oscuro, claro y sistema, y vuelve a empezar', () => {
    const vistos = [];
    for (let i = 0; i < 4; i += 1) {
      cycleTheme();
      vistos.push(currentViewState().theme);
    }
    expect(vistos).toEqual(['light', 'system', 'dark', 'light']);
  });

  it('sobrevive al viaje completo por JSON', () => {
    cycleTheme();
    cycleTheme();
    const recuperado = sanitizeViewState(JSON.parse(JSON.stringify(currentViewState())));
    expect(recuperado.theme).toBe('system');
  });
});

describe('las paletas', () => {
  it('una vista de la 0.4, sin paletas, arranca con Grafito y Piedra', () => {
    const vieja = sanitizeViewState({ filters: {}, density: 'comodo', theme: 'light' });
    expect(vieja.dark_palette).toBe('grafito');
    expect(vieja.light_palette).toBe('piedra');
  });

  it('descarta paletas que no existen', () => {
    const rara = sanitizeViewState({ dark_palette: 'azulejo', light_palette: 7 });
    expect(rara.dark_palette).toBe('grafito');
    expect(rara.light_palette).toBe('piedra');
  });

  it('no acepta una paleta clara como oscura ni al revés', () => {
    const cruzada = sanitizeViewState({ dark_palette: 'salvia', light_palette: 'tierra' });
    expect(cruzada.dark_palette).toBe('grafito');
    expect(cruzada.light_palette).toBe('piedra');
  });

  it('conserva Tierra y Salvia y sobreviven al viaje por JSON', () => {
    darkPalette.set('tierra');
    lightPalette.set('salvia');
    const recuperado = sanitizeViewState(JSON.parse(JSON.stringify(currentViewState())));
    expect(recuperado.dark_palette).toBe('tierra');
    expect(recuperado.light_palette).toBe('salvia');
  });
});

describe('el filtro de inactividad y el orden por commit', () => {
  it('una vista guardada antes de existir el filtro arranca sin él', () => {
    const vieja = { filters: { ...DEFAULT_FILTERS, idle_months: undefined }, density: 'comodo' };
    expect(sanitizeViewState(JSON.parse(JSON.stringify(vieja))).filters.idle_months).toBe(0);
  });

  it('descarta un plazo que no está en la lista', () => {
    expect(sanitizeViewState({ filters: { idle_months: 2 } }).filters.idle_months).toBe(0);
    expect(sanitizeViewState({ filters: { idle_months: '3' } }).filters.idle_months).toBe(0);
  });

  it('acepta los plazos de la lista y el orden por último commit', () => {
    for (const months of [1, 3, 6, 12] as const) {
      expect(sanitizeViewState({ filters: { idle_months: months } }).filters.idle_months).toBe(months);
    }
    expect(sanitizeViewState({ filters: { sort: 'last_commit' } }).filters.sort).toBe('last_commit');
  });
});
