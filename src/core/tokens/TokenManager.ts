import {
  DesignTokenLibrary,
  ColorToken,
  TypographyToken,
  SpacingToken,
  RadiusToken,
  SceneNode,
  PaintStyle,
} from '../document/types';

export interface VariableModeLibrary extends DesignTokenLibrary {
  modes?: string[];
  activeMode?: string;
  modeValues?: Record<string, Record<string, string | number>>;
}

export const DEFAULT_DESIGN_TOKENS: VariableModeLibrary = {
  modes: ['Light', 'Dark'],
  activeMode: 'Dark',
  modeValues: {
    Light: {
      tok_color_neutral_bg: '#f8fafc',
      tok_color_neutral_card: '#ffffff',
      tok_color_neutral_text: '#0f172a',
      tok_color_neutral_muted: '#64748b',
    },
    Dark: {
      tok_color_neutral_bg: '#1e1e1e',
      tok_color_neutral_card: '#252525',
      tok_color_neutral_text: '#f3f4f6',
      tok_color_neutral_muted: '#9ca3af',
    },
  },
  colors: [
    { id: 'tok_color_primary', name: 'Primary / Brand 500', value: '#0d99ff', description: 'Primary interactive brand color' },
    { id: 'tok_color_primary_hover', name: 'Primary / Brand 600', value: '#007be5', description: 'Hover state for primary buttons' },
    { id: 'tok_color_success', name: 'Semantic / Success 500', value: '#10b981', description: 'Positive feedback and status' },
    { id: 'tok_color_danger', name: 'Semantic / Danger 500', value: '#ef4444', description: 'Error alerts and destructive actions' },
    { id: 'tok_color_neutral_bg', name: 'Neutral / Surface Dark', value: '#1e1e1e', description: 'Main canvas and panel background' },
    { id: 'tok_color_neutral_card', name: 'Neutral / Surface Raised', value: '#252525', description: 'Card and dialog surface' },
    { id: 'tok_color_neutral_text', name: 'Neutral / Text High', value: '#f3f4f6', description: 'Primary high-contrast text' },
    { id: 'tok_color_neutral_muted', name: 'Neutral / Text Muted', value: '#9ca3af', description: 'Secondary and placeholder text' },
  ],
  typography: [
    { id: 'tok_typo_h1', name: 'Heading 1', fontFamily: 'Inter, sans-serif', fontSize: 32, fontWeight: 700, lineHeight: 40, letterSpacing: -0.5 },
    { id: 'tok_typo_h2', name: 'Heading 2', fontFamily: 'Inter, sans-serif', fontSize: 24, fontWeight: 600, lineHeight: 32, letterSpacing: -0.2 },
    { id: 'tok_typo_h3', name: 'Heading 3', fontFamily: 'Inter, sans-serif', fontSize: 18, fontWeight: 600, lineHeight: 24 },
    { id: 'tok_typo_body', name: 'Body Regular', fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 400, lineHeight: 20 },
    { id: 'tok_typo_body_bold', name: 'Body Semi-Bold', fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 600, lineHeight: 20 },
    { id: 'tok_typo_caption', name: 'Caption / Subtext', fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 400, lineHeight: 16 },
  ],
  spacing: [
    { id: 'tok_space_xs', name: 'Space 4 (XS)', value: 4 },
    { id: 'tok_space_sm', name: 'Space 8 (SM)', value: 8 },
    { id: 'tok_space_md', name: 'Space 16 (MD)', value: 16 },
    { id: 'tok_space_lg', name: 'Space 24 (LG)', value: 24 },
    { id: 'tok_space_xl', name: 'Space 32 (XL)', value: 32 },
    { id: 'tok_space_2xl', name: 'Space 48 (2XL)', value: 48 },
  ],
  radii: [
    { id: 'tok_radius_sm', name: 'Radius 4 (SM)', value: 4 },
    { id: 'tok_radius_md', name: 'Radius 8 (MD)', value: 8 },
    { id: 'tok_radius_lg', name: 'Radius 16 (LG)', value: 16 },
    { id: 'tok_radius_full', name: 'Radius Full (Pill)', value: 9999 },
  ],
};

