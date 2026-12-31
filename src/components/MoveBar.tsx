import { TYPE_LABELS } from '../domain/equipment';
import type { EquipmentNode } from '../domain/equipment';
import { canBeChildOf, canMove } from '../domain/tree';
import { describeNode } from '../domain/validation';
import { useProjectStore } from '../store/projectStore';
import { notify } from './notice';
import { stopMoving } from './ui';

interface MoveBarProps {
  moving: EquipmentNode;
  target: EquipmentNode | undefined;
}

/** Ocupa o lugar da barra de criação enquanto a pessoa navega até o destino. */
export function MoveBar({ moving, target }: MoveBarProps) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const moveNodeTo = useProjectStore((state) => state.moveNodeTo);
  const targetId = target?.id ?? null;

  let obstacle: string | null = null;
  if (moving.parentId === targetId) obstacle = 'Entre no item de destino e confirme.';
  else if (!canBeChildOf(moving.type, target?.type)) {
    obstacle = `${TYPE_LABELS[moving.type]} não pode ficar abaixo de ${TYPE_LABELS[target!.type]}.`;
  } else if (!canMove(nodes, moving.id, targetId)) {
    obstacle = 'Um item não pode ficar dentro dele mesmo.';
  }

  const confirm = () => {
    moveNodeTo(moving.id, targetId);
    stopMoving();
    notify({
      text: `${describeNode(moving)} movido.`,
      undoableWhile: useProjectStore.getState().project,
    });
  };

  return (
    <section className="move-bar" aria-label="Mover item">
      <p>
        Movendo <strong>{describeNode(moving)}</strong>. {obstacle}
      </p>
      <button type="button" onClick={stopMoving}>
        Cancelar
      </button>
      <button type="button" className="primary" disabled={obstacle !== null} onClick={confirm}>
        Mover para cá
      </button>
    </section>
  );
}
