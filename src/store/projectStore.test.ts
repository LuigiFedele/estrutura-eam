import { beforeEach, describe, expect, it } from 'vitest';
import type { EquipmentType } from '../domain/equipment';
import { createProject } from '../domain/project';
import { useProjectStore } from './projectStore';

const store = () => useProjectStore.getState();
const codes = () => store().project.nodes.map((node) => node.code);

describe('projectStore', () => {
  beforeEach(() => {
    store().syncProject(createProject());
    store().setCurrent(null);
  });

  const add = (code: string, type: EquipmentType = 'S', parentId: string | null = null) => {
    store().addNode(type, parentId, { code, description: code });
    return store().project.nodes.at(-1)!.id;
  };

  it('cria sem sair do lugar e destaca o item novo', () => {
    const id = add('A');
    expect(store().currentId).toBeNull();
    expect(store().highlightedId).toBe(id);
  });

  it('junta a digitação de um campo em um único passo do desfazer', () => {
    const id = add('A');
    store().updateNode(id, { code: 'AB' });
    store().updateNode(id, { code: 'ABC' });
    store().undo();
    expect(codes()).toEqual(['A']);
    store().redo();
    expect(codes()).toEqual(['ABC']);
  });

  it('separa os passos depois que a edição do campo termina', () => {
    const id = add('A');
    store().updateNode(id, { code: 'B' });
    store().endEditing();
    store().updateNode(id, { code: 'C' });
    store().undo();
    expect(codes()).toEqual(['B']);
  });

  it('ao remover o item aberto, sobe para o pai; desfazer traz tudo de volta', () => {
    const system = add('A');
    const position = add('B', 'P', system);
    add('C', 'A', position);
    store().setCurrent(position);
    store().removeNode(position);
    expect(codes()).toEqual(['A']);
    expect(store().currentId).toBe(system);
    store().undo();
    expect(codes()).toEqual(['A', 'B', 'C']);
  });

  it('ao remover outro item, continua no mesmo lugar', () => {
    const first = add('A');
    const second = add('B');
    store().setCurrent(first);
    store().removeNode(second);
    expect(store().currentId).toBe(first);
  });

  it('não registra nada quando a ação é inválida', () => {
    const asset = add('A', 'A');
    const { past } = store();
    store().addNode('S', asset, { code: 'B', description: 'B' });
    store().moveNodeTo(asset, asset);
    expect(codes()).toEqual(['A']);
    expect(store().past).toBe(past);
  });

  it('mantém layout e padrões ao começar um projeto novo', () => {
    add('A');
    store().setDefault('organization', 'ORG1');
    store().updateLayout({ delimiter: ';' });
    store().newProject();
    const { nodes, defaults, layout } = store().project;
    expect(nodes).toEqual([]);
    expect(defaults).toEqual({ organization: 'ORG1' });
    expect(layout.delimiter).toBe(';');
  });
});
