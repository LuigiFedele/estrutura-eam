import { findNode, subtreeIds } from '../domain/tree';
import { describeNode } from '../domain/validation';
import { buildCsvFiles } from '../export/buildCsv';
import { downloadFile, readTextFile, safeFileName, saveProjectFile, shareFiles } from '../storage/files';
import { parseProject } from '../storage/projectSchema';
import { useProjectStore } from '../store/projectStore';
import { notify } from './notice';
import { closeSheet, openSheet } from './ui';

/** Descreve o item e quantos vão junto com ele: "POS-01 e 3 itens abaixo". */
function describeSubtree(id: string): string {
  const { nodes } = useProjectStore.getState().project;
  const node = findNode(nodes, id);
  if (!node) return '';
  const below = subtreeIds(nodes, id).size - 1;
  if (below === 0) return describeNode(node);
  return `${describeNode(node)} e ${below} ${below === 1 ? 'item' : 'itens'} abaixo`;
}

const notifyUndoable = (text: string) =>
  notify({ text, undoableWhile: useProjectStore.getState().project });

export function removeNode(id: string): void {
  const text = `Removido: ${describeSubtree(id)}.`;
  useProjectStore.getState().removeNode(id);
  closeSheet();
  notifyUndoable(text);
}

export function duplicateNode(id: string): void {
  useProjectStore.getState().duplicateNode(id);
  closeSheet();
  const copyId = useProjectStore.getState().highlightedId;
  if (copyId !== null) notifyUndoable(`Criado: ${describeSubtree(copyId)}.`);
}

/** Monta os CSVs e fixa os IDs que saíram neles, para o próximo não trocar nenhum. */
function issueCsvFiles() {
  useProjectStore.getState().issueIds();
  return buildCsvFiles(useProjectStore.getState().project).map(({ fileName, content }) => ({
    fileName: safeFileName(fileName),
    content,
  }));
}

export function downloadCsv(): void {
  const files = issueCsvFiles();
  for (const { fileName, content } of files) {
    downloadFile(fileName, content, 'text/csv;charset=utf-8');
  }
  notify({ text: files.length === 1 ? 'CSV baixado.' : `${files.length} arquivos CSV baixados.` });
}

export async function shareCsv(): Promise<void> {
  try {
    await shareFiles(issueCsvFiles());
  } catch {
    notify({ text: 'Não foi possível compartilhar. Use "Baixar".' });
  }
}

export function newProject(): void {
  const { project, newProject: reset } = useProjectStore.getState();
  if (
    project.nodes.length > 0 &&
    !window.confirm(
      'Começar um projeto novo? O atual sai deste aparelho; salve o arquivo antes se quiser guardá-lo.',
    )
  ) {
    return;
  }
  reset();
  openSheet({ kind: 'project' }); // nome, primeiro ID e item acima costumam mudar
}

export async function openProjectFile(file: File): Promise<void> {
  try {
    const opened = parseProject(await readTextFile(file));
    const { project, openProject } = useProjectStore.getState();
    if (
      project.nodes.length > 0 &&
      !window.confirm(`Abrir "${opened.name}"? Ele substitui o projeto atual neste aparelho.`)
    ) {
      return;
    }
    openProject(opened);
    closeSheet();
    notifyUndoable(`Projeto aberto: ${opened.name}.`);
  } catch (error) {
    notify({ text: error instanceof Error ? error.message : 'Não foi possível abrir o arquivo.' });
  }
}

export function saveFile(): void {
  saveProjectFile(useProjectStore.getState().project);
}
