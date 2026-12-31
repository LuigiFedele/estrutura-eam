import { normalizeCode } from './equipment';
import type { EquipmentNode, EquipmentType } from './equipment';
import { findNode } from './tree';

type Nodes = readonly EquipmentNode[];

export function usedCodes(nodes: Nodes): Set<string> {
  return new Set(nodes.map((node) => normalizeCode(node.code)));
}

/**
 * Próximo código livre da sequência: `POS-009` → `POS-010`, `P-101A` → `P-101B`.
 * Vazio quando o código não termina de um jeito que dê para continuar.
 */
export function nextInSequence(code: string, used: ReadonlySet<string>): string {
  let next = normalizeCode(code);
  do {
    const number = /^(.*?)(\d+)$/.exec(next);
    const letter = /^(.*\d)([A-Y])$/.exec(next);
    if (number) {
      const digits = number[2]!;
      next = number[1] + String(BigInt(digits) + 1n).padStart(digits.length, '0');
    } else if (letter) {
      next = letter[1] + String.fromCharCode(letter[2]!.charCodeAt(0) + 1);
    } else return '';
  } while (used.has(next));
  return next;
}

/**
 * Sugere o código de um novo item seguindo o padrão que a pessoa já vem usando:
 * continua a sequência dos irmãos ou, no primeiro filho, repete o padrão do último
 * item do mesmo tipo (`SIS1-01` abaixo de `SIS1` vira `SIS2-01` abaixo de `SIS2`).
 */
export function suggestCode(nodes: Nodes, type: EquipmentType, parentId: string | null): string {
  const used = usedCodes(nodes);
  const sameType = nodes.filter((node) => node.type === type && normalizeCode(node.code));
  const sibling = sameType.findLast((node) => node.parentId === parentId);
  if (sibling) return nextInSequence(sibling.code, used);

  const reference = sameType.at(-1);
  if (!reference) return '';
  const code = normalizeCode(reference.code);
  const parentCode = normalizeCode(findNode(nodes, parentId)?.code ?? '');
  const referenceParentCode = normalizeCode(findNode(nodes, reference.parentId)?.code ?? '');
  if (parentCode && referenceParentCode && code.startsWith(referenceParentCode)) {
    const suffix = code
      .slice(referenceParentCode.length)
      .replace(/\d+$/, (digits) => '1'.padStart(digits.length, '0'));
    const candidate = parentCode + suffix;
    return used.has(candidate) ? nextInSequence(candidate, used) : candidate;
  }
  return nextInSequence(code, used);
}

/**
 * Copia o item e tudo abaixo dele, ao lado do original, com códigos novos. Número de
 * série fica em branco porque é próprio de cada equipamento.
 */
export function duplicateSubtree(
  nodes: Nodes,
  id: string,
  createId: () => string,
): { nodes: EquipmentNode[]; copyId: string } | null {
  const original = findNode(nodes, id);
  if (!original) return null;
  const used = usedCodes(nodes);
  const copies: EquipmentNode[] = [];

  const copy = (node: EquipmentNode, parentId: string | null, from: string, to: string) => {
    const code = normalizeCode(node.code);
    const renamed = from && to && code.startsWith(from) ? to + code.slice(from.length) : '';
    const newCode = renamed && !used.has(renamed) ? renamed : nextInSequence(code, used);
    if (newCode) used.add(newCode);
    const attributes = { ...node.attributes };
    delete attributes.serialNumber;
    const clone = { ...node, id: createId(), parentId, code: newCode, attributes };
    copies.push(clone);
    for (const child of nodes) {
      if (child.parentId === node.id) copy(child, clone.id, code, newCode);
    }
    return clone.id;
  };

  const copyId = copy(original, original.parentId, '', '');
  return { nodes: nodes.toSpliced(nodes.indexOf(original) + 1, 0, ...copies), copyId };
}
