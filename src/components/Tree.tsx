import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent, KeyboardEvent, MouseEvent } from 'react';
import { TYPE_LABELS, normalizeCode } from '../domain/equipment';
import type { EquipmentNode } from '../domain/equipment';
import { canMove, flattenTree, indexChildren, searchTree } from '../domain/tree';
import { useProjectStore } from '../store/projectStore';
import { COMPOSER_INPUT_ID } from './Composer';
import { removeNode } from './actions';
import { goTo } from './navigation';

/** Identifica a linha do projeto, que representa a raiz (`null` no estado). */
const ROOT = 'root';
const toId = (rowId: string) => (rowId === ROOT ? null : rowId);
const rowOf = (event: { target: EventTarget }) =>
  (event.target as Element).closest<HTMLElement>('[data-row]')?.dataset.row;

interface RowProps {
  node: EquipmentNode;
  depth: number;
  /** `undefined` quando o item não tem filhos. */
  expanded: boolean | undefined;
  selected: boolean;
  dimmed: boolean;
  dropTarget: boolean;
  hasError: boolean;
}

const Row = memo(function Row(props: RowProps) {
  const { node, depth, expanded, selected, dimmed, dropTarget, hasError } = props;
  const code = normalizeCode(node.code);
  return (
    <div
      id={`row-${node.id}`}
      data-row={node.id}
      role="treeitem"
      aria-level={depth + 2}
      aria-selected={selected}
      aria-expanded={expanded}
      draggable
      className={`row${dimmed ? ' dimmed' : ''}${dropTarget ? ' drop-target' : ''}`}
      style={{ paddingInlineStart: `${depth * 18}px` }}
    >
      <span className="toggle" data-toggle={expanded === undefined ? undefined : ''} aria-hidden>
        {expanded === undefined ? '' : expanded ? '▾' : '▸'}
      </span>
      <span className={`badge type-${node.type}`} title={TYPE_LABELS[node.type]}>
        {node.type}
      </span>
      <span className={code ? 'row-code' : 'row-code missing'}>{code || 'sem código'}</span>
      <span className="row-description">{node.description}</span>
      {hasError && (
        <span className="row-error" role="img" aria-label="Com erro" title="Há erros neste item">
          !
        </span>
      )}
    </div>
  );
});

/** Visão geral e busca: fixa ao lado no tablet, dentro de um painel no celular. */
export function Tree({ nodesWithError }: { nodesWithError: ReadonlySet<string> }) {
  const name = useProjectStore((state) => state.project.name);
  const nodes = useProjectStore((state) => state.project.nodes);
  const selectedId = useProjectStore((state) => state.currentId);
  const collapsed = useProjectStore((state) => state.collapsed);
  const { setCollapsed, moveNodeTo, reorderNode } = useProjectStore.getState();

  const [query, setQuery] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropRow, setDropRow] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);

  const index = useMemo(() => indexChildren(nodes), [nodes]);
  const search = useMemo(() => searchTree(nodes, query), [nodes, query]);
  const rows = useMemo(
    () =>
      // Durante a busca tudo fica aberto, para nenhum resultado se esconder.
      search
        ? flattenTree(index).filter(({ node }) => search.visible.has(node.id))
        : flattenTree(index, (node) => !collapsed.has(node.id)),
    [index, search, collapsed],
  );
  const selectedRow = selectedId ?? ROOT;

  useEffect(() => {
    container.current
      ?.querySelector(`[data-row="${selectedRow}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selectedRow]);

  const handleClick = (event: MouseEvent) => {
    const row = rowOf(event);
    if (!row) return;
    if ((event.target as Element).closest('[data-toggle]') && !search) {
      setCollapsed(row, !collapsed.has(row));
    } else {
      goTo(toId(row));
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey) return;
    const position = rows.findIndex(({ node }) => node.id === selectedId); // -1 = raiz
    const selected = rows[position];
    const hasChildren = selected !== undefined && index.has(selected.node.id);
    const isOpen = search !== null || (selected !== undefined && !collapsed.has(selected.node.id));

    // Percorrer com as setas não deve encher o histórico do navegador.
    const select = (id: string | null) => goTo(id, { replace: true });
    const handlers: Record<string, () => void> = {
      ArrowUp: () => {
        if (!event.altKey) select(rows[position - 1]?.node.id ?? null);
        else if (selected) reorderNode(selected.node.id, -1);
      },
      ArrowDown: () => {
        if (!event.altKey) select((rows[position + 1] ?? selected)?.node.id ?? null);
        else if (selected) reorderNode(selected.node.id, 1);
      },
      ArrowRight: () => {
        if (!selected) select(rows[0]?.node.id ?? null);
        else if (hasChildren && !isOpen) setCollapsed(selected.node.id, false);
        else if (hasChildren) select(rows[position + 1]?.node.id ?? selected.node.id);
      },
      ArrowLeft: () => {
        if (!selected) return;
        if (hasChildren && isOpen && !search) setCollapsed(selected.node.id, true);
        else select(selected.node.parentId);
      },
      Enter: () => document.getElementById(COMPOSER_INPUT_ID)?.focus(),
      Delete: () => selected && removeNode(selected.node.id),
    };
    const handler = handlers[event.key];
    if (!handler) return;
    event.preventDefault();
    handler();
  };

  const endDrag = () => {
    setDraggedId(null);
    setDropRow(null);
  };

  const handleDragOver = (event: DragEvent) => {
    const row = rowOf(event);
    const allowed = draggedId !== null && row !== undefined && canMove(nodes, draggedId, toId(row));
    if (allowed) event.preventDefault(); // sem isto o navegador recusa o "soltar"
    setDropRow(allowed ? row : null);
  };

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    if (draggedId !== null && dropRow !== null) {
      moveNodeTo(draggedId, toId(dropRow));
      if (dropRow !== ROOT) setCollapsed(dropRow, false);
    }
    endDrag();
  };

  return (
    <section className="tree-panel" aria-label="Estrutura">
      <input
        type="search"
        data-autofocus
        placeholder="Buscar código ou descrição"
        aria-label="Buscar código ou descrição"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div
        ref={container}
        className="tree"
        role="tree"
        aria-label="Hierarquia de equipamentos"
        aria-activedescendant={`row-${selectedRow}`}
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onDragStart={(event) => {
          const row = rowOf(event);
          if (!row || row === ROOT) return;
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', row); // exigido pelo Firefox
          setDraggedId(row);
        }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragEnd={endDrag}
      >
        <div
          id={`row-${ROOT}`}
          data-row={ROOT}
          role="treeitem"
          aria-level={1}
          aria-selected={selectedId === null}
          aria-expanded
          className={`row root${dropRow === ROOT ? ' drop-target' : ''}`}
        >
          {name || 'Projeto sem nome'}
        </div>
        {rows.map(({ node, depth }) => (
          <Row
            key={node.id}
            node={node}
            depth={depth}
            expanded={
              index.has(node.id) ? search !== null || !collapsed.has(node.id) : undefined
            }
            selected={node.id === selectedId}
            dimmed={search !== null && !search.matches.has(node.id)}
            dropTarget={dropRow === node.id}
            hasError={nodesWithError.has(node.id)}
          />
        ))}
        {rows.length === 0 && (
          <p className="empty">
            {search ? 'Nada encontrado.' : 'Nenhum item ainda.'}
          </p>
        )}
      </div>
    </section>
  );
}
