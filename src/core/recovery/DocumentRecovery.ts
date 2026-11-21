import { CanvasForgeDocument } from '../document/types';

export interface RecoverySnapshotMeta {
  id: string;
  name: string;
  timestamp: number;
  nodeCount: number;
}

const STORAGE_KEY = 'canvasforge_recovery_snapshots';
const MAX_SNAPSHOTS = 10;

let memoryStore: Record<string, string> = {};

function getStorage(): { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void } {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
    return (globalThis as any).localStorage;
  }
  return {
    getItem: (k) => memoryStore[k] ?? null,
    setItem: (k, v) => { memoryStore[k] = v; },
    removeItem: (k) => { delete memoryStore[k]; },
  };
}

export class DocumentRecovery {
  /**
   * Save a disaster recovery snapshot of the document
   */
  static saveSnapshot(doc: CanvasForgeDocument): void {
    try {
      const storage = getStorage();
      const snapshotsRaw = storage.getItem(STORAGE_KEY);
      const snapshots: { meta: RecoverySnapshotMeta; doc: CanvasForgeDocument }[] = snapshotsRaw
        ? JSON.parse(snapshotsRaw)
        : [];

      const totalNodes = doc.pages.reduce((sum, p) => sum + p.nodes.length, 0);
      const newSnapshot = {
        meta: {
          id: `snap_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: doc.name,
          timestamp: Date.now(),
          nodeCount: totalNodes,
        },
        doc,
      };

      // Keep latest N snapshots
      const updated = [newSnapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
      storage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('DocumentRecovery: Failed to persist snapshot to storage', e);
    }
  }

  /**
   * Get metadata for all available recovery snapshots
   */
  static getSnapshots(): RecoverySnapshotMeta[] {
    try {
      const storage = getStorage();
      const snapshotsRaw = storage.getItem(STORAGE_KEY);
      if (!snapshotsRaw) return [];
      const snapshots: { meta: RecoverySnapshotMeta }[] = JSON.parse(snapshotsRaw);
      return snapshots.map((s) => s.meta);
    } catch {
      return [];
    }
  }

  /**
   * Restore a document from a specific snapshot ID
   */
  static restoreSnapshot(snapshotId: string): CanvasForgeDocument | null {
    try {
      const storage = getStorage();
      const snapshotsRaw = storage.getItem(STORAGE_KEY);
      if (!snapshotsRaw) return null;
      const snapshots: { meta: RecoverySnapshotMeta; doc: CanvasForgeDocument }[] = JSON.parse(snapshotsRaw);
      const target = snapshots.find((s) => s.meta.id === snapshotId);
      if (!target) return null;

      const integrity = this.validateDocumentIntegrity(target.doc);
      if (!integrity.valid) {
        console.error('DocumentRecovery: Snapshot corrupted', integrity.errors);
        return null;
      }

      return target.doc;
    } catch {
      return null;
    }
  }

  /**
   * Deep structural integrity check on a CanvasForge document
   */
  static validateDocumentIntegrity(doc: any): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!doc || typeof doc !== 'object') {
      return { valid: false, errors: ['Document is not an object'] };
    }

    if (!doc.version) errors.push('Missing document version');
    if (!doc.id) errors.push('Missing document id');
    if (!doc.name) errors.push('Missing document name');

    if (!Array.isArray(doc.pages) || doc.pages.length === 0) {
      errors.push('Document must have at least one page');
    } else {
      for (const [pIdx, page] of doc.pages.entries()) {
        if (!page.id) errors.push(`Page ${pIdx} missing id`);
        if (!Array.isArray(page.nodes)) errors.push(`Page ${pIdx} nodes is not an array`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Clear all stored recovery snapshots
   */
  static clearSnapshots(): void {
    try {
      const storage = getStorage();
      storage.removeItem(STORAGE_KEY);
      memoryStore = {};
    } catch {}
  }
}
