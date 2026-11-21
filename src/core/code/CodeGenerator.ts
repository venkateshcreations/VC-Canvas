import {
  SceneNode,
  RectangleNode,
  TextNode,
  FrameNode,
  PaintStyle,
  StrokeStyle,
  EffectStyle,
} from '../document/types';

export type CodeExportFormat = 'tailwind' | 'react' | 'html_css';

export class CodeGenerator {
  /**
   * Main entrypoint to generate code for any SceneNode
   */
  static generateCode(node: SceneNode, format: CodeExportFormat): string {
    switch (format) {
      case 'tailwind':
        return this.generateTailwind(node);
      case 'react':
        return this.generateReactComponent(node);
      case 'html_css':
        return this.generateHtmlCss(node);
      default:
        return '';
    }
  }

  /**
   * Tailwind CSS Generator
   */
  static generateTailwind(node: SceneNode): string {
    const classes = this.getNodeTailwindClasses(node);
    const tagName = this.getSemanticTagName(node);

    if (node.type === 'text') {
      const tn = node as TextNode;
      return `<${tagName} className="${classes.join(' ')}">\n  ${tn.text}\n</${tagName}>`;
    }

    if (node.children && node.children.length > 0) {
      const childrenCode = node.children
        .map((c) => '  ' + this.generateTailwind(c).replace(/\n/g, '\n  '))
        .join('\n');
      return `<${tagName} className="${classes.join(' ')}">\n${childrenCode}\n</${tagName}>`;
    }

    return `<${tagName} className="${classes.join(' ')}" />`;
  }

  /**
   * Computes Tailwind classes for a node
   */
  private static getNodeTailwindClasses(node: SceneNode): string[] {
    const cls: string[] = [];

    // Layout
    if (node.type === 'frame') {
      const fn = node as FrameNode;
      if (fn.layoutMode === 'horizontal') {
        cls.push('flex', 'flex-row');
      } else if (fn.layoutMode === 'vertical') {
        cls.push('flex', 'flex-col');
      }

      if (fn.itemSpacing) {
        cls.push(`gap-[${fn.itemSpacing}px]`);
      }

      if (fn.padding) {
        if (typeof fn.padding === 'number') {
          cls.push(`p-[${fn.padding}px]`);
        } else if (Array.isArray(fn.padding)) {
          const [pt, pr, pb, pl] = fn.padding;
          if (pt === pb && pr === pl && pt === pr) {
            cls.push(`p-[${pt}px]`);
          } else {
            cls.push(`pt-[${pt}px]`, `pr-[${pr}px]`, `pb-[${pb}px]`, `pl-[${pl}px]`);
          }
        }
      }

      if (fn.primaryAxisAlign === 'center') cls.push('justify-center');
      else if (fn.primaryAxisAlign === 'end') cls.push('justify-end');
      else if (fn.primaryAxisAlign === 'space-between') cls.push('justify-between');

      if (fn.counterAxisAlign === 'center') cls.push('items-center');
      else if (fn.counterAxisAlign === 'end') cls.push('items-end');

      if (fn.clipContent) cls.push('overflow-hidden');
    }

    // Dimensions
    if (node.width > 0) cls.push(`w-[${Math.round(node.width)}px]`);
    if (node.height > 0) cls.push(`h-[${Math.round(node.height)}px]`);

    // Background Fill
    const fill = node.fills?.find((f) => f.visible);
    if (fill?.color) {
      cls.push(`bg-[${fill.color}]`);
    } else if ((node as any).backgroundColor) {
      cls.push(`bg-[${(node as any).backgroundColor}]`);
    }

    // Border Radius
    const r = (node as any).cornerRadius;
    if (typeof r === 'number' && r > 0) {
      cls.push(`rounded-[${r}px]`);
    }

    // Stroke / Border
    const stroke = node.strokes?.find((s) => s.visible && s.width > 0);
    if (stroke) {
      cls.push(`border-[${stroke.width}px]`, `border-[${stroke.color}]`);
      if (stroke.style === 'dashed') cls.push('border-dashed');
      else if (stroke.style === 'dotted') cls.push('border-dotted');
    }

    // Drop Shadow
    const shadow = node.effects?.find((e) => e.visible && e.type === 'drop-shadow');
    if (shadow) {
      cls.push(`shadow-[${shadow.x || 0}px_${shadow.y || 4}px_${shadow.blur || 8}px_${shadow.color || 'rgba(0,0,0,0.1)'}]`);
    }

    // Opacity
    if (node.opacity !== undefined && node.opacity < 1) {
      cls.push(`opacity-${Math.round(node.opacity * 100)}`);
    }

    // Typography
    if (node.type === 'text') {
      const tn = node as TextNode;
      cls.push(`text-[${tn.fontSize}px]`);
      if (tn.fontWeight) cls.push(`font-[${tn.fontWeight}]`);
      if (tn.textAlign === 'center') cls.push('text-center');
      else if (tn.textAlign === 'right') cls.push('text-right');
      const textFill = tn.fills?.[0]?.color;
      if (textFill) cls.push(`text-[${textFill}]`);
    }

    return cls;
  }

