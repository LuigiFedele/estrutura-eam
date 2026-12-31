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
  S: ['S'],
  P: ['S', 'P'],
  A: ['S', 'P', 'A'],
};

export const ATTRIBUTE_KEYS = [
  'organization',
  'department',
  'status',
  'class',
  'category',
  'commissionDate',
  'manufacturer',
  'model',
  'serialNumber',
] as const;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];
export type Attributes = Partial<Record<AttributeKey, string>>;

interface AttributeDefinition {
  label: string;
  /** Tipos em que o campo aparece no formulário e é exportado. */
  types: readonly EquipmentType[];
  /** Pode ter um valor padrão no projeto, herdado por quem deixar em branco. */
  hasDefault: boolean;
  inputType?: 'date';
}

export const ATTRIBUTES: Record<AttributeKey, AttributeDefinition> = {
  organization: { label: 'Organização', types: EQUIPMENT_TYPES, hasDefault: true },
  department: { label: 'Departamento', types: EQUIPMENT_TYPES, hasDefault: true },
  status: { label: 'Status', types: EQUIPMENT_TYPES, hasDefault: true },
  class: { label: 'Classe', types: EQUIPMENT_TYPES, hasDefault: false },
  category: { label: 'Categoria', types: EQUIPMENT_TYPES, hasDefault: false },
  commissionDate: {
    label: 'Data de comissionamento',
    types: EQUIPMENT_TYPES,
    hasDefault: true,
    inputType: 'date',
  },
  manufacturer: { label: 'Fabricante', types: ['A'], hasDefault: false },
  model: { label: 'Modelo', types: ['A'], hasDefault: false },
  serialNumber: { label: 'Número de série', types: ['A'], hasDefault: false },
};

export interface EquipmentNode {
  id: string;
  type: EquipmentType;
  code: string;
  description: string;
  parentId: string | null;
  attributes: Attributes;
}

/** O EAM trabalha com códigos em maiúsculas; o texto digitado fica intacto no estado. */
export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Valor efetivo de um atributo: o do próprio item ou, se vazio, o padrão do projeto. */
export function resolveAttribute(
  node: EquipmentNode,
  key: AttributeKey,
  defaults: Attributes,
): string {
  const definition = ATTRIBUTES[key];
  if (!definition.types.includes(node.type)) return '';
  const own = node.attributes[key]?.trim();
  if (own) return own;
  return definition.hasDefault ? (defaults[key]?.trim() ?? '') : '';
}
