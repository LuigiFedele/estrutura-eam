import { useEffect, useMemo, useState } from 'react';
import { ExportDialog } from './components/ExportDialog';
import { NodeForm } from './components/NodeForm';
import { NoticeBar } from './components/NoticeBar';
import { ProjectForm } from './components/ProjectForm';
import { Toolbar } from './components/Toolbar';
import { Tree } from './components/Tree';
import { downloadCsv } from './components/actions';
import { findNode } from './domain/tree';
import { validateProject } from './domain/validation';
import { useSaveStatus } from './storage/autosave';
import { useProjectStore } from './store/projectStore';

export function App() {
  const nodes = useProjectStore((state) => state.project.nodes);
  const defaults = useProjectStore((state) => state.project.defaults);
  const selected = useProjectStore((state) => findNode(state.project.nodes, state.selectedId));
  const saveStatus = useSaveStatus((state) => state.status);
  const [isExportOpen, setExportOpen] = useState(false);

  const issues = useMemo(() => validateProject({ nodes, defaults }), [nodes, defaults]);
  const nodesWithError = useMemo(
    () => new Set(issues.filter((issue) => issue.severity === 'error').map((issue) => issue.nodeId)),
    [issues],
  );

  useUndoShortcuts();

  const handleDownload = () => {
    if (!downloadCsv()) setExportOpen(true);
  };

  return (
    <div className="app">
      <Toolbar onOpenLayout={() => setExportOpen(true)} onDownload={handleDownload} />
      {saveStatus.kind === 'error' && (
        <p className="banner" role="alert">
          {saveStatus.message}
        </p>
      )}
      <main>
        <Tree nodesWithError={nodesWithError} />
        {selected ? (
          <NodeForm
            key={selected.id}
            node={selected}
            issues={issues.filter((issue) => issue.nodeId === selected.id)}
          />
        ) : (
          <ProjectForm />
        )}
      </main>
      {isExportOpen ? (
        <ExportDialog
          issues={issues}
          onClose={() => setExportOpen(false)}
          onDownload={handleDownload}
        />
      ) : (
        <NoticeBar />
      )}
    </div>
  );
}

function useUndoShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      // A busca não faz parte do projeto: ali vale o desfazer do próprio navegador.
      if (event.target instanceof HTMLInputElement && event.target.type === 'search') return;
      const key = event.key.toLowerCase();
      const { undo, redo } = useProjectStore.getState();
      if (key === 'z') (event.shiftKey ? redo : undo)();
      else if (key === 'y') redo();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
