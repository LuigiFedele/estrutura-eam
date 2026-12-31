import type { Project } from '../domain/project';

export function downloadFile(fileName: string, content: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

interface TextFile {
  fileName: string;
  content: string;
}

const toCsvFile = ({ fileName, content }: TextFile) =>
  new File([content], fileName, { type: 'text/csv' });

/** O compartilhamento de arquivos só existe em https, e principalmente em celular e tablet. */
export function canShareFiles(): boolean {
  return (
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [toCsvFile({ fileName: 'teste.csv', content: 'teste' })] })
  );
}

/** Abre o menu de compartilhar do aparelho (e-mail, WhatsApp, Drive…). */
export async function shareFiles(files: TextFile[]): Promise<void> {
  try {
    await navigator.share({ files: files.map(toCsvFile) });
  } catch (error) {
    // Fechar o menu sem escolher nada não é um erro.
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  }
}

export function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'projeto';
}

export function saveProjectFile(project: Project): void {
  downloadFile(
    `${safeFileName(project.name)}.eam.json`,
    JSON.stringify(project, null, 2),
    'application/json',
  );
}

/** Lê UTF-8 e, se não for, Windows-1252, que é o que o Excel em português costuma gravar. */
export async function readTextFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
