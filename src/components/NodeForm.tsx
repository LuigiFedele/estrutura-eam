import { useMemo } from 'react';
import {
  ATTRIBUTES,
  ATTRIBUTE_KEYS,
  EQUIPMENT_TYPES,
  TYPE_LABELS,
  normalizeCode,
} from '../domain/equipment';
import type { EquipmentNode } from '../domain/equipment';
import {
  allowedTypesFor,
  canBeChildOf,
  findNode,
  flattenTree,
  indexChildren,
  subtreeIds,
} from '../domain/tree';
import { describeNode } from '../domain/validation';
import type { Issue } from '../domain/validation';
import { formatDate } from '../export/buildCsv';
import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { CODE_FIELD_ID, addNode, addSibling, removeNode } from './actions';

export function NodeForm({ node, issues }: { node: EquipmentNode; issues: Issue[] }) {
  const nodes = useProjectStore((state) => state.project.nodes);
  const defaults = useProjectStore((state) => state.project.defaults);
  const { updateNode, setNodeType, setNodeAttribute, moveNodeTo, endEditing } =
    useProjectStore.getState();

  const allowedTypes = allowedTypesFor(nodes, node.id);
  const parentOptions = useMemo(() => {
    const ownSubtree = subtreeIds(nodes, node.id);
    return flattenTree(indexChildren(nodes)).filter(
      ({ node: other }) => !ownSubtree.has(other.id) && canBeChildOf(node.type, other.type),
    );
  }, [nodes, node.id, node.type]);

  const path: string[] = [];
  let ancestor = findNode(nodes, node.parentId);
  while (ancestor) {
    path.unshift(describeNode(ancestor));
    ancestor = findNode(nodes, ancestor.parentId);
  }

  return (
    <form
      className="details"
      aria-label={`${TYPE_LABELS[node.type]} selecionado`}
      onBlur={endEditing}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) addSibling(node.id);
      }}
    >
      <header>
        <p className="path">{path.length > 0 ? path.join(' › ') : 'Na raiz do projeto'}</p>
        <h2>
          <span className={`badge type-${node.type}`}>{node.type}</span>
          {normalizeCode(node.code) || `${TYPE_LABELS[node.type]} sem código`}
        </h2>
      </header>

      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((issue) => (
            <li key={issue.message} className={issue.severity}>
              {issue.message}
            </li>
          ))}
        </ul>
      )}

      <fieldset className="type-picker">
        <legend>Tipo</legend>
        {EQUIPMENT_TYPES.map((type) => (
          <label key={type}>
            <input
              type="radio"
              name="type"
              checked={node.type === type}
              disabled={!allowedTypes.includes(type)}
              onChange={() => setNodeType(node.id, type)}
            />
            {TYPE_LABELS[type]}
          </label>
        ))}
      </fieldset>

      <Field
        id={CODE_FIELD_ID}
        label="Código"
        className="uppercase"
        value={node.code}
        onChange={(code) => updateNode(node.id, { code })}
      />
      <Field
        label="Descrição"
        value={node.description}
        onChange={(description) => updateNode(node.id, { description })}
      />

      <div className="field">
        <label htmlFor="field-parent">Fica abaixo de</label>
        <select
          id="field-parent"
          value={node.parentId ?? ''}
          onChange={(event) => moveNodeTo(node.id, event.target.value || null)}
        >
          <option value="">Raiz do projeto</option>
          {parentOptions.map(({ node: other, depth }) => (
            <option key={other.id} value={other.id}>
              {`${'\u00A0\u00A0'.repeat(depth)}${other.type} · ${describeNode(other)}`}
            </option>
          ))}
        </select>
      </div>

      <div className="attributes">
        {ATTRIBUTE_KEYS.filter((key) => ATTRIBUTES[key].types.includes(node.type)).map((key) => {
          const { label, inputType, hasDefault } = ATTRIBUTES[key];
          const inherited = hasDefault && !node.attributes[key] ? defaults[key] : undefined;
          return (
            <Field
              key={key}
              label={label}
              type={inputType ?? 'text'}
              value={node.attributes[key] ?? ''}
              placeholder={inherited}
              hint={
                inherited &&
                `Padrão do projeto: ${inputType === 'date' ? formatDate(inherited, 'DD/MM/YYYY') : inherited}`
              }
              onChange={(value) => setNodeAttribute(node.id, key, value)}
            />
          );
        })}
      </div>

      <footer>
        <div className="button-row">
          {EQUIPMENT_TYPES.filter((type) => canBeChildOf(type, node.type)).map((type) => (
            <button key={type} type="button" onClick={() => addNode(type, node.id)}>
              + {TYPE_LABELS[type]} abaixo
            </button>
          ))}
          <button type="button" onClick={() => addSibling(node.id)} title="Ctrl+Enter">
            + {TYPE_LABELS[node.type]} ao lado
          </button>
        </div>
        <button type="button" className="danger" onClick={() => removeNode(node.id)}>
          Remover
        </button>
      </footer>
    </form>
  );
}
