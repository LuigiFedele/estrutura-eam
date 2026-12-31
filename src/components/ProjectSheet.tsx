import { EQUIPMENT_TYPES, TYPE_LABELS } from '../domain/equipment';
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
      'Numerar tudo de novo? Só faça isso se os CSVs já gerados não foram importados no EAM.',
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

        <h3>Numeração no EAM</h3>
        <div className="field-grid">
          <Field
            label="Primeiro ID"
            inputMode="numeric"
            placeholder="Ex.: 10000"
            hint="Os itens recebem números em sequência a partir dele."
            value={eam.firstId}
            onChange={(firstId) => updateEam({ firstId })}
          />
          <Field
            label="ID do item acima, no EAM"
            isCode
            placeholder="Ex.: 1004"
            hint="Item que já existe e vai receber esta estrutura."
            value={eam.parentId}
            onChange={(parentId) => updateEam({ parentId })}
          />
        </div>
        {eam.parentId.trim() && (
          <fieldset className="choices">
            <legend>Tipo do item acima</legend>
            {EQUIPMENT_TYPES.map((type) => (
              <label key={type}>
                <input
                  type="radio"
                  name="parent-type"
                  checked={eam.parentType === type}
                  onChange={() => updateEam({ parentType: type })}
                />
                {TYPE_LABELS[type]}
              </label>
            ))}
          </fieldset>
        )}
        {issuedCount > 0 && (
          <div className="callout">
            <p>
              {issuedCount === 1 ? '1 item já tem' : `${issuedCount} itens já têm`} ID gerado em CSV.
              Esses números não mudam mais; só os itens novos recebem outros.
            </p>
            <button type="button" onClick={confirmReset}>
              Numerar tudo de novo
            </button>
          </div>
        )}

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
              <Field
                label="Status"
                isCode
                value={eam.status}
                onChange={(status) => updateEam({ status })}
              />
              <Field
                label="Estado"
                isCode
                value={eam.condition}
                onChange={(condition) => updateEam({ condition })}
              />
            </div>
          </>
        )}
      </form>
    </Sheet>
  );
}
