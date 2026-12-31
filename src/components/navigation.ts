import { findNode } from '../domain/tree';
import { useProjectStore } from '../store/projectStore';
import { closeSheet } from './ui';

/*
 * Cada item aberto vira uma entrada no histórico do navegador. Assim o botão ou gesto
 * de voltar do celular volta um item, em vez de sair do app.
 */

interface HistoryEntry {
  nodeId: string | null;
  /** Item da entrada anterior, para "subir" virar "voltar" quando dá no mesmo. */
  previousId?: string | null;
}

const currentEntry = () => (history.state as HistoryEntry | null) ?? { nodeId: null };

function show(id: string | null): void {
  const { project, currentId, setCurrent } = useProjectStore.getState();
  const target = findNode(project.nodes, id)?.id ?? null;
  if (target !== currentId) setCurrent(target);
}

export function goTo(id: string | null, options: { replace?: boolean } = {}): void {
  closeSheet();
  const { currentId } = useProjectStore.getState();
  if (id === currentId) return;
  if (!options.replace) {
    const entry: HistoryEntry = { nodeId: id, previousId: currentId };
    history.pushState(entry, '');
  }
  show(id);
}

export function goUp(): void {
  const { project, currentId } = useProjectStore.getState();
  const parentId = findNode(project.nodes, currentId)?.parentId ?? null;
  if (currentEntry().previousId === parentId) history.back();
  else goTo(parentId, { replace: true });
}

/** Chamado uma vez na abertura, depois de carregar o projeto. */
export function startNavigation(): void {
  show(currentEntry().nodeId); // recarregar a página mantém o lugar

  window.addEventListener('popstate', () => {
    closeSheet();
    show(currentEntry().nodeId);
  });

  // Remover, desfazer ou abrir outro projeto também pode trocar o item aberto.
  const sync = () => {
    const { currentId } = useProjectStore.getState();
    if (currentEntry().nodeId !== currentId) {
      history.replaceState({ ...currentEntry(), nodeId: currentId }, '');
    }
  };
  sync();
  useProjectStore.subscribe(sync);
}
