import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EQUIPMENT_TYPES, TYPE_LABELS } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { canBeChildOf } from '../domain/tree';
import { useProjectStore } from '../store/projectStore';
import { Icon } from './Icon';

export const COMPOSER_INPUT_ID = 'composer-description';
const MAX_DESCRIPTION_SUGGESTIONS = 50;

/** O que normalmente se cria abaixo de cada tipo, quando ainda não há nada ali. */
const USUAL_CHILD: Record<EquipmentType, EquipmentType> = { S: 'P', P: 'A', A: 'A' };

function initialType(
  nodes: readonly EquipmentNode[],
  parent: EquipmentNode | undefined,
): EquipmentType {
  const lastChild = nodes.findLast((node) => node.parentId === (parent?.id ?? null));
  return lastChild?.type ?? (parent ? USUAL_CHILD[parent.type] : 'S');
}

/** Descrições já usadas no tipo, da mais recente para a mais antiga. */
function recentDescriptions(nodes: readonly EquipmentNode[], type: EquipmentType): string[] {
  const ofType = nodes.filter((node) => node.type === type).map((node) => node.description.trim());
  return [...new Set(ofType.reverse())].filter(Boolean).slice(0, MAX_DESCRIPTION_SUGGESTIONS);
}

/**
 * Barra de criação, sempre à mão. O foco nunca sai do campo, para o teclado do celular
 * continuar aberto e dar para cadastrar vários itens em sequência.
 */
export function Composer({ parent }: { parent: EquipmentNode | undefined }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const addNode = useProjectStore((state) => state.addNode);
  const [chosenType, setChosenType] = useState(() => initialType(nodes, parent));
  const [description, setDescription] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const types = EQUIPMENT_TYPES.filter((type) => canBeChildOf(type, parent?.type));
  const type = types.includes(chosenType) ? chosenType : types[0]!;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    input.current?.focus();
    if (!description.trim()) return;
    addNode({ type, parentId: parent?.id ?? null, description: description.trim() });
    setDescription('');
  };

  return (
    <form className="composer" aria-label="Criar item" onSubmit={handleSubmit}>
      <div className="type-switch" role="group" aria-label="Tipo do novo item">
        {types.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === type}
            // Sem isto o toque tiraria o foco do campo e fecharia o teclado.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setChosenType(option)}
          >
            <span className={`badge type-${option}`} aria-hidden>
              {option}
            </span>
            {TYPE_LABELS[option]}
          </button>
        ))}
      </div>
      <input
        ref={input}
        id={COMPOSER_INPUT_ID}
        aria-label="Descrição"
        placeholder={`Descrição ${type === 'P' ? 'da' : 'do'} ${TYPE_LABELS[type].toLowerCase()}`}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        list="known-descriptions"
        autoCapitalize="sentences"
        autoComplete="off"
        enterKeyHint="send"
      />
      <datalist id="known-descriptions">
        {recentDescriptions(nodes, type).map((known) => (
          <option key={known} value={known} />
        ))}
      </datalist>
      <button
        type="submit"
        className="composer-add"
        aria-label={`Criar ${TYPE_LABELS[type].toLowerCase()}`}
        onMouseDown={(event) => event.preventDefault()}
      >
        <Icon name="add" />
      </button>
    </form>
  );
}
