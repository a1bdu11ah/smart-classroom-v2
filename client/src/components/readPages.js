import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import language from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function readPages(file, progress) {
  let worker, pdf;
  async function recognize(input) {
    worker ??= await createWorker('eng', 1, {
      workerPath, corePath, langPath: new URL('.', new URL(language, location.href)).href
    });
    const { data } = await worker.recognize(input, {}, { blocks: true });
    return (data.blocks || []).flatMap(block => block.paragraphs.flatMap(p =>
      p.lines.flatMap(line => line.words.map(({ text, bbox }) => ({
        text, x: bbox.x0, y: (bbox.y0 + bbox.y1) / 2, h: bbox.y1 - bbox.y0
      })))));
  }
  try {
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return [await recognize(file)];
    pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      progress('Reading page ' + i + ' of ' + pdf.numPages + '…');
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const words = content.items.filter(item => item.str?.trim()).map(item => {
        const [x,y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        return { text: item.str.trim(), x, y, h: item.height };
      });
      if (words.length) pages.push(words);
      else {
        const view = page.getViewport({ scale: Math.min(3, 2400 / Math.max(viewport.width, viewport.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(view.width);
        canvas.height = Math.ceil(view.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: view }).promise;
        pages.push(await recognize(canvas));
      }
      page.cleanup();
    }
    return pages;
  } finally {
    if (worker) await worker.terminate();
    if (pdf) await pdf.destroy();
  }
}
