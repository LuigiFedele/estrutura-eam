import { normalizeCode } from './equipment';
import type { EquipmentNode } from './equipment';
import { normalizeText } from './tree';

export interface Classification {
  class: string;
  category: string;
}

/** Classes e categorias já conhecidas do EAM. As usadas no projeto somam-se a estas. */
const KNOWN: readonly Classification[] = [
  { class: 'SERRA', category: 'SERRA_MOV' },
  { class: 'SERRA', category: 'SERRA_MULT_L' },
  { class: 'TRANSP', category: 'TRANSP_C' },
  { class: 'TRANSP', category: 'TRANSP_R' },
  { class: 'VIRADOR', category: 'VIR_PACOTES' },
];

export const classificationKey = (item: Classification) => `${item.class}/${item.category}`;

export function classificationOf({ attributes }: EquipmentNode): Classification {
  return { class: normalizeCode(attributes.class), category: normalizeCode(attributes.category) };
}

/** Pares de classe e categoria para escolher, em ordem alfabética e sem repetição. */
export function listClassifications(nodes: readonly EquipmentNode[]): Classification[] {
  const used = nodes.map(classificationOf).filter((item) => item.class && item.category);
  const unique = new Map([...KNOWN, ...used].map((item) => [classificationKey(item), item]));
  return [...unique.values()].sort((a, b) =>
    classificationKey(a).localeCompare(classificationKey(b)),
  );
}

/** Classificação do último item com a mesma descrição, para não escolher de novo. */
export function suggestClassification(
  nodes: readonly EquipmentNode[],
  description: string,
): Classification | undefined {
  const wanted = normalizeText(description);
  if (!wanted) return undefined;
  const same = nodes.findLast(
    (node) => node.attributes.category && normalizeText(node.description) === wanted,
  );
  return same && classificationOf(same);
}
