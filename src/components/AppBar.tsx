import { useSaveStatus } from '../storage/autosave';
import { useProjectStore } from '../store/projectStore';
import { Icon } from './Icon';
import { openSheet } from './ui';

const STATUS_LABELS = {
  saved: 'Salvo neste aparelho',
  saving: 'Salvando…',
  error: 'Não salvo',
};

export function AppBar() {
  const name = useProjectStore((state) => state.project.name);
  const canUndo = useProjectStore((state) => state.past.length > 0);
  const undo = useProjectStore((state) => state.undo);
  const status = useSaveStatus((state) => state.status.kind);

  return (
    <header className="app-bar">
      <button
        type="button"
        className="icon-button"
        aria-label="Menu"
        onClick={() => openSheet({ kind: 'menu' })}
      >
        <Icon name="menu" />
      </button>
      <button
        type="button"
        className="project-name"
        aria-label={`Projeto ${name}: nome e valores padrão`}
        onClick={() => openSheet({ kind: 'project' })}
      >
        <strong>{name || 'Projeto sem nome'}</strong>
        <small>{STATUS_LABELS[status]}</small>
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label="Desfazer"
        disabled={!canUndo}
        onClick={undo}
      >
        <Icon name="undo" />
      </button>
      <button
        type="button"
        className="icon-button search-button"
        aria-label="Buscar"
        onClick={() => openSheet({ kind: 'search' })}
      >
        <Icon name="search" />
      </button>
      <button type="button" className="csv-button" onClick={() => openSheet({ kind: 'csv' })}>
        CSV
      </button>
    </header>
  );
}
