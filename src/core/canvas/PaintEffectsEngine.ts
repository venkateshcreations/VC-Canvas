import { PaintStyle, StrokeStyle, EffectStyle, BlendMode, TextNode } from '../document/types';

export class PaintEffectsEngine {
  /**
   * Create fill pattern / gradient or solid color on canvas context
   */
  static getFillStyle(
    ctx: CanvasRenderingContext2D,
    fill: PaintStyle,
    x: number,
    y: number,
    width: number,
    height: number
  ): string | CanvasGradient | CanvasPattern {
    if (fill.type === 'gradient-linear') {
      const angleDeg = fill.angle ?? 180;
      const rad = (angleDeg * Math.PI) / 180;

      // Center of box
      const cx = x + width / 2;
      const cy = y + height / 2;
      const halfDiagonal = Math.hypot(width, height) / 2;

      const x1 = cx - Math.cos(rad) * halfDiagonal;
      const y1 = cy - Math.sin(rad) * halfDiagonal;
      const x2 = cx + Math.cos(rad) * halfDiagonal;
      const y2 = cy + Math.sin(rad) * halfDiagonal;

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      const stops = fill.stops && fill.stops.length > 0
        ? fill.stops
        : [
            { color: '#3b82f6', position: 0 },
            { color: '#8b5cf6', position: 1 },
          ];

      const sortedStops = [...stops].sort((a, b) => a.position - b.position);
      for (const stop of sortedStops) {
        grad.addColorStop(Math.max(0, Math.min(1, stop.position)), stop.color);
      }
      return grad;
    }

    if (fill.type === 'gradient-radial') {
      const cx = x + width / 2;
      const cy = y + height / 2;
      const radius = Math.max(1, Math.max(width, height) / 2);

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      const stops = fill.stops && fill.stops.length > 0
        ? fill.stops
        : [
            { color: '#ffffff', position: 0 },
            { color: '#3b82f6', position: 1 },
          ];

      const sortedStops = [...stops].sort((a, b) => a.position - b.position);
      for (const stop of sortedStops) {
        grad.addColorStop(Math.max(0, Math.min(1, stop.position)), stop.color);
      }
      return grad;
    }

    return fill.color || '#3b82f6';
  }

  /**
   * Apply stroke styles including line dash pattern
   */
  static applyStroke(ctx: CanvasRenderingContext2D, stroke: StrokeStyle) {
    ctx.strokeStyle = stroke.color || '#000000';
    ctx.lineWidth = stroke.width || 1;

    if (stroke.style === 'dashed') {
      const dash = Math.max(2, stroke.width * 3);
      const gap = Math.max(2, stroke.width * 2);
      ctx.setLineDash([dash, gap]);
    } else if (stroke.style === 'dotted') {
      const dot = Math.max(1, stroke.width);
      const gap = Math.max(2, stroke.width * 2);
      ctx.setLineDash([dot, gap]);
    } else {
      ctx.setLineDash([]);
    }
  }

  /**
   * Apply Drop Shadow and Layer Blur effects
   */
  static applyEffects(ctx: CanvasRenderingContext2D, effects: EffectStyle[]) {
    for (const effect of effects) {
      if (!effect.visible) continue;

      if (effect.type === 'drop-shadow') {
        ctx.shadowColor = effect.color || 'rgba(0,0,0,0.4)';
        ctx.shadowOffsetX = effect.x ?? 0;
        ctx.shadowOffsetY = effect.y ?? 4;
        ctx.shadowBlur = effect.blur ?? 12;
      } else if (effect.type === 'layer-blur') {
        ctx.filter = `blur(${effect.blur || 4}px)`;
      }
    }
  }

  /**
   * Reset effects after rendering a node to avoid leaking to other nodes
   */
  static resetEffects(ctx: CanvasRenderingContext2D) {
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;
    ctx.filter = 'none';
    ctx.setLineDash([]);
  }

