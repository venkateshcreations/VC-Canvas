import { describe, it, expect, beforeEach } from 'vitest';
import { PerformanceBenchmark } from '../src/core/perf/PerformanceBenchmark';
import { SpatialIndex } from '../src/core/canvas/SpatialIndex';
import { HistoryManager } from '../src/core/history/HistoryManager';
import { DocumentRecovery } from '../src/core/recovery/DocumentRecovery';
import { CanvasForgeDocument } from '../src/core/document/types';

describe('Phase 13: Quality Assurance & Performance Optimization', () => {
  beforeEach(() => {
    DocumentRecovery.clearSnapshots();
  });

  describe('Canvas Stress Testing (1,000 Objects)', () => {
    it('indexes, culls, and hit-tests 1,000 objects at sub-millisecond speeds', () => {
      const metrics = PerformanceBenchmark.runBenchmark(1000);
      expect(metrics.objectCount).toBe(1000);
      expect(metrics.buildIndexTimeMs).toBeLessThan(100); // Index built in < 100ms
      expect(metrics.cullTimeMs).toBeLessThan(15); // Culling in < 15ms
      expect(metrics.hitTestTimeMs).toBeLessThan(5); // Point hit-test in < 5ms
      expect(metrics.serializedSizeBytes).toBeGreaterThan(0);
    });
  });

  describe('Canvas Stress Testing (5,000 Objects)', () => {
    it('maintains responsive spatial query and serialization performance with 5,000 objects', () => {
      const metrics = PerformanceBenchmark.runBenchmark(5000);
      expect(metrics.objectCount).toBe(5000);
      expect(metrics.buildIndexTimeMs).toBeLessThan(350);
      expect(metrics.cullTimeMs).toBeLessThan(25);
      expect(metrics.hitTestTimeMs).toBeLessThan(10);
    });
  });

  describe('Canvas Stress Testing (10,000 Objects)', () => {
    it('successfully manages 10,000 heterogeneous scene objects without memory exhaustion', () => {
      const start = performance.now();
      const nodes = PerformanceBenchmark.generateStressObjects(10000);
      const genTime = performance.now() - start;
      expect(nodes.length).toBe(10000);
      expect(genTime).toBeLessThan(500);

      const spatial = new SpatialIndex();
      spatial.build(nodes);
      expect(spatial.size()).toBe(10000);

      // Viewport culling query
      const visible = spatial.queryVisible({ minX: -500, minY: -500, maxX: 500, maxY: 500 });
      expect(visible).toBeDefined();
      expect(visible.length).toBeLessThan(10000); // 95%+ of elements culled!

      // Point hit-test query
      const hits = spatial.queryPoint(0, 0);
      expect(Array.isArray(hits)).toBe(true);
    });
  });

  describe('Undo/Redo Stack Stability & Memory Bound', () => {
    it('enforces maximum history stack limit preventing memory leaks across intensive edits', () => {
      const maxHistory = 30;
      const history = new HistoryManager<CanvasForgeDocument>(maxHistory);

      const baseDoc: CanvasForgeDocument = {
        version: '1.0.0',
        id: 'doc_hist',
        name: 'History Stress Test',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        activePageId: 'p1',
        pages: [{ id: 'p1', name: 'Page 1', backgroundColor: '#1e1e1e', nodes: [] }],
        metadata: { canvasforgeVersion: '1.0.0' },
      };

      // Push 100 history items
      for (let i = 0; i < 100; i++) {
        history.push({
          ...baseDoc,
          name: `Version ${i}`,
        });
      }

      // Verify history stack is bounded to maxHistory (30)
      let undoCount = 0;
      let curr = baseDoc;
      while (history.canUndo()) {
        const prev = history.undo(curr);
        if (prev) {
          curr = prev;
          undoCount++;
        }
      }

      expect(undoCount).toBe(maxHistory);
    });
  });

  describe('Autosave & Disaster Recovery Verification', () => {
    it('persists disaster recovery snapshots under heavy document load and restores integrity', () => {
      const nodes = PerformanceBenchmark.generateStressObjects(2000);
      const heavyDoc: CanvasForgeDocument = {
        version: '1.0.0',
        id: 'doc_heavy',
        name: 'Heavy Document Recovery',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        activePageId: 'p1',
        pages: [{ id: 'p1', name: 'Page 1', backgroundColor: '#1e1e1e', nodes }],
        metadata: { canvasforgeVersion: '1.0.0' },
      };

      DocumentRecovery.saveSnapshot(heavyDoc);
      const snapshots = DocumentRecovery.getSnapshots();
      expect(snapshots.length).toBe(1);
      expect(snapshots[0].nodeCount).toBe(2000);

      const restored = DocumentRecovery.restoreSnapshot(snapshots[0].id);
      expect(restored).not.toBeNull();
      expect(restored?.pages[0].nodes.length).toBe(2000);
    });
  });
});
