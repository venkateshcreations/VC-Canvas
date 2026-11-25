import {
  DesignTokenLibrary,
  ColorToken,
  TypographyToken,
  SpacingToken,
  RadiusToken,
} from '../document/types';

export const DEFAULT_DESIGN_TOKENS: DesignTokenLibrary = {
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

      const library: DesignTokenLibrary = {
        colors: Array.isArray(parsed.colors) ? parsed.colors : [],
        typography: Array.isArray(parsed.typography) ? parsed.typography : [],
        spacing: Array.isArray(parsed.spacing) ? parsed.spacing : [],
        radii: Array.isArray(parsed.radii) ? parsed.radii : [],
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
}
