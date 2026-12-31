import { TYPE_LABELS } from './equipment';
import type { EquipmentNode } from './equipment';
import type { Project } from './project';
import { canBeChildOf } from './tree';

/** Limite usual da descrição de equipamentos no EAM; passar dele gera só um aviso. */
export const DESCRIPTION_MAX_LENGTH = 80;

export interface Issue {
  nodeId: string;
  severity: 'error' | 'warning';
  message: string;
}

export function describeNode(node: EquipmentNode): string {
  return node.description.trim() || `${TYPE_LABELS[node.type]} sem descrição`;
}

export function validateProject({ nodes }: Pick<Project, 'nodes'>): Issue[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return nodes.flatMap((node) => {
    const issues: Issue[] = [];
    const report = (severity: Issue['severity'], message: string) =>
      issues.push({ nodeId: node.id, severity, message });
    const { length } = node.description.trim();

    if (length === 0) report('error', 'Descrição não preenchida');
    else if (length > DESCRIPTION_MAX_LENGTH) {
      report('warning', `Descrição com ${length} caracteres (o usual é até ${DESCRIPTION_MAX_LENGTH})`);
    }

    const parent = node.parentId === null ? undefined : byId.get(node.parentId);
    if (!canBeChildOf(node.type, parent?.type)) {
      report('error', `${TYPE_LABELS[node.type]} não pode ficar abaixo de ${TYPE_LABELS[parent!.type]}`);
    }
    return issues;
  });
}
