import { describe, it, expect } from 'vitest';
import { HistoryManager } from '../src/core/history/HistoryManager';

describe('HistoryManager', () => {
  it('correctly tracks undo and redo stacks', () => {
    const history = new HistoryManager<{ count: number }>(10);

    const s1 = { count: 1 };
    const s2 = { count: 2 };
    const s3 = { count: 3 };

    history.push(s1);
    history.push(s2);

    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);

    // Undo from s3 gives s2
    const undone1 = history.undo(s3);
    expect(undone1?.count).toBe(2);
    expect(history.canRedo()).toBe(true);

    // Undo again gives s1
    const undone2 = history.undo(undone1!);
    expect(undone2?.count).toBe(1);

    // Redo gives s2
    const redone = history.redo(undone2!);
    expect(redone?.count).toBe(2);
  });

  it('respects maximum history depth limit', () => {
    const history = new HistoryManager<number>(3);
    history.push(1);
    history.push(2);
    history.push(3);
    history.push(4); // pushes 1 out

    expect(history.canUndo()).toBe(true);
    const u1 = history.undo(5);
    expect(u1).toBe(4);
    const u2 = history.undo(u1!);
    expect(u2).toBe(3);
    const u3 = history.undo(u2!);
    expect(u3).toBe(2);
    expect(history.canUndo()).toBe(false); // 1 was dropped
  });
});
