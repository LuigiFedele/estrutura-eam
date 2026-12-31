import type { Project } from './project';
import { listInIdOrder } from './tree';

type Numbering = Pick<Project, 'nodes' | 'eam' | 'issuedIds'>;

export function isValidFirstId(firstId: string): boolean {
  return /^\d{1,15}$/.test(firstId.trim());
}

/** Próximo número livre, ou `null` se o primeiro ID ainda não foi definido. */
export function nextId({ eam, issuedIds }: Pick<Project, 'eam' | 'issuedIds'>): number | null {
  if (!isValidFirstId(eam.firstId)) return null;
  return Object.values(issuedIds).reduce(
    (next, issued) => Math.max(next, issued + 1),
    Number(eam.firstId),
  );
}

/**
 * ID de cada item no EAM. Quem já saiu em um CSV mantém o seu; os demais continuam a
 * sequência, na mesma ordem dos arquivos já importados no EAM.
 */
export function assignIds(project: Numbering): Record<string, number> {
  const ids = { ...project.issuedIds };
  let next = nextId(project);
  if (next === null) return ids;
  for (const node of listInIdOrder(project.nodes)) {
    if (ids[node.id] === undefined) ids[node.id] = next++;
  }
  return ids;
}
