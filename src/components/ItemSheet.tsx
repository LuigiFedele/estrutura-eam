import {
  ATTRIBUTES,
  ATTRIBUTE_KEYS,
  EQUIPMENT_TYPES,
  TYPE_LABELS,
} from '../domain/equipment';
import type { AttributeKey, EquipmentNode } from '../domain/equipment';
import { allowedTypesFor } from '../domain/tree';
import type { Issue } from '../domain/validation';
import { formatDate } from '../export/buildCsv';
import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { duplicateNode, removeNode } from './actions';
import { closeSheet, startMoving } from './ui';

export function ItemSheet({ node, issues }: { node: EquipmentNode; issues: Issue[] }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const { updateNode, setNodeType, endEditing } = useProjectStore.getState();
  const allowedTypes = allowedTypesFor(nodes, node.id);
  const keys = ATTRIBUTE_KEYS.filter((key) => ATTRIBUTES[key].types.includes(node.type));

  return (
    <Sheet
      title={TYPE_LABELS[node.type]}
      footer={
        <button type="submit" form="item-form" className="primary">
          Pronto
        </button>
      }
    >
      <div className="item-actions">
        <button type="button" onClick={() => duplicateNode(node.id)}>
          <Icon name="duplicate" />
          Duplicar
        </button>
        <button type="button" onClick={() => startMoving(node.id)}>
          <Icon name="move" />
          Mover
        </button>
        <button type="button" className="danger" onClick={() => removeNode(node.id)}>
          <Icon name="remove" />
          Remover
        </button>
      </div>

      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((issue) => (
            <li key={issue.message} className={issue.severity}>
              {issue.message}
            </li>
          ))}
        </ul>
      )}

      <form
        id="item-form"
        className="form"
        onBlur={endEditing}
        onSubmit={(event) => {
          event.preventDefault();
          closeSheet();
        }}
      >
        <Field
          label="Código"
          className="uppercase"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          value={node.code}
          onChange={(code) => updateNode(node.id, { code })}
        />
        <Field
          label="Descrição"
          value={node.description}
          onChange={(description) => updateNode(node.id, { description })}
        />
        {allowedTypes.length > 1 && (
          <fieldset className="choices">
            <legend>Tipo</legend>
            {EQUIPMENT_TYPES.filter((type) => allowedTypes.includes(type)).map((type) => (
              <label key={type}>
                <input
                  type="radio"
                  name="type"
                  checked={node.type === type}
                  onChange={() => setNodeType(node.id, type)}
                />
                {TYPE_LABELS[type]}
              </label>
            ))}
          </fieldset>
        )}
        {/* Primeiro o que é próprio do item; o que costuma vir do padrão fica no fim. */}
        <div className="field-grid">
          {keys
            .toSorted((a, b) => Number(ATTRIBUTES[a].hasDefault) - Number(ATTRIBUTES[b].hasDefault))
            .map((key) => (
              <AttributeField key={key} node={node} attribute={key} />
            ))}
        </div>
      </form>
    </Sheet>
  );
}

function AttributeField({ node, attribute }: { node: EquipmentNode; attribute: AttributeKey }) {
  const defaults = useProjectStore((state) => state.project.defaults);
  const setNodeAttribute = useProjectStore((state) => state.setNodeAttribute);
  const { label, inputType, hasDefault } = ATTRIBUTES[attribute];
  const inherited = hasDefault && !node.attributes[attribute] ? defaults[attribute] : undefined;
  return (
    <Field
      label={label}
      type={inputType ?? 'text'}
      value={node.attributes[attribute] ?? ''}
      placeholder={inherited}
      hint={
        inherited &&
        `Padrão do projeto: ${inputType === 'date' ? formatDate(inherited, 'DD/MM/YYYY') : inherited}`
      }
      onChange={(value) => setNodeAttribute(node.id, attribute, value)}
    />
  );
}
