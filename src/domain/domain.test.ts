import { describe, expect, it } from 'vitest';
import type { EquipmentNode, EquipmentType } from './equipment';
import {
  allowedTypesFor,
  canMove,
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
  code: id,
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
});

describe('validação', () => {
  const messages = (list: EquipmentNode[], defaults = {}) =>
    validateProject({ nodes: list, defaults }).map((issue) => `${issue.nodeId}: ${issue.message}`);

  it('aceita uma estrutura correta', () => {
    expect(messages(nodes)).toEqual([]);
  });

  it('acusa código repetido ignorando maiúsculas e espaços', () => {
    expect(messages([node('x', 'S'), { ...node('y', 'P'), code: ' X ' }])).toEqual([
      'x: Código X repetido',
      'y: Código X repetido',
    ]);
  });

  it('permite o mesmo código em organizações diferentes', () => {
    const other = { ...node('y', 'S'), code: 'x', attributes: { organization: 'B' } };
    expect(messages([node('x', 'S'), other], { organization: 'A' })).toEqual([]);
    expect(messages([node('x', 'S'), other], { organization: 'B' })).toHaveLength(2);
  });

  it('exige código e descrição', () => {
    expect(messages([{ ...node('x', 'S'), code: ' ', description: '' }])).toEqual([
      'x: Código não preenchido',
      'x: Descrição não preenchida',
    ]);
  });
});
