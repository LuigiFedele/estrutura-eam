import { describeNode } from '../domain/validation';
import type { Issue } from '../domain/validation';
import { canShareFiles } from '../storage/files';
import { useProjectStore } from '../store/projectStore';
import { Sheet } from './Sheet';
import { downloadCsv, shareCsv } from './actions';
import { openSheet } from './ui';

const MAX_LISTED_ISSUES = 50;

export function CsvSheet({ issues }: { issues: Issue[] }) {
  const { nodes, layout } = useProjectStore((state) => state.project);
  const hasErrors = issues.some((issue) => issue.severity === 'error');
  const isBlocked = hasErrors || nodes.length === 0;
  const isProvisional = layout.files.some(
    (file) => !file.fromTemplate && nodes.some((node) => file.types.includes(node.type)),
  );

  return (
    <Sheet
      title="Gerar CSV"
      footer={
        <>
          {canShareFiles() && (
            <button type="button" disabled={isBlocked} onClick={shareCsv}>
              Compartilhar
            </button>
          )}
          <button type="button" className="primary" disabled={isBlocked} onClick={downloadCsv}>
            Baixar CSV
          </button>
        </>
      }
    >
      {nodes.length === 0 ? (
        <p>Crie ao menos um item para gerar o CSV.</p>
      ) : (
        <p>
          {nodes.length === 1 ? '1 item' : `${nodes.length} itens`} no projeto.{' '}
          {hasErrors ? 'Toque em cada pendência para corrigir:' : 'Tudo pronto para gerar.'}
        </p>
      )}
      <p className="hint">
        Os códigos são gerados automaticamente. A regra atual (S-0001, P-0001, A-0001) é provisória.
      </p>
      {issues.length > 0 && <IssueList issues={issues} />}
      {isProvisional && (
        <div className="callout">
          <p>
            O cabeçalho ainda é provisório. Carregue o modelo do seu EAM para o Import Utility
            reconhecer as colunas.
          </p>
          <button type="button" onClick={() => openSheet({ kind: 'layout' })}>
            Configurar layout
          </button>
        </div>
      )}
    </Sheet>
  );
}

function IssueList({ issues }: { issues: Issue[] }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sorted = issues.toSorted((a, b) => a.severity.localeCompare(b.severity)); // error < warning
  return (
    <>
      <ul className="issues">
        {sorted.slice(0, MAX_LISTED_ISSUES).map((issue) => {
          const node = byId.get(issue.nodeId)!;
          return (
            <li key={`${issue.nodeId}:${issue.message}`} className={issue.severity}>
              <button type="button" onClick={() => openSheet({ kind: 'item', id: node.id })}>
                <strong>{describeNode(node)}</strong>
                {issue.message}
              </button>
            </li>
          );
        })}
      </ul>
      {issues.length > MAX_LISTED_ISSUES && (
        <p className="hint">e mais {issues.length - MAX_LISTED_ISSUES}.</p>
      )}
    </>
  );
}
