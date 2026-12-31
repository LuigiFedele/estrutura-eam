export const EQUIPMENT_TYPES = ['S', 'P', 'A'] as const;
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const TYPE_LABELS: Record<EquipmentType, string> = {
  S: 'Sistema',
  P: 'Posição',
  A: 'Ativo',
};

export const TYPE_PLURALS: Record<EquipmentType, string> = {
  S: 'Sistemas',
  P: 'Posições',
  A: 'Ativos',
};

/** Regras de hierarquia. Qualquer tipo também pode ficar na raiz (sem pai). */
export const ALLOWED_PARENTS: Record<EquipmentType, readonly EquipmentType[]> = {
  S: ['S', 'A'],
  P: ['S', 'P'],
  A: ['S', 'P', 'A'],
};

export interface Attributes {
  criticality?: string | undefined;
  class?: string | undefined;
  category?: string | undefined;
}

export interface EquipmentNode {
  id: string;
  type: EquipmentType;
  description: string;
  parentId: string | null;
  attributes: Attributes;
}

/** Classe, categoria e criticidade são códigos em maiúsculas no EAM. */
export function normalizeCode(code: string | undefined): string {
  return (code ?? '').trim().toUpperCase();
}
