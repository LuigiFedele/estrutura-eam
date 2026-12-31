import type { EquipmentType } from '../domain/equipment';
import { subtreeIds } from '../domain/tree';
import { describeNode, validateProject } from '../domain/validation';
import { buildCsvFiles } from '../export/buildCsv';
import { downloadFile, readTextFile, safeFileName, saveProjectFile } from '../storage/files';
import { parseProject } from '../storage/projectSchema';
import { useProjectStore } from '../store/projectStore';
import { notify } from './notice';

/* Ações usadas em mais de um lugar da tela (botões e atalhos). */

export const CODE_FIELD_ID = 'field-code';

export function focusCodeField(): void {
  // Espera o React desenhar o formulário do item recém-selecionado.
  requestAnimationFrame(() => document.getElementById(CODE_FIELD_ID)?.focus());
}

export function addNode(type: EquipmentType, parentId: string | null): void {
  useProjectStore.getState().addNode(type, parentId);
  focusCodeField();
}

export function addSibling(id: string): void {
  useProjectStore.getState().addSibling(id);
  focusCodeField();
}

export function removeNode(id: string): void {
  const { project, removeNode: remove } = useProjectStore.getState();
  const node = project.nodes.find((other) => other.id === id);
  if (!node) return;
  const descendants = subtreeIds(project.nodes, id).size - 1;
  remove(id);
  const suffix =
    descendants === 0 ? '' : descendants === 1 ? ' e 1 item abaixo' : ` e ${descendants} itens abaixo`;
  notify({
    text: `Removido: ${describeNode(node)}${suffix}.`,
    undoableWhile: useProjectStore.getState().project,
  });
}

/** Baixa os CSVs. Devolve `false` se há erros a corrigir antes. */
export function downloadCsv(): boolean {
  const { project } = useProjectStore.getState();
  if (project.nodes.length === 0) {
    notify({ text: 'Cadastre ao menos um equipamento antes de baixar o CSV.' });
    return true;
  }
  if (validateProject(project).some((issue) => issue.severity === 'error')) return false;

  const files = buildCsvFiles(project);
  for (const { fileName, content } of files) {
    downloadFile(safeFileName(fileName), content, 'text/csv;charset=utf-8');
  }
  const summary = files.length === 1 ? 'CSV baixado' : `${files.length} arquivos CSV baixados`;
  const isProvisional = project.layout.files.some(
    (file) => !file.fromTemplate && project.nodes.some((node) => file.types.includes(node.type)),
  );
  notify({
    text: isProvisional
      ? `${summary} com o layout provisório. Carregue o modelo do seu EAM em "Layout do CSV".`
      : `${summary}.`,
  });
  return true;
}

export function newProject(): void {
  const { project, newProject: reset } = useProjectStore.getState();
  if (project.nodes.length > 0 && !window.confirm('Começar um projeto novo? O atual sai do navegador; salve o arquivo antes se quiser guardá-lo.')) {
    return;
  }
  reset();
}

export async function openProjectFile(file: File): Promise<void> {
  try {
    const opened = parseProject(await readTextFile(file));
    const { project, openProject } = useProjectStore.getState();
    if (project.nodes.length > 0 && !window.confirm(`Abrir "${opened.name}"? Ele substitui o projeto atual no navegador.`)) {
      return;
    }
    openProject(opened);
    notify({
      text: `Projeto aberto: ${opened.name}.`,
      undoableWhile: useProjectStore.getState().project,
    });
  } catch (error) {
    notify({ text: error instanceof Error ? error.message : 'Não foi possível abrir o arquivo.' });
  }
}

export function saveFile(): void {
  saveProjectFile(useProjectStore.getState().project);
}
