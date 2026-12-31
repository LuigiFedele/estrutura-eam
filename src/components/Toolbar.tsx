import { useSaveStatus } from '../storage/autosave';
import { useProjectStore } from '../store/projectStore';
import { FileButton } from './FileButton';
import { newProject, openProjectFile, saveFile } from './actions';

interface ToolbarProps {
  onOpenLayout: () => void;
  onDownload: () => void;
}

export function Toolbar({ onOpenLayout, onDownload }: ToolbarProps) {
  const canUndo = useProjectStore((state) => state.past.length > 0);
  const canRedo = useProjectStore((state) => state.future.length > 0);
  const undo = useProjectStore((state) => state.undo);
  const redo = useProjectStore((state) => state.redo);
  const status = useSaveStatus((state) => state.status);

  return (
    <header className="toolbar">
      <h1>Estrutura EAM</h1>
      <span className="save-status" role="status">
        {status.kind === 'saved' && 'Salvo no navegador'}
        {status.kind === 'saving' && 'Salvando…'}
        {status.kind === 'error' && 'Atenção ao salvar'}
      </span>
      <div className="toolbar-group">
        <button type="button" onClick={undo} disabled={!canUndo} title="Ctrl+Z">
          Desfazer
        </button>
        <button type="button" onClick={redo} disabled={!canRedo} title="Ctrl+Shift+Z">
          Refazer
        </button>
      </div>
      <div className="toolbar-group">
        <button type="button" onClick={newProject}>
          Novo
        </button>
        <FileButton accept=".json,application/json" onSelect={openProjectFile}>
          Abrir arquivo
        </FileButton>
        <button type="button" onClick={saveFile}>
          Salvar arquivo
        </button>
      </div>
      <div className="toolbar-group">
        <button type="button" onClick={onOpenLayout}>
          Layout do CSV
        </button>
        <button type="button" className="primary" onClick={onDownload}>
          Baixar CSV
        </button>
      </div>
    </header>
  );
}
