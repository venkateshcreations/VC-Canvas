export class HistoryManager<T> {
  private past: T[] = [];
  private future: T[] = [];
  private maxDepth: number;

  constructor(maxDepth: number = 80) {
    this.maxDepth = maxDepth;
  }

  public push(state: T): void {
    // Clone state to prevent external mutations from corrupting history
    const cloned = JSON.parse(JSON.stringify(state));
    this.past.push(cloned);
    if (this.past.length > this.maxDepth) {
      this.past.shift();
    }
    // New action invalidates redo stack
    this.future = [];
  }

  public undo(currentState: T): T | null {
    if (this.past.length === 0) return null;
    const previous = this.past.pop()!;
    this.future.push(JSON.parse(JSON.stringify(currentState)));
    return previous;
  }

  public redo(currentState: T): T | null {
    if (this.future.length === 0) return null;
    const next = this.future.pop()!;
    this.past.push(JSON.parse(JSON.stringify(currentState)));
    return next;
  }

  public canUndo(): boolean {
    return this.past.length > 0;
  }

  public canRedo(): boolean {
    return this.future.length > 0;
  }

  public clear(): void {
    this.past = [];
    this.future = [];
  }
}
