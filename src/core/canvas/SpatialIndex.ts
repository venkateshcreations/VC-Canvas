import { SceneNode } from '../document/types';

export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface SpatialItem {
  id: string;
  node: SceneNode;
  aabb: AABB;
}

export class QuadtreeNode {
  public boundary: AABB;
  public capacity: number;
  public depth: number;
  public maxDepth: number;
  public items: SpatialItem[] = [];
  public divided = false;

  public nw?: QuadtreeNode;
  public ne?: QuadtreeNode;
  public sw?: QuadtreeNode;
  public se?: QuadtreeNode;

  constructor(boundary: AABB, capacity = 16, depth = 0, maxDepth = 8) {
    this.boundary = boundary;
    this.capacity = capacity;
    this.depth = depth;
    this.maxDepth = maxDepth;
  }

  public subdivide(): void {
    const { minX, minY, maxX, maxY } = this.boundary;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    this.nw = new QuadtreeNode({ minX, minY, maxX: midX, maxY: midY }, this.capacity, this.depth + 1, this.maxDepth);
    this.ne = new QuadtreeNode({ minX: midX, minY, maxX, maxY: midY }, this.capacity, this.depth + 1, this.maxDepth);
    this.sw = new QuadtreeNode({ minX, minY: midY, maxX: midX, maxY }, this.capacity, this.depth + 1, this.maxDepth);
    this.se = new QuadtreeNode({ minX: midX, minY: midY, maxX, maxY }, this.capacity, this.depth + 1, this.maxDepth);

    this.divided = true;

    // Redistribute existing items
    const remaining: SpatialItem[] = [];
    for (const item of this.items) {
      if (!this.insertIntoChildren(item)) {
        remaining.push(item);
      }
    }
    this.items = remaining;
  }

  private insertIntoChildren(item: SpatialItem): boolean {
    if (!this.divided) return false;
    let inserted = false;
    if (this.intersects(this.nw!.boundary, item.aabb)) {
      this.nw!.insert(item);
      inserted = true;
    }
    if (this.intersects(this.ne!.boundary, item.aabb)) {
      this.ne!.insert(item);
      inserted = true;
    }
    if (this.intersects(this.sw!.boundary, item.aabb)) {
      this.sw!.insert(item);
      inserted = true;
    }
    if (this.intersects(this.se!.boundary, item.aabb)) {
      this.se!.insert(item);
      inserted = true;
    }
    return inserted;
  }

  public insert(item: SpatialItem): boolean {
    if (!this.intersects(this.boundary, item.aabb)) {
      return false;
    }

    if (this.items.length < this.capacity || this.depth >= this.maxDepth) {
      this.items.push(item);
      return true;
    }

    if (!this.divided) {
      this.subdivide();
    }

    return this.insertIntoChildren(item);
  }

  public query(range: AABB, found: Set<SceneNode>): void {
    if (!this.intersects(this.boundary, range)) {
      return;
    }

    for (const item of this.items) {
      if (this.intersects(range, item.aabb)) {
        found.add(item.node);
      }
    }

    if (this.divided) {
      this.nw!.query(range, found);
      this.ne!.query(range, found);
      this.sw!.query(range, found);
      this.se!.query(range, found);
    }
  }

  private intersects(a: AABB, b: AABB): boolean {
    return !(
      b.minX > a.maxX ||
      b.maxX < a.minX ||
      b.minY > a.maxY ||
      b.maxY < a.minY
    );
  }
}

export class SpatialIndex {
  private root: QuadtreeNode;
  private defaultBounds: AABB = {
    minX: -50000,
    minY: -50000,
    maxX: 50000,
    maxY: 50000,
  };
  private totalIndexed = 0;

  constructor(customBounds?: AABB) {
    this.root = new QuadtreeNode(customBounds || this.defaultBounds);
  }

  /**
   * Build spatial index from a collection of scene nodes
   */
  public build(nodes: SceneNode[]): void {
    this.clear();
    for (const node of nodes) {
      this.insert(node);
    }
  }

  public insert(node: SceneNode): void {
    const aabb = this.computeAABB(node);
    this.root.insert({ id: node.id, node, aabb });
    this.totalIndexed++;
  }

  /**
   * Query nodes intersecting a visible viewport bounding box
   */
  public queryVisible(viewportAABB: AABB): SceneNode[] {
    const found = new Set<SceneNode>();
    this.root.query(viewportAABB, found);
    return Array.from(found);
  }

  /**
   * Fast hit-test query at specific point (x, y)
   */
  public queryPoint(x: number, y: number): SceneNode[] {
    const pointBox: AABB = { minX: x - 1, minY: y - 1, maxX: x + 1, maxY: y + 1 };
    return this.queryVisible(pointBox);
  }

  public computeAABB(node: SceneNode): AABB {
    return {
      minX: node.x,
      minY: node.y,
      maxX: node.x + Math.max(1, node.width),
      maxY: node.y + Math.max(1, node.height),
    };
  }

  public clear(): void {
    this.root = new QuadtreeNode(this.defaultBounds);
    this.totalIndexed = 0;
  }

  public size(): number {
    return this.totalIndexed;
  }
}
