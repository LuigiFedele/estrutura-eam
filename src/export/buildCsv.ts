import { EQUIPMENT_TYPES, TYPE_PLURALS, normalizeCode } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { assignIds } from '../domain/ids';
import type { Project } from '../domain/project';
import { listInIdOrder } from '../domain/tree';
import { stringifyCsv } from './csv';

export interface CsvTable {
  /** Complemento do nome do arquivo; vazio quando há um só. */
  name: string;
  header: readonly string[];
  rows: string[][];
}

const LIST_HEADER = [
  'Parent ID',
  'Parent category',
  'ID',
  'Description',
  'Category',
  'Criticidade',
  'Classe',
  'Categoria',
] as const;

const PER_TYPE_NAMES: Record<EquipmentType, { parentCode: string; code: string; owner: string }> = {
  S: { parentCode: 'Código de sistema', code: 'Sistema', owner: 'Organização do sistema' },
  P: { parentCode: 'Código de posição', code: 'Posição', owner: 'Organização da posição' },
  A: { parentCode: 'Código de ativo', code: 'Ativo', owner: 'Organização do ativo' },
};

const perTypeHeader = (type: EquipmentType) => {
  const { parentCode, code, owner } = PER_TYPE_NAMES[type];
  return [
    parentCode,
    'Parent category',
    code,
    'Descrição',
    'Tipo',
    'Código secundário',
    owner,
    'Data de início de operação',
    'Departamento',
    'Organização',
    'Status',
    'Estado',
    'Organização secundária',
    'Nível crítico',
  ];
};

/** `2026-01-27` → `27/01/2026`. */
function formatDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('/');
}

interface ExportedItem {
  node: EquipmentNode;
  id: string;
  parentId: string;
  parentType: string;
  criticality: string;
}

/** Itens na ordem dos IDs, em que o pai sempre vem antes dos filhos. */
function listItems({ nodes, defaults, eam, issuedIds }: Project): ExportedItem[] {
  const ids = assignIds({ nodes, eam, issuedIds });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const eamParentId = eam.parentId.trim();
  return listInIdOrder(nodes).map((node) => {
    const parent = node.parentId === null ? undefined : byId.get(node.parentId);
    return {
      node,
      id: String(ids[node.id]),
      parentId: parent ? String(ids[parent.id]) : eamParentId,
      parentType: parent?.type ?? (eamParentId ? eam.parentType : ''),
      criticality: normalizeCode(node.attributes.criticality) || normalizeCode(defaults.criticality),
    };
  });
}

/** Conteúdo do CSV no formato escolhido. Tabelas sem nenhum item são omitidas. */
export function buildTables(project: Project): CsvTable[] {
  const items = listItems(project);
  if (project.csv.format === 'list') {
    const rows = items.map(({ node, id, parentId, parentType, criticality }) => [
      parentId,
      parentType,
      id,
      node.description.trim(),
      node.type,
      criticality,
      normalizeCode(node.attributes.class),
      normalizeCode(node.attributes.category),
    ]);
    return rows.length > 0 ? [{ name: '', header: LIST_HEADER, rows }] : [];
  }

  const { eam } = project;
  const organization = eam.organization.trim();
  return EQUIPMENT_TYPES.map((type, i) => ({
    name: `${i + 1} ${TYPE_PLURALS[type]}`, // o número indica a ordem de importação
    header: perTypeHeader(type),
    rows: items
      .filter(({ node }) => node.type === type)
      .map(({ node, id, parentId, parentType, criticality }) => [
        parentId,
        parentType,
        id,
        node.description.trim(),
        type,
        id,
        organization,
        formatDate(eam.startDate),
        eam.department.trim(),
        organization,
        eam.status.trim(),
        eam.condition.trim(),
        organization,
        criticality,
      ]),
  })).filter(({ rows }) => rows.length > 0);
}

export function buildCsvFiles(project: Project): { fileName: string; content: string }[] {
  const { delimiter, bom } = project.csv;
  return buildTables(project).map(({ name, header, rows }) => {
    const csv = stringifyCsv([header, ...rows], delimiter);
    return {
      fileName: `${[project.name.trim() || 'estrutura', name].filter(Boolean).join(' - ')}.csv`,
      content: bom ? `\uFEFF${csv}` : csv, // a marca ajuda o Excel com os acentos
    };
  });
}
