import { create } from 'zustand';
import type { Project } from '../domain/project';
import { useProjectStore } from '../store/projectStore';
import { parseProject } from './projectSchema';

/*
 * Salvamento automático no navegador. Para guardar na nuvem no futuro, este é o
 * único arquivo que precisa mudar: o resto do app não sabe onde o projeto fica.
 */

const STORAGE_KEY = 'structure-eam:project';
const UNREADABLE_KEY = 'structure-eam:unreadable';
const SAVE_DELAY_MS = 300;

type SaveStatus =
  | { kind: 'saved' }
  | { kind: 'saving' }
  | { kind: 'error'; message: string };

export const useSaveStatus = create<{ status: SaveStatus }>()(() => ({
  status: { kind: 'saved' },
}));

const setStatus = (status: SaveStatus) => useSaveStatus.setState({ status });

let persistenceRequested = false;

/** Pede ao navegador para não apagar os dados sozinho quando faltar espaço no aparelho. */
function requestPersistence(): void {
  if (persistenceRequested) return;
  persistenceRequested = true;
  navigator.storage?.persist?.().catch(() => undefined);
}

/** Carrega o projeto salvo e passa a gravar cada alteração. Chamado uma vez, na abertura. */
export function startAutosave(): void {
  let pending: ReturnType<typeof setTimeout> | undefined;
  let stored: Project | undefined;

  const adopt = (project: Project) => {
    stored = project;
    useProjectStore.getState().syncProject(project);
  };

  const save = () => {
    clearTimeout(pending);
    pending = undefined;
    const { project } = useProjectStore.getState();
    if (project === stored) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
      stored = project;
      setStatus({ kind: 'saved' });
      requestPersistence();
    } catch {
      setStatus({
        kind: 'error',
        message: 'O navegador não conseguiu salvar. Use "Salvar arquivo" para não perder o trabalho.',
      });
    }
  };

  try {
    const json = localStorage.getItem(STORAGE_KEY);
    if (json !== null) {
      try {
        adopt(parseProject(json));
      } catch {
        // Guarda uma cópia: o próximo salvamento vai sobrescrever o original.
        localStorage.setItem(UNREADABLE_KEY, json);
        setStatus({
          kind: 'error',
          message: `O projeto salvo não pôde ser lido. Uma cópia ficou no navegador, em "${UNREADABLE_KEY}".`,
        });
      }
    }
  } catch {
    setStatus({
      kind: 'error',
      message: 'O armazenamento do navegador está bloqueado. Use "Salvar arquivo" para guardar o trabalho.',
    });
  }

  useProjectStore.subscribe((state, previous) => {
    if (state.project === previous.project || state.project === stored) return;
    clearTimeout(pending);
    pending = setTimeout(save, SAVE_DELAY_MS);
    if (useSaveStatus.getState().status.kind !== 'error') setStatus({ kind: 'saving' });
  });

  // Não perde os últimos milissegundos de digitação ao fechar ou trocar de aba.
  const flush = () => {
    if (pending !== undefined) save();
  };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY || event.newValue === null) return;
    try {
      const project = parseProject(event.newValue);
      clearTimeout(pending);
      pending = undefined;
      adopt(project);
      setStatus({ kind: 'saved' });
    } catch {
      // Outra aba com versão incompatível: mantém o que está aberto aqui.
    }
  });
}
