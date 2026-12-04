import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { ReactElement } from 'react';

/**
 * Renderiza um elemento React fora da tela para geração de PDF.
 * Aguarda fontes, imagens e frames de pintura antes da captura.
 */
export function renderForPdf(element: ReactElement): {
  container: HTMLDivElement;
  root: HTMLDivElement;
  ready: Promise<void>;
  cleanup: () => void;
} {
  const container = document.createElement('div');
  container.setAttribute('data-pdf-render', 'true');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '210mm';
  container.style.minHeight = '297mm';
  container.style.background = '#ffffff';
  container.style.color = '#000000';
  container.style.zIndex = '-1';
  container.style.pointerEvents = 'none';
  container.style.visibility = 'visible';
  container.style.opacity = '1';
  document.body.appendChild(container);

  const root = document.createElement('div');
  root.style.width = '100%';
  root.style.minHeight = '100%';
  root.style.background = '#ffffff';
  root.style.color = '#000000';
  container.appendChild(root);

  const reactRoot: Root = createRoot(root);
  flushSync(() => {
    reactRoot.render(element);
  });

  const nextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const ready = (async () => {
    await nextFrame();
    await nextFrame();

    try {
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {
      // Font fallback is acceptable if the browser cannot expose font readiness.
    }

    const imgs = Array.from(root.querySelectorAll('img'));
    await Promise.all(imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 4000);
      });
    }));

    // Dois frames estabilizam o layout/SVG sem impor uma espera fixa adicional.
    await nextFrame();
    await nextFrame();

    if (root.innerHTML.trim().length < 50) {
      throw new Error('[renderForPdf] Conteúdo renderizado vazio — verifique o componente.');
    }
  })();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try {
      reactRoot.unmount();
    } catch {
      // ignore
    }
    if (container.parentNode) container.parentNode.removeChild(container);
  };

  return { container, root, ready, cleanup };
}
