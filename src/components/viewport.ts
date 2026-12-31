/**
 * Mantém o app do tamanho da área realmente visível. No iPhone o teclado cobre a página
 * sem redimensioná-la, e a barra de criação ficaria escondida atrás dele.
 */
export function trackViewport(): void {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const update = () => {
    if (viewport.scale > 1.01) return; // zoom com os dedos não muda o layout
    const { style } = document.documentElement;
    style.setProperty('--app-height', `${viewport.height}px`);
    style.setProperty('--app-top', `${viewport.offsetTop}px`);
  };
  update();
  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
}
