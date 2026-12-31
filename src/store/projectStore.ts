import { create } from 'zustand';
import type { AttributeKey, Attributes, EquipmentNode, EquipmentType } from '../domain/equipment';
import { duplicateSubtree } from '../domain/codes';
import { createId, createProject } from '../domain/project';
import type { Project } from '../domain/project';
import {
  allowedTypesFor,
  canBeChildOf,
  findNode,
  moveAmongSiblings,
  moveNode,
  subtreeIds,
} from '../domain/tree';
import type { ExportFile, ExportLayout } from '../export/layout';

const HISTORY_LIMIT = 100;

interface ProjectState {
  project: Project;
  past: Project[];
  future: Project[];
  /** Campo em edição: teclas seguidas no mesmo campo viram um só passo do desfazer. */
  editing: string | null;
  /** Item aberto na tela, cujos filhos estão listados. `null` = a raiz do projeto. */
  currentId: string | null;
  /** Item recém-criado, copiado ou movido, para destacar na lista. */
  highlightedId: string | null;
  collapsed: ReadonlySet<string>;

  /** Troca o item aberto. A interface usa `goTo`/`goUp`, que cuidam do botão voltar. */
  setCurrent: (id: string | null) => void;
  setCollapsed: (id: string, collapsed: boolean) => void;

  addNode: (
    type: EquipmentType,
    parentId: string | null,
    values: Pick<EquipmentNode, 'code' | 'description'>,
  ) => void;
  duplicateNode: (id: string) => void;
  updateNode: (id: string, patch: Partial<Pick<EquipmentNode, 'code' | 'description'>>) => void;
  setNodeType: (id: string, type: EquipmentType) => void;
  setNodeAttribute: (id: string, key: AttributeKey, value: string) => void;
  removeNode: (id: string) => void;
  moveNodeTo: (id: string, parentId: string | null) => void;
  reorderNode: (id: string, offset: -1 | 1) => void;

  setName: (name: string) => void;
  setDefault: (key: AttributeKey, value: string) => void;
  updateLayout: (patch: Partial<ExportLayout>, editing?: string) => void;
  updateExportFile: (fileId: string, patch: Partial<ExportFile>, editing?: string) => void;

  /** Novo projeto mantendo layout e padrões, que são do EAM e não da estrutura. */
  newProject: () => void;
  openProject: (project: Project) => void;
  /** Recebe a versão salva por outra aba, sem criar passo no desfazer. */
  syncProject: (project: Project) => void;

  endEditing: () => void;
  undo: () => void;
  redo: () => void;
}

/** O que uma ação pode mudar: parte do projeto e, junto, a posição na tela. */
interface Change extends Partial<Pick<ProjectState, 'currentId' | 'highlightedId' | 'collapsed'>> {
  project: Partial<Project>;
}

const withAttribute = (attributes: Attributes, key: AttributeKey, value: string): Attributes => {
  const next = { ...attributes };
  if (value) next[key] = value;
  else delete next[key];
  return next;
};

const existing = (project: Project, id: string | null) => findNode(project.nodes, id)?.id ?? null;

