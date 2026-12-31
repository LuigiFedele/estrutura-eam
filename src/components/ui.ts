import { create } from 'zustand';

/* Estado só da interface: qual painel está aberto e se há um item sendo movido. */

export type SheetState =
  | { kind: 'menu' | 'project' | 'csv' | 'layout' | 'search' }
  | { kind: 'item'; id: string };

export const useUi = create<{ sheet: SheetState | null; movingId: string | null }>()(() => ({
  sheet: null,
  movingId: null,
}));

export const openSheet = (sheet: SheetState) => useUi.setState({ sheet });
export const closeSheet = () => useUi.setState({ sheet: null });

export const startMoving = (id: string) => useUi.setState({ sheet: null, movingId: id });
export const stopMoving = () => useUi.setState({ movingId: null });
