import { describeNode } from '../domain/validation';
import type { Issue } from '../domain/validation';
import type { CsvFormat } from '../domain/project';
import { buildTables } from '../export/buildCsv';
import type { CsvTable } from '../export/buildCsv';
import type { Delimiter } from '../export/csv';
import { canShareFiles } from '../storage/files';
import { useProjectStore } from '../store/projectStore';
import { Sheet } from './Sheet';
import { downloadCsv, shareCsv } from './actions';
import { openSheet } from './ui';

const MAX_LISTED_ISSUES = 50;
const PREVIEW_ROWS = 5;

const FORMAT_LABELS: Record<CsvFormat, string> = {
  list: 'Lista única, com classe e categoria',
  perType: 'Sistemas, Posições e Ativos separados',
};

export function CsvSheet({ issues }: { issues: Issue[] }) {
  const project = useProjectStore((state) => state.project);
  const updateCsv = useProjectStore((state) => state.updateCsv);
  const { nodes, csv } = project;
  const hasErrors = issues.some((issue) => issue.severity === 'error');
  const isBlocked = hasErrors || nodes.length === 0;

  return (
    <Sheet
      title="Gerar CSV"
      className="wide"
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
        <>
          <p>
            {nodes.length === 1 ? '1 item' : `${nodes.length} itens`} no projeto.{' '}
            {hasErrors ? 'Toque em cada pendência para corrigir:' : 'Tudo pronto para gerar.'}
          </p>
          {issues.length > 0 && <IssueList issues={issues} />}
        </>
      )}

      <fieldset className="choices">
        <legend>Formato</legend>
        {(Object.keys(FORMAT_LABELS) as CsvFormat[]).map((format) => (
          <label key={format}>
            <input
              type="radio"
              name="format"
              checked={csv.format === format}
              onChange={() => updateCsv({ format })}
            />
            {FORMAT_LABELS[format]}
          </label>
        ))}
      </fieldset>

      {!isBlocked &&
        buildTables(project).map((table) => <Preview key={table.name} table={table} />)}

      <details>
        <summary>Opções do arquivo</summary>
        <div className="form">
          <div className="field">
            <label htmlFor="delimiter">Separador</label>
            <select
              id="delimiter"
              value={csv.delimiter}
              onChange={(event) => updateCsv({ delimiter: event.target.value as Delimiter })}
            >
              <option value=",">Vírgula ( , )</option>
              <option value=";">Ponto e vírgula ( ; )</option>
            </select>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={csv.bom}
              onChange={(event) => updateCsv({ bom: event.target.checked })}
            />
            Marcar como UTF-8 (para o Excel mostrar os acentos)
          </label>
        </div>
      </details>
    </Sheet>
  );
}

function Preview({ table }: { table: CsvTable }) {
  const { name, header, rows } = table;
  return (
    <section>
      <h3>{name || 'Prévia'}</h3>
      <div className="table-scroll">
        <table className="preview">
          <thead>
            <tr>
              {header.map((title) => (
                <th key={title} scope="col">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, PREVIEW_ROWS).map((row, i) => (
              <tr key={i}>
                {row.map((value, column) => (
                  <td key={column}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {rows.length > PREVIEW_ROWS
          ? `Primeiras ${PREVIEW_ROWS} de ${rows.length} linhas.`
          : `${rows.length === 1 ? '1 linha' : `${rows.length} linhas`}.`}
      </p>
    </section>
  );
}

function IssueList({ issues }: { issues: Issue[] }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sorted = issues.toSorted((a, b) => a.severity.localeCompare(b.severity)); // error < warning
  return (
    <div>
      <ul className="issues">
        {sorted.slice(0, MAX_LISTED_ISSUES).map(({ nodeId, severity, message }) => (
          <li key={`${nodeId}:${message}`} className={severity}>
            <button
              type="button"
              onClick={() =>
                openSheet(nodeId === null ? { kind: 'project' } : { kind: 'item', id: nodeId })
              }
            >
              <strong>{nodeId === null ? 'Projeto' : describeNode(byId.get(nodeId)!)}</strong>
              {message}
            </button>
          </li>
        ))}
      </ul>
      {issues.length > MAX_LISTED_ISSUES && (
        <p className="hint">e mais {issues.length - MAX_LISTED_ISSUES}.</p>
      )}
    </div>
  );
}
