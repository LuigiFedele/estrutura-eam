import { create } from 'zustand';

/* Estado só da interface: qual painel está aberto e se há um item sendo movido ou renomeado. */

export type SheetState =
  | { kind: 'menu' | 'project' | 'csv' | 'search' }
  | { kind: 'item'; id: string };

export interface Renaming {
  id: string;
  /** Nome de antes, para cancelar ou para quando o campo fica vazio. */
  original: string;
  /** O campo foi apagado; até digitar de novo, o item mantém o nome de antes. */
  isBlank: boolean;
  /** O teclado já estava aberto e deve continuar assim ao terminar. */
  keepsKeyboard: boolean;
}

interface UiState {
  sheet: SheetState | null;
  movingId: string | null;
  renaming: Renaming | null;
}

export const useUi = create<UiState>()(() => ({ sheet: null, movingId: null, renaming: null }));

/* Abrir um painel ou navegar (que fecha o painel) também termina a edição do nome. */
export const openSheet = (sheet: SheetState) => useUi.setState({ sheet, renaming: null });
export const closeSheet = () => useUi.setState({ sheet: null, renaming: null });

export const startMoving = (id: string) =>
  useUi.setState({ sheet: null, renaming: null, movingId: id });
export const stopMoving = () => useUi.setState({ movingId: null });

export const setRenaming = (renaming: Renaming | null) => useUi.setState({ renaming });
