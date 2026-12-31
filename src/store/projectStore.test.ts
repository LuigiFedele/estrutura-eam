import { beforeEach, describe, expect, it } from 'vitest';
import type { EquipmentType } from '../domain/equipment';
import { createProject } from '../domain/project';
import { useProjectStore } from './projectStore';

const store = () => useProjectStore.getState();
const items = () => store().project.nodes.map((node) => node.description);

describe('projectStore', () => {
  beforeEach(() => {
    store().syncProject(createProject());
    store().setCurrent(null);
  });

  const add = (description: string, type: EquipmentType = 'S', parentId: string | null = null) => {
    store().addNode(type, parentId, description);
    return store().project.nodes.at(-1)!.id;
  };

  it('cria sem sair do lugar e destaca o item novo', () => {
    const id = add('A');
    expect(store().currentId).toBeNull();
    expect(store().highlightedId).toBe(id);
  });

  it('junta a digitação de um campo em um único passo do desfazer', () => {
    const id = add('A');
    store().setNodeDescription(id, 'AB');
    store().setNodeDescription(id, 'ABC');
    store().undo();
    expect(items()).toEqual(['A']);
    store().redo();
    expect(items()).toEqual(['ABC']);
  });

  it('separa os passos depois que a edição do campo termina', () => {
    const id = add('A');
    store().setNodeDescription(id, 'B');
    store().endEditing();
    store().setNodeDescription(id, 'C');
    store().undo();
    expect(items()).toEqual(['B']);
  });

  it('ao remover o item aberto, sobe para o pai; desfazer traz tudo de volta', () => {
    const system = add('A');
    const position = add('B', 'P', system);
    add('C', 'A', position);
    store().setCurrent(position);
    store().removeNode(position);
    expect(items()).toEqual(['A']);
    expect(store().currentId).toBe(system);
    store().undo();
    expect(items()).toEqual(['A', 'B', 'C']);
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
    store().addNode('S', asset, 'B');
    store().moveNodeTo(asset, asset);
    expect(items()).toEqual(['A']);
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
