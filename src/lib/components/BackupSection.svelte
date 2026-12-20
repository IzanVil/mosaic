<script lang="ts">
  import { Download, Upload, X } from '@lucide/svelte';

  import { chooseFileToOpen, chooseSaveLocation } from '../api/dialog';
  import {
    backupState,
    confirmImport,
    dismissBackup,
    exportTo,
    previewFrom,
  } from '../stores/backup';
  import { lang, t, tNow } from '../i18n';
  import { backupFileName, describeExport, describePlan } from '../utils/backup';
  import { formatRelativeTime } from '../utils/format';

  const filters = () => [{ name: tNow('copia.filtro'), extensions: ['json'] }];

  let includeWork = $state(true);

  async function pickExport() {
    const path = await chooseSaveLocation(backupFileName(new Date()), filters());
    if (path) await exportTo(path, includeWork);
  }

  async function pickImport() {
    const path = await chooseFileToOpen(filters());
    if (path !== null) await previewFrom(path);
  }

  const busy = $derived($backupState.step === 'busy');
</script>

<section class="bloque" aria-labelledby="titulo-copia">
  <div>
    <h2 id="titulo-copia">{$t('copia.titulo')}</h2>
    <p class="explica">
      {$t('copia.texto')}
    </p>
  </div>

  <label class="casilla">
    <input type="checkbox" bind:checked={includeWork} />
    {$t('copia.incluir')}
  </label>

  <div class="acciones">
    <button type="button" class="boton" onclick={pickExport} disabled={busy}>
      <Download size={16} strokeWidth={1.75} />
      {$t('copia.exportar')}
    </button>
    <button type="button" class="boton" onclick={pickImport} disabled={busy}>
      <Upload size={16} strokeWidth={1.75} />
      {$t('copia.importar')}
    </button>
  </div>

  {#if $backupState.step === 'exported'}
    <p class="aviso exito" role="status">
      {describeExport($backupState.summary, $backupState.includeWork, $lang)}
      <button type="button" class="cerrar" onclick={dismissBackup} aria-label={$t('comun.cerrar')}>
        <X size={14} strokeWidth={1.75} />
      </button>
    </p>
  {:else if $backupState.step === 'error'}
    <p class="aviso fallo" role="alert">
      {$t('copia.error', { error: $backupState.message })}
      <button type="button" class="cerrar" onclick={dismissBackup} aria-label={$t('comun.cerrar')}>
        <X size={14} strokeWidth={1.75} />
      </button>
    </p>
  {:else if $backupState.step === 'preview' || $backupState.step === 'imported'}
    {@const state = $backupState}
    <div class="resumen" role={state.step === 'imported' ? 'status' : undefined}>
      <p class="resumen-titulo">
        {#if state.step === 'preview'}
          {$t('copia.previa', {
            cuando: formatRelativeTime(state.plan.exported_at, $lang),
            version: state.plan.app_version,
          })}
        {:else}
          {$t('copia.importada')}
        {/if}
      </p>
      <ul>
        {#each describePlan(state.plan, $lang) as line, index (index)}
          <li class={line.tone}>
            {line.text}
            {#if line.items}
              <ul class="lista">
                {#each line.items as item, i (i)}
                  <li>{item}</li>
                {/each}
                {#if line.more}<li class="mas">{line.more}</li>{/if}
              </ul>
            {/if}
          </li>
        {/each}
      </ul>
      <div class="acciones">
        {#if state.step === 'preview'}
          <button type="button" class="primario" onclick={() => confirmImport(state.path)}>
            {$t('copia.confirmar')}
          </button>
          <button type="button" class="boton" onclick={dismissBackup}>{$t('comun.cancelar')}</button>
        {:else}
          <button type="button" class="boton" onclick={dismissBackup}>{$t('comun.cerrar')}</button>
        {/if}
      </div>
    </div>
  {/if}
</section>

<style>
  .bloque {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin-top: var(--space-2);
    padding-top: var(--space-5);
    border-top: 1px solid var(--border-subtle);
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

  .casilla {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-body);
    color: var(--text-primary);
    cursor: pointer;
  }
  .casilla input {
    margin: 0;
    accent-color: var(--accent);
  }

  .acciones {
    display: flex;
    gap: var(--space-2);
  }

  .boton,
  .primario {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    font: inherit;
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
    font-weight: 500;
    cursor: pointer;
    transition: background var(--duration-fast) var(--ease-out);
  }
  /* El secundario de toda la aplicación: contorno y sin fondo, para no confundirse con un campo. */
  .boton {
    border: 1px solid var(--border-default);
    background: transparent;
    color: var(--text-primary);
  }
  .boton:hover:not(:disabled) {
    background: var(--surface-sunken);
  }
  .primario {
    border: 0;
    background: var(--primary-bg);
    color: var(--primary-text);
  }
  .primario:hover {
    background: var(--primary-bg-hover);
  }
  .boton:disabled {
    opacity: 0.6;
    cursor: progress;
  }

  .aviso {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin: 0;
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
  }
  .exito {
    border: 1px solid color-mix(in oklab, var(--success) 40%, transparent);
    background: var(--success-surface);
    color: var(--text-primary);
  }
  .fallo {
    border: 1px solid color-mix(in oklab, var(--danger) 40%, transparent);
    background: var(--danger-surface);
    color: var(--danger);
  }

  .cerrar {
    display: inline-flex;
    flex: none;
    padding: var(--space-1);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .resumen {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-md);
    background: var(--surface-raised);
  }
  .resumen-titulo {
    margin: 0;
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
    font-weight: 500;
    color: var(--text-primary);
  }
  .resumen ul {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    margin: 0;
    padding-left: var(--space-5);
    font-size: var(--text-body);
    line-height: var(--text-body-lh);
  }
  .resumen ul.lista {
    gap: 0;
    margin-top: var(--space-1);
    padding-left: var(--space-3);
    list-style: none;
    font-family: var(--font-mono);
    font-size: var(--text-code);
    line-height: var(--text-code-lh);
    color: var(--text-secondary);
  }
  /* Partir y no recortar: las rutas suelen compartir el principio y se verían iguales. */
  .lista li {
    overflow-wrap: anywhere;
  }
  .lista .mas {
    font-family: var(--font-sans);
    color: var(--text-tertiary);
  }
  .change {
    color: var(--text-primary);
  }
  .note {
    color: var(--text-secondary);
  }
  .warning {
    color: var(--warning);
  }

  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
