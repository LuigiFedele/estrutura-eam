import { useEffect, useRef, useState } from 'react';
import { describeNode } from '../domain/validation';
import type { Issue } from '../domain/validation';
import { buildDataRows, buildHeaderRows } from '../export/buildCsv';
import type { Delimiter } from '../export/csv';
import {
  COLUMN_SOURCES,
  DATE_FORMATS,
  SOURCE_LABELS,
  createFilePerType,
  createSingleFile,
  readTemplate,
} from '../export/layout';
import type { ColumnSource, DateFormat, ExportColumn, ExportFile } from '../export/layout';
import { readTextFile } from '../storage/files';
import { useProjectStore } from '../store/projectStore';
import { FileButton } from './FileButton';
import { NoticeBar } from './NoticeBar';
import { notify } from './notice';

const DELIMITER_LABELS: Record<Delimiter, string> = {
  ',': 'Vírgula ( , )',
  ';': 'Ponto e vírgula ( ; )',
  '\t': 'Tabulação',
};
const PREVIEW_ROWS = 5;
const MAX_LISTED_ISSUES = 50;

interface ExportDialogProps {
  issues: Issue[];
  onClose: () => void;
  onDownload: () => void;
}

export function ExportDialog({ issues, onClose, onDownload }: ExportDialogProps) {
  const project = useProjectStore((state) => state.project);
  const { updateLayout, updateExportFile, endEditing } = useProjectStore.getState();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const { layout } = project;
  const file = layout.files.find((other) => other.id === activeId) ?? layout.files[0]!;
  const hasErrors = issues.some((issue) => issue.severity === 'error');

  const replaceFiles = (files: ExportFile[]) => {
    const losesTemplate = layout.files.some((other) => other.fromTemplate);
    if (losesTemplate && !window.confirm('Trocar a divisão descarta os modelos já carregados. Continuar?')) {
      return;
    }
    updateLayout({ files });
    setTemplateError(null);
  };

  const loadTemplate = async (selected: File) => {
    try {
      const { delimiter, ...template } = readTemplate(await readTextFile(selected), file.types);
      updateExportFile(file.id, template);
      if (delimiter !== layout.delimiter) {
        updateLayout({ delimiter });
        notify({ text: `Separador ajustado para o do modelo: ${DELIMITER_LABELS[delimiter]}.` });
      }
      setTemplateError(null);
    } catch (error) {
      setTemplateError(error instanceof Error ? error.message : 'Não foi possível ler o modelo.');
    }
  };

  return (
    <dialog
      ref={dialog}
      className="export-dialog"
      aria-labelledby="export-title"
      onClose={onClose}
      onBlur={endEditing}
    >
      <header>
        <h2 id="export-title">Layout do CSV</h2>
        <button type="button" onClick={() => dialog.current?.close()}>
          Fechar
        </button>
      </header>

      <div className="dialog-body">
        {issues.length > 0 && (
          <IssueList issues={issues} onSelect={() => dialog.current?.close()} />
        )}

        <fieldset className="split-picker">
          <legend>Divisão</legend>
          <label>
            <input
              type="radio"
              name="split"
              checked={layout.files.length === 1}
              onChange={() => replaceFiles(createSingleFile())}
            />
            Um arquivo com tudo
          </label>
          <label>
            <input
              type="radio"
              name="split"
              checked={layout.files.length > 1}
              onChange={() => replaceFiles(createFilePerType())}
            />
            Um arquivo por tela do EAM (Sistemas, Posições e Ativos)
          </label>
        </fieldset>

        {layout.files.length > 1 && (
          <div className="tabs" role="group" aria-label="Arquivo em edição">
            {layout.files.map((other) => (
              <button
                key={other.id}
                type="button"
                aria-pressed={other.id === file.id}
                onClick={() => {
                  setActiveId(other.id);
                  setTemplateError(null);
                }}
              >
                {other.name}.csv
              </button>
            ))}
          </div>
        )}

        <section className="template">
          <div>
            <h3>{file.fromTemplate ? 'Modelo do EAM carregado' : 'Usando um layout provisório'}</h3>
            <p className="hint">
              No EAM, abra a tela do equipamento, clique com o botão direito e escolha “Create Import
              Utility Template”. Salve o arquivo como CSV e carregue aqui.
            </p>
            {templateError && (
              <p className="error-text" role="alert">
                {templateError}
              </p>
            )}
          </div>
          <FileButton accept=".csv,.txt,text/csv" onSelect={loadTemplate}>
            {file.fromTemplate ? 'Trocar modelo' : 'Carregar modelo'}
          </FileButton>
        </section>

        <ColumnMapping file={file} />

        <section>
          <h3>Prévia</h3>
          <Preview headers={buildHeaderRows(file)} rows={buildDataRows(project, file)} />
        </section>

        <section className="format-options">
          <div className="field">
            <label htmlFor="file-name">Nome do arquivo</label>
            <input
              id="file-name"
              value={file.name}
              onChange={(event) =>
                updateExportFile(file.id, { name: event.target.value }, `file:${file.id}:name`)
              }
            />
          </div>
          <div className="field">
            <label htmlFor="header-rows">Linhas de cabeçalho</label>
            <input
              id="header-rows"
              type="number"
              min={0}
              max={file.templateRows.length}
              value={file.headerRowCount}
              onChange={(event) => {
                const count = Math.trunc(Number(event.target.value));
                updateExportFile(file.id, {
                  headerRowCount: Math.min(Math.max(count, 0), file.templateRows.length),
                });
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="delimiter">Separador</label>
            <select
              id="delimiter"
              value={layout.delimiter}
              onChange={(event) => updateLayout({ delimiter: event.target.value as Delimiter })}
            >
              {Object.entries(DELIMITER_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="date-format">Formato de data</label>
            <select
              id="date-format"
              value={layout.dateFormat}
              onChange={(event) => updateLayout({ dateFormat: event.target.value as DateFormat })}
            >
              {DATE_FORMATS.map((format) => (
                <option key={format}>{format}</option>
              ))}
            </select>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={layout.bom}
              onChange={(event) => updateLayout({ bom: event.target.checked })}
            />
            Marcar como UTF-8 (para conferir acentos no Excel)
          </label>
        </section>
      </div>

      {/* O diálogo modal cobre o resto da página, então o aviso precisa estar dentro dele. */}
      <NoticeBar />
      <footer>
        {hasErrors && <span className="error-text">Corrija os erros para baixar.</span>}
        <button type="button" className="primary" disabled={hasErrors} onClick={onDownload}>
          Baixar CSV
        </button>
      </footer>
    </dialog>
  );
}

function IssueList({ issues, onSelect }: { issues: Issue[]; onSelect: () => void }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const select = useProjectStore((state) => state.select);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sorted = issues.toSorted((a, b) => a.severity.localeCompare(b.severity)); // error < warning
  return (
    <section>
      <h3>Para conferir ({issues.length})</h3>
      <ul className="issues">
        {sorted.slice(0, MAX_LISTED_ISSUES).map((issue) => (
          <li key={`${issue.nodeId}:${issue.message}`} className={issue.severity}>
            <button
              type="button"
              className="link"
              onClick={() => {
                select(issue.nodeId);
                onSelect();
              }}
            >
              {describeNode(byId.get(issue.nodeId)!)}
            </button>
            : {issue.message}
          </li>
        ))}
      </ul>
      {issues.length > MAX_LISTED_ISSUES && (
        <p className="hint">e mais {issues.length - MAX_LISTED_ISSUES}.</p>
      )}
    </section>
  );
}

function ColumnMapping({ file }: { file: ExportFile }) {
  const updateExportFile = useProjectStore((state) => state.updateExportFile);
  const headers = buildHeaderRows(file);

  const updateColumn = (position: number, patch: Partial<ExportColumn>, editing?: string) =>
    updateExportFile(
      file.id,
      {
        columns: file.columns.map((column, i) => (i === position ? { ...column, ...patch } : column)),
      },
      editing,
    );

  return (
    <section>
      <h3>Colunas</h3>
      <div className="table-scroll">
        <table className="mapping">
          <thead>
            <tr>
              <th scope="col">Nº</th>
              <th scope="col">Coluna no arquivo</th>
              <th scope="col">Preencher com</th>
            </tr>
          </thead>
          <tbody>
            {file.columns.map(({ source, constant }, i) => {
              const title =
                headers.map((row) => row[i]!.trim()).filter(Boolean).join(' / ') || '(sem título)';
              return (
                <tr key={i} className={source === 'empty' ? 'unmapped' : undefined}>
                  <td>{i + 1}</td>
                  <td>{title}</td>
                  <td>
                    <select
                      aria-label={`Preencher ${title} com`}
                      value={source}
                      onChange={(event) =>
                        updateColumn(i, { source: event.target.value as ColumnSource })
                      }
                    >
                      {COLUMN_SOURCES.map((option) => (
                        <option key={option} value={option}>
                          {SOURCE_LABELS[option]}
                        </option>
                      ))}
                    </select>
                    {source === 'constant' && (
                      <input
                        aria-label={`Valor fixo de ${title}`}
                        placeholder="Valor"
                        value={constant}
                        onChange={(event) =>
                          updateColumn(i, { constant: event.target.value }, `file:${file.id}:${i}`)
                        }
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Preview({ headers, rows }: { headers: string[][]; rows: string[][] }) {
  const cells = (row: string[]) => row.map((value, i) => <td key={i}>{value}</td>);
  return (
    <>
      <div className="table-scroll">
        <table className="preview">
          <thead>
            {headers.map((row, i) => (
              <tr key={i}>{cells(row)}</tr>
            ))}
          </thead>
          <tbody>
            {rows.slice(0, PREVIEW_ROWS).map((row, i) => (
              <tr key={i}>{cells(row)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {rows.length === 0
          ? 'Nenhum equipamento para este arquivo; ele não será gerado.'
          : `${Math.min(rows.length, PREVIEW_ROWS)} de ${rows.length} linhas.`}
      </p>
    </>
  );
}
