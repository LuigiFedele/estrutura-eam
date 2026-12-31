import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EQUIPMENT_TYPES, TYPE_LABELS } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { canBeChildOf, findNode } from '../domain/tree';
import { useProjectStore } from '../store/projectStore';
import { Icon } from './Icon';
import { setRenaming, useUi } from './ui';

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

/** Põe o cursor no fim do campo, que é onde fica a identificação do item. */
export function focusComposer(): void {
  const input = document.getElementById(COMPOSER_INPUT_ID);
  if (!(input instanceof HTMLInputElement)) return;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

/**
 * Barra de criação, sempre à mão. O foco nunca sai do campo, para o teclado do celular
 * continuar aberto e dar para cadastrar vários itens em sequência. Ao segurar um item da
 * lista, o mesmo campo edita o nome dele, e o que estava sendo criado volta depois.
 */
export function Composer({ parent }: { parent: EquipmentNode | undefined }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const { addNode, setNodeDescription, endEditing } = useProjectStore.getState();
  const renaming = useUi((state) => state.renaming);
  const [chosenType, setChosenType] = useState(() => initialType(nodes, parent));
  const [description, setDescription] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const types = EQUIPMENT_TYPES.filter((type) => canBeChildOf(type, parent?.type));
  const type = types.includes(chosenType) ? chosenType : types[0]!;

  const renamed = renaming && findNode(nodes, renaming.id);

  const rename = (name: string) => {
    if (!renaming) return;
    const isBlank = !name.trim();
    setRenaming({ ...renaming, isBlank });
    setNodeDescription(renaming.id, isBlank ? renaming.original : name);
  };

  const finishRenaming = () => {
    endEditing();
    if (!renaming?.keepsKeyboard) input.current?.blur();
    setRenaming(null);
  };

  const cancelRenaming = () => {
    if (renaming && renamed?.description !== renaming.original) rename(renaming.original);
    finishRenaming();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (renamed) {
      finishRenaming();
      return;
    }
    input.current?.focus();
    if (!description.trim()) return;
    addNode({ type, parentId: parent?.id ?? null, description: description.trim() });
    setDescription('');
  };

  return (
    <form
      className="composer"
      aria-label={renamed ? 'Editar nome' : 'Criar item'}
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && renamed) cancelRenaming();
      }}
    >
      {renamed ? (
        <div className="rename-header">
          <span className={`badge type-${renamed.type}`} aria-hidden>
            {renamed.type}
          </span>
          <strong>Editar nome</strong>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={cancelRenaming}
          >
            Cancelar
          </button>
        </div>
      ) : (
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
      )}
      <input
        ref={input}
        id={COMPOSER_INPUT_ID}
        aria-label={renamed ? 'Nome do item' : 'Descrição'}
        placeholder={
          renaming && renamed
            ? renaming.original
            : `Descrição ${type === 'P' ? 'da' : 'do'} ${TYPE_LABELS[type].toLowerCase()}`
        }
        value={renamed ? (renaming?.isBlank ? '' : renamed.description) : description}
        onChange={(event) => (renamed ? rename : setDescription)(event.target.value)}
        list={renamed ? undefined : 'known-descriptions'}
        autoCapitalize="sentences"
        autoComplete="off"
        enterKeyHint={renamed ? 'done' : 'send'}
      />
      <datalist id="known-descriptions">
        {recentDescriptions(nodes, type).map((known) => (
          <option key={known} value={known} />
        ))}
      </datalist>
      <button
        type="submit"
        className="composer-add"
        aria-label={renamed ? 'Salvar nome' : `Criar ${TYPE_LABELS[type].toLowerCase()}`}
        onMouseDown={(event) => event.preventDefault()}
      >
        <Icon name={renamed ? 'done' : 'add'} />
      </button>
    </form>
  );
}
