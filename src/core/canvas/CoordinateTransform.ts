import { ViewportTransform } from '../document/types';

export const MIN_ZOOM = 0.02; // 2%
export const MAX_ZOOM = 64.0; // 6400%
export const DEFAULT_ZOOM = 1.0; // 100%

export class CoordinateTransform {
  /**
   * Convert Screen coordinate (pixels relative to canvas element) to World coordinate
   */
  static screenToWorld(
    screenX: number,
    screenY: number,
    viewport: ViewportTransform
  ): { x: number; y: number } {
    return {
      x: (screenX - viewport.panX) / viewport.zoom,
      y: (screenY - viewport.panY) / viewport.zoom,
    };
  }

  /**
   * Convert World coordinate to Screen coordinate
   */
  static worldToScreen(
    worldX: number,
    worldY: number,
    viewport: ViewportTransform
  ): { x: number; y: number } {
    return {
      x: worldX * viewport.zoom + viewport.panX,
      y: worldY * viewport.zoom + viewport.panY,
    };
  }

  /**
   * Convert Screen distance/dimension to World distance
   */
  static screenToWorldDimension(screenDim: number, zoom: number): number {
    return screenDim / zoom;
  }

  /**
   * Convert World distance/dimension to Screen distance
   */
  static worldToScreenDimension(worldDim: number, zoom: number): number {
    return worldDim * zoom;
  }

  /**
   * Clamp zoom level between MIN_ZOOM and MAX_ZOOM
   */
  static clampZoom(zoom: number): number {
    return Math.min(Math.max(zoom, MIN_ZOOM), MAX_ZOOM);
  }

  /**
   * Calculate new viewport pan and zoom centered on a specific screen anchor point
   */
  static zoomAtPoint(
    anchorScreenX: number,
    anchorScreenY: number,
    currentViewport: ViewportTransform,
    zoomFactor: number
  ): ViewportTransform {
    const nextZoom = this.clampZoom(currentViewport.zoom * zoomFactor);
    if (nextZoom === currentViewport.zoom) {
      return currentViewport;
    }

    // World point under cursor before zoom
    const worldPoint = this.screenToWorld(anchorScreenX, anchorScreenY, currentViewport);

    // New pan so the same world point remains under cursor
    const nextPanX = anchorScreenX - worldPoint.x * nextZoom;
    const nextPanY = anchorScreenY - worldPoint.y * nextZoom;

    return {
      panX: nextPanX,
      panY: nextPanY,
      zoom: nextZoom,
    };
  }

  /**
   * Calculate axis-aligned bounding box (AABB) intersection
   */
  static intersects(
    r1: { x: number; y: number; width: number; height: number },
    r2: { x: number; y: number; width: number; height: number }
  ): boolean {
    return !(
      r2.x > r1.x + r1.width ||
      r2.x + r2.width < r1.x ||
      r2.y > r1.y + r1.height ||
      r2.y + r2.height < r1.y
    );
  }
}
