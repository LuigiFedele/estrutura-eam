import { ALLOWED_PARENTS, EQUIPMENT_TYPES } from './equipment';
import type { EquipmentNode, EquipmentType } from './equipment';

/*
 * A árvore é uma lista simples de nós com `parentId`. A ordem entre irmãos é a
 * ordem em que aparecem na lista. Todas as funções são puras.
 */

type Nodes = readonly EquipmentNode[];
export type ChildrenIndex = ReadonlyMap<string | null, readonly EquipmentNode[]>;

export interface TreeRow {
  node: EquipmentNode;
  depth: number;
}

export function findNode(nodes: Nodes, id: string | null): EquipmentNode | undefined {
  return id === null ? undefined : nodes.find((node) => node.id === id);
}

export function indexChildren(nodes: Nodes): ChildrenIndex {
  const index = new Map<string | null, EquipmentNode[]>();
  for (const node of nodes) {
    const siblings = index.get(node.parentId);
    if (siblings) siblings.push(node);
    else index.set(node.parentId, [node]);
  }
  return index;
}

/** Percorre a árvore em profundidade: o pai sempre vem antes dos filhos. */
export function flattenTree(
  index: ChildrenIndex,
  shouldExpand: (node: EquipmentNode) => boolean = () => true,
): TreeRow[] {
  const rows: TreeRow[] = [];
  const visit = (parentId: string | null, depth: number) => {
    for (const node of index.get(parentId) ?? []) {
      rows.push({ node, depth });
      if (shouldExpand(node)) visit(node.id, depth + 1);
    }
  };
  visit(null, 0);
  return rows;
}

/**
 * Ordem de numeração usada no EAM: primeiro todos os irmãos em sequência, depois tudo que
 * está abaixo do primeiro deles, do segundo e assim por diante. O pai sempre vem antes.
 */
export function listInIdOrder(nodes: Nodes): EquipmentNode[] {
  const index = indexChildren(nodes);
  const result: EquipmentNode[] = [];
  const visit = (parentId: string | null) => {
    const siblings = index.get(parentId) ?? [];
    result.push(...siblings);
    for (const node of siblings) visit(node.id);
  };
  visit(null);
  return result;
}

/** Ids do nó e de todos os seus descendentes. */
export function subtreeIds(nodes: Nodes, id: string): Set<string> {
  const index = indexChildren(nodes);
  const ids = new Set<string>();
  const pending = [id];
  while (pending.length > 0) {
    const current = pending.pop()!;
    ids.add(current);
    for (const child of index.get(current) ?? []) pending.push(child.id);
  }
  return ids;
}

export function canBeChildOf(type: EquipmentType, parentType: EquipmentType | undefined): boolean {
  return parentType === undefined || ALLOWED_PARENTS[type].includes(parentType);
}

export function canMove(nodes: Nodes, id: string, newParentId: string | null): boolean {
  const node = findNode(nodes, id);
  if (!node) return false;
  if (newParentId === null) return true;
  const parent = findNode(nodes, newParentId);
  return (
    parent !== undefined &&
    canBeChildOf(node.type, parent.type) &&
    !subtreeIds(nodes, id).has(newParentId)
  );
}

/** Move o nó (com a subárvore) para o fim dos filhos do novo pai; `null` se não há o que mover. */
export function moveNode(
  nodes: Nodes,
  id: string,
  newParentId: string | null,
): EquipmentNode[] | null {
  const node = findNode(nodes, id);
  if (!node || node.parentId === newParentId || !canMove(nodes, id, newParentId)) return null;
  return [...nodes.filter((other) => other.id !== id), { ...node, parentId: newParentId }];
}

/** Troca o nó de lugar com o irmão anterior (-1) ou seguinte (1); `null` se já está na ponta. */
export function moveAmongSiblings(
  nodes: Nodes,
  id: string,
  offset: -1 | 1,
): EquipmentNode[] | null {
  const node = findNode(nodes, id);
  if (!node) return null;
  const siblings = nodes.filter((other) => other.parentId === node.parentId);
  const target = siblings[siblings.indexOf(node) + offset];
  if (!target) return null;
  const result = [...nodes];
  result[nodes.indexOf(node)] = target;
  result[nodes.indexOf(target)] = node;
  return result;
}

/** Copia o item e tudo abaixo dele, ao lado do original. */
export function duplicateSubtree(
  nodes: Nodes,
  id: string,
  createId: () => string,
): { nodes: EquipmentNode[]; copyId: string } | null {
  const original = findNode(nodes, id);
  if (!original) return null;
  const newIds = new Map([...subtreeIds(nodes, id)].map((oldId) => [oldId, createId()]));
  const copies = nodes
    .filter((node) => newIds.has(node.id))
    .map((node) => ({
      ...node,
      id: newIds.get(node.id)!,
      parentId: node.id === id ? node.parentId : newIds.get(node.parentId!)!,
    }));
  return {
    nodes: nodes.toSpliced(nodes.indexOf(original) + 1, 0, ...copies),
    copyId: newIds.get(id)!,
  };
}

/** Tipos que o nó pode assumir sem quebrar a relação com o pai e com os filhos. */
export function allowedTypesFor(nodes: Nodes, id: string): EquipmentType[] {
  const node = findNode(nodes, id);
  if (!node) return [];
  const parentType = findNode(nodes, node.parentId)?.type;
  const children = nodes.filter((other) => other.parentId === id);
  return EQUIPMENT_TYPES.filter(
    (type) =>
      canBeChildOf(type, parentType) && children.every((child) => canBeChildOf(child.type, type)),
  );
}

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Ids que casam com a busca, mais os ancestrais deles. `null` quando não há busca. */
export function searchTree(
  nodes: Nodes,
  query: string,
): { matches: Set<string>; visible: Set<string> } | null {
  const term = normalizeText(query);
  if (!term) return null;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const matches = new Set<string>();
  const visible = new Set<string>();
  for (const node of nodes) {
    if (!normalizeText(node.description).includes(term)) continue;
    matches.add(node.id);
    let current: EquipmentNode | undefined = node;
    while (current && !visible.has(current.id)) {
      visible.add(current.id);
      current = current.parentId === null ? undefined : byId.get(current.parentId);
    }
  }
  return { matches, visible };
}