  /**
   * React Component (TSX) Generator
   */
  static generateReactComponent(node: SceneNode): string {
    const compName = toPascalCase(node.name || 'Component');
    const tailwind = this.generateTailwind(node);
    const withClick = tailwind.replace(/^<([a-zA-Z0-9]+)/, '<$1 onClick={onClick}');

    return `import React from 'react';

export interface ${compName}Props {
  className?: string;
  onClick?: () => void;
}

export const ${compName}: React.FC<${compName}Props> = ({ className = '', onClick }) => {
  return (
    ${withClick}
  );
};
`;
  }

  /**
   * Clean HTML & Semantic CSS Generator
   */
  static generateHtmlCss(node: SceneNode): string {
    const className = toKebabCase(node.name || 'canvas-node');
    const cssRules: { selector: string; properties: Record<string, string> }[] = [];

    const buildRules = (n: SceneNode, currentClass: string) => {
      const props: Record<string, string> = {};

      props['width'] = `${Math.round(n.width)}px`;
      props['height'] = `${Math.round(n.height)}px`;

      const fill = n.fills?.find((f) => f.visible)?.color || (n as any).backgroundColor;
      if (fill) props['background-color'] = fill;

      const r = (n as any).cornerRadius;
      if (typeof r === 'number' && r > 0) props['border-radius'] = `${r}px`;

      const stroke = n.strokes?.find((s) => s.visible && s.width > 0);
      if (stroke) {
        props['border'] = `${stroke.width}px ${stroke.style || 'solid'} ${stroke.color}`;
      }

      const shadow = n.effects?.find((e) => e.visible && e.type === 'drop-shadow');
      if (shadow) {
        props['box-shadow'] = `${shadow.x || 0}px ${shadow.y || 4}px ${shadow.blur || 8}px ${shadow.color || 'rgba(0,0,0,0.15)'}`;
      }

      if (n.type === 'frame') {
        const fn = n as FrameNode;
        if (fn.layoutMode === 'horizontal') {
          props['display'] = 'flex';
          props['flex-direction'] = 'row';
        } else if (fn.layoutMode === 'vertical') {
          props['display'] = 'flex';
          props['flex-direction'] = 'column';
        }
        if (fn.itemSpacing) props['gap'] = `${fn.itemSpacing}px`;
        if (fn.clipContent) props['overflow'] = 'hidden';
      }

      if (n.type === 'text') {
        const tn = n as TextNode;
        props['font-size'] = `${tn.fontSize}px`;
        props['font-family'] = tn.fontFamily || 'Inter, sans-serif';
        props['font-weight'] = String(tn.fontWeight || 400);
        props['color'] = tn.fills?.[0]?.color || '#000000';
      }

      cssRules.push({ selector: `.${currentClass}`, properties: props });

      if (n.children) {
        for (const [i, child] of n.children.entries()) {
          buildRules(child, `${currentClass}-${toKebabCase(child.name || `child-${i}`)}`);
        }
      }
    };

    buildRules(node, className);

    // Build HTML tree
    const buildHtml = (n: SceneNode, currentClass: string): string => {
      const tag = this.getSemanticTagName(n);
      if (n.type === 'text') {
        return `<${tag} class="${currentClass}">${(n as TextNode).text}</${tag}>`;
      }
      if (n.children && n.children.length > 0) {
        const children = n.children
          .map((c, i) => '  ' + buildHtml(c, `${currentClass}-${toKebabCase(c.name || `child-${i}`)}`))
          .join('\n');
        return `<${tag} class="${currentClass}">\n${children}\n</${tag}>`;
      }
      return `<${tag} class="${currentClass}"></${tag}>`;
    };

    const html = buildHtml(node, className);
    const css = cssRules
      .map(
        (r) =>
          `${r.selector} {\n` +
          Object.entries(r.properties)
            .map(([k, v]) => `  ${k}: ${v};`)
            .join('\n') +
          '\n}'
      )
      .join('\n\n');

    return `<!-- HTML -->\n${html}\n\n/* CSS */\n${css}\n`;
  }

  private static getSemanticTagName(node: SceneNode): string {
    const name = (node.name || '').toLowerCase();
    if (name.includes('button') || name.includes('btn')) return 'button';
    if (name.includes('header') || name.includes('nav')) return 'header';
    if (name.includes('footer')) return 'footer';
    if (name.includes('section')) return 'section';
    if (node.type === 'text') {
      const tn = node as TextNode;
      if (tn.fontSize >= 28) return 'h1';
      if (tn.fontSize >= 22) return 'h2';
      if (tn.fontSize >= 18) return 'h3';
      return 'p';
    }
    return 'div';
  }
}

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('') || 'Component';
}

function toKebabCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase()
    .replace(/^-+|-+$/g, '') || 'node';
}
