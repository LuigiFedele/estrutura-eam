import { describe, expect, it } from 'vitest';
import type { EquipmentNode, EquipmentType } from './equipment';
import {
  allowedTypesFor,
  canMove,
  duplicateSubtree,
  flattenTree,
  indexChildren,
  moveAmongSiblings,
  moveNode,
  searchTree,
  subtreeIds,
} from './tree';
import { validateProject } from './validation';

const node = (id: string, type: EquipmentType, parentId: string | null = null): EquipmentNode => ({
  id,
  type,
  description: `Descrição ${id}`,
  parentId,
  attributes: {},
});

// s1 > (p1 > a1, p2) ; s2
const nodes = [node('a1', 'A', 'p1'), node('s1', 'S'), node('p1', 'P', 's1'), node('p2', 'P', 's1'), node('s2', 'S')];
const order = (list: readonly EquipmentNode[]) =>
  flattenTree(indexChildren(list)).map((row) => `${'-'.repeat(row.depth)}${row.node.id}`);

describe('árvore', () => {
  it('lista o pai antes dos filhos, qualquer que seja a ordem de cadastro', () => {
    expect(order(nodes)).toEqual(['s1', '-p1', '--a1', '-p2', 's2']);
  });

  it('encontra todos os descendentes', () => {
    expect([...subtreeIds(nodes, 's1')].sort()).toEqual(['a1', 'p1', 'p2', 's1']);
  });

  it('move a subárvore inteira', () => {
    expect(order(moveNode(nodes, 'p1', 's2')!)).toEqual(['s1', '-p2', 's2', '-p1', '--a1']);
  });

  it('impede ciclos e hierarquias inválidas', () => {
    const nested = [...nodes, node('s3', 'S', 's1')];
    expect(canMove(nested, 's1', 's3')).toBe(false);
    expect(canMove(nested, 's1', 's1')).toBe(false);
    expect(canMove(nodes, 's2', 'p1')).toBe(false);
    expect(canMove(nodes, 'p1', 'a1')).toBe(false);
    expect(canMove(nodes, 'a1', null)).toBe(true);
    expect(moveNode(nested, 's1', 's3')).toBeNull();
  });

  it('reordena só entre irmãos', () => {
    expect(order(moveAmongSiblings(nodes, 'p2', -1)!)).toEqual(['s1', '-p2', '-p1', '--a1', 's2']);
    expect(moveAmongSiblings(nodes, 'p1', -1)).toBeNull();
  });

  it('só oferece tipos compatíveis com o pai e os filhos', () => {
    expect(allowedTypesFor(nodes, 'p1')).toEqual(['S', 'P', 'A']);
    expect(allowedTypesFor(nodes, 's1')).toEqual(['S', 'P']);
    expect(allowedTypesFor(nodes, 'a1')).toEqual(['P', 'A']);
  });

  it('busca sem diferenciar acentos e mantém os ancestrais visíveis', () => {
    const pump = { ...nodes[0]!, description: 'Bomba d’água' };
    const found = searchTree([pump, ...nodes.slice(1)], ' AGUA ')!;
    expect([...found.matches]).toEqual(['a1']);
    expect([...found.visible].sort()).toEqual(['a1', 'p1', 's1']);
    expect(searchTree(nodes, '  ')).toBeNull();
  });

  it('duplica tudo que está abaixo, sem o número de série', () => {
    const attributes = { model: 'X', serialNumber: '123' };
    const original = nodes.map((other) => (other.id === 'a1' ? { ...other, attributes } : other));
    let count = 0;
    const result = duplicateSubtree(original, 'p1', () => `novo${++count}`)!;
    expect(result.nodes).toHaveLength(7);
    expect(result.nodes.filter((other) => !other.id.startsWith('novo'))).toEqual(original);
    const copy = result.nodes.find((other) => other.id === result.copyId)!;
    expect(copy).toMatchObject({ type: 'P', parentId: 's1', description: 'Descrição p1' });
    const child = result.nodes.find((other) => other.parentId === result.copyId)!;
    expect(child).toMatchObject({ description: 'Descrição a1', attributes: { model: 'X' } });
    expect(child.attributes).not.toHaveProperty('serialNumber');
    expect(order(result.nodes).indexOf(`-${copy.id}`)).toBe(3); // logo depois do original
  });
});

describe('validação', () => {
  const messages = (list: EquipmentNode[]) =>
    validateProject({ nodes: list }).map((issue) => `${issue.nodeId}: ${issue.message}`);

  it('aceita uma estrutura correta, mesmo com descrições repetidas', () => {
    expect(messages(nodes.map((other) => ({ ...other, description: 'Bomba' })))).toEqual([]);
  });

  it('exige descrição e avisa quando é longa demais', () => {
    expect(messages([{ ...node('x', 'S'), description: ' ' }])).toEqual(['x: Descrição não preenchida']);
    const [issue] = validateProject({ nodes: [{ ...node('x', 'S'), description: 'a'.repeat(81) }] });
    expect(issue?.severity).toBe('warning');
  });

  it('acusa hierarquia inválida', () => {
    expect(messages([node('a', 'A'), node('s', 'S', 'a')])).toEqual([
      's: Sistema não pode ficar abaixo de Ativo',
    ]);
  });
});
