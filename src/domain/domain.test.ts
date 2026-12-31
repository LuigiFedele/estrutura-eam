import { describe, expect, it } from 'vitest';
import { listClassifications, suggestClassification } from './catalog';
import type { EquipmentNode, EquipmentType } from './equipment';
import { assignIds, nextId } from './ids';
import { createNextProject, createProject } from './project';
import type { Project } from './project';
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
    // Nos arquivos do EAM há sistemas abaixo de ativos.
    expect(canMove(nodes, 's2', 'a1')).toBe(true);
  });

  it('busca sem diferenciar acentos e mantém os ancestrais visíveis', () => {
    const pump = { ...nodes[0]!, description: 'Bomba d’água' };
    const found = searchTree([pump, ...nodes.slice(1)], ' AGUA ')!;
    expect([...found.matches]).toEqual(['a1']);
    expect([...found.visible].sort()).toEqual(['a1', 'p1', 's1']);
    expect(searchTree(nodes, '  ')).toBeNull();
  });

  it('duplica tudo que está abaixo', () => {
    let count = 0;
    const result = duplicateSubtree(nodes, 'p1', () => `novo${++count}`)!;
    expect(result.nodes).toHaveLength(7);
    expect(result.nodes.filter((other) => !other.id.startsWith('novo'))).toEqual(nodes);
    const copy = result.nodes.find((other) => other.id === result.copyId)!;
    expect(copy).toMatchObject({ type: 'P', parentId: 's1', description: 'Descrição p1' });
    const child = result.nodes.find((other) => other.parentId === result.copyId)!;
    expect(child).toMatchObject({ type: 'A', description: 'Descrição a1' });
    expect(order(result.nodes).indexOf(`-${copy.id}`)).toBe(3); // logo depois do original
  });
});

describe('IDs', () => {
  const project = (patch: Partial<Project> = {}): Project => {
    const base = createProject();
    return { ...base, eam: { ...base.eam, firstId: '100' }, nodes, ...patch };
  };

  it('numera os irmãos em sequência e depois o que está abaixo de cada um', () => {
    // r1 > (x > (x1 > x11, x2), y > y1) ; r2 > z
    const tree = [
      node('r1', 'S'), node('r2', 'S'), node('x', 'S', 'r1'), node('y', 'S', 'r1'), node('z', 'S', 'r2'),
      node('x1', 'P', 'x'), node('x2', 'A', 'x'), node('x11', 'A', 'x1'), node('y1', 'A', 'y'),
    ];
    const ids = assignIds(project({ nodes: tree }));
    expect(Object.keys(ids).sort((a, b) => ids[a]! - ids[b]!)).toEqual([
      'r1', 'r2', 'x', 'y', 'x1', 'x2', 'x11', 'y1', 'z',
    ]);
    expect(Math.min(...Object.values(ids))).toBe(100);
  });

  it('mantém os IDs que já saíram e não reaproveita os de itens removidos', () => {
    const issuedIds = assignIds(project());
    const withoutP1 = nodes.filter((other) => other.id !== 'p1' && other.id !== 'a1');
    const changed = project({ issuedIds, nodes: [node('novo', 'S'), ...withoutP1] });
    const ids = assignIds(changed);
    expect(ids).toMatchObject(issuedIds);
    expect(ids.novo).toBe(105);
  });

  it('só numera com o primeiro ID válido', () => {
    const { eam } = project();
    expect(nextId(project({ eam: { ...eam, firstId: '10a' } }))).toBeNull();
    expect(assignIds(project({ eam: { ...eam, firstId: '' } }))).toEqual({});
  });

  it('o próximo projeto continua a numeração', () => {
    const issued = project({ issuedIds: assignIds(project()), defaults: { criticality: 'A3' } });
    const next = createNextProject(issued);
    expect(next).toMatchObject({ nodes: [], issuedIds: {}, defaults: { criticality: 'A3' } });
    expect(next.eam.firstId).toBe('105');
  });
});

describe('classes e categorias', () => {
  const classified = {
    ...node('m', 'A'),
    description: 'Motor elétrico',
    attributes: { class: ' motor', category: 'motor_e' },
  };

  it('soma as usadas no projeto às conhecidas', () => {
    const list = listClassifications([classified, classified]);
    expect(list.filter((item) => item.class === 'MOTOR')).toEqual([{ class: 'MOTOR', category: 'MOTOR_E' }]);
    expect(list).toContainEqual({ class: 'TRANSP', category: 'TRANSP_R' });
  });

  it('sugere só quando a descrição é a mesma', () => {
    expect(suggestClassification([classified], 'motor eletrico')?.category).toBe('MOTOR_E');
    expect(suggestClassification([classified], 'motor')).toBeUndefined();
    expect(suggestClassification([classified], ' ')).toBeUndefined();
  });
});

describe('validação', () => {
  const issuesOf = (list: EquipmentNode[], patch: Partial<Project> = {}) => {
    const base = createProject();
    const eam = { ...base.eam, firstId: '100' };
    return validateProject({ ...base, defaults: { criticality: 'A3' }, eam, nodes: list, ...patch });
  };
  const messages = (...args: Parameters<typeof issuesOf>) =>
    issuesOf(...args).map((issue) => `${issue.nodeId}: ${issue.message}`);

  it('aceita uma estrutura correta, mesmo com descrições repetidas', () => {
    expect(messages(nodes.map((other) => ({ ...other, description: 'Bomba' })))).toEqual([]);
  });

  it('exige descrição e avisa quando é longa demais', () => {
    expect(messages([{ ...node('x', 'S'), description: ' ' }])).toEqual(['x: Descrição não preenchida']);
    const [issue] = issuesOf([{ ...node('x', 'S'), description: 'a'.repeat(81) }]);
    expect(issue?.severity).toBe('warning');
  });

  it('acusa hierarquia inválida, inclusive com o item acima no EAM', () => {
    expect(messages([node('p', 'P'), node('s', 'S', 'p')])).toEqual([
      's: Sistema não pode ficar abaixo de Posição',
    ]);
    const { eam } = createProject();
    const below = { eam: { ...eam, firstId: '1', parentId: '1004', parentType: 'P' as const } };
    expect(messages([node('s', 'S')], below)).toEqual(['s: Sistema não pode ficar abaixo de Posição']);
  });

  it('pede os dados do projeto que faltam para o formato escolhido', () => {
    const { eam, csv } = createProject();
    expect(messages(nodes, { eam })).toEqual(['null: Informe o primeiro ID (só números)']);
    expect(messages(nodes, { csv: { ...csv, format: 'perType' } })).toEqual([
      'null: Informe a organização',
      'null: Informe a data de início de operação',
    ]);
    expect(messages(nodes, { defaults: {} })).toEqual(['null: 5 itens sem criticidade']);
  });
});
