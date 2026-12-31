import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { suggestCode } from '../domain/codes';
import { EQUIPMENT_TYPES, TYPE_LABELS, normalizeCode } from '../domain/equipment';
import type { EquipmentNode, EquipmentType } from '../domain/equipment';
import { canBeChildOf } from '../domain/tree';
import { isCodeTaken } from '../domain/validation';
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
 * Barra de criação, sempre à mão. O foco nunca sai dos campos, para o teclado do celular
 * continuar aberto e dar para cadastrar vários itens em sequência.
 */
export function Composer({ parent }: { parent: EquipmentNode | undefined }) {
  const project = useProjectStore((state) => state.project);
  const { nodes } = project;
  const parentId = parent?.id ?? null;

  const [chosenType, setChosenType] = useState(() => initialType(nodes, parent));
  /** `null` = a pessoa não mexeu no código, então vale a sugestão. */
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);
  const descriptionInput = useRef<HTMLInputElement>(null);

  const types = EQUIPMENT_TYPES.filter((type) => canBeChildOf(type, parent?.type));
  const type = types.includes(chosenType) ? chosenType : types[0]!;
  const code = typedCode ?? suggestCode(nodes, type, parentId);
  const isTaken = isCodeTaken(project, code);

  const knownDescriptions = recentDescriptions(nodes, type);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isTaken) {
      codeInput.current?.focus();
      return;
    }
    if (!description.trim()) {
      descriptionInput.current?.focus();
      return;
    }
    const { addNode } = useProjectStore.getState();
    addNode(type, parentId, { code: normalizeCode(code), description: description.trim() });
    setTypedCode(null);
    setDescription('');
    const nextSuggestion = suggestCode(useProjectStore.getState().project.nodes, type, parentId);
    (nextSuggestion ? descriptionInput : codeInput).current?.focus();
  };

  const handleCodeKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || description.trim()) return;
    event.preventDefault();
    descriptionInput.current?.focus();
  };

  return (
    <form className="composer" aria-label="Criar item" onSubmit={handleSubmit}>
      {isTaken && (
        <p className="composer-error" role="alert">
          O código {normalizeCode(code)} já existe.
        </p>
      )}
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
        ref={codeInput}
        className="composer-code uppercase"
        aria-label="Código"
        placeholder="Código"
        value={code}
        onChange={(event) => setTypedCode(event.target.value)}
        onKeyDown={handleCodeKeyDown}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
      />
      <input
        ref={descriptionInput}
        id={COMPOSER_INPUT_ID}
        className="composer-description"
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
        {knownDescriptions.map((known) => (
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
