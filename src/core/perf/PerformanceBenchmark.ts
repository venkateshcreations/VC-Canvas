import {
  SceneNode,
  RectangleNode,
  EllipseNode,
  TextNode,
  FrameNode,
  CanvasForgeDocument,
} from '../document/types';
import { SpatialIndex } from '../canvas/SpatialIndex';
import { ProjectSerialization } from '../document/serialization';
import { DocumentRecovery } from '../recovery/DocumentRecovery';
import { HistoryManager } from '../history/HistoryManager';

export interface BenchmarkMetrics {
  objectCount: number;
  buildIndexTimeMs: number;
  cullTimeMs: number;
  cullItemCount: number;
  hitTestTimeMs: number;
  serializationTimeMs: number;
  serializedSizeBytes: number;
  recoverySnapshotTimeMs: number;
  historyCycleTimeMs: number;
}

export class PerformanceBenchmark {
  /**
   * Generates a large collection of realistic design nodes for stress testing
   */
  static generateStressObjects(count: number, spread = 20000): SceneNode[] {
    const nodes: SceneNode[] = [];
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

    for (let i = 0; i < count; i++) {
      const typeChoice = i % 4;
      const x = Math.round((Math.random() - 0.5) * spread);
      const y = Math.round((Math.random() - 0.5) * spread);
      const color = colors[i % colors.length];

      if (typeChoice === 0) {
        // Rectangle
        nodes.push({
          id: `stress_rect_${i}`,
          name: `Card ${i}`,
          type: 'rectangle',
          x,
          y,
          width: 120 + (i % 80),
          height: 80 + (i % 60),
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 8,
          fills: [{ id: `f_${i}`, type: 'solid', color, opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        } as RectangleNode);
      } else if (typeChoice === 1) {
        // Ellipse
        nodes.push({
          id: `stress_ell_${i}`,
          name: `Avatar ${i}`,
          type: 'ellipse',
          x,
          y,
          width: 60,
          height: 60,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fills: [{ id: `f_${i}`, type: 'solid', color, opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        } as EllipseNode);
      } else if (typeChoice === 2) {
        // Text
        nodes.push({
          id: `stress_txt_${i}`,
          name: `Label ${i}`,
          type: 'text',
          x,
          y,
          width: 140,
          height: 24,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: `Benchmark Label ${i}`,
          fontSize: 14,
          fontFamily: 'Inter',
          fontWeight: 400,
          textAlign: 'left',
          letterSpacing: 0,
          lineHeight: 1.2,
          fills: [{ id: `f_${i}`, type: 'solid', color: '#ffffff', opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        } as TextNode);
      } else {
        // Frame Container
        nodes.push({
          id: `stress_frame_${i}`,
          name: `Container ${i}`,
          type: 'frame',
          x,
          y,
          width: 280,
          height: 180,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          backgroundColor: '#1e293b',
          clipContent: true,
          cornerRadius: 12,
          fills: [],
          strokes: [],
          effects: [],
          children: [],
        } as FrameNode);
      }
    }

    return nodes;
  }

  /**
   * Run full performance stress benchmark for a given object count
   */
  static runBenchmark(count: number): BenchmarkMetrics {
    const nodes = this.generateStressObjects(count);
    const spatial = new SpatialIndex();

    // 1. Build Index Timing
    const startBuild = performance.now();
    spatial.build(nodes);
    const buildIndexTimeMs = Math.round((performance.now() - startBuild) * 100) / 100;

    // 2. Viewport Culling Timing
    const viewportRange = { minX: -600, minY: -400, maxX: 600, maxY: 400 };
    const startCull = performance.now();
    const visible = spatial.queryVisible(viewportRange);
    const cullTimeMs = Math.round((performance.now() - startCull) * 100) / 100;

    // 3. Hit-test Point Query Timing
    const startHit = performance.now();
    spatial.queryPoint(100, 100);
    const hitTestTimeMs = Math.round((performance.now() - startHit) * 100) / 100;

    // 4. Document Serialization & Size
    const doc: CanvasForgeDocument = {
      version: '1.0.0',
      id: `benchmark_${count}`,
      name: `Benchmark ${count} Objects`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Main Page',
          backgroundColor: '#1e1e1e',
          nodes,
        },
      ],
      metadata: { canvasforgeVersion: '1.0.0' },
    };

    const startSerial = performance.now();
    const serialized = ProjectSerialization.serialize(doc);
    const serializationTimeMs = Math.round((performance.now() - startSerial) * 100) / 100;
    const serializedSizeBytes = new TextEncoder().encode(serialized).length;

    // 5. Recovery Snapshot Timing
    const startSnap = performance.now();
    DocumentRecovery.saveSnapshot(doc);
    const recoverySnapshotTimeMs = Math.round((performance.now() - startSnap) * 100) / 100;

    // 6. History Manager Cycle (5 iterations)
    const history = new HistoryManager<CanvasForgeDocument>(20);
    const startHist = performance.now();
    for (let i = 0; i < 5; i++) {
      history.push(doc);
    }
    for (let i = 0; i < 5; i++) {
      history.undo(doc);
    }
    const historyCycleTimeMs = Math.round((performance.now() - startHist) * 100) / 100;

    return {
      objectCount: count,
      buildIndexTimeMs,
      cullTimeMs,
      cullItemCount: visible.length,
      hitTestTimeMs,
      serializationTimeMs,
      serializedSizeBytes,
      recoverySnapshotTimeMs,
      historyCycleTimeMs,
    };
  }
}
