import { useRef } from 'react';

interface FileButtonProps {
  accept: string;
  className?: string;
  onSelect: (file: File) => void;
  children: string;
}

export function FileButton({ accept, className, onSelect, children }: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-label={children}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ''; // permite escolher o mesmo arquivo de novo
          if (file) onSelect(file);
        }}
      />
    </>
  );
}
