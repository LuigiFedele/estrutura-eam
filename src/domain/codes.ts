import type { EquipmentType } from './equipment';
import type { Project } from './project';
import { flattenTree, indexChildren } from './tree';

/**
 * Gera o código de cada item (id → código) na hora de montar o CSV. É o único lugar que
 * conhece a regra: o resto do app não guarda nem mostra códigos.
 *
 * REGRA PROVISÓRIA: letra do tipo e número sequencial na ordem da hierarquia (`P-0001`).
 * Como depende da ordem, incluir, mover ou remover itens muda os códigos seguintes.
 */
export function generateCodes({ nodes }: Pick<Project, 'nodes' | 'defaults'>): Map<string, string> {
  const counters: Record<EquipmentType, number> = { S: 0, P: 0, A: 0 };
  return new Map(
    flattenTree(indexChildren(nodes)).map(({ node }) => {
      counters[node.type] += 1;
      return [node.id, `${node.type}-${String(counters[node.type]).padStart(4, '0')}`];
    }),
  );
}
