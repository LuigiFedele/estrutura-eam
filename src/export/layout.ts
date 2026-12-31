import { ATTRIBUTES, ATTRIBUTE_KEYS, EQUIPMENT_TYPES, TYPE_LABELS } from '../domain/equipment';
import type { AttributeKey, EquipmentType } from '../domain/equipment';
import { normalizeText } from '../domain/tree';
import { detectDelimiter, parseCsv } from './csv';
import type { Delimiter } from './csv';

/*
 * O Import Utility usa um modelo gerado pelo próprio EAM, e as colunas mudam
 * conforme a tela e a instalação. Por isso o layout é um dado do projeto: as linhas
 * de cabeçalho saem iguais às do modelo e cada coluna aponta para uma origem.
 */

export const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

export const COLUMN_SOURCES = [
  'empty',
  'constant',
  'code',
  'description',
  'type',
  ...ATTRIBUTE_KEYS,
  'parentCode',
  'parentType',
  'parentOrganization',
  'parentSystem',
  'parentPosition',
  'parentAsset',
] as const;
export type ColumnSource = (typeof COLUMN_SOURCES)[number];

export const SOURCE_LABELS: Record<ColumnSource, string> = {
  empty: '(deixar vazia)',
  constant: 'Valor fixo…',
  code: 'Código (gerado)',
  description: 'Descrição',
  type: 'Tipo (S/P/A)',
  ...(Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [key, ATTRIBUTES[key].label])) as Record<
    AttributeKey,
    string
  >),
  parentCode: 'Código do pai',
  parentType: 'Tipo do pai (S/P/A)',
  parentOrganization: 'Organização do pai',
  parentSystem: 'Código do pai, se for Sistema',
  parentPosition: 'Código do pai, se for Posição',
  parentAsset: 'Código do pai, se for Ativo',
};

export interface ExportColumn {
  source: ColumnSource;
  /** Usado só quando `source` é `constant`. */
  constant: string;
}

export interface ExportFile {
  id: string;
  name: string;
  types: EquipmentType[];
  /** `false` enquanto o arquivo usa o cabeçalho provisório do app. */
  fromTemplate: boolean;
  /** Primeiras linhas do modelo; só as `headerRowCount` iniciais vão para o CSV. */
  templateRows: string[][];
  headerRowCount: number;
  columns: ExportColumn[];
}

export interface ExportLayout {
  delimiter: Delimiter;
  dateFormat: DateFormat;
  /** Marca UTF-8 no início do arquivo: ajuda o Excel com acentos. */
  bom: boolean;
  files: ExportFile[];
}

const PROVISIONAL_SOURCES: ColumnSource[] = [
  'code',
  'description',
  'organization',
  'type',
  'department',
  'status',
  'class',
  'category',
  'commissionDate',
  'manufacturer',
  'model',
  'serialNumber',
  'parentCode',
  'parentType',
];

function createProvisionalFile(id: string, name: string, types: EquipmentType[]): ExportFile {
  const sources = PROVISIONAL_SOURCES.filter(
    (source) =>
      !(source in ATTRIBUTES) ||
      types.some((type) => ATTRIBUTES[source as AttributeKey].types.includes(type)),
  );
  return {
    id,
    name,
    types,
    fromTemplate: false,
    templateRows: [sources.map((source) => (source === 'code' ? 'Código' : SOURCE_LABELS[source]))],
    headerRowCount: 1,
    columns: sources.map((source) => ({ source, constant: '' })),
  };
}

/** Um único CSV com todos os tipos. */
export function createSingleFile(): ExportFile[] {
  return [createProvisionalFile('all', 'estrutura', [...EQUIPMENT_TYPES])];
}

/** Um CSV por tela do EAM, numerados na ordem de importação. */
export function createFilePerType(): ExportFile[] {
  return EQUIPMENT_TYPES.map((type, i) =>
    createProvisionalFile(type, `${i + 1}-${normalizeText(TYPE_LABELS[type])}`, [type]),
  );
}

export function createDefaultLayout(): ExportLayout {
  return { delimiter: ',', dateFormat: 'DD/MM/YYYY', bom: false, files: createSingleFile() };
}

/**
 * Nomes que identificam cada origem sem ambiguidade, comparados sem acento, espaço
 * ou pontuação. É só uma sugestão inicial: o mapeamento é conferido na tela.
 */
