import { useEffect, useMemo, useRef } from 'react';
import { TYPE_LABELS, TYPE_PLURALS, normalizeCode } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { findNode, indexChildren } from '../domain/tree';
import { describeNode } from '../domain/validation';
import { useProjectStore } from '../store/projectStore';
import { Composer } from './Composer';
import { Icon } from './Icon';
import { MoveBar } from './MoveBar';
import { NoticeBar } from './NoticeBar';
import { goTo, goUp } from './navigation';
import { openSheet, useUi } from './ui';

/** Tela principal: o item aberto, a lista do que está abaixo dele e a barra de criação. */
export function Level({ nodesWithError }: { nodesWithError: ReadonlySet<string> }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const currentId = useProjectStore((state) => state.currentId);
  const highlightedId = useProjectStore((state) => state.highlightedId);
  const movingId = useUi((state) => state.movingId);
  const list = useRef<HTMLDivElement>(null);

  const index = useMemo(() => indexChildren(nodes), [nodes]);
  const current = findNode(nodes, currentId);
  const moving = findNode(nodes, movingId);
  const children = index.get(currentId) ?? [];

  useEffect(() => {
    if (highlightedId === null) return;
    list.current
      ?.querySelector(`[data-item="${highlightedId}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [highlightedId]);

  return (
    <main className="level">
      {current && <LevelHeader node={current} nodes={nodes} />}
      {/* As chaves zeram a rolagem e os campos ao trocar de item. */}
      <div ref={list} key={`list-${currentId}`} className="level-list">
        {children.length === 0 ? (
          <EmptyLevel parent={current} />
        ) : (
          <ul>
            {children.map((node) => (
              <li
                key={node.id}
                data-item={node.id}
                className={`item${node.id === highlightedId ? ' highlighted' : ''}${node.id === movingId ? ' moving' : ''}`}
              >
                <button type="button" className="item-main" onClick={() => goTo(node.id)}>
                  <TypeBadge type={node.type} />
                  <ItemText node={node} />
                  {nodesWithError.has(node.id) && (
                    <span className="error-mark" role="img" aria-label="Precisa de correção">
                      !
                    </span>
                  )}
                  <span className="item-count">{index.get(node.id)?.length ?? ''}</span>
                  <Icon name="forward" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Opções de ${describeNode(node)}`}
                  onClick={() => openSheet({ kind: 'item', id: node.id })}
                >
                  <Icon name="more" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <NoticeBar />
      {moving ? (
        <MoveBar moving={moving} target={current} />
      ) : (
        <Composer key={`composer-${currentId}`} parent={current} />
      )}
    </main>
  );
}

export function TypeBadge({ type }: { type: EquipmentType }) {
  return (
    <span className={`badge type-${type}`} role="img" aria-label={TYPE_LABELS[type]}>
      {type}
    </span>
  );
}

function ItemText({ node }: { node: EquipmentNode }) {
  const code = normalizeCode(node.code);
  return (
    <span className="item-text">
      <strong className={code ? undefined : 'missing'}>{code || 'Sem código'}</strong>
      <span className={node.description.trim() ? undefined : 'missing'}>
        {node.description.trim() || 'Sem descrição'}
      </span>
    </span>
  );
}

function LevelHeader({ node, nodes }: { node: EquipmentNode; nodes: readonly EquipmentNode[] }) {
  const parent = findNode(nodes, node.parentId);
  return (
    <header className="level-header">
      <button
        type="button"
        className="icon-button"
        aria-label={`Voltar para ${parent ? describeNode(parent) : 'o início'}`}
        onClick={goUp}
      >
        <Icon name="back" />
      </button>
      <TypeBadge type={node.type} />
      <ItemText node={node} />
      <button
        type="button"
        className="icon-button"
        aria-label={`Opções de ${describeNode(node)}`}
        onClick={() => openSheet({ kind: 'item', id: node.id })}
      >
        <Icon name="more" />
      </button>
    </header>
  );
}

function EmptyLevel({ parent }: { parent: EquipmentNode | undefined }) {
  return (
    <div className="empty">
      {parent ? (
        <p>
          Nada abaixo de <strong>{describeNode(parent)}</strong> ainda.
        </p>
      ) : (
        <p>
          <strong>Comece pelo primeiro sistema.</strong>
        </p>
      )}
      <p>
        Preencha embaixo e toque em <strong>+</strong>. Depois toque no item da lista para entrar
        nele e criar {parent ? 'o que fica abaixo' : `${TYPE_PLURALS.P.toLowerCase()} e ${TYPE_PLURALS.A.toLowerCase()}`}.
      </p>
    </div>
  );
}
