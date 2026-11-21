import { describe, it, expect } from 'vitest';
import { CoordinateTransform, MIN_ZOOM, MAX_ZOOM } from '../src/core/canvas/CoordinateTransform';
import { ViewportTransform } from '../src/core/document/types';

describe('CoordinateTransform', () => {
  const viewport: ViewportTransform = {
    panX: 100,
    panY: 50,
    zoom: 2.0,
  };

  it('correctly transforms Screen to World coordinates', () => {
    // Screen (300, 250)
    // WorldX = (300 - 100) / 2 = 100
    // WorldY = (250 - 50) / 2 = 100
    const world = CoordinateTransform.screenToWorld(300, 250, viewport);
    expect(world.x).toBe(100);
    expect(world.y).toBe(100);
  });

  it('correctly transforms World to Screen coordinates', () => {
    // World (100, 100)
    // ScreenX = 100 * 2 + 100 = 300
    // ScreenY = 100 * 2 + 50 = 250
    const screen = CoordinateTransform.worldToScreen(100, 100, viewport);
    expect(screen.x).toBe(300);
    expect(screen.y).toBe(250);
  });

  it('clamps zoom levels within bounds', () => {
    expect(CoordinateTransform.clampZoom(0.001)).toBe(MIN_ZOOM);
    expect(CoordinateTransform.clampZoom(100.0)).toBe(MAX_ZOOM);
    expect(CoordinateTransform.clampZoom(1.5)).toBe(1.5);
  });

  it('keeps anchor point stable during zoomAtPoint', () => {
    const anchorX = 400;
    const anchorY = 300;
    const initialVp: ViewportTransform = { panX: 0, panY: 0, zoom: 1.0 };
    const worldBefore = CoordinateTransform.screenToWorld(anchorX, anchorY, initialVp);

    const nextVp = CoordinateTransform.zoomAtPoint(anchorX, anchorY, initialVp, 2.0);
    const worldAfter = CoordinateTransform.screenToWorld(anchorX, anchorY, nextVp);

    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 5);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 5);
  });

  it('accurately tests AABB intersections', () => {
    const r1 = { x: 0, y: 0, width: 100, height: 100 };
    const r2 = { x: 50, y: 50, width: 100, height: 100 };
    const r3 = { x: 200, y: 200, width: 50, height: 50 };

    expect(CoordinateTransform.intersects(r1, r2)).toBe(true);
    expect(CoordinateTransform.intersects(r1, r3)).toBe(false);
  });
});