export class TokenManager {
  /**
   * Export design tokens to formatted JSON string
   */
  static exportTokensToJSON(tokens: DesignTokenLibrary): string {
    return JSON.stringify(tokens, null, 2);
  }

  /**
   * Import design tokens from JSON string with schema validation
   */
  static importTokensFromJSON(jsonString: string): { success: boolean; tokens?: DesignTokenLibrary; error?: string } {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') {
        return { success: false, error: 'Invalid JSON payload' };
      }

      const library: VariableModeLibrary = {
        colors: Array.isArray(parsed.colors) ? parsed.colors : [],
        typography: Array.isArray(parsed.typography) ? parsed.typography : [],
        spacing: Array.isArray(parsed.spacing) ? parsed.spacing : [],
        radii: Array.isArray(parsed.radii) ? parsed.radii : [],
        ...(Array.isArray(parsed.modes) ? { modes: parsed.modes } : {}),
        ...(typeof parsed.activeMode === 'string' ? { activeMode: parsed.activeMode } : {}),
        ...(parsed.modeValues && typeof parsed.modeValues === 'object' ? { modeValues: parsed.modeValues } : {}),
      };

      return { success: true, tokens: library };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  /**
   * Add a Color Token
   */
  static addColorToken(tokens: DesignTokenLibrary, name: string, value: string): DesignTokenLibrary {
    const id = `tok_color_${Date.now()}`;
    return {
      ...tokens,
      colors: [...tokens.colors, { id, name, value }],
    };
  }

  /**
   * Update a Color Token
   */
  static updateColorToken(tokens: DesignTokenLibrary, id: string, updates: Partial<ColorToken>): DesignTokenLibrary {
    return {
      ...tokens,
      colors: tokens.colors.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    };
  }

  /**
   * Remove a Color Token
   */
  static removeColorToken(tokens: DesignTokenLibrary, id: string): DesignTokenLibrary {
    return {
      ...tokens,
      colors: tokens.colors.filter((c) => c.id !== id),
    };
  }

  /**
   * Add a Typography Token
   */
  static addTypographyToken(
    tokens: DesignTokenLibrary,
    token: Omit<TypographyToken, 'id'>
  ): DesignTokenLibrary {
    const id = `tok_typo_${Date.now()}`;
    return {
      ...tokens,
      typography: [...tokens.typography, { id, ...token }],
    };
  }

  /**
   * Add a Spacing Token
   */
  static addSpacingToken(tokens: DesignTokenLibrary, name: string, value: number): DesignTokenLibrary {
    const id = `tok_space_${Date.now()}`;
    return {
      ...tokens,
      spacing: [...tokens.spacing, { id, name, value }],
    };
  }

  /**
   * Add a Radius Token
   */
  static addRadiusToken(tokens: DesignTokenLibrary, name: string, value: number): DesignTokenLibrary {
    const id = `tok_rad_${Date.now()}`;
    return {
      ...tokens,
      radii: [...tokens.radii, { id, name, value }],
    };
  }

  /**
   * Export design tokens as standard CSS Variables
   */
  static exportTokensToCSS(tokens: DesignTokenLibrary): string {
    const lines: string[] = [':root {', '  /* Colors */'];
    tokens.colors.forEach((c) => {
      const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      lines.push(`  --color-${slug}: ${c.value};`);
    });

    lines.push('\n  /* Typography */');
    tokens.typography.forEach((t) => {
      const slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      lines.push(`  --font-size-${slug}: ${t.fontSize}px;`);
      lines.push(`  --font-weight-${slug}: ${t.fontWeight};`);
      if (t.lineHeight) lines.push(`  --line-height-${slug}: ${t.lineHeight}px;`);
    });

    lines.push('\n  /* Spacing Scale */');
    tokens.spacing.forEach((s) => {
      const slug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      lines.push(`  --spacing-${slug}: ${s.value}px;`);
    });

    lines.push('\n  /* Border Radii */');
    tokens.radii.forEach((r) => {
      const slug = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      lines.push(`  --radius-${slug}: ${r.value}px;`);
    });

    lines.push('}');
    return lines.join('\n');
  }

