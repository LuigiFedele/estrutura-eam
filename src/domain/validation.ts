import { TYPE_LABELS, normalizeCode } from './equipment';
import type { EquipmentNode } from './equipment';
import { isValidFirstId } from './ids';
import type { Project } from './project';
import { canBeChildOf } from './tree';

/** Limite usual da descrição de equipamentos no EAM; passar dele gera só um aviso. */
export const DESCRIPTION_MAX_LENGTH = 80;

export interface Issue {
  /** `null` = algo a preencher no projeto, não em um item. */
  nodeId: string | null;
  severity: 'error' | 'warning';
  message: string;
}

export function describeNode(node: EquipmentNode): string {
  return node.description.trim() || `${TYPE_LABELS[node.type]} sem descrição`;
}

export function validateProject({
  nodes,
  defaults,
  eam,
  csv,
}: Pick<Project, 'nodes' | 'defaults' | 'eam' | 'csv'>): Issue[] {
  const issues: Issue[] = [];
  const report = (nodeId: string | null, severity: Issue['severity'], message: string) =>
    issues.push({ nodeId, severity, message });

  if (!isValidFirstId(eam.firstId)) report(null, 'error', 'Informe o primeiro ID (só números)');
  if (csv.format === 'perType') {
    if (!eam.organization.trim()) report(null, 'error', 'Informe a organização');
    if (!eam.startDate) report(null, 'error', 'Informe a data de início de operação');
  }

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const rootParentType = eam.parentId.trim() ? eam.parentType : undefined;
  for (const node of nodes) {
    const { length } = node.description.trim();
    if (length === 0) report(node.id, 'error', 'Descrição não preenchida');
    else if (length > DESCRIPTION_MAX_LENGTH) {
      report(
        node.id,
        'warning',
        `Descrição com ${length} caracteres (o usual é até ${DESCRIPTION_MAX_LENGTH})`,
      );
    }

    const parentType = node.parentId === null ? rootParentType : byId.get(node.parentId)?.type;
    if (!canBeChildOf(node.type, parentType)) {
      report(
        node.id,
        'error',
        `${TYPE_LABELS[node.type]} não pode ficar abaixo de ${TYPE_LABELS[parentType!]}`,
      );
    }
  }

  const withoutCriticality = normalizeCode(defaults.criticality)
    ? 0
    : nodes.filter((node) => !normalizeCode(node.attributes.criticality)).length;
  if (withoutCriticality > 0) {
    report(
      null,
      'warning',
      withoutCriticality === 1 ? '1 item sem criticidade' : `${withoutCriticality} itens sem criticidade`,
    );
  }
  return issues;
}
