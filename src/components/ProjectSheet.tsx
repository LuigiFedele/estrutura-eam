import { ATTRIBUTES, ATTRIBUTE_KEYS } from '../domain/equipment';
import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { Sheet } from './Sheet';
import { closeSheet } from './ui';

export function ProjectSheet() {
  const { name, defaults } = useProjectStore((state) => state.project);
  const { setName, setDefault, endEditing } = useProjectStore.getState();
  return (
    <Sheet
      title="Projeto"
      footer={
        <button type="submit" form="project-form" className="primary">
          Pronto
        </button>
      }
    >
      <form
        id="project-form"
        className="form"
        onBlur={endEditing}
        onSubmit={(event) => {
          event.preventDefault();
          closeSheet();
        }}
      >
        <Field label="Nome do projeto" value={name} onChange={setName} />
        <section>
          <h3>Valores padrão</h3>
          <p className="hint">Preencha uma vez: valem para todo item que deixar o campo em branco.</p>
        </section>
        <div className="field-grid">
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
      </form>
    </Sheet>
  );
}