  /**
   * Map BlendMode to Canvas2D GlobalCompositeOperation
   */
  static mapBlendMode(mode?: BlendMode): GlobalCompositeOperation {
    switch (mode) {
      case 'multiply':
        return 'multiply';
      case 'screen':
        return 'screen';
      case 'overlay':
        return 'overlay';
      case 'darken':
        return 'darken';
      case 'lighten':
        return 'lighten';
      case 'color-dodge':
        return 'color-dodge';
      case 'color-burn':
        return 'color-burn';
      case 'hard-light':
        return 'hard-light';
      case 'soft-light':
        return 'soft-light';
      case 'difference':
        return 'difference';
      case 'exclusion':
        return 'exclusion';
      default:
        return 'source-over';
    }
  }

  /**
   * Render multiline text with proper line-height, letter-spacing, and text-decoration
   */
  static renderTextNode(ctx: CanvasRenderingContext2D, node: TextNode) {
    const fontSize = node.fontSize || 16;
    const fontFamily = node.fontFamily || 'Inter, sans-serif';
    const fontWeight = node.fontWeight || 400;
    // Standardize line height: if <= 3, it's a multiplier; if > 3, it's in px
    const lineHeight =
      !node.lineHeight || node.lineHeight <= 0
        ? fontSize * 1.35
        : node.lineHeight <= 3
        ? fontSize * node.lineHeight
        : node.lineHeight;

    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const align = node.textAlign === 'justify' ? 'left' : (node.textAlign || 'left');
    ctx.textAlign = align as CanvasTextAlign;
    ctx.textBaseline = 'top';

    if (node.letterSpacing && 'letterSpacing' in ctx) {
      (ctx as any).letterSpacing = `${node.letterSpacing}px`;
    }

    const rawParagraphs = (node.text || '').split('\n');
    const lines: string[] = [];
    const shouldWrap = node.autoResize !== 'auto-width' && node.width > 0;
    for (const para of rawParagraphs) {
      if (!shouldWrap || para.length === 0) {
        lines.push(para);
        continue;
      }
      const words = para.split(' ');
      let currentLine = words[0] ?? '';
      for (let i = 1; i < words.length; i++) {
        const candidate = `${currentLine} ${words[i]}`;
        if (ctx.measureText(candidate).width <= node.width) {
          currentLine = candidate;
        } else {
          lines.push(currentLine);
          currentLine = words[i];
        }
      }
      lines.push(currentLine);
    }

    for (const fill of node.fills) {
      if (!fill.visible) continue;
      ctx.save();
      ctx.globalAlpha = ctx.globalAlpha * (fill.opacity ?? 1);
      const fillStyle = this.getFillStyle(ctx, fill, node.x, node.y, node.width, node.height);
      ctx.fillStyle = fillStyle;

      lines.forEach((line, index) => {
        const lineY = node.y + index * lineHeight;
        let lineX = node.x;

        if (node.textAlign === 'center') {
          lineX = node.x + node.width / 2;
        } else if (node.textAlign === 'right') {
          lineX = node.x + node.width;
        }

        ctx.fillText(line, lineX, lineY);

        // Text decorations (underline, strikethrough)
        if (node.textDecoration === 'underline' || node.textDecoration === 'line-through') {
          const metrics = ctx.measureText(line);
          const textWidth = metrics.width;
          let decoY = lineY + fontSize + 2;
          if (node.textDecoration === 'line-through') {
            decoY = lineY + fontSize / 2;
          }

          let startX = lineX;
          if (node.textAlign === 'center') startX = lineX - textWidth / 2;
          else if (node.textAlign === 'right') startX = lineX - textWidth;

          ctx.save();
          ctx.strokeStyle = typeof fillStyle === 'string' ? fillStyle : '#ffffff';
          ctx.lineWidth = Math.max(1, fontSize / 14);
          ctx.beginPath();
          ctx.moveTo(startX, decoY);
          ctx.lineTo(startX + textWidth, decoY);
          ctx.stroke();
          ctx.restore();
        }
      });
      ctx.restore();
    }

    // Reset letter-spacing
    if ('letterSpacing' in ctx) {
      (ctx as any).letterSpacing = '0px';
    }
  }
}
