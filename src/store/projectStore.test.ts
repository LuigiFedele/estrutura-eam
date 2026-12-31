import { beforeEach, describe, expect, it } from 'vitest';
import { createProject } from '../domain/project';
import { useProjectStore } from './projectStore';

const store = () => useProjectStore.getState();
const codes = () => store().project.nodes.map((node) => node.code);

describe('projectStore', () => {
  beforeEach(() => store().syncProject(createProject()));

  const add = (code: string) => {
    store().addNode('S', null);
    store().updateNode(store().selectedId!, { code });
    return store().selectedId!;
  };

  it('junta a digitação de um campo em um único passo do desfazer', () => {
    const id = add('A');
    store().updateNode(id, { code: 'AB' });
    store().updateNode(id, { code: 'ABC' });
    store().undo();
    expect(codes()).toEqual(['']);
    store().redo();
    expect(codes()).toEqual(['ABC']);
  });

  it('separa os passos depois que a edição do campo termina', () => {
    const id = add('A');
    store().endEditing();
    store().updateNode(id, { code: 'B' });
    store().undo();
    expect(codes()).toEqual(['A']);
  });

  it('remove a subárvore, seleciona o vizinho e desfaz', () => {
    const first = add('A');
    store().addNode('P', first);
    const second = add('B');
    store().removeNode(first);
    expect(codes()).toEqual(['B']);
    expect(store().selectedId).toBe(second);
    store().undo();
    expect(codes()).toEqual(['A', '', 'B']);
  });

  it('cria o irmão logo abaixo, com o mesmo tipo e pai', () => {
    const first = add('A');
    add('B');
    store().addSibling(first);
    expect(codes()).toEqual(['A', '', 'B']);
    expect(store().selectedId).toBe(store().project.nodes[1]!.id);
  });

  it('não cria filhos em hierarquia inválida', () => {
    store().addNode('A', null);
    const asset = store().selectedId!;
    store().addNode('S', asset);
    expect(store().project.nodes).toHaveLength(1);
    expect(store().selectedId).toBe(asset);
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
