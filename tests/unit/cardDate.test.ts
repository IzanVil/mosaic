/** El pie de la tarjeta enseña la fecha por la que se ordena o se filtra. */

import { describe, expect, it } from 'vitest';

import { DEFAULT_FILTERS } from '../../src/lib/stores/filters';
import type { ProjectWithTags } from '../../src/lib/types';
import { cardDate } from '../../src/lib/utils/cardDate';

function proyecto(extra: Partial<ProjectWithTags> = {}, commit: number | null = 500): ProjectWithTags {
  return {
    id: 1,
    name: 'mosaic',
    path: '/home/izan/proyectos/mosaic',
    is_git_repo: true,
    primary_language: 'Rust',
    last_opened_at: 900,
    pinned: false,
    notes: null,
    missing: false,
    last_seen_at: 0,
    created_at: 0,
    updated_at: 0,
    tags: [],
    git_status: {
      project_id: 1,
      refreshed_at: 0,
      branch: 'main',
      ahead: null,
      behind: null,
      is_dirty: false,
      last_commit_sha: null,
      last_commit_msg: null,
      last_commit_at: commit,
      remote_url: null,
    },
    ...extra,
  };
}

describe('fecha del pie', () => {
  it('por defecto, la última apertura', () => {
    expect(cardDate(proyecto(), DEFAULT_FILTERS)).toEqual({ kind: 'opened', at: 900 });
    expect(cardDate(proyecto({ last_opened_at: null }), DEFAULT_FILTERS)).toEqual({
      kind: 'opened',
      at: null,
    });
  });

  it('ordenando por último commit, la del commit', () => {
    expect(cardDate(proyecto(), { sort: 'last_commit', idle_months: 0 })).toEqual({
      kind: 'commit',
      at: 500,
    });
  });

  it('con el filtro de inactividad, también la del commit aunque se ordene por otra cosa', () => {
    expect(cardDate(proyecto(), { sort: 'name', idle_months: 3 })).toEqual({ kind: 'commit', at: 500 });
  });

  it('distingue por qué no hay fecha de commit', () => {
    const porCommit = { sort: 'last_commit', idle_months: 0 } as const;
    expect(cardDate(proyecto({ is_git_repo: false, git_status: null }), porCommit)).toEqual({
      kind: 'no_repo',
    });
    expect(cardDate(proyecto({ git_status: null }), porCommit)).toEqual({ kind: 'unread' });
    expect(cardDate(proyecto({}, null), porCommit)).toEqual({ kind: 'no_commits' });
  });
});
