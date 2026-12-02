import { Lot, ProductQrCode } from '../types';

const escapeHtml = (value?: string | number | null): string => {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Converts a QR PNG data URL into a pure monochrome vector SVG (<path fill="#000000"/>).
 * Pure vector output avoids Windows GDI / POS58 thermal driver bitmap inversion bugs
 * that turn raster images or alpha-composited layers solid black on 58mm thermal rolls.
 */
const qrDataUrlToVectorSvg = (dataUrl: string, sizePx: number): Promise<string> => {
  return new Promise((resolve) => {
    if (!dataUrl) {
      resolve('');
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(`<img src="${escapeHtml(dataUrl)}" width="${sizePx}" height="${sizePx}" style="display:block;" />`);
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, w, h);

        const paths: string[] = [];
        for (let y = 0; y < h; y++) {
          let x = 0;
          while (x < w) {
            const idx = (y * w + x) * 4;
            const isDark = data[idx] < 128 && data[idx + 1] < 128 && data[idx + 2] < 128;
            if (isDark) {
              const startX = x;
              while (x < w) {
                const i2 = (y * w + x) * 4;
                if (!(data[i2] < 128 && data[i2 + 1] < 128 && data[i2 + 2] < 128)) {
                  break;
                }
                x++;
              }
              const run = x - startX;
              paths.push(`M${startX} ${y}h${run}v1h-${run}z`);
            } else {
              x++;
            }
          }
        }

        resolve(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" style="display:block;"><path fill="#000000" d="${paths.join('')}"/></svg>`
        );
      } catch {
        resolve(`<img src="${escapeHtml(dataUrl)}" width="${sizePx}" height="${sizePx}" style="display:block;" />`);
      }
    };
    img.onerror = () => {
      resolve(`<img src="${escapeHtml(dataUrl)}" width="${sizePx}" height="${sizePx}" style="display:block;" />`);
    };
    img.src = dataUrl;
  });
};

/**
 * Prints pure vector GDI-safe HTML inside an offscreen iframe with zero backgrounds,
 * zero opacity layers, zero border-radius, and zero RGBA bitmaps so thermal POS58
 * and standard label/A4 printers both print crisp black text on clean white paper.
 */
const printHtmlInIframe = (title: string, bodyHtml: string): void => {
  const existing = document.getElementById('gsvision-print-iframe');
  if (existing) {
    existing.remove();
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'gsvision-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '800px';
  iframe.style.height = '600px';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    window.print();
    return;
  }

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      margin: 2mm;
    }
    * {
      box-sizing: border-box;
    }
    html, body {
      margin: 0;
      padding: 0;
      color: #000000;
      font-family: Arial, Helvetica, sans-serif;
    }
    .print-root {
      padding: 1px;
    }
    .sticker-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(2.25in, 1fr));
      gap: 6px;
    }
    .sticker-card {
      width: 100%;
      max-width: 2.2in;
      color: #000000;
      border: 1.5px solid #000000;
      padding: 3px 5px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sticker-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      border-bottom: 1.5px solid #000000;
      padding-bottom: 3px;
      margin-bottom: 3px;
    }
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
    }
    .brand-mark {
      border: 1.5px solid #000000;
      font-size: 7px;
      font-weight: 900;
      padding: 1.5px 2.5px;
      line-height: 1;
      color: #000000;
      flex-shrink: 0;
    }
    .brand-title {
      font-size: 8.5px;
      font-weight: 800;
      line-height: 1;
      color: #000000;
      margin: 0;
      white-space: nowrap;
    }
    .brand-sub {
      font-size: 5px;
      font-weight: 700;
      letter-spacing: 0.1px;
      text-transform: uppercase;
      color: #000000;
      display: block;
      margin-top: 1px;
      white-space: nowrap;
    }
    .header-meta {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 1.5px;
      flex-shrink: 0;
    }
    .status-pill {
      font-family: "Courier New", Courier, monospace;
      font-size: 6px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 1px 2.5px;
      border: 1px solid #000000;
      color: #000000;
      white-space: nowrap;
      line-height: 1.1;
    }
    .model-sub {
      font-family: "Courier New", Courier, monospace;
      font-size: 6.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: #000000;
      white-space: nowrap;
      line-height: 1.1;
    }
    .sticker-body-qr {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 1px 0 0;
    }
    .qr-box {
      padding: 4px;
      display: inline-block;
    }
    .qr-caption {
      font-size: 6px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #000000;
      margin-top: 1px;
      text-align: center;
    }
    @media print and (max-width: 65mm) {
      .sticker-grid {
        grid-template-columns: 1fr;
        gap: 4px;
      }
      .sticker-card {
        max-width: 100%;
        padding: 2.5px 4px;
      }
    }
  </style>
</head>
<body>
  <div class="print-root">
    ${bodyHtml}
  </div>
</body>
</html>`);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    }
    setTimeout(() => {
      iframe.remove();
    }, 60000);
  }, 80);
};

interface UnifiedStickerPrintData {
  identifierValue: string;
  productModel: string;
  qrSvgHtml: string;
}

const renderUnifiedStickerHtml = (data: UnifiedStickerPrintData): string => {
  return `
    <div class="sticker-card">
      <div class="sticker-header">
        <div class="brand-wrap">
          <span class="brand-mark">GS</span>
          <div>
            <h4 class="brand-title">GS VISION</h4>
            <span class="brand-sub">Genuine CCTV</span>
          </div>
        </div>
        <div class="header-meta">
          <span class="status-pill">${escapeHtml(data.identifierValue)}</span>
          <span class="model-sub">${escapeHtml(data.productModel)}</span>
        </div>
      </div>

      <div class="sticker-body-qr">
        <div class="qr-box">${data.qrSvgHtml}</div>
        <span class="qr-caption">Scan to Verify</span>
      </div>
    </div>
  `;
};

export const printProductBatchStickers = async (qrCodes: ProductQrCode[]): Promise<void> => {
  if (!qrCodes || qrCodes.length === 0) return;

  const svgCache = new Map<string, string>();
  for (const qr of qrCodes) {
    if (qr.qrCodeDataUrl && !svgCache.has(qr.qrCodeDataUrl)) {
      svgCache.set(qr.qrCodeDataUrl, await qrDataUrlToVectorSvg(qr.qrCodeDataUrl, 136));
    }
  }

  const renderItem = (qr: ProductQrCode) =>
    renderUnifiedStickerHtml({
      identifierValue: qr.qrId,
      productModel: qr.productModel,
      qrSvgHtml: svgCache.get(qr.qrCodeDataUrl) || '',
    });

  const bodyHtml =
    qrCodes.length === 1
      ? renderItem(qrCodes[0])
      : `<div class="sticker-grid">${qrCodes.map(renderItem).join('')}</div>`;

  printHtmlInIframe(`GS Vision QR Sticker - ${qrCodes[0].qrId}`, bodyHtml);
};

export const printLotBoxSticker = async (lot: Lot): Promise<void> => {
  const qrSvgHtml = await qrDataUrlToVectorSvg(lot.qrCodeDataUrl, 136);

  const bodyHtml = renderUnifiedStickerHtml({
    identifierValue: lot.lotNumber,
    productModel: lot.productModel,
    qrSvgHtml,
  });

  printHtmlInIframe(`GS Vision Lot Sticker - ${lot.lotNumber}`, bodyHtml);
};
