import { TYPE_LABELS, normalizeCode, resolveAttribute } from './equipment';
import type { EquipmentNode } from './equipment';
import type { Project } from './project';
import { canBeChildOf } from './tree';

/** Limites usuais do cadastro de equipamentos do EAM; passar deles gera só um aviso. */
export const CODE_MAX_LENGTH = 30;
export const DESCRIPTION_MAX_LENGTH = 80;

export interface Issue {
  nodeId: string;
  severity: 'error' | 'warning';
  message: string;
}

export function describeNode(node: EquipmentNode): string {
  return normalizeCode(node.code) || node.description.trim() || `${TYPE_LABELS[node.type]} sem código`;
}

/** Diz se um novo item, na organização padrão, repetiria um código já cadastrado. */
export function isCodeTaken(
  { nodes, defaults }: Pick<Project, 'nodes' | 'defaults'>,
  code: string,
): boolean {
  const wanted = normalizeCode(code);
  const organization = defaults.organization?.trim() ?? '';
  return (
    wanted !== '' &&
    nodes.some(
      (node) =>
        normalizeCode(node.code) === wanted &&
        resolveAttribute(node, 'organization', defaults) === organization,
    )
  );
}

export function validateProject({ nodes, defaults }: Pick<Project, 'nodes' | 'defaults'>): Issue[] {
  const issues: Issue[] = [];
  const byId = new Map(nodes.map((node) => [node.id, node]));

  // No EAM o código é único por organização, qualquer que seja o tipo.
  const uniqueKey = (node: EquipmentNode) =>
    JSON.stringify([resolveAttribute(node, 'organization', defaults), normalizeCode(node.code)]);
  const occurrences = new Map<string, number>();
  for (const node of nodes) {
    occurrences.set(uniqueKey(node), (occurrences.get(uniqueKey(node)) ?? 0) + 1);
  }

  for (const node of nodes) {
    const report = (severity: Issue['severity'], message: string) =>
      issues.push({ nodeId: node.id, severity, message });
    const code = normalizeCode(node.code);
    const description = node.description.trim();

    if (!code) report('error', 'Código não preenchido');
    else if (occurrences.get(uniqueKey(node))! > 1) report('error', `Código ${code} repetido`);
    if (!description) report('error', 'Descrição não preenchida');

    const parent = node.parentId === null ? undefined : byId.get(node.parentId);
    if (!canBeChildOf(node.type, parent?.type)) {
      report('error', `${TYPE_LABELS[node.type]} não pode ficar abaixo de ${TYPE_LABELS[parent!.type]}`);
    }

    if (code.length > CODE_MAX_LENGTH) {
      report('warning', `Código com ${code.length} caracteres (o usual é até ${CODE_MAX_LENGTH})`);
    }
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      report(
        'warning',
        `Descrição com ${description.length} caracteres (o usual é até ${DESCRIPTION_MAX_LENGTH})`,
      );
    }
  }
  return issues;
}
