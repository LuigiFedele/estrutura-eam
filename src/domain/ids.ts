import type { Project } from './project';
import { listInIdOrder } from './tree';

/**
 * ID de cada item no CSV: 1, 2, 3… na ordem usada no EAM. São provisórios, a pessoa troca
 * pelos definitivos na planilha. Quem já saiu em um CSV mantém o seu e os novos continuam a
 * sequência, para o mesmo ajuste valer no CSV seguinte.
 */
export function assignIds({
  nodes,
  issuedIds,
}: Pick<Project, 'nodes' | 'issuedIds'>): Record<string, number> {
  const ids = { ...issuedIds };
  let next = Object.values(issuedIds).reduce((highest, id) => Math.max(highest, id), 0) + 1;
  for (const node of listInIdOrder(nodes)) {
    if (ids[node.id] === undefined) ids[node.id] = next++;
  }
  return ids;
}
