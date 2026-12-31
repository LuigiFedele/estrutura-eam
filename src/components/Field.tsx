import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'list'> {
  label: string;
  hint?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  /** Código do EAM: mostra em maiúsculas e desliga o corretor do teclado. */
  isCode?: boolean;
  /** Sugestões; continua dando para digitar outro valor. */
  options?: readonly string[];
}

const CODE_PROPS = {
  className: 'uppercase',
  autoCapitalize: 'characters',
  autoCorrect: 'off',
  spellCheck: false,
} as const;

export function Field({ label, hint, onChange, isCode, options, ...input }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        autoComplete="off"
        enterKeyHint="done"
        {...(isCode && CODE_PROPS)}
        {...input}
        id={id}
        list={options && `${id}-options`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {options && (
        <datalist id={`${id}-options`}>
          {options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
      {hint && (
        <small id={`${id}-hint`} className="hint">
          {hint}
        </small>
      )}
    </div>
  );
}
