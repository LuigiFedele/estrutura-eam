import { useEffect, useMemo, useRef } from 'react';
import { TYPE_LABELS, TYPE_PLURALS } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { findNode, indexChildren } from '../domain/tree';
import { describeNode } from '../domain/validation';
import { useProjectStore } from '../store/projectStore';
import { COMPOSER_INPUT_ID, Composer, focusComposer } from './Composer';
import { Icon } from './Icon';
import { MoveBar } from './MoveBar';
import { NoticeBar } from './NoticeBar';
import { goTo, goUp } from './navigation';
import { openSheet, setRenaming, useUi } from './ui';
import { useLongPress } from './useLongPress';

/** Tela principal: o item aberto, a lista do que está abaixo dele e a barra de criação. */
export function Level({ nodesWithError }: { nodesWithError: ReadonlySet<string> }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const currentId = useProjectStore((state) => state.currentId);
  const highlightedId = useProjectStore((state) => state.highlightedId);
  const movingId = useUi((state) => state.movingId);
  const renamingId = useUi((state) => state.renaming?.id);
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

  // O teclado encolhe a lista; o item em edição precisa continuar visível.
  useEffect(() => {
    if (renamingId === undefined || !list.current) return;
    const { current: element } = list;
    const observer = new ResizeObserver(() =>
      element.querySelector(`[data-item="${renamingId}"]`)?.scrollIntoView({ block: 'nearest' }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [renamingId]);

  const pressable = useLongPress<EquipmentNode>({
    isEnabled: !moving,
    onTap: (node) => goTo(node.id),
    onHold: startRenaming,
    onRelease: focusComposer,
  });

  return (
    <main className="level">
      {current && <LevelHeader node={current} nodes={nodes} childCount={children.length} />}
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
                className={`item${node.id === highlightedId ? ' highlighted' : ''}${node.id === movingId ? ' moving' : ''}${node.id === renamingId ? ' renaming' : ''}`}
              >
                <button type="button" className="item-main" {...pressable(node)}>
                  <TypeBadge type={node.type} />
                  <ItemText node={node} childCount={index.get(node.id)?.length ?? 0} />
                  {nodesWithError.has(node.id) && (
                    <span className="error-mark" role="img" aria-label="Precisa de correção">
                      !
                    </span>
                  )}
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

/** Leva o nome do item para a barra de baixo. */
function startRenaming({ id, description }: EquipmentNode): void {
  const { renaming } = useUi.getState();
  setRenaming({
    id,
    original: description,
    isBlank: false,
    keepsKeyboard: renaming?.keepsKeyboard ?? document.activeElement?.id === COMPOSER_INPUT_ID,
  });
  // O dedo cobre o item, então a vibração avisa que já pode soltar (só no Android).
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10);
}

export function TypeBadge({ type }: { type: EquipmentType }) {
  return (
    <span className={`badge type-${type}`} role="img" aria-label={TYPE_LABELS[type]}>
      {type}
    </span>
  );
}

function ItemText({ node, childCount }: { node: EquipmentNode; childCount: number }) {
  const description = node.description.trim();
  return (
    <span className="item-text">
      <strong className={description ? undefined : 'missing'}>
        {description || 'Sem descrição'}
      </strong>
      <span>
        {TYPE_LABELS[node.type]}
        {childCount > 0 && ` · ${childCount} abaixo`}
      </span>
    </span>
  );
}

interface LevelHeaderProps {
  node: EquipmentNode;
  nodes: readonly EquipmentNode[];
  childCount: number;
}

function LevelHeader({ node, nodes, childCount }: LevelHeaderProps) {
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
      <ItemText node={node} childCount={childCount} />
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
        Digite a descrição embaixo e toque em <strong>+</strong>. Depois toque no item da lista para entrar
        nele e criar {parent ? 'o que fica abaixo' : `${TYPE_PLURALS.P.toLowerCase()} e ${TYPE_PLURALS.A.toLowerCase()}`}.
      </p>
    </div>
  );
}
