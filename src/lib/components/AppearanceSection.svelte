<script lang="ts">
  import { t } from '../i18n';
  import { DARK_PALETTES, LIGHT_PALETTES, darkPalette, lightPalette } from '../stores/filters';
</script>

<!-- Elige la paleta de cada tema; el botón de la cabecera sigue decidiendo qué tema se ve. -->
<section class="apariencia" aria-labelledby="titulo-apariencia">
  <div>
    <h2 id="titulo-apariencia">{$t('apariencia.titulo')}</h2>
    <p class="explica">{$t('apariencia.texto')}</p>
  </div>

  <div class="fila">
    <span class="etiqueta" id="apariencia-oscuro">{$t('apariencia.oscuro')}</span>
    <div class="opciones" role="group" aria-labelledby="apariencia-oscuro">
      {#each DARK_PALETTES as palette (palette)}
        <button
          type="button"
          class="opcion"
          aria-pressed={$darkPalette === palette}
          onclick={() => darkPalette.set(palette)}
        >
          {@render muestra(palette)}
          {$t(`apariencia.${palette}`)}
        </button>
      {/each}
    </div>
  </div>

  <div class="fila">
    <span class="etiqueta" id="apariencia-claro">{$t('apariencia.claro')}</span>
    <div class="opciones" role="group" aria-labelledby="apariencia-claro">
      {#each LIGHT_PALETTES as palette (palette)}
        <button
          type="button"
          class="opcion"
          aria-pressed={$lightPalette === palette}
          onclick={() => lightPalette.set(palette)}
        >
          {@render muestra(palette)}
          {$t(`apariencia.${palette}`)}
        </button>
      {/each}
    </div>
  </div>
</section>

{#snippet muestra(palette: string)}
  <!-- Fondo, lateral y acento de la paleta, como tres teselas; los colores salen de tokens.css. -->
  <span class="muestra" aria-hidden="true">
    <span style:background="var(--swatch-{palette}-bg)"></span>
    <span style:background="var(--swatch-{palette}-rail)"></span>
    <span style:background="var(--swatch-{palette}-accent)"></span>
  </span>
{/snippet}

<style>
  .apariencia {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-bottom: var(--space-4);
    border-bottom: 1px solid var(--border-subtle);
  }

  h2 {
    margin: 0;
    font-size: var(--text-section);
    line-height: var(--text-section-lh);
    font-weight: var(--text-section-weight);
    letter-spacing: var(--tracking-tight);
    color: var(--text-primary);
  }

  .explica {
    margin: var(--space-1) 0 0;
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
    color: var(--text-secondary);
  }

  .fila {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }

  .etiqueta {
    flex: none;
    width: 6rem;
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
    color: var(--text-secondary);
  }

  .opciones {
    display: flex;
    gap: var(--space-2);
  }

  .opcion {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: 6px var(--space-3);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-md);
    background: transparent;
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
    color: var(--text-primary);
    cursor: pointer;
    transition:
      border-color var(--duration-fast) var(--ease-out),
      background var(--duration-fast) var(--ease-out);
  }
  .opcion:hover {
    border-color: var(--border-strong);
  }
  .opcion[aria-pressed='true'] {
    border-color: var(--accent-border);
    background: var(--accent-surface);
  }
  .opcion:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .muestra {
    display: inline-flex;
    gap: 2px;
  }
  .muestra span {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    box-shadow: inset 0 0 0 1px var(--border-default);
  }
</style>
