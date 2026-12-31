import { listClassifications } from '../domain/catalog';
import { EQUIPMENT_TYPES, TYPE_LABELS, normalizeCode } from '../domain/equipment';
import type { EquipmentNode } from '../domain/equipment';
import { allowedTypesFor } from '../domain/tree';
import type { Issue } from '../domain/validation';
import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { duplicateNode, removeNode } from './actions';
import { closeSheet, startMoving } from './ui';

export function ItemSheet({ node, issues }: { node: EquipmentNode; issues: Issue[] }) {
  const { nodes, defaults, issuedIds } = useProjectStore((state) => state.project);
  const { setNodeDescription, setNodeType, setNodeAttributes, endEditing } =
    useProjectStore.getState();
  const allowedTypes = allowedTypesFor(nodes, node.id);
  const issuedId = issuedIds[node.id];

  const known = listClassifications(nodes);
  const currentClass = normalizeCode(node.attributes.class);
  const classes = [...new Set(known.map((item) => item.class))];
  const categories = known.filter((item) => !currentClass || item.class === currentClass);
  const inheritedCriticality = !node.attributes.criticality && normalizeCode(defaults.criticality);

  const setCategory = (category: string) => {
    // A categoria já diz qual é a classe; só completa se a classe estiver em branco.
    const match = known.find((item) => item.category === normalizeCode(category));
    setNodeAttributes(node.id, {
      category,
      class: currentClass || !match ? node.attributes.class : match.class,
    });
  };

  return (
    <Sheet
      title={TYPE_LABELS[node.type] + (issuedId === undefined ? '' : ` · ID ${issuedId}`)}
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
          label="Descrição"
          value={node.description}
          onChange={(description) => setNodeDescription(node.id, description)}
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
        <div className="field-grid">
          <Field
            label="Classe"
            isCode
            options={classes}
            value={node.attributes.class ?? ''}
            onChange={(value) => setNodeAttributes(node.id, { class: value })}
          />
          <Field
            label="Categoria"
            isCode
            options={categories.map((item) => item.category)}
            value={node.attributes.category ?? ''}
            onChange={setCategory}
          />
          <Field
            label="Criticidade"
            isCode
            value={node.attributes.criticality ?? ''}
            placeholder={inheritedCriticality || undefined}
            hint={inheritedCriticality ? `Padrão do projeto: ${inheritedCriticality}` : undefined}
            onChange={(criticality) => setNodeAttributes(node.id, { criticality })}
          />
        </div>
      </form>
    </Sheet>
  );
}
