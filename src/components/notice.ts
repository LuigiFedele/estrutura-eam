import { create } from 'zustand';
import type { Project } from '../domain/project';

export interface Notice {
  text: string;
  /**
   * Projeto logo após a ação anunciada. O aviso só oferece "Desfazer" enquanto ele for
   * o atual; depois de outra edição, o botão desfaria a coisa errada.
   */
  undoableWhile?: Project;
}

const VISIBLE_MS = 7000;
let timer: ReturnType<typeof setTimeout> | undefined;

export const useNotice = create<{ notice: Notice | null }>()(() => ({ notice: null }));

export function dismissNotice(): void {
  clearTimeout(timer);
  useNotice.setState({ notice: null });
}

export function notify(notice: Notice): void {
  clearTimeout(timer);
  useNotice.setState({ notice });
  timer = setTimeout(dismissNotice, VISIBLE_MS);
}
