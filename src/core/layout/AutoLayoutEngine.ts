import { FrameNode, SceneNode, Constraints } from '../document/types';

export class AutoLayoutEngine {
  /**
   * Parse padding value into [top, right, bottom, left]
   */
  static parsePadding(padding?: number | [number, number, number, number]): [number, number, number, number] {
    if (!padding) return [0, 0, 0, 0];
    if (Array.isArray(padding)) return padding;
    return [padding, padding, padding, padding];
  }

  /**
   * Recalculate layout for a FrameNode and all its nested children
   */
  static calculateLayout(frame: FrameNode): FrameNode {
    if (!frame.children || frame.children.length === 0) {
      let finalW = frame.width;
      let finalH = frame.height;
      if (frame.layoutSizingHorizontal === 'hug') {
        const [, pr, , pl] = this.parsePadding(frame.padding);
        finalW = pl + pr;
      }
      if (frame.layoutSizingVertical === 'hug') {
        const [pt, , pb] = this.parsePadding(frame.padding);
        finalH = pt + pb;
      }
      return { ...frame, width: finalW, height: finalH };
    }

    // 1. Recursively compute layout for any nested auto-layout frame children first
    const processedChildren: SceneNode[] = frame.children.map((child) => {
      if (child.type === 'frame' && (child as FrameNode).layoutMode && (child as FrameNode).layoutMode !== 'none') {
        return this.calculateLayout(child as FrameNode);
      }
      return child;
    });

    if (!frame.layoutMode || frame.layoutMode === 'none') {
      return { ...frame, children: processedChildren };
    }

    const [pt, pr, pb, pl] = this.parsePadding(frame.padding);
    const gap = frame.itemSpacing ?? 8;
    const isHorizontal = frame.layoutMode === 'horizontal';
    const isWrap = Boolean(frame.layoutWrap);
    const visibleChildren = processedChildren.filter((c) => c.visible);

    if (visibleChildren.length === 0) {
      let finalW = frame.width;
      let finalH = frame.height;
      if (frame.layoutSizingHorizontal === 'hug') finalW = pl + pr;
      if (frame.layoutSizingVertical === 'hug') finalH = pt + pb;
      return { ...frame, width: finalW, height: finalH, children: processedChildren };
    }

    let frameWidth = frame.width;
    let frameHeight = frame.height;

    if (isWrap) {
      if (isHorizontal) {
        // Horizontal Layout with Wrapping (Rows)
        const maxContentWidth = Math.max(1, frameWidth - pl - pr);
        const rows: SceneNode[][] = [];
        let currentRow: SceneNode[] = [];
        let currentRowWidth = 0;

        for (const child of visibleChildren) {
          const childW = child.width;
          const neededWidth = currentRow.length === 0 ? childW : currentRowWidth + gap + childW;

          if (currentRow.length > 0 && neededWidth > maxContentWidth) {
            rows.push(currentRow);
            currentRow = [child];
            currentRowWidth = childW;
          } else {
            currentRow.push(child);
            currentRowWidth = neededWidth;
          }
        }
        if (currentRow.length > 0) {
          rows.push(currentRow);
        }

        let currentY = frame.y + pt;
        let maxRowUsedWidth = 0;

        for (const row of rows) {
          const rowChildrenWidth = row.reduce((sum, c) => sum + c.width, 0);
          const totalGaps = gap * (row.length - 1);
          const rowTotalWidth = rowChildrenWidth + totalGaps;
          maxRowUsedWidth = Math.max(maxRowUsedWidth, rowTotalWidth);

          let currentX = frame.x + pl;
          if (frame.primaryAxisAlign === 'center') {
            currentX = frame.x + pl + Math.max(0, (maxContentWidth - rowTotalWidth) / 2);
          } else if (frame.primaryAxisAlign === 'end') {
            currentX = frame.x + frameWidth - pr - rowTotalWidth;
          }

          const spaceBetweenGap =
            frame.primaryAxisAlign === 'space-between' && row.length > 1
              ? Math.max(0, (maxContentWidth - rowChildrenWidth) / (row.length - 1))
              : gap;

          const rowHeight = row.reduce((maxH, c) => Math.max(maxH, c.height), 0);

          for (const child of row) {
            child.x = Math.round(currentX);

            if (frame.counterAxisAlign === 'center') {
              child.y = Math.round(currentY + (rowHeight - child.height) / 2);
            } else if (frame.counterAxisAlign === 'end') {
              child.y = Math.round(currentY + rowHeight - child.height);
            } else {
              child.y = Math.round(currentY);
            }

            currentX += child.width + spaceBetweenGap;
          }

          currentY += rowHeight + gap;
        }

        const totalHeightUsed = currentY - gap - (frame.y + pt);

        if (frame.layoutSizingHorizontal === 'hug') {
          frameWidth = Math.round(pl + pr + maxRowUsedWidth);
        }
        if (frame.layoutSizingVertical === 'hug') {
          frameHeight = Math.round(pt + pb + totalHeightUsed);
        }
      } else {
        // Vertical Layout with Wrapping (Columns)
        const maxContentHeight = Math.max(1, frameHeight - pt - pb);
        const cols: SceneNode[][] = [];
        let currentCol: SceneNode[] = [];
        let currentColHeight = 0;

        for (const child of visibleChildren) {
          const childH = child.height;
          const neededHeight = currentCol.length === 0 ? childH : currentColHeight + gap + childH;

          if (currentCol.length > 0 && neededHeight > maxContentHeight) {
            cols.push(currentCol);
            currentCol = [child];
            currentColHeight = childH;
          } else {
            currentCol.push(child);
            currentColHeight = neededHeight;
          }
        }
        if (currentCol.length > 0) {
          cols.push(currentCol);
        }

        let currentX = frame.x + pl;
        let maxColUsedHeight = 0;

        for (const col of cols) {
          const colChildrenHeight = col.reduce((sum, c) => sum + c.height, 0);
          const totalGaps = gap * (col.length - 1);
          const colTotalHeight = colChildrenHeight + totalGaps;
          maxColUsedHeight = Math.max(maxColUsedHeight, colTotalHeight);

          let currentY = frame.y + pt;
          if (frame.primaryAxisAlign === 'center') {
            currentY = frame.y + pt + Math.max(0, (maxContentHeight - colTotalHeight) / 2);
          } else if (frame.primaryAxisAlign === 'end') {
            currentY = frame.y + frameHeight - pb - colTotalHeight;
          }

          const spaceBetweenGap =
            frame.primaryAxisAlign === 'space-between' && col.length > 1
              ? Math.max(0, (maxContentHeight - colChildrenHeight) / (col.length - 1))
              : gap;

          const colWidth = col.reduce((maxW, c) => Math.max(maxW, c.width), 0);

          for (const child of col) {
            child.y = Math.round(currentY);

            if (frame.counterAxisAlign === 'center') {
              child.x = Math.round(currentX + (colWidth - child.width) / 2);
            } else if (frame.counterAxisAlign === 'end') {
              child.x = Math.round(currentX + colWidth - child.width);
            } else {
              child.x = Math.round(currentX);
            }

            currentY += child.height + spaceBetweenGap;
          }

          currentX += colWidth + gap;
        }

        const totalWidthUsed = currentX - gap - (frame.x + pl);

        if (frame.layoutSizingHorizontal === 'hug') {
          frameWidth = Math.round(pl + pr + totalWidthUsed);
        }
        if (frame.layoutSizingVertical === 'hug') {
          frameHeight = Math.round(pt + pb + maxColUsedHeight);
        }
      }
    } else if (isHorizontal) {
      // Horizontal Auto Layout (No Wrap)
      // 1. Calculate non-fill width
      const nonFillWidth = visibleChildren.reduce((sum, child) => {
        return child.layoutSizingHorizontal === 'fill' ? sum : sum + child.width;
      }, 0);

      const fillChildren = visibleChildren.filter((c) => c.layoutSizingHorizontal === 'fill');
      const totalGaps = gap * (visibleChildren.length - 1);
      const availableFillSpace = Math.max(0, frameWidth - pl - pr - totalGaps - nonFillWidth);

      if (fillChildren.length > 0) {
        const perFillWidth = Math.floor(availableFillSpace / fillChildren.length);
        for (const child of fillChildren) {
          child.width = Math.max(child.minWidth ?? 10, Math.min(child.maxWidth ?? Infinity, perFillWidth));
        }
      }

      // Handle Fill Sizing in counter axis (Y)
      const contentHeight = Math.max(0, frameHeight - pt - pb);
      for (const child of visibleChildren) {
        if (child.layoutSizingVertical === 'fill') {
          child.height = Math.max(child.minHeight ?? 10, Math.min(child.maxHeight ?? Infinity, contentHeight));
        }
      }

      // Layout positioning
      let currentX = frame.x + pl;
      const totalContentWidth = visibleChildren.reduce((sum, c) => sum + c.width, 0) + totalGaps;

      if (frame.primaryAxisAlign === 'center') {
        currentX = frame.x + pl + Math.max(0, (frameWidth - pl - pr - totalContentWidth) / 2);
      } else if (frame.primaryAxisAlign === 'end') {
        currentX = frame.x + frameWidth - pr - totalContentWidth;
      }

      const spaceBetweenGap =
        frame.primaryAxisAlign === 'space-between' && visibleChildren.length > 1
          ? Math.max(0, (frameWidth - pl - pr - visibleChildren.reduce((sum, c) => sum + c.width, 0)) / (visibleChildren.length - 1))
          : gap;

      let maxChildHeight = 0;

      for (let i = 0; i < visibleChildren.length; i++) {
        const child = visibleChildren[i];
        child.x = Math.round(currentX);

        // Counter Axis Alignment (Y)
        if (frame.counterAxisAlign === 'center') {
          child.y = Math.round(frame.y + pt + (frameHeight - pt - pb - child.height) / 2);
        } else if (frame.counterAxisAlign === 'end') {
          child.y = Math.round(frame.y + frameHeight - pb - child.height);
        } else {
          // start
          child.y = Math.round(frame.y + pt);
        }

        currentX += child.width + spaceBetweenGap;
        maxChildHeight = Math.max(maxChildHeight, child.height);
      }

      // Hug Contents
      if (frame.layoutSizingHorizontal === 'hug') {
        frameWidth = Math.round(pl + pr + totalContentWidth);
      }
      if (frame.layoutSizingVertical === 'hug') {
        frameHeight = Math.round(pt + pb + maxChildHeight);
      }
    } else {
      // Vertical Auto Layout (No Wrap)
      const nonFillHeight = visibleChildren.reduce((sum, child) => {
        return child.layoutSizingVertical === 'fill' ? sum : sum + child.height;
      }, 0);

      const fillChildren = visibleChildren.filter((c) => c.layoutSizingVertical === 'fill');
      const totalGaps = gap * (visibleChildren.length - 1);
      const availableFillSpace = Math.max(0, frameHeight - pt - pb - totalGaps - nonFillHeight);

      if (fillChildren.length > 0) {
        const perFillHeight = Math.floor(availableFillSpace / fillChildren.length);
        for (const child of fillChildren) {
          child.height = Math.max(child.minHeight ?? 10, Math.min(child.maxHeight ?? Infinity, perFillHeight));
        }
      }

      // Handle Fill Sizing in counter axis (X)
      const contentWidth = Math.max(0, frameWidth - pl - pr);
      for (const child of visibleChildren) {
        if (child.layoutSizingHorizontal === 'fill') {
          child.width = Math.max(child.minWidth ?? 10, Math.min(child.maxWidth ?? Infinity, contentWidth));
        }
      }

      let currentY = frame.y + pt;
      const totalContentHeight = visibleChildren.reduce((sum, c) => sum + c.height, 0) + totalGaps;

      if (frame.primaryAxisAlign === 'center') {
        currentY = frame.y + pt + Math.max(0, (frameHeight - pt - pb - totalContentHeight) / 2);
      } else if (frame.primaryAxisAlign === 'end') {
        currentY = frame.y + frameHeight - pb - totalContentHeight;
      }

      const spaceBetweenGap =
        frame.primaryAxisAlign === 'space-between' && visibleChildren.length > 1
          ? Math.max(0, (frameHeight - pt - pb - visibleChildren.reduce((sum, c) => sum + c.height, 0)) / (visibleChildren.length - 1))
          : gap;

      let maxChildWidth = 0;

      for (let i = 0; i < visibleChildren.length; i++) {
        const child = visibleChildren[i];
        child.y = Math.round(currentY);

        // Counter Axis Alignment (X)
        if (frame.counterAxisAlign === 'center') {
          child.x = Math.round(frame.x + pl + (frameWidth - pl - pr - child.width) / 2);
        } else if (frame.counterAxisAlign === 'end') {
          child.x = Math.round(frame.x + frameWidth - pr - child.width);
        } else {
          // start
          child.x = Math.round(frame.x + pl);
        }

        currentY += child.height + spaceBetweenGap;
        maxChildWidth = Math.max(maxChildWidth, child.width);
      }

      // Hug Contents
      if (frame.layoutSizingHorizontal === 'hug') {
        frameWidth = Math.round(pl + pr + maxChildWidth);
      }
      if (frame.layoutSizingVertical === 'hug') {
        frameHeight = Math.round(pt + pb + totalContentHeight);
      }
    }

    // Apply Min/Max constraints to frame
    if (frame.minWidth) frameWidth = Math.max(frame.minWidth, frameWidth);
    if (frame.maxWidth) frameWidth = Math.min(frame.maxWidth, frameWidth);
    if (frame.minHeight) frameHeight = Math.max(frame.minHeight, frameHeight);
    if (frame.maxHeight) frameHeight = Math.min(frame.maxHeight, frameHeight);

    return {
      ...frame,
      width: frameWidth,
      height: frameHeight,
      children: processedChildren,
    };
  }

