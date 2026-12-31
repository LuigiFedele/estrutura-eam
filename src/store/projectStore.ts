import { create } from 'zustand';
import type { Attributes, EquipmentNode, EquipmentType } from '../domain/equipment';
import { assignIds } from '../domain/ids';
import { createId, createNextProject, createProject } from '../domain/project';
import type { EamSettings, Project } from '../domain/project';
import {
  allowedTypesFor,
  canBeChildOf,
  duplicateSubtree,
  findNode,
  moveAmongSiblings,
  moveNode,
  subtreeIds,
} from '../domain/tree';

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

  addNode: (values: Pick<EquipmentNode, 'type' | 'parentId' | 'description'>) => void;
  duplicateNode: (id: string) => void;
  setNodeDescription: (id: string, description: string) => void;
  setNodeType: (id: string, type: EquipmentType) => void;
  setNodeAttributes: (id: string, patch: Attributes) => void;
  removeNode: (id: string) => void;
  moveNodeTo: (id: string, parentId: string | null) => void;
  reorderNode: (id: string, offset: -1 | 1) => void;

  setName: (name: string) => void;
  setDefaultCriticality: (criticality: string) => void;
  updateEam: (patch: Partial<EamSettings>) => void;
  updateCsv: (patch: Partial<Project['csv']>) => void;

  /** Fixa os IDs do CSV que está sendo gerado. Não entra no desfazer. */
  issueIds: () => void;
  /** Esquece os IDs já gerados, para numerar tudo de novo. */
  resetIds: () => void;

  /** Novo projeto com as mesmas configurações, continuando a numeração. */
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

    addNode: (values) =>
      change((state) => {
        const { nodes } = state.project;
        if (!canBeChildOf(values.type, findNode(nodes, values.parentId)?.type)) return null;
        const node = { ...values, id: createId(), attributes: {} };
        return { project: { nodes: [...nodes, node] }, highlightedId: node.id };
      }),

    duplicateNode: (id) =>
      change(({ project }) => {
        const result = duplicateSubtree(project.nodes, id, createId);
        return result && { project: { nodes: result.nodes }, highlightedId: result.copyId };
      }),

    setNodeDescription: (id, description) =>
      changeNode(id, () => ({ description }), `${id}:description`),

    setNodeType: (id, type) =>
      change(({ project: { nodes } }) => {
        if (!allowedTypesFor(nodes, id).includes(type)) return null;
        return {
          project: { nodes: nodes.map((node) => (node.id === id ? { ...node, type } : node)) },
        };
      }),

    setNodeAttributes: (id, patch) =>
      changeNode(
        id,
        (node) => ({ attributes: { ...node.attributes, ...patch } }),
        `${id}:${Object.keys(patch).join()}`,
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

    setDefaultCriticality: (criticality) =>
      change(() => ({ project: { defaults: { criticality } } }), 'criticality'),

    updateEam: (patch) =>
      change(
        ({ project }) => ({ project: { eam: { ...project.eam, ...patch } } }),
        `eam:${Object.keys(patch).join()}`,
      ),

    updateCsv: (patch) => change(({ project }) => ({ project: { csv: { ...project.csv, ...patch } } })),

    issueIds: () =>
      set((state) => {
        const issued = assignIds(state.project);
        // Vale também para as versões do desfazer: voltar atrás não pode "desemitir" um ID.
        const withIssued = (project: Project): Project => ({
          ...project,
          issuedIds: { ...project.issuedIds, ...issued },
        });
        return {
          project: withIssued(state.project),
          past: state.past.map(withIssued),
          future: state.future.map(withIssued),
        };
      }),

    resetIds: () => change(() => ({ project: { issuedIds: {} } })),

    newProject: () =>
      change(({ project }) => ({
        project: createNextProject(project),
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
