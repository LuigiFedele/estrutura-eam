import { EQUIPMENT_TYPES, TYPE_PLURALS } from '../domain/equipment';
import { useProjectStore } from '../store/projectStore';
import { FileButton } from './FileButton';
import { Sheet } from './Sheet';
import { newProject, openProjectFile, saveFile } from './actions';
import { openSheet } from './ui';

const CONTACT_EMAIL = 'luigiffedele02@gmail.com';

export function MenuSheet() {
  const nodes = useProjectStore((state) => state.project.nodes);
  const canRedo = useProjectStore((state) => state.future.length > 0);
  const redo = useProjectStore((state) => state.redo);
  return (
    <Sheet title="Menu">
      <dl className="counts">
        {EQUIPMENT_TYPES.map((type) => (
          <div key={type}>
            <dt>{TYPE_PLURALS[type]}</dt>
            <dd>{nodes.filter((node) => node.type === type).length}</dd>
          </div>
        ))}
      </dl>
      <div className="menu">
        <button type="button" onClick={() => openSheet({ kind: 'project' })}>
          Dados do projeto
        </button>
        <button type="button" onClick={redo} disabled={!canRedo}>
          Refazer
        </button>
        <button type="button" onClick={saveFile}>
          Salvar arquivo (backup)
        </button>
        <FileButton accept=".json,application/json" onSelect={openProjectFile}>
          Abrir arquivo
        </FileButton>
        <button type="button" onClick={newProject}>
          Novo projeto
        </button>
      </div>
      <p className="hint">
        O projeto fica guardado só neste aparelho. Salve o arquivo de vez em quando para ter uma
        cópia ou continuar em outro.
      </p>
      <footer className="signature">
        <p>
          Desenvolvido por <strong>Luigi Fedele</strong>
        </p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </footer>
    </Sheet>
  );
}