  /**
   * Apply responsive constraints when a non-auto-layout Frame is resized
   */
  static applyConstraints(
    frame: FrameNode,
    oldWidth: number,
    oldHeight: number
  ): FrameNode {
    if (!frame.children || frame.children.length === 0 || oldWidth <= 0 || oldHeight <= 0) {
      return frame;
    }

    const deltaW = frame.width - oldWidth;
    const deltaH = frame.height - oldHeight;

    if (deltaW === 0 && deltaH === 0) {
      return frame;
    }

    const updatedChildren = frame.children.map((child) => {
      const constraints: Constraints = child.constraints || {
        horizontal: 'left',
        vertical: 'top',
      };

      let newX = child.x;
      let newY = child.y;
      let newW = child.width;
      let newH = child.height;

      const relX = child.x - frame.x;
      const relY = child.y - frame.y;

      // Horizontal Constraints
      switch (constraints.horizontal) {
        case 'right':
          newX = frame.x + relX + deltaW;
          break;
        case 'center':
          newX = frame.x + relX + deltaW / 2;
          break;
        case 'scale':
          newX = frame.x + (relX / oldWidth) * frame.width;
          newW = Math.max(5, (child.width / oldWidth) * frame.width);
          break;
        case 'left-right':
          newW = Math.max(10, child.width + deltaW);
          break;
        case 'left':
        default:
          // Keep relative to left edge
          newX = frame.x + relX;
          break;
      }

      // Vertical Constraints
      switch (constraints.vertical) {
        case 'bottom':
          newY = frame.y + relY + deltaH;
          break;
        case 'center':
          newY = frame.y + relY + deltaH / 2;
          break;
        case 'scale':
          newY = frame.y + (relY / oldHeight) * frame.height;
          newH = Math.max(5, (child.height / oldHeight) * frame.height);
          break;
        case 'top-bottom':
          newH = Math.max(10, child.height + deltaH);
          break;
        case 'top':
        default:
          // Keep relative to top edge
          newY = frame.y + relY;
          break;
      }

      return {
        ...child,
        x: Math.round(newX),
        y: Math.round(newY),
        width: Math.round(newW),
        height: Math.round(newH),
      };
    });

    return {
      ...frame,
      children: updatedChildren,
    };
  }

  /**
   * Run AutoLayout pass across all frames on a page
   */
  static runPageLayoutPass(nodes: SceneNode[]): SceneNode[] {
    return nodes.map((node) => {
      if (node.type === 'frame') {
        return this.calculateLayout(node as FrameNode);
      }
      return node;
    });
  }
}