  /**
   * Export design tokens as Tailwind config snippet
   */
  static exportTokensToTailwind(tokens: DesignTokenLibrary): string {
    const colorMap: Record<string, string> = {};
    tokens.colors.forEach((c) => {
      const slug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      colorMap[slug] = c.value;
    });

    const spacingMap: Record<string, string> = {};
    tokens.spacing.forEach((s) => {
      const slug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      spacingMap[slug] = `${s.value}px`;
    });

    const radiusMap: Record<string, string> = {};
    tokens.radii.forEach((r) => {
      const slug = r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      radiusMap[slug] = `${r.value}px`;
    });

    return `// tailwind.config.js - Generated from CanvasForge Design System
module.exports = {
  theme: {
    extend: {
      colors: ${JSON.stringify(colorMap, null, 8).replace(/^ {8}/gm, '      ')},
      spacing: ${JSON.stringify(spacingMap, null, 8).replace(/^ {8}/gm, '      ')},
      borderRadius: ${JSON.stringify(radiusMap, null, 8).replace(/^ {8}/gm, '      ')},
    },
  },
};`;
  }

  /**
   * Export design tokens as Markdown Guidelines
   */
  static exportTokensToMarkdown(tokens: DesignTokenLibrary, systemName: string = 'Core Design System'): string {
    return `# ${systemName} Specification

Generated by CanvasForge Studio Engine.

## 🎨 Color Palette
| Token Name | Value | Preview |
|---|---|---|
${tokens.colors.map((c) => `| **${c.name}** | \`${c.value}\` | <span style="display:inline-block;width:16px;height:16px;background:${c.value};border-radius:4px;border:1px solid #ccc;"></span> |`).join('\n')}

## 🔤 Typography Scale
| Role | Size | Weight | Line Height |
|---|---|---|---|
${tokens.typography.map((t) => `| **${t.name}** | ${t.fontSize}px | ${t.fontWeight} | ${t.lineHeight || '-'}px |`).join('\n')}

## 📏 Spacing Scale
| Token | Value |
|---|---|
${tokens.spacing.map((s) => `| **${s.name}** | ${s.value}px |`).join('\n')}

