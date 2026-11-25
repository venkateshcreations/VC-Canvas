import {
  SceneNode,
  RectangleNode,
  EllipseNode,
  PolygonNode,
  StarNode,
  TextNode,
  LineNode,
  ArrowNode,
  PathNode,
  ImageNode,
  DesignTokenLibrary,
} from '../document/types';
import { VectorShapeRenderer } from '../canvas/VectorShapeRenderer';
import { PaintEffectsEngine } from '../canvas/PaintEffectsEngine';

export type ExportFormat = 'png' | 'jpg' | 'webp' | 'svg' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  scale: number; // 1, 2, 3, 4
  quality?: number; // 0 to 1 for JPG/WebP
  transparent?: boolean;
  backgroundColor?: string;
}

export class ExportEngine {
  /**
   * Render a SceneNode to an offscreen HTML Canvas at the specified scale
   */
  static renderNodeToCanvas(
    node: SceneNode,
    scale = 1,
    transparent = false,
    defaultBg = '#ffffff'
  ): HTMLCanvasElement {
    const width = Math.max(1, Math.round(node.width * scale));
    const height = Math.max(1, Math.round(node.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to create 2D canvas context for export');
    }

    // Background fill if not transparent
    if (!transparent) {
      const bgColor = (node as any).backgroundColor || defaultBg;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-node.x, -node.y);

    // Render node and its children
    this.renderNodeRecursive(ctx, node);

    ctx.restore();
    return canvas;
  }

  /**
   * Render multiple SceneNodes to an offscreen HTML Canvas at the specified scale
   */
  static renderNodesToCanvas(
    nodes: SceneNode[],
    scale = 1,
    transparent = false,
    defaultBg = '#ffffff'
  ): HTMLCanvasElement {
    if (nodes.length === 1) {
      return this.renderNodeToCanvas(nodes[0], scale, transparent, defaultBg);
    }
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + n.width));
    const maxY = Math.max(...nodes.map((n) => n.y + n.height));
    const width = Math.max(1, Math.round((maxX - minX) * scale));
    const height = Math.max(1, Math.round((maxY - minY) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to create 2D canvas context for export');
    }

    if (!transparent) {
      ctx.fillStyle = defaultBg;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);

    for (const node of nodes) {
      this.renderNodeRecursive(ctx, node);
    }

    ctx.restore();
    return canvas;
  }

