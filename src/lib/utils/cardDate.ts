/**
 * Qué fecha enseña el pie de la tarjeta. Es la del criterio que manda en el tablero:
 * ordenando o filtrando por último commit, la del commit; si no, la de la última apertura.
 */

import type { FilterState, ProjectWithTags } from '../types';

/** La fecha del pie, o por qué no la hay. Las fechas van en segundos Unix. */
export type CardDate =
  | { kind: 'opened'; at: number | null }
  | { kind: 'commit'; at: number }
  | { kind: 'no_repo' }
  | { kind: 'unread' }
  | { kind: 'no_commits' };

/** La fecha que corresponde a `project` con el orden y los filtros de `current`. */
export function cardDate(
  project: ProjectWithTags,
  current: Pick<FilterState, 'sort' | 'idle_months'>,
): CardDate {
  // Sin esto, ordenar por commit enseñaba «Abierto hace…» y el orden parecía al azar.
  const byCommit = current.sort === 'last_commit' || current.idle_months !== 0;
  if (!byCommit) return { kind: 'opened', at: project.last_opened_at };

  if (!project.is_git_repo) return { kind: 'no_repo' };
  if (project.git_status === null) return { kind: 'unread' };
  const at = project.git_status.last_commit_at;
  return at === null ? { kind: 'no_commits' } : { kind: 'commit', at };
}