## 🔘 Corner Radii
| Token | Value |
|---|---|
${tokens.radii.map((r) => `| **${r.name}** | ${r.value}px |`).join('\n')}
`;
  }

  /**
   * Resolve a token value for a given variable mode, falling back to the base value
   */
  static getTokenValueForMode(
    tokenId: string,
    fallback: string | number,
    mode?: string,
    modeMap?: Record<string, Record<string, string | number>>
  ): string | number {
    if (mode && modeMap && modeMap[mode] && modeMap[mode][tokenId] !== undefined) {
      return modeMap[mode][tokenId];
    }
    return fallback;
  }

  /**
   * Switch the active variable mode (creating it if new) and resolve token values for that mode
   */
  static switchDesignSystemMode(tokens: VariableModeLibrary, targetMode: string): VariableModeLibrary {
    const trimmedMode = targetMode.trim();
    if (!trimmedMode) return tokens;

    const existingModes = tokens.modes && tokens.modes.length > 0 ? [...tokens.modes] : ['Light', 'Dark'];
    if (!existingModes.includes(trimmedMode)) {
      existingModes.push(trimmedMode);
    }

    const prevMode = tokens.activeMode || existingModes[0] || 'Light';
    const nextModeValues: Record<string, Record<string, string | number>> = {
      ...(tokens.modeValues || {}),
    };

    // Snapshot previous mode's current color values if not already recorded
    if (!nextModeValues[prevMode]) {
      nextModeValues[prevMode] = {};
    }
    tokens.colors.forEach((c) => {
      if (nextModeValues[prevMode][c.id] === undefined) {
        nextModeValues[prevMode][c.id] = c.value;
      }
    });

    // Seed sensible defaults for Light / Dark if switching to them for the first time
    if (!nextModeValues[trimmedMode]) {
      nextModeValues[trimmedMode] = {};
      if (trimmedMode === 'Light') {
        const lightDefaults: Record<string, string> = {
          tok_color_neutral_bg: '#f8fafc',
          tok_color_neutral_card: '#ffffff',
          tok_color_neutral_text: '#0f172a',
          tok_color_neutral_muted: '#64748b',
        };
        tokens.colors.forEach((c) => {
          if (lightDefaults[c.id]) {
            nextModeValues[trimmedMode][c.id] = lightDefaults[c.id];
          }
        });
      } else if (trimmedMode === 'Dark') {
        const darkDefaults: Record<string, string> = {
          tok_color_neutral_bg: '#1e1e1e',
          tok_color_neutral_card: '#252525',
          tok_color_neutral_text: '#f3f4f6',
          tok_color_neutral_muted: '#9ca3af',
        };
        tokens.colors.forEach((c) => {
          if (darkDefaults[c.id]) {
            nextModeValues[trimmedMode][c.id] = darkDefaults[c.id];
          }
        });
      }
    }

    const targetMap = nextModeValues[trimmedMode] || {};
    const resolvedColors = tokens.colors.map((c) => {
      const override = targetMap[c.id];
      return typeof override === 'string' ? { ...c, value: override } : c;
    });
    const resolvedSpacing = tokens.spacing.map((s) => {
      const override = targetMap[s.id];
      return typeof override === 'number' ? { ...s, value: override } : s;
    });
    const resolvedRadii = tokens.radii.map((r) => {
      const override = targetMap[r.id];
      return typeof override === 'number' ? { ...r, value: override } : r;
    });

    return {
      ...tokens,
      modes: existingModes,
      activeMode: trimmedMode,
      modeValues: nextModeValues,
      colors: resolvedColors,
      spacing: resolvedSpacing,
      radii: resolvedRadii,
    };
  }

  /**
   * Update a single token's value within a specific variable mode
   */
  static setTokenModeValue(
    tokens: VariableModeLibrary,
    mode: string,
    tokenId: string,
    value: string | number
  ): VariableModeLibrary {
    const existingModes = tokens.modes && tokens.modes.length > 0 ? [...tokens.modes] : ['Light', 'Dark'];
    if (!existingModes.includes(mode)) {
      existingModes.push(mode);
    }

    const nextModeValues: Record<string, Record<string, string | number>> = {
      ...(tokens.modeValues || {}),
      [mode]: {
        ...(tokens.modeValues?.[mode] || {}),
        [tokenId]: value,
      },
    };

    const isActive = (tokens.activeMode || existingModes[0]) === mode;
    return {
      ...tokens,
      modes: existingModes,
      modeValues: nextModeValues,
      colors:
        isActive && typeof value === 'string'
          ? tokens.colors.map((c) => (c.id === tokenId ? { ...c, value } : c))
          : tokens.colors,
      spacing:
        isActive && typeof value === 'number'
          ? tokens.spacing.map((s) => (s.id === tokenId ? { ...s, value } : s))
          : tokens.spacing,
      radii:
        isActive && typeof value === 'number'
          ? tokens.radii.map((r) => (r.id === tokenId ? { ...r, value } : r))
          : tokens.radii,
    };
  }

  /**
   * Recursively scan canvas nodes for unique fill colors, typography styles, and corner radii,
   * adding any new ones as named design tokens without duplicating existing tokens.
   */
  static extractDesignSystemFromNodes(
    nodes: SceneNode[],
    existing: VariableModeLibrary
  ): VariableModeLibrary {
    const existingColorSet = new Set(existing.colors.map((c) => c.value.trim().toLowerCase()));
    const existingTypoSet = new Set(
      existing.typography.map(
        (t) => `${t.fontFamily.trim().toLowerCase()}|${t.fontSize}|${String(t.fontWeight)}`
      )
    );
    const existingRadiiSet = new Set(existing.radii.map((r) => r.value));

    const newColors: ColorToken[] = [];
    const newTypography: TypographyToken[] = [];
    const newRadii: RadiusToken[] = [];
    const ts = Date.now();

    const addColorIfNew = (rawColor?: string) => {
      if (!rawColor) return;
      const normalized = rawColor.trim().toLowerCase();
      if (!normalized || normalized === 'transparent' || existingColorSet.has(normalized)) return;
      existingColorSet.add(normalized);
      const idx = existing.colors.length + newColors.length + 1;
      newColors.push({
        id: `tok_color_ext_${ts}_${idx}`,
        name: `Canvas / Color ${idx}`,
        value: rawColor.trim(),
        description: 'Extracted from canvas',
      });
    };

    const addRadiusIfNew = (radius?: number | [number, number, number, number]) => {
      if (radius === undefined) return;
      const values = Array.isArray(radius) ? radius : [radius];
      for (const v of values) {
        if (typeof v === 'number' && v > 0 && !existingRadiiSet.has(v)) {
          existingRadiiSet.add(v);
          const idx = existing.radii.length + newRadii.length + 1;
          newRadii.push({
            id: `tok_rad_ext_${ts}_${idx}`,
            name: `Radius ${v}`,
            value: v,
          });
        }
      }
    };

    const walk = (list: SceneNode[]) => {
      for (const node of list) {
        if (Array.isArray(node.fills)) {
          for (const fill of node.fills) {
            if (fill.visible !== false && fill.type === 'solid' && fill.color) {
              addColorIfNew(fill.color);
            }
          }
        }

        if ((node.type === 'frame' || node.type === 'component') && node.backgroundColor) {
          addColorIfNew(node.backgroundColor);
        }

        if (node.type === 'text') {
          const family = (node.fontFamily || 'Inter, sans-serif').trim();
          const size = node.fontSize || 14;
          const weight = node.fontWeight ?? 400;
          const key = `${family.toLowerCase()}|${size}|${String(weight)}`;
          if (!existingTypoSet.has(key)) {
            existingTypoSet.add(key);
            const idx = existing.typography.length + newTypography.length + 1;
            const role = size >= 20 ? 'Heading' : size <= 12 ? 'Caption' : 'Body';
            newTypography.push({
              id: `tok_typo_ext_${ts}_${idx}`,
              name: `${role} ${size}px`,
              fontFamily: family,
              fontSize: size,
              fontWeight: weight,
              lineHeight: node.lineHeight || Math.round(size * 1.4),
              ...(node.letterSpacing !== undefined ? { letterSpacing: node.letterSpacing } : {}),
            });
          }
        }

        if ('cornerRadius' in node && node.cornerRadius !== undefined) {
          addRadiusIfNew(node.cornerRadius);
        }

        if (node.children && node.children.length > 0) {
          walk(node.children);
        }
      }
    };

    walk(nodes);

    return {
      ...existing,
      colors: [...existing.colors, ...newColors],
      typography: [...existing.typography, ...newTypography],
      radii: [...existing.radii, ...newRadii],
    };
  }

  /**
   * Build partial SceneNode updates to apply a color token as the primary fill of a node
   */
  static applyColorToNodeUpdates(node: SceneNode, color: string): Partial<SceneNode> {
    const existingFills = Array.isArray(node.fills) ? [...node.fills] : [];
    const solidIdx = existingFills.findIndex((f) => f.type === 'solid');

    let nextFills: PaintStyle[];
    if (solidIdx >= 0) {
      nextFills = existingFills.map((f, i) =>
        i === solidIdx ? { ...f, color, visible: true } : f
      );
    } else {
      nextFills = [
        {
          id: `fill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'solid',
          color,
          opacity: 1,
          visible: true,
        },
        ...existingFills,
      ];
    }

    if (node.type === 'frame') {
      return { fills: nextFills, backgroundColor: color } as Partial<SceneNode>;
    }
    return { fills: nextFills };
  }
}
