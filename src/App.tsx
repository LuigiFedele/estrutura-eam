import { useEffect, useMemo } from 'react';
import { AppBar } from './components/AppBar';
import { CsvSheet } from './components/CsvSheet';
import { ItemSheet } from './components/ItemSheet';
import { LayoutSheet } from './components/LayoutSheet';
import { Level } from './components/Level';
import { MenuSheet } from './components/MenuSheet';
import { ProjectSheet } from './components/ProjectSheet';
import { Sheet } from './components/Sheet';
import { Tree } from './components/Tree';
import { useUi } from './components/ui';
import { findNode } from './domain/tree';
import { validateProject } from './domain/validation';
import type { Issue } from './domain/validation';
import { useSaveStatus } from './storage/autosave';
import { useProjectStore } from './store/projectStore';

export function App() {
  const nodes = useProjectStore((state) => state.project.nodes);
  const defaults = useProjectStore((state) => state.project.defaults);
  const saveStatus = useSaveStatus((state) => state.status);

  const issues = useMemo(() => validateProject({ nodes, defaults }), [nodes, defaults]);
  const nodesWithError = useMemo(
    () => new Set(issues.filter((issue) => issue.severity === 'error').map((issue) => issue.nodeId)),
    [issues],
  );

  useUndoShortcuts();

  return (
    <div className="app">
      <AppBar />
      {saveStatus.kind === 'error' && (
        <p className="banner" role="alert">
          {saveStatus.message}
        </p>
      )}
      <div className="workspace">
        <aside className="sidebar">
          <Tree nodesWithError={nodesWithError} />
        </aside>
        <Level nodesWithError={nodesWithError} />
      </div>
      <OpenSheet issues={issues} nodesWithError={nodesWithError} />
    </div>
  );
}

function OpenSheet({
  issues,
  nodesWithError,
}: {
  issues: Issue[];
  nodesWithError: ReadonlySet<string>;
}) {
  const sheet = useUi((state) => state.sheet);
  const node = useProjectStore((state) =>
    sheet?.kind === 'item' ? findNode(state.project.nodes, sheet.id) : undefined,
  );

  switch (sheet?.kind) {
    case 'menu':
      return <MenuSheet />;
    case 'project':
      return <ProjectSheet />;
    case 'csv':
      return <CsvSheet issues={issues} />;
    case 'layout':
      return <LayoutSheet />;
    case 'search':
      return (
        <Sheet title="Buscar" className="tall">
          <Tree nodesWithError={nodesWithError} />
        </Sheet>
      );
    case 'item':
      return (
        node && (
          <ItemSheet
            key={node.id}
            node={node}
            issues={issues.filter((issue) => issue.nodeId === node.id)}
          />
        )
      );
    default:
      return null;
  }
}

/** Para quem usa teclado físico no tablet ou no computador. */
function useUndoShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      // Busca e barra de criação não são o projeto: ali vale o desfazer do navegador.
      if (event.target instanceof Element && event.target.closest('.composer, [type=search]')) return;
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
