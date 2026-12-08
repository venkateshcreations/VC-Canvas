import { ViewportTransform } from '../document/types';
import { CoordinateTransform } from './CoordinateTransform';

export interface RulerRangeHighlight {
  start: number; // World coordinate start (x or y)
  end: number;   // World coordinate end (x+w or y+h)
}

export class RulerRenderer {
  public static readonly RULER_THICKNESS = 20;

  /**
   * Determine step interval for ruler ticks based on zoom level
   */
  public static getRulerStep(zoom: number): { major: number; minor: number } {
    let major = 100;
    if (zoom >= 4) major = 10;
    else if (zoom >= 2) major = 25;
    else if (zoom >= 1) major = 50;
    else if (zoom >= 0.5) major = 100;
    else if (zoom >= 0.25) major = 200;
    else if (zoom >= 0.1) major = 500;
    else major = 1000;

    return { major, minor: major / 5 };
  }

  /**
   * Render Top Horizontal Ruler with live cursor tick and active selection/shape span highlight
   */
  static renderHorizontal(
    ctx: CanvasRenderingContext2D,
    width: number,
    viewport: ViewportTransform,
    cursorWorldX: number,
    isDarkTheme: boolean,
    highlightRange?: RulerRangeHighlight | null
  ) {
    const height = this.RULER_THICKNESS;
    const { panX, zoom } = viewport;
    const { major, minor } = this.getRulerStep(zoom);

    ctx.save();
    // Background
    ctx.fillStyle = isDarkTheme ? '#232323' : '#f0f0f0';
    ctx.fillRect(0, 0, width, height);

    // Active shape / selection span highlight (Figma & FigCraft behavior)
    if (highlightRange) {
      const sStart = Math.round(highlightRange.start * zoom + panX);
      const sEnd = Math.round(highlightRange.end * zoom + panX);
      const spanLeft = Math.max(this.RULER_THICKNESS, Math.min(sStart, sEnd));
      const spanRight = Math.min(width, Math.max(sStart, sEnd));
      if (spanRight > spanLeft) {
        ctx.fillStyle = 'rgba(13, 153, 255, 0.22)';
        ctx.fillRect(spanLeft, 0, spanRight - spanLeft, height);
      }
    }

    // Border
    ctx.strokeStyle = isDarkTheme ? '#333333' : '#d8d8d8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height - 0.5);
    ctx.lineTo(width, height - 0.5);
    ctx.stroke();

    const startWorldX = Math.floor(CoordinateTransform.screenToWorld(0, 0, viewport).x / minor) * minor;
    const endWorldX = Math.ceil(CoordinateTransform.screenToWorld(width, 0, viewport).x / minor) * minor;

    ctx.font = '9px Inter, monospace';
    ctx.fillStyle = isDarkTheme ? '#888888' : '#666666';
    ctx.strokeStyle = isDarkTheme ? '#444444' : '#cccccc';

    for (let wx = startWorldX; wx <= endWorldX; wx += minor) {
      const sx = Math.round(wx * zoom + panX);
      if (sx < 0 || sx > width) continue;

      const isMajor = Math.abs(wx % major) < 0.001 || Math.abs(Math.abs(wx % major) - major) < 0.001;
      const tickH = isMajor ? 9 : 4;

      ctx.beginPath();
      ctx.moveTo(sx + 0.5, height - tickH);
      ctx.lineTo(sx + 0.5, height);
      ctx.stroke();

      if (isMajor) {
        ctx.fillText(Math.round(wx).toString(), sx + 3, 11);
      }
    }

    // Active range edge ticks & coordinate badges
    if (highlightRange) {
      const sStart = Math.round(highlightRange.start * zoom + panX);
      const sEnd = Math.round(highlightRange.end * zoom + panX);
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 1.5;
      for (const edgeSx of [sStart, sEnd]) {
        if (edgeSx >= this.RULER_THICKNESS && edgeSx <= width) {
          ctx.beginPath();
          ctx.moveTo(edgeSx + 0.5, 0);
          ctx.lineTo(edgeSx + 0.5, height);
          ctx.stroke();
        }
      }
      ctx.font = '600 9px Inter, monospace';
      ctx.fillStyle = '#38bdf8';
      if (sStart >= this.RULER_THICKNESS && sStart <= width - 24) {
        ctx.fillText(`${Math.round(highlightRange.start)}`, sStart + 3, 10);
      }
      if (sEnd >= this.RULER_THICKNESS && sEnd <= width - 24 && Math.abs(sEnd - sStart) > 28) {
        ctx.fillText(`${Math.round(highlightRange.end)}`, sEnd + 3, 10);
      }
    }

    // Cursor indicator
    const cursorSx = Math.round(cursorWorldX * zoom + panX);
    if (cursorSx >= this.RULER_THICKNESS && cursorSx <= width) {
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cursorSx + 0.5, 0);
      ctx.lineTo(cursorSx + 0.5, height);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Render Left Vertical Ruler with live cursor tick and active selection/shape span highlight
   */
  static renderVertical(
    ctx: CanvasRenderingContext2D,
    height: number,
    viewport: ViewportTransform,
    cursorWorldY: number,
    isDarkTheme: boolean,
    highlightRange?: RulerRangeHighlight | null
  ) {
    const width = this.RULER_THICKNESS;
    const { panY, zoom } = viewport;
    const { major, minor } = this.getRulerStep(zoom);

    ctx.save();
    // Background
    ctx.fillStyle = isDarkTheme ? '#232323' : '#f0f0f0';
    ctx.fillRect(0, 0, width, height);

    // Active shape / selection span highlight
    if (highlightRange) {
      const sStart = Math.round(highlightRange.start * zoom + panY);
      const sEnd = Math.round(highlightRange.end * zoom + panY);
      const spanTop = Math.max(this.RULER_THICKNESS, Math.min(sStart, sEnd));
      const spanBottom = Math.min(height, Math.max(sStart, sEnd));
      if (spanBottom > spanTop) {
        ctx.fillStyle = 'rgba(13, 153, 255, 0.22)';
        ctx.fillRect(0, spanTop, width, spanBottom - spanTop);
      }
    }

    // Border
    ctx.strokeStyle = isDarkTheme ? '#333333' : '#d8d8d8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width - 0.5, 0);
    ctx.lineTo(width - 0.5, height);
    ctx.stroke();

    const startWorldY = Math.floor(CoordinateTransform.screenToWorld(0, 0, viewport).y / minor) * minor;
    const endWorldY = Math.ceil(CoordinateTransform.screenToWorld(0, height, viewport).y / minor) * minor;

    ctx.font = '8px Inter, monospace';
    ctx.fillStyle = isDarkTheme ? '#888888' : '#666666';
    ctx.strokeStyle = isDarkTheme ? '#444444' : '#cccccc';

    for (let wy = startWorldY; wy <= endWorldY; wy += minor) {
      const sy = Math.round(wy * zoom + panY);
      if (sy < 0 || sy > height) continue;

      const isMajor = Math.abs(wy % major) < 0.001 || Math.abs(Math.abs(wy % major) - major) < 0.001;
      const tickW = isMajor ? 9 : 4;

      ctx.beginPath();
      ctx.moveTo(width - tickW, sy + 0.5);
      ctx.lineTo(width, sy + 0.5);
      ctx.stroke();

      if (isMajor) {
        ctx.save();
        ctx.translate(11, sy + 3);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(Math.round(wy).toString(), 0, 0);
        ctx.restore();
      }
    }

    // Active range edge ticks
    if (highlightRange) {
      const sStart = Math.round(highlightRange.start * zoom + panY);
      const sEnd = Math.round(highlightRange.end * zoom + panY);
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 1.5;
      for (const edgeSy of [sStart, sEnd]) {
        if (edgeSy >= this.RULER_THICKNESS && edgeSy <= height) {
          ctx.beginPath();
          ctx.moveTo(0, edgeSy + 0.5);
          ctx.lineTo(width, edgeSy + 0.5);
          ctx.stroke();
        }
      }
    }

    // Cursor indicator
    const cursorSy = Math.round(cursorWorldY * zoom + panY);
    if (cursorSy >= this.RULER_THICKNESS && cursorSy <= height) {
      ctx.strokeStyle = '#0d99ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cursorSy + 0.5);
      ctx.lineTo(width, cursorSy + 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }
}
