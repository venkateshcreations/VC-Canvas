import { ViewportTransform } from '../document/types';
import { CoordinateTransform } from './CoordinateTransform';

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
   * Render Top Horizontal Ruler
   */
  static renderHorizontal(
    ctx: CanvasRenderingContext2D,
    width: number,
    viewport: ViewportTransform,
    cursorWorldX: number,
    isDarkTheme: boolean
  ) {
    const height = this.RULER_THICKNESS;
    const { panX, zoom } = viewport;
    const { major, minor } = this.getRulerStep(zoom);

    ctx.save();
    // Background
    ctx.fillStyle = isDarkTheme ? '#232323' : '#f0f0f0';
    ctx.fillRect(0, 0, width, height);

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

    // Cursor indicator
    const cursorSx = Math.round(cursorWorldX * zoom + panX);
    if (cursorSx >= 0 && cursorSx <= width) {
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
   * Render Left Vertical Ruler
   */
  static renderVertical(
    ctx: CanvasRenderingContext2D,
    height: number,
    viewport: ViewportTransform,
    cursorWorldY: number,
    isDarkTheme: boolean
  ) {
    const width = this.RULER_THICKNESS;
    const { panY, zoom } = viewport;
    const { major, minor } = this.getRulerStep(zoom);

    ctx.save();
    // Background
    ctx.fillStyle = isDarkTheme ? '#232323' : '#f0f0f0';
    ctx.fillRect(0, 0, width, height);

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

    // Cursor indicator
    const cursorSy = Math.round(cursorWorldY * zoom + panY);
    if (cursorSy >= 0 && cursorSy <= height) {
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
