import { generateCodes } from '../domain/codes';
import { resolveAttribute } from '../domain/equipment';
import type { EquipmentNode } from '../domain/equipment';
import type { Project } from '../domain/project';
import { flattenTree, indexChildren } from '../domain/tree';
import { stringifyCsv } from './csv';
import type { DateFormat, ExportColumn, ExportFile } from './layout';

export function formatDate(isoDate: string, format: DateFormat): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match as unknown as [string, string, string, string];
  return format.replace('YYYY', year).replace('MM', month).replace('DD', day);
}

function columnValue(
  { source, constant }: ExportColumn,
  node: EquipmentNode,
  parent: EquipmentNode | undefined,
  project: Project,
  codes: ReadonlyMap<string, string>,
): string {
  const parentCode = parent ? codes.get(parent.id)! : '';

  switch (source) {
    case 'empty':
      return '';
    case 'constant':
      return constant;
    case 'code':
      return codes.get(node.id)!;
    case 'description':
      return node.description.trim();
    case 'type':
      return node.type;
    case 'parentCode':
      return parentCode;
    case 'parentType':
      return parent?.type ?? '';
    case 'parentOrganization':
      return parent ? resolveAttribute(parent, 'organization', project.defaults) : '';
    case 'parentSystem':
      return parent?.type === 'S' ? parentCode : '';
    case 'parentPosition':
      return parent?.type === 'P' ? parentCode : '';
    case 'parentAsset':
      return parent?.type === 'A' ? parentCode : '';
    case 'commissionDate':
      return formatDate(resolveAttribute(node, source, project.defaults), project.layout.dateFormat);
    default:
      return resolveAttribute(node, source, project.defaults);
  }
}

/** Linhas de dados de um arquivo, com cada pai antes dos seus filhos. */
export function buildDataRows(project: Project, file: ExportFile): string[][] {
  const byId = new Map(project.nodes.map((node) => [node.id, node]));
  const codes = generateCodes(project);
  return flattenTree(indexChildren(project.nodes))
    .filter(({ node }) => file.types.includes(node.type))
    .map(({ node }) => {
      const parent = node.parentId === null ? undefined : byId.get(node.parentId);
      return file.columns.map((column) => columnValue(column, node, parent, project, codes));
    });
}

export function buildHeaderRows(file: ExportFile): string[][] {
  return file.templateRows
    .slice(0, file.headerRowCount)
    .map((row) => file.columns.map((_, column) => row[column] ?? ''));
}

export interface GeneratedFile {
  fileName: string;
  content: string;
}

/** Gera os CSVs do projeto; arquivos sem nenhum equipamento são omitidos. */
export function buildCsvFiles(project: Project): GeneratedFile[] {
  const { delimiter, bom, files } = project.layout;
  return files.flatMap((file) => {
    const rows = buildDataRows(project, file);
    if (rows.length === 0) return [];
    const csv = stringifyCsv([...buildHeaderRows(file), ...rows], delimiter);
    return [{ fileName: `${file.name}.csv`, content: bom ? `\uFEFF${csv}` : csv }];
  });
}
