import { useEffect, useRef } from 'react';
import type { MouseEvent, PointerEvent, TouchEvent } from 'react';

/** Um pouco antes do menu de contexto do Android, que abre perto dos 500 ms. */
const HOLD_MS = 450;
/** Quanto o dedo pode escorregar antes de virar rolagem. */
const MAX_DRIFT = 10;

interface LongPressOptions<T> {
  isEnabled: boolean;
  onTap: (target: T) => void;
  /** O tempo passou, com o dedo ainda na tela. */
  onHold: (target: T) => void;
  /** O dedo saiu depois de segurar. Só aqui o iPhone deixa abrir o teclado. */
  onRelease: () => void;
}

/** Separa tocar de segurar. Devolve os eventos do botão de cada item. */
export function useLongPress<T>({ isEnabled, onTap, onHold, onRelease }: LongPressOptions<T>) {
  const press = useRef({ timer: 0, x: 0, y: 0, isTouch: false, isHeld: false });

  const cancel = () => window.clearTimeout(press.current.timer);
  useEffect(() => {
    const { current } = press;
    return () => window.clearTimeout(current.timer);
  }, []);

  return (target: T) => ({
    onPointerDown: (event: PointerEvent) => {
      cancel();
      const isTouch = event.pointerType !== 'mouse';
      press.current = { timer: 0, x: event.clientX, y: event.clientY, isTouch, isHeld: false };
      if (!isEnabled || !event.isPrimary || event.button !== 0) return;
      press.current.timer = window.setTimeout(() => {
        press.current.isHeld = true;
        onHold(target);
      }, HOLD_MS);
    },
    onPointerMove: (event: PointerEvent) => {
      const { x, y } = press.current;
      if (Math.hypot(event.clientX - x, event.clientY - y) > MAX_DRIFT) cancel();
    },
    onPointerCancel: cancel, // a lista começou a rolar
    onPointerLeave: cancel,
    onPointerUp: () => {
      cancel();
      if (press.current.isHeld && !press.current.isTouch) onRelease();
    },
    onTouchEnd: (event: TouchEvent) => {
      if (!press.current.isHeld) return;
      press.current.isHeld = false;
      event.preventDefault(); // senão viria um clique, que tiraria o foco do campo
      onRelease();
    },
    onContextMenu: (event: MouseEvent) => {
      if (press.current.isTouch) event.preventDefault();
    },
    onClick: () => {
      if (press.current.isHeld) press.current.isHeld = false;
      else onTap(target);
    },
  });
}
