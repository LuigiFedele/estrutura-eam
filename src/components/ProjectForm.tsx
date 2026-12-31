import { ATTRIBUTES, ATTRIBUTE_KEYS, EQUIPMENT_TYPES, TYPE_LABELS } from '../domain/equipment';
import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { addNode } from './actions';

const SHORTCUTS = [
  ['↑ ↓', 'percorrer a árvore'],
  ['← →', 'recolher e abrir'],
  ['Enter', 'editar o item'],
  ['Ctrl+Enter', 'novo item ao lado, do mesmo tipo'],
  ['Alt+↑ ↓', 'mudar a ordem'],
  ['Delete', 'remover'],
  ['Ctrl+Z', 'desfazer'],
] as const;

export function ProjectForm() {
  const { name, defaults, nodes } = useProjectStore((state) => state.project);
  const { setName, setDefault, endEditing } = useProjectStore.getState();

  return (
    <form
      className="details"
      aria-label="Projeto"
      onBlur={endEditing}
      onSubmit={(event) => event.preventDefault()}
    >
      <header>
        <p className="path">Projeto</p>
        <h2>{name || 'Projeto sem nome'}</h2>
      </header>

      <div className="button-row">
        {EQUIPMENT_TYPES.map((type) => (
          <button key={type} type="button" onClick={() => addNode(type, null)}>
            + {TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      <dl className="counts">
        {EQUIPMENT_TYPES.map((type) => (
          <div key={type}>
            <dt>{{ S: 'Sistemas', P: 'Posições', A: 'Ativos' }[type]}</dt>
            <dd>{nodes.filter((node) => node.type === type).length}</dd>
          </div>
        ))}
      </dl>

      <Field label="Nome do projeto" value={name} onChange={setName} />

      <section>
        <h3>Valores padrão</h3>
        <p className="hint">Valem para todo item que deixar o campo em branco.</p>
        <div className="attributes">
          {ATTRIBUTE_KEYS.filter((key) => ATTRIBUTES[key].hasDefault).map((key) => (
            <Field
              key={key}
              label={ATTRIBUTES[key].label}
              type={ATTRIBUTES[key].inputType ?? 'text'}
              value={defaults[key] ?? ''}
              onChange={(value) => setDefault(key, value)}
            />
          ))}
        </div>
      </section>

      <section className="shortcuts">
        <h3>Atalhos</h3>
        <dl>
          {SHORTCUTS.map(([keys, description]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </form>
  );
}
