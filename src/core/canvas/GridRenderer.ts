import { ViewportTransform } from '../document/types';
import { CoordinateTransform } from './CoordinateTransform';

export class GridRenderer {
  /**
   * Render an adaptive infinite grid of dots/lines matching Figma
   */
  static render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    viewport: ViewportTransform,
    isDarkTheme: boolean
  ) {
    const { panX, panY, zoom } = viewport;

    // Determine grid step in world units depending on zoom
    // We want visually spaced dots between 16px and 48px apart on screen
    let baseStep = 10;
    while (baseStep * zoom < 15) {
      baseStep *= 5;
    }
    while (baseStep * zoom > 80) {
      baseStep /= 2;
    }

    const screenStep = baseStep * zoom;
    const dotColor = isDarkTheme ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';

    // World bounds visible in viewport
    const topLeft = CoordinateTransform.screenToWorld(0, 0, viewport);
    const bottomRight = CoordinateTransform.screenToWorld(width, height, viewport);

    const startX = Math.floor(topLeft.x / baseStep) * baseStep;
    const endX = Math.ceil(bottomRight.x / baseStep) * baseStep;
    const startY = Math.floor(topLeft.y / baseStep) * baseStep;
    const endY = Math.ceil(bottomRight.y / baseStep) * baseStep;

    ctx.save();
    ctx.fillStyle = dotColor;

    // Fast dot batch rendering
    const dotRadius = Math.max(1, Math.min(1.5, 1 * (window.devicePixelRatio || 1)));

    ctx.beginPath();
    for (let x = startX; x <= endX; x += baseStep) {
      const screenX = x * zoom + panX;
      for (let y = startY; y <= endY; y += baseStep) {
        const screenY = y * zoom + panY;
        ctx.moveTo(screenX + dotRadius, screenY);
        ctx.arc(screenX, screenY, dotRadius, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    // Subtle coordinate axes at (0, 0)
    const axisColor = isDarkTheme ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)';
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1;

    // X axis (y = 0)
    const originY = 0 * zoom + panY;
    if (originY >= 0 && originY <= height) {
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(width, originY);
      ctx.stroke();
    }

    // Y axis (x = 0)
    const originX = 0 * zoom + panX;
    if (originX >= 0 && originX <= width) {
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, height);
      ctx.stroke();
    }

    ctx.restore();
  }
}
