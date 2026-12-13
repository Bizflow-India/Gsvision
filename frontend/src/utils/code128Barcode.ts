/**
 * Pure vector Code-128B 1D barcode generator.
 * Produces crisp monochrome SVG bars (<path fill="#000000"/>) suitable for
 * both screen preview and thermal/GDI label printers.
 */

// Code 128 patterns (indices 0..106): each pattern is 6 bar/space widths (sum=11, except stop=13)
const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_B = 104;
const STOP_CODE = 106;

export interface Code128Result {
  svg: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
}

/**
 * Generates a Code-128B barcode SVG string for any ASCII text.
 */
export function generateCode128Svg(
  text: string,
  options: { height?: number; barWidth?: number; quietZone?: number } = {}
): Code128Result {
  const height = options.height ?? 44;
  const barWidth = options.barWidth ?? 1.5;
  const quietZone = options.quietZone ?? 8;

  const clean = (text || 'GSVISION').replace(/[^\x20-\x7E]/g, '');
  const codes: number[] = [START_B];
  let checksum = START_B;

  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i) - 32;
    codes.push(code);
    checksum += code * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(STOP_CODE);

  let x = quietZone;
  const paths: string[] = [];

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code] || CODE128_PATTERNS[0];
    for (let j = 0; j < pattern.length; j++) {
      const w = parseInt(pattern[j], 10) * barWidth;
      if (j % 2 === 0) {
        paths.push(`M${x.toFixed(2)} 0h${w.toFixed(2)}v${height}h-${w.toFixed(2)}z`);
      }
      x += w;
    }
  }

  const totalWidth = Math.ceil(x + quietZone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}" width="100%" height="${height}" preserveAspectRatio="none" shape-rendering="crispEdges" style="display:block;"><path fill="#000000" d="${paths.join('')}"/></svg>`;

  return {
    svg,
    viewBoxWidth: totalWidth,
    viewBoxHeight: height,
  };
}
