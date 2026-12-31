import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { NoticeBar } from './NoticeBar';
import { closeSheet } from './ui';

interface SheetProps {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Painel sobre a tela: sobe da parte de baixo no celular e fica centralizado no tablet. */
export function Sheet({ title, children, footer, className = '' }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    element.showModal();
    element.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={`sheet ${className}`}
      aria-labelledby="sheet-title"
      onClose={closeSheet}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeSheet(); // toque fora do painel
      }}
    >
      <div className="sheet-content">
        <header className="sheet-header">
          <h2 id="sheet-title">{title}</h2>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={closeSheet}>
            <Icon name="close" />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {/* O painel cobre a página, então o aviso precisa aparecer aqui dentro. */}
        <NoticeBar />
        {footer && <footer className="sheet-footer">{footer}</footer>}
      </div>
    </dialog>
  );
}
