export interface SVGOptimizeOptions {
  precision?: number; // decimal places, default 2
  removeComments?: boolean;
  collapseWhitespace?: boolean;
  removeRedundantAttributes?: boolean;
}

export interface SVGOptimizeResult {
  originalSize: number;
  optimizedSize: number;
  bytesSaved: number;
  percentSaved: number;
  optimizedSvg: string;
}

export class SVGOptimizer {
  /**
   * Optimize SVG markup string with precision rounding and clean attribute trimming
   */
  static optimize(svg: string, options: SVGOptimizeOptions = {}): SVGOptimizeResult {
    const precision = options.precision ?? 2;
    const originalSize = new TextEncoder().encode(svg).length;

    let res = svg;

    // 1. Remove XML declaration and doctype if present
    res = res.replace(/<\?xml[^>]*\?>\s*/gi, '');
    res = res.replace(/<!DOCTYPE[^>]*>\s*/gi, '');

    // 2. Remove comments
    if (options.removeComments !== false) {
      res = res.replace(/<!--[\s\S]*?-->/g, '');
    }

    // 3. Remove redundant attributes
    if (options.removeRedundantAttributes !== false) {
      res = res.replace(/\s+stroke-dasharray="none"/gi, '');
      res = res.replace(/\s+opacity="1"/gi, '');
      res = res.replace(/\s+fill-opacity="1"/gi, '');
      res = res.replace(/\s+stroke-opacity="1"/gi, '');
    }

    // 4. Remove empty <g></g> tags
    res = res.replace(/<g[^>]*>\s*<\/g>/gi, '');

    // 5. Round numeric precision in coordinates and path data
    res = res.replace(/(\d+\.\d{3,})/g, (match) => {
      const num = parseFloat(match);
      return Number(num.toFixed(precision)).toString();
    });

    // 6. Clean and simplify path data spacing
    res = res.replace(/d="([^"]+)"/g, (_match, pathData) => {
      const cleanedPath = pathData
        .replace(/\s*([MmLlHhVvCcSsQqTtAaZz])\s*/g, ' $1 ')
        .replace(/\s{2,}/g, ' ')
        .trim();
      return `d="${cleanedPath}"`;
    });

    // 7. Collapse extraneous whitespace between tags
    if (options.collapseWhitespace !== false) {
      res = res.replace(/>\s+</g, '><').trim();
    }

    const optimizedSize = new TextEncoder().encode(res).length;
    const bytesSaved = Math.max(0, originalSize - optimizedSize);
    const percentSaved = originalSize > 0 ? Math.round((bytesSaved / originalSize) * 100) : 0;

    return {
      originalSize,
      optimizedSize,
      bytesSaved,
      percentSaved,
      optimizedSvg: res,
    };
  }
}
