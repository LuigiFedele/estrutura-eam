import { useProjectStore } from '../store/projectStore';
import { Field } from './Field';
import { Sheet } from './Sheet';
import { closeSheet } from './ui';

export function ProjectSheet() {
  const { name, defaults, eam, issuedIds, csv } = useProjectStore((state) => state.project);
  const { setName, setDefaultCriticality, updateEam, resetIds, endEditing } =
    useProjectStore.getState();
  const issuedCount = Object.keys(issuedIds).length;

  const confirmReset = () => {
    const isSure = window.confirm(
      'Numerar tudo de novo? Os IDs do próximo CSV não vão bater com os dos CSVs já gerados.',
    );
    if (isSure) resetIds();
  };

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
        <Field
          label="Criticidade padrão"
          isCode
          placeholder="Ex.: A3"
          hint="Vale para todo item que deixar a criticidade em branco."
          value={defaults.criticality ?? ''}
          onChange={setDefaultCriticality}
        />

        {csv.format === 'perType' && (
          <>
            <h3>Dados iguais para todos os itens</h3>
            <div className="field-grid">
              <Field
                label="Organização"
                isCode
                value={eam.organization}
                onChange={(organization) => updateEam({ organization })}
              />
              <Field
                label="Data de início de operação"
                type="date"
                value={eam.startDate}
                onChange={(startDate) => updateEam({ startDate })}
              />
              <Field
                label="Departamento"
                isCode
                value={eam.department}
                onChange={(department) => updateEam({ department })}
              />
            </div>
          </>
        )}
        {issuedCount > 0 && (
          <div className="callout">
            <p>
              {issuedCount === 1 ? '1 item já saiu' : `${issuedCount} itens já saíram`} em CSV. Nos
              próximos, o ID se repete e os itens novos continuam a sequência.
            </p>
            <button type="button" onClick={confirmReset}>
              Numerar de novo a partir do 1
            </button>
          </div>
        )}
      </form>
    </Sheet>
  );
}
