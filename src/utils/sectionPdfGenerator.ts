import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { renderForPdf } from './renderForPdf';
import type { ReactElement } from 'react';

const A4_W_MM = 210;
const A4_H_MM = 297;
const MARGIN_MM = 10;
const GAP_MM = 4;
const CONTENT_W_MM = A4_W_MM - MARGIN_MM * 2; // 190mm

interface SectionPdfOptions {
  filename: string;
  scale?: number;
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => result ? resolve(result) : reject(new Error('Não foi possível codificar uma seção do PDF.')),
      'image/jpeg',
      0.94,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Renderiza um componente React off-screen e monta um PDF A4 por seção.
 * Processa no máximo duas capturas por lote para limitar o uso de memória.
 */
export async function generateSectionPdf(
  element: ReactElement,
  options: SectionPdfOptions
): Promise<Blob> {
  // 150 DPI em A4 mantém texto legível e reduz o custo de rasterização no navegador.
  const { scale = 1.5 } = options;
  const { root, ready, cleanup } = renderForPdf(element);
  await ready;
  try {
    const sections = Array.from(root.querySelectorAll('[data-pdf-section]')) as HTMLElement[];
    if (sections.length === 0) {
      throw new Error('Nenhuma seção [data-pdf-section] encontrada.');
    }

    const pdf = new jsPDF({
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait',
      compress: true,
    });

    let currentY = MARGIN_MM;
    let isFirstOnPage = true;

    // Captura em pequenos lotes: evita manter todos os canvases do relatório na memória.
    for (let start = 0; start < sections.length; start += 2) {
      const batch = sections.slice(start, start + 2);
      const canvases = await Promise.all(batch.map((sec) =>
        html2canvas(sec, {
          scale,
          backgroundColor: '#ffffff',
          useCORS: true,
          allowTaint: true,
          logging: false,
          windowWidth: Math.max(sec.scrollWidth, sec.offsetWidth, 720),
          imageTimeout: 4000,
        })
      ));

      for (const canvas of canvases) {
        if (canvas.width === 0 || canvas.height === 0) continue;

        const heightMM = (canvas.height * CONTENT_W_MM) / canvas.width;
        const spaceLeft = A4_H_MM - MARGIN_MM - currentY;

        if (!isFirstOnPage && heightMM > spaceLeft) {
          pdf.addPage();
          currentY = MARGIN_MM;
          isFirstOnPage = true;
        }

        const imageBytes = await canvasToJpegBytes(canvas);
        const maxHeight = A4_H_MM - MARGIN_MM * 2;
        let drawW = CONTENT_W_MM;
        let drawH = heightMM;
        if (drawH > maxHeight) {
          const ratio = maxHeight / drawH;
          drawH = maxHeight;
          drawW = CONTENT_W_MM * ratio;
        }

        // Uint8Array evita criar uma string Base64 grande para cada seção.
        pdf.addImage(imageBytes, 'JPEG', MARGIN_MM, currentY, drawW, drawH);
        currentY += drawH + GAP_MM;
        isFirstOnPage = false;

        // Libera a memória do canvas assim que a imagem entra no PDF.
        canvas.width = 0;
        canvas.height = 0;
      }
    }

    return pdf.output('blob') as Blob;
  } finally {
    cleanup();
  }
}

export const SECTION_PDF_FILENAME_SAFE = (s: string) =>
  s.replace(/[^a-zA-Z0-9-_]+/g, '_').replace(/^_+|_+$/g, '');