export const useProjectStore = create<ProjectState>()((set) => {
  /**
   * Aplica uma mudança e registra o passo no histórico. A receita devolve `null`
   * quando não há nada a mudar, e então o estado fica intacto.
   */
  const change = (
    recipe: (state: ProjectState) => Change | null,
    editing: string | null = null,
  ) =>
    set((state) => {
      const result = recipe(state);
      if (!result) return state;
      const continues = editing !== null && editing === state.editing;
      return {
        ...result,
        project: { ...state.project, ...result.project },
        past: continues ? state.past : [...state.past, state.project].slice(-HISTORY_LIMIT),
        future: [],
        editing,
      };
    });

  const changeNode = (
    id: string,
    recipe: (node: EquipmentNode) => Partial<EquipmentNode>,
    editing?: string,
  ) =>
    change(
      ({ project: { nodes } }) => ({
        project: {
          nodes: nodes.map((node) => (node.id === id ? { ...node, ...recipe(node) } : node)),
        },
      }),
      editing,
    );

  return {
    project: createProject(),
    past: [],
    future: [],
    editing: null,
    currentId: null,
    highlightedId: null,
    collapsed: new Set(),

    setCurrent: (currentId) => set({ currentId, highlightedId: null, editing: null }),

    setCollapsed: (id, isCollapsed) =>
      set((state) => {
        const collapsed = new Set(state.collapsed);
        if (isCollapsed) collapsed.add(id);
        else collapsed.delete(id);
        return { collapsed };
      }),

    addNode: (type, parentId, { code, description }) =>
      change((state) => {
        const { nodes } = state.project;
        if (!canBeChildOf(type, findNode(nodes, parentId)?.type)) return null;
        const node = { id: createId(), type, code, description, parentId, attributes: {} };
        return { project: { nodes: [...nodes, node] }, highlightedId: node.id };
      }),

    duplicateNode: (id) =>
      change(({ project }) => {
        const result = duplicateSubtree(project.nodes, id, createId);
        return result && { project: { nodes: result.nodes }, highlightedId: result.copyId };
      }),

    updateNode: (id, patch) => changeNode(id, () => patch, `${id}:${Object.keys(patch).join()}`),

    setNodeType: (id, type) =>
      change(({ project: { nodes } }) => {
        if (!allowedTypesFor(nodes, id).includes(type)) return null;
        return {
          project: { nodes: nodes.map((node) => (node.id === id ? { ...node, type } : node)) },
        };
      }),

    setNodeAttribute: (id, key, value) =>
      changeNode(
        id,
        (node) => ({ attributes: withAttribute(node.attributes, key, value) }),
        `${id}:${key}`,
      ),

    removeNode: (id) =>
      change(({ project: { nodes }, currentId }) => {
        const node = findNode(nodes, id);
        if (!node) return null;
        const removed = subtreeIds(nodes, id);
        const losesCurrent = currentId !== null && removed.has(currentId);
        return {
          project: { nodes: nodes.filter((other) => !removed.has(other.id)) },
          currentId: losesCurrent ? node.parentId : currentId,
        };
      }),

    moveNodeTo: (id, parentId) =>
      change(({ project }) => {
        const nodes = moveNode(project.nodes, id, parentId);
        return nodes && { project: { nodes }, highlightedId: id };
      }),

    reorderNode: (id, offset) =>
      change(({ project }) => {
        const nodes = moveAmongSiblings(project.nodes, id, offset);
        return nodes && { project: { nodes } };
      }),

    setName: (name) => change(() => ({ project: { name } }), 'name'),

    setDefault: (key, value) =>
      change(
        ({ project }) => ({
          project: { defaults: withAttribute(project.defaults, key, value) },
        }),
        `default:${key}`,
      ),

    updateLayout: (patch, editing) =>
      change(({ project }) => ({ project: { layout: { ...project.layout, ...patch } } }), editing),

    updateExportFile: (fileId, patch, editing) =>
      change(({ project: { layout } }) => {
        const files = layout.files.map((file) =>
          file.id === fileId ? { ...file, ...patch } : file,
        );
        return { project: { layout: { ...layout, files } } };
      }, editing),

    newProject: () =>
      change(({ project: { layout, defaults } }) => ({
        project: { ...createProject(), layout, defaults },
        currentId: null,
        collapsed: new Set(),
      })),

    openProject: (project) =>
      change(() => ({ project, currentId: null, collapsed: new Set() })),

    syncProject: (project) =>
      set((state) => ({
        project,
        past: [],
        future: [],
        editing: null,
        currentId: existing(project, state.currentId),
      })),

    endEditing: () => set({ editing: null }),

    undo: () =>
      set((state) => {
        const previous = state.past.at(-1);
        if (!previous) return {};
        return {
          project: previous,
          past: state.past.slice(0, -1),
          future: [state.project, ...state.future],
          editing: null,
          currentId: existing(previous, state.currentId),
        };
      }),

    redo: () =>
      set((state) => {
        const [next, ...future] = state.future;
        if (!next) return {};
        return {
          project: next,
          past: [...state.past, state.project],
          future,
          editing: null,
          currentId: existing(next, state.currentId),
        };
      }),
  };
});