  static async exportNodesToPNG(nodes: SceneNode[], scale = 1, transparent = false): Promise<Blob> {
    const canvas = this.renderNodesToCanvas(nodes, scale, transparent);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate PNG blob'));
      }, 'image/png');
    });
  }

  static async exportNodesToJPG(nodes: SceneNode[], scale = 1, quality = 0.92): Promise<Blob> {
    const canvas = this.renderNodesToCanvas(nodes, scale, false, '#ffffff');
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate JPG blob'));
      }, 'image/jpeg', quality);
    });
  }

  /**
   * Recursively draw node hierarchy onto canvas context
   */
  private static renderNodeRecursive(ctx: CanvasRenderingContext2D, node: SceneNode): void {
    if (!node.visible) return;

    ctx.save();
    ctx.globalAlpha = node.opacity ?? 1;

    // Apply rotation
    if (node.rotation) {
      const cx = node.x + node.width / 2;
      const cy = node.y + node.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((node.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    switch (node.type) {
      case 'rectangle': {
        const rect = node as RectangleNode;
        ctx.beginPath();
        const r = rect.cornerRadius;
        if (typeof r === 'number' && r > 0 && typeof ctx.roundRect === 'function') {
          ctx.roundRect(rect.x, rect.y, rect.width, rect.height, r);
        } else if (Array.isArray(r) && typeof ctx.roundRect === 'function') {
          ctx.roundRect(rect.x, rect.y, rect.width, rect.height, r);
        } else {
          ctx.rect(rect.x, rect.y, rect.width, rect.height);
        }

        // Fills
        for (const fill of rect.fills || []) {
          if (fill.visible && fill.color) {
            ctx.fillStyle = fill.color;
            ctx.fill();
          }
        }
        // Strokes
        for (const stroke of rect.strokes || []) {
          if (stroke.visible && stroke.width > 0) {
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            ctx.stroke();
          }
        }
        break;
      }

      case 'ellipse': {
        const ell = node as EllipseNode;
        ctx.beginPath();
        ctx.ellipse(
          ell.x + ell.width / 2,
          ell.y + ell.height / 2,
          ell.width / 2,
          ell.height / 2,
          0,
          0,
          Math.PI * 2
        );
        for (const fill of ell.fills || []) {
          if (fill.visible && fill.color) {
            ctx.fillStyle = fill.color;
            ctx.fill();
          }
        }
        for (const stroke of ell.strokes || []) {
          if (stroke.visible && stroke.width > 0) {
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            ctx.stroke();
          }
        }
        break;
      }

      case 'polygon':
        VectorShapeRenderer.drawPolygon(ctx, node as PolygonNode);
        break;

      case 'star':
        VectorShapeRenderer.drawStar(ctx, node as StarNode);
        break;

      case 'arrow':
        VectorShapeRenderer.drawArrow(ctx, node as ArrowNode);
        break;

      case 'path':
        VectorShapeRenderer.drawPath(ctx, node as PathNode);
        break;

      case 'line': {
        const ln = node as LineNode;
        ctx.beginPath();
        ctx.moveTo(ln.x, ln.y);
        ctx.lineTo(ln.x + ln.width, ln.y + ln.height);
        const stroke = ln.strokes?.[0];
        ctx.strokeStyle = stroke?.color || '#000000';
        ctx.lineWidth = stroke?.width || 1;
        ctx.stroke();
        break;
      }

      case 'image':
        VectorShapeRenderer.drawImage(ctx, node as ImageNode);
        break;

      case 'text': {
        const tn = node as TextNode;
        PaintEffectsEngine.renderTextNode(ctx, tn);
        break;
      }

      case 'frame':
      case 'group':
      case 'component':
      case 'component-set':
      case 'section':
      case 'instance': {
        const fn = node as any;
        const cr = fn.cornerRadius;
        ctx.beginPath();
        if (typeof cr === 'number' && cr > 0 && typeof ctx.roundRect === 'function') {
          ctx.roundRect(node.x, node.y, node.width, node.height, cr);
        } else if (Array.isArray(cr) && typeof ctx.roundRect === 'function') {
          ctx.roundRect(node.x, node.y, node.width, node.height, cr);
        } else {
          ctx.rect(node.x, node.y, node.width, node.height);
        }

        // Fills
        if (node.fills && node.fills.length > 0) {
          for (const fill of node.fills) {
            if (!fill.visible) continue;
            if (fill.color) {
              ctx.fillStyle = fill.color;
              ctx.fill();
            }
          }
        } else if (fn.backgroundColor) {
          ctx.fillStyle = fn.backgroundColor;
          ctx.fill();
        }

        // Strokes
        if (node.strokes && node.strokes.length > 0) {
          for (const stroke of node.strokes) {
            if (!stroke.visible || stroke.width <= 0) continue;
            ctx.strokeStyle = stroke.color || '#000000';
            ctx.lineWidth = stroke.width || 1;
            ctx.stroke();
          }
        }
        break;
      }
    }

    // Children rendering
    if (node.children && node.children.length > 0) {
      if ((node as any).clipContent) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(node.x, node.y, node.width, node.height);
        ctx.clip();
      }
      for (const child of node.children) {
        this.renderNodeRecursive(ctx, child);
      }
      if ((node as any).clipContent) {
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /**
   * Export to PNG Blob
   */
  static async exportToPNG(node: SceneNode, scale = 1, transparent = false): Promise<Blob> {
    const canvas = this.renderNodeToCanvas(node, scale, transparent);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate PNG blob'));
      }, 'image/png');
    });
  }

  /**
   * Export to JPEG Blob
   */
  static async exportToJPG(node: SceneNode, scale = 1, quality = 0.92): Promise<Blob> {
    const canvas = this.renderNodeToCanvas(node, scale, false, '#ffffff');
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate JPG blob'));
      }, 'image/jpeg', quality);
    });
  }

  /**
   * Export to WebP Blob
   */
  static async exportToWebP(node: SceneNode, scale = 1, quality = 0.9): Promise<Blob> {
    const canvas = this.renderNodeToCanvas(node, scale, true);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate WebP blob'));
      }, 'image/webp', quality);
    });
  }

  /**
   * Export SceneNode to clean Vector SVG markup
   */
  static exportToSVG(node: SceneNode): string {
    const w = node.width;
    const h = node.height;
    const elements: string[] = [];

    const convertNodeToSvg = (n: SceneNode): string => {
      if (!n.visible) return '';

      const relX = n.x - node.x;
      const relY = n.y - node.y;
      const opacity = n.opacity !== undefined && n.opacity < 1 ? ` opacity="${n.opacity}"` : '';
      const transform = n.rotation
        ? ` transform="rotate(${n.rotation} ${relX + n.width / 2} ${relY + n.height / 2})"`
        : '';

      const fillCol = n.fills?.find((f) => f.visible)?.color || 'none';
      const stroke = n.strokes?.find((s) => s.visible);
      const strokeAttr = stroke
        ? ` stroke="${stroke.color}" stroke-width="${stroke.width}" stroke-dasharray="${
            stroke.style === 'dashed' ? '6,6' : stroke.style === 'dotted' ? '2,2' : 'none'
          }"`
        : '';

      switch (n.type) {
        case 'rectangle': {
          const rect = n as RectangleNode;
          const r = typeof rect.cornerRadius === 'number' ? rect.cornerRadius : 0;
          return `<rect x="${relX}" y="${relY}" width="${rect.width}" height="${rect.height}" rx="${r}" fill="${fillCol}"${strokeAttr}${opacity}${transform} />`;
        }

        case 'ellipse': {
          const rx = n.width / 2;
          const ry = n.height / 2;
          const cx = relX + rx;
          const cy = relY + ry;
          return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fillCol}"${strokeAttr}${opacity}${transform} />`;
        }

        case 'line': {
          const x2 = relX + n.width;
          const y2 = relY + n.height;
          return `<line x1="${relX}" y1="${relY}" x2="${x2}" y2="${y2}" stroke="${stroke?.color || '#000'}" stroke-width="${stroke?.width || 1}"${opacity}${transform} />`;
        }

        case 'text': {
          const tn = n as TextNode;
          return `<text x="${relX}" y="${relY + tn.fontSize}" font-family="${tn.fontFamily || 'Inter, sans-serif'}" font-size="${tn.fontSize}" font-weight="${tn.fontWeight || 400}" fill="${fillCol === 'none' ? '#000000' : fillCol}"${opacity}${transform}>${escapeXml(tn.text)}</text>`;
        }

        case 'polygon': {
          const poly = n as PolygonNode;
          const sides = Math.max(3, poly.sides || 3);
          const rx = poly.width / 2;
          const ry = poly.height / 2;
          const cx = relX + rx;
          const cy = relY + ry;
          const pts: string[] = [];
          for (let i = 0; i < sides; i++) {
            const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
            const px = cx + rx * Math.cos(angle);
            const py = cy + ry * Math.sin(angle);
            pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
          }
          return `<polygon points="${pts.join(' ')}" fill="${fillCol}"${strokeAttr}${opacity}${transform} />`;
        }

        case 'star': {
          const star = n as StarNode;
          const points = Math.max(3, star.points || 5);
          const ratio = Math.max(0.1, Math.min(0.9, star.innerRadiusRatio ?? 0.38));
          const rx = star.width / 2;
          const ry = star.height / 2;
          const innerRx = rx * ratio;
          const innerRy = ry * ratio;
          const cx = relX + rx;
          const cy = relY + ry;
          const total = points * 2;
          const pts: string[] = [];
          for (let i = 0; i < total; i++) {
            const isOuter = i % 2 === 0;
            const currentRx = isOuter ? rx : innerRx;
            const currentRy = isOuter ? ry : innerRy;
            const angle = (i * Math.PI) / points - Math.PI / 2;
            const px = cx + currentRx * Math.cos(angle);
            const py = cy + currentRy * Math.sin(angle);
            pts.push(`${px.toFixed(2)},${py.toFixed(2)}`);
          }
          return `<polygon points="${pts.join(' ')}" fill="${fillCol}"${strokeAttr}${opacity}${transform} />`;
        }

        case 'arrow': {
          const arr = n as ArrowNode;
          const x2 = relX + arr.width;
          const y2 = relY + arr.height;
          const arrowSize = arr.arrowSize || 14;
          const angle = Math.atan2(arr.height, arr.width);
          const p1x = x2 - arrowSize * Math.cos(angle - Math.PI / 6);
          const p1y = y2 - arrowSize * Math.sin(angle - Math.PI / 6);
          const p2x = x2 - arrowSize * Math.cos(angle + Math.PI / 6);
          const p2y = y2 - arrowSize * Math.sin(angle + Math.PI / 6);
          const col = stroke?.color || '#000000';
          return `<g${opacity}${transform}><line x1="${relX}" y1="${relY}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${stroke?.width || 2}" /><polygon points="${x2},${y2} ${p1x.toFixed(2)},${p1y.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}" fill="${col}" stroke="${col}" /></g>`;
        }

        case 'path': {
          const pn = n as PathNode;
          return `<path d="${pn.pathData}" transform="translate(${relX - pn.x}, ${relY - pn.y})${transform}" fill="${fillCol}"${strokeAttr}${opacity} />`;
        }

        case 'image': {
          const imgNode = n as ImageNode;
          return `<image href="${imgNode.src}" x="${relX}" y="${relY}" width="${imgNode.width}" height="${imgNode.height}"${opacity}${transform} preserveAspectRatio="none" />`;
        }

        case 'frame':
        case 'section':
        case 'group':
        case 'component':
        case 'instance': {
          const childrenXml = (n.children || []).map((c) => convertNodeToSvg(c)).join('\n  ');
          const bgRect = (n as any).backgroundColor
            ? `<rect x="${relX}" y="${relY}" width="${n.width}" height="${n.height}" fill="${(n as any).backgroundColor}" />\n  `
            : '';
          return `<g id="${n.name.replace(/[^a-zA-Z0-9_-]/g, '_')}"${opacity}${transform}>\n  ${bgRect}${childrenXml}\n</g>`;
        }

        default:
          return '';
      }
    };

    const content = convertNodeToSvg(node);
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  ${content}
</svg>`;
  }

  /**
   * Export one or more frames to a standard PDF 1.4 binary file
   */
  static async exportToPDF(nodes: SceneNode[]): Promise<Blob> {
    const validNodes = nodes.filter((n) => n.width > 0 && n.height > 0);
    if (validNodes.length === 0) {
      throw new Error('No valid nodes for PDF export');
    }

    // Generate high-resolution PNG image data for each page
    const pageImages: { width: number; height: number; jpegData: Uint8Array }[] = [];
    for (const node of validNodes) {
      const jpgBlob = await this.exportToJPG(node, 2, 0.95);
      const arrayBuffer = await jpgBlob.arrayBuffer();
      pageImages.push({
        width: Math.round(node.width * 0.75), // Convert px to 72dpi pt
        height: Math.round(node.height * 0.75),
        jpegData: new Uint8Array(arrayBuffer),
      });
    }

    const pdfBinary = this.generatePDF14Binary(pageImages);
    return new Blob([pdfBinary as any], { type: 'application/pdf' });
  }

  /**
   * Standard PDF 1.4 Document Generator
   */
  private static generatePDF14Binary(
    pages: { width: number; height: number; jpegData: Uint8Array }[]
  ): Uint8Array {
    const encoder = new TextEncoder();
    const parts: Uint8Array[] = [];
    let currentOffset = 0;
    const offsets: number[] = [0];

    const writeString = (str: string) => {
      const bytes = encoder.encode(str);
      parts.push(bytes);
      currentOffset += bytes.length;
    };

    const writeBinary = (bytes: Uint8Array) => {
      parts.push(bytes);
      currentOffset += bytes.length;
    };

    // Header
    writeString('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // 1: Catalog
    offsets.push(currentOffset);
    writeString('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // 2: Pages Parent
    const pageObjIds: number[] = [];
    let nextObjId = 3;
    for (let i = 0; i < pages.length; i++) {
      pageObjIds.push(nextObjId);
      nextObjId += 3; // page, content, image xobject
    }

    offsets.push(currentOffset);
    writeString(
      `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
    );

    // Write each page
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const pageId = pageObjIds[i];
      const contentId = pageId + 1;
      const imageId = pageId + 2;

      // Page Object
      offsets.push(currentOffset);
      writeString(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Contents ${contentId} 0 R /Resources << /XObject << /Im${i} ${imageId} 0 R >> >> >>\nendobj\n`
      );

      // Content Stream
      const streamContent = `q\n${page.width} 0 0 ${page.height} 0 0 cm\n/Im${i} Do\nQ\n`;
      offsets.push(currentOffset);
      writeString(
        `${contentId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`
      );

      // Image XObject (DCTDecode JPEG)
      offsets.push(currentOffset);
      writeString(
        `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.width * 2} /Height ${page.height * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegData.length} >>\nstream\n`
      );
      writeBinary(page.jpegData);
      writeString('\nendstream\nendobj\n');
    }

    // XRef Table
    const xrefOffset = currentOffset;
    const totalObjects = nextObjId;
    writeString(`xref\n0 ${totalObjects}\n0000000000 65535 f \n`);
    for (let i = 1; i < totalObjects; i++) {
      const off = offsets[i] || 0;
      const offStr = String(off).padStart(10, '0');
      writeString(`${offStr} 00000 n \n`);
    }

    // Trailer
    writeString(
      `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    // Merge parts into one Uint8Array
    const totalLength = parts.reduce((sum, p) => sum + p.length, 0);
    const result = new Uint8Array(totalLength);
    let pos = 0;
    for (const part of parts) {
      result.set(part, pos);
      pos += part.length;
    }

    return result;
  }

  /**
   * Export Design Tokens to CSS Custom Properties
   */
  static exportTokensToCSS(tokens: DesignTokenLibrary): string {
    const lines: string[] = [':root {'];

    // Colors
    lines.push('  /* Colors */');
    for (const c of tokens.colors) {
      const varName = `--color-${c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      lines.push(`  ${varName}: ${c.value};`);
    }

    // Spacing
    lines.push('\n  /* Spacing */');
    for (const s of tokens.spacing) {
      lines.push(`  --spacing-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}: ${s.value}px;`);
    }

    // Radius
    lines.push('\n  /* Border Radius */');
    for (const r of tokens.radii) {
      lines.push(`  --radius-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}: ${r.value}px;`);
    }

    lines.push('}\n');
    return lines.join('\n');
  }

  /**
   * Export Design Tokens to Tailwind theme configuration
   */
  static exportTokensToTailwind(tokens: DesignTokenLibrary): string {
    const themeObj: any = {
      theme: {
        extend: {
          colors: {},
          spacing: {},
          borderRadius: {},
        },
      },
    };

    for (const c of tokens.colors) {
      const key = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      themeObj.theme.extend.colors[key] = c.value;
    }

    for (const s of tokens.spacing) {
      const key = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      themeObj.theme.extend.spacing[key] = `${s.value}px`;
    }

    for (const r of tokens.radii) {
      const key = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      themeObj.theme.extend.borderRadius[key] = `${r.value}px`;
    }

    return `// tailwind.config.js\nmodule.exports = ${JSON.stringify(themeObj, null, 2)};\n`;
  }
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