const HEADER_ALIASES: Partial<Record<ColumnSource, string[]>> = {
  code: ['codigo', 'code', 'objcode', 'equipment', 'equipmentno', 'equipamento'],
  description: ['descricao', 'description', 'objdesc', 'equipmentdesc'],
  type: ['tipo', 'type', 'objobtype', 'equipmenttype', 'tipospa'],
  organization: ['organizacao', 'organization', 'org', 'objorg'],
  department: ['departamento', 'department', 'objmrc'],
  status: ['status', 'estado', 'objstatus', 'assetstatus'],
  class: ['classe', 'class', 'objclass'],
  category: ['categoria', 'category', 'objcategory'],
  commissionDate: ['datadecomissionamento', 'commissiondate', 'objcommiss'],
  manufacturer: ['fabricante', 'manufacturer', 'objmanufact'],
  model: ['modelo', 'model', 'objmanufactmodel'],
  serialNumber: ['numerodeserie', 'serialnumber', 'objserialno'],
  parentCode: ['codigodopai', 'parent', 'pai', 'objparent', 'parentequipment'],
  parentType: ['tipodopai', 'parenttype', 'tipodopaispa'],
  parentSystem: ['primarysystem', 'sistemaprimario', 'sistemaprincipal', 'parentsystem'],
  parentPosition: ['parentposition', 'posicaopai'],
  parentAsset: ['parentasset', 'ativopai'],
};

/**
 * "Position" é o próprio código no modelo da tela de Posições, mas é o pai no da
 * tela de Ativos. Só dá para decidir quando o arquivo tem um único tipo.
 */
const TYPE_ALIASES: Record<EquipmentType, { names: string[]; asParent: ColumnSource }> = {
  S: { names: ['system', 'sistema'], asParent: 'parentSystem' },
  P: { names: ['position', 'posicao'], asParent: 'parentPosition' },
  A: { names: ['asset', 'ativo'], asParent: 'parentAsset' },
};

export function suggestSource(
  headers: readonly string[],
  fileTypes: readonly EquipmentType[],
): ColumnSource {
  const keys = headers.map((header) => normalizeText(header).replace(/[^a-z0-9]/g, ''));
  if (fileTypes.length === 1) {
    const named = EQUIPMENT_TYPES.find((type) =>
      keys.some((key) => TYPE_ALIASES[type].names.includes(key)),
    );
    if (named) return named === fileTypes[0] ? 'code' : TYPE_ALIASES[named].asParent;
  }
  const match = Object.entries(HEADER_ALIASES).find(([, aliases]) =>
    keys.some((key) => aliases.includes(key)),
  );
  return (match?.[0] as ColumnSource | undefined) ?? 'empty';
}

const MAX_TEMPLATE_ROWS = 10;
/** Um modelo vazio só tem cabeçalho; acima disto supomos que o arquivo já traz dados. */
const MAX_GUESSED_HEADER_ROWS = 4;

/** Lê um modelo em CSV e sugere o mapeamento das colunas. */
export function readTemplate(
  content: string,
  fileTypes: readonly EquipmentType[],
): Pick<ExportFile, 'templateRows' | 'headerRowCount' | 'columns' | 'fromTemplate'> & {
  delimiter: Delimiter;
} {
  if (content.startsWith('PK') || content.includes('\0')) {
    throw new Error('Este arquivo é uma planilha do Excel. Abra e salve como CSV antes de carregar.');
  }
  const text = content.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows = parseCsv(text, delimiter);
  while (rows.length > 0 && rows.at(-1)!.every((cell) => cell.trim() === '')) rows.pop();
  if (rows.length === 0) throw new Error('O arquivo de modelo está vazio.');

  const headerRowCount = rows.length <= MAX_GUESSED_HEADER_ROWS ? rows.length : 1;
  const templateRows = rows.slice(0, MAX_TEMPLATE_ROWS);
  const width = Math.max(...templateRows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, column) => ({
    source: suggestSource(
      templateRows.slice(0, headerRowCount).map((row) => row[column] ?? ''),
      fileTypes,
    ),
    constant: '',
  }));
  return { templateRows, headerRowCount, columns, fromTemplate: true, delimiter };
}
