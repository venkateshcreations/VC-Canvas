import {
  SceneNode,
  FrameNode,
  RectangleNode,
  TextNode,
  LineNode,
  PathNode,
  PaintStyle,
  StrokeStyle,
  DesignTokenLibrary,
} from '../document/types';
import {
  AIProviderConfig,
  AIProviderType,
  AIDesignIntent,
  AIGenerationResult,
  AIDesignAuditResult,
  AIConnectionTestResult,
  AI_PROVIDER_PRESETS,
} from './types';

const STORAGE_KEY_CONFIG = 'canvasforge_ai_config';

export class AIAssistantEngine {
  public config: AIProviderConfig = {
    provider: 'builtin',
    temperature: 0.7,
  };

  private static instance: AIAssistantEngine | null = null;

  public static getInstance(): AIAssistantEngine {
    if (!AIAssistantEngine.instance) {
      AIAssistantEngine.instance = new AIAssistantEngine();
    }
    return AIAssistantEngine.instance;
  }

  private constructor() {
    this.loadConfig();
  }

  private loadConfig(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY_CONFIG);
        if (raw) this.config = { ...this.config, ...JSON.parse(raw) };
      }
    } catch {}
  }

  public saveConfig(newConfig: Partial<AIProviderConfig>): void {
    this.config = { ...this.config, ...newConfig };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(this.config));
      }
    } catch {}
  }

  private resolveProviderConfig(overrideConfig?: Partial<AIProviderConfig>): {
    provider: AIProviderType;
    endpoint: string;
    apiKey: string;
    model: string;
    temperature: number;
    requiresApiKey: boolean;
    label: string;
  } {
    const merged = { ...this.config, ...overrideConfig };
    const provider = merged.provider || 'builtin';
    const preset = AI_PROVIDER_PRESETS[provider] || AI_PROVIDER_PRESETS.custom_api;
    const endpoint = (merged.endpoint?.trim() || preset.defaultEndpoint || '').replace(/\/+$/, '');
    const apiKey = merged.apiKey?.trim() || '';
    const model = merged.model?.trim() || preset.defaultModel || '';
    const temperature = merged.temperature ?? 0.7;

    return {
      provider,
      endpoint,
      apiKey,
      model,
      temperature,
      requiresApiKey: preset.requiresApiKey,
      label: preset.label,
    };
  }

  private buildProviderHeaders(provider: AIProviderType, apiKey: string): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (provider === 'anthropic') {
      if (apiKey) headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
    } else if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }
    return headers;
  }

  /**
   * Test connectivity to the configured local or cloud AI provider
   */
  public async testConnection(overrideConfig?: Partial<AIProviderConfig>): Promise<AIConnectionTestResult> {
    const resolved = this.resolveProviderConfig(overrideConfig);

    if (resolved.provider === 'builtin') {
      return {
        ok: true,
        message: 'Built-in Offline Engine is active (zero-config, 100% local).',
      };
    }

    if (!resolved.endpoint) {
      return { ok: false, message: 'No API endpoint configured.' };
    }

    if (resolved.requiresApiKey && !resolved.apiKey) {
      return { ok: false, message: `API key is required for ${resolved.label}.` };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const headers = this.buildProviderHeaders(resolved.provider, resolved.apiKey);
      let res = await fetch(`${resolved.endpoint}/models`, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      // Fallback for Ollama instances without /v1/models
      if (!res.ok && resolved.provider === 'ollama') {
        const ollamaBase = resolved.endpoint.replace(/\/v1$/, '');
        res = await fetch(`${ollamaBase}/api/tags`, {
          method: 'GET',
          signal: controller.signal,
        });
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return {
          ok: false,
          message: `HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ` from ${resolved.label}`}`,
        };
      }

      const data = await res.json().catch(() => ({}));
      const rawList = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.models)
        ? data.models
        : [];
      const models: string[] = rawList
        .map((m: any) => (typeof m === 'string' ? m : m?.id || m?.name))
        .filter((id: unknown): id is string => typeof id === 'string' && id.length > 0);

      return {
        ok: true,
        message: `Connected to ${resolved.label}${models.length ? ` (${models.length} models found)` : ''}.`,
        models,
      };
    } catch (err: any) {
      const msg =
        err?.name === 'AbortError'
          ? `Connection timed out for ${resolved.label}.`
          : err?.message || `Failed to reach ${resolved.endpoint}.`;
      return { ok: false, message: msg };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Process Natural Language Prompt and perform generative design operations
   */
  public async processPrompt(
    prompt: string,
    currentSelection?: SceneNode[],
    canvasCenter: { x: number; y: number } = { x: 200, y: 200 }
  ): Promise<AIGenerationResult> {
    const resolved = this.resolveProviderConfig();

    if (resolved.provider !== 'builtin' && resolved.endpoint && (!resolved.requiresApiKey || resolved.apiKey)) {
      try {
        const externalResult = await this.callExternalModel(prompt, currentSelection, canvasCenter, resolved);
        if (externalResult) {
          return externalResult;
        }
      } catch {
        // Gracefully fall back to the built-in offline engine if offline or request fails
      }
    }

    return this.processPromptBuiltin(prompt, currentSelection, canvasCenter);
  }

  private async callExternalModel(
    prompt: string,
    currentSelection: SceneNode[] | undefined,
    canvasCenter: { x: number; y: number },
    resolved: ReturnType<AIAssistantEngine['resolveProviderConfig']>
  ): Promise<AIGenerationResult | null> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const systemInstruction =
      'You are VC-Canvas Studio AI Design Assistant. Respond concisely in JSON with keys: ' +
      '"summary" (1-2 sentence description), optional "palette" (array of {name, hex} for color requests), ' +
      'and optional "accentColor" (hex).';

    try {
      const headers = this.buildProviderHeaders(resolved.provider, resolved.apiKey);
      let rawContent = '';

      if (resolved.provider === 'anthropic') {
        const res = await fetch(`${resolved.endpoint}/messages`, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            model: resolved.model || 'claude-sonnet-4-5',
            max_tokens: 512,
            system: systemInstruction,
            messages: [{ role: 'user', content: prompt }],
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        rawContent = data?.content?.[0]?.text || '';
      } else {
        const res = await fetch(`${resolved.endpoint}/chat/completions`, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            model: resolved.model || 'gpt-4o-mini',
            temperature: resolved.temperature,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: prompt },
            ],
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        rawContent = data?.choices?.[0]?.message?.content || '';
      }

      if (!rawContent.trim()) return null;

      // Build structural canvas result via built-in engine, then enrich with model output
      const baseResult = await this.processPromptBuiltin(prompt, currentSelection, canvasCenter);
      const modelTag = resolved.model || resolved.label;

      try {
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.palette) && parsed.palette.length > 0 && baseResult.intent === 'generate-palette') {
            baseResult.palette = parsed.palette
              .filter((c: any) => c?.name && c?.hex)
              .slice(0, 5);
          }
          if (typeof parsed.summary === 'string' && parsed.summary.trim()) {
            baseResult.description = `[${modelTag}] ${parsed.summary.trim()}`;
            return baseResult;
          }
        }
      } catch {
        // Non-JSON text response: use trimmed text as description
      }

      baseResult.description = `[${modelTag}] ${rawContent.trim().slice(0, 240)}`;
      return baseResult;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async processPromptBuiltin(
    prompt: string,
    currentSelection?: SceneNode[],
    canvasCenter: { x: number; y: number } = { x: 200, y: 200 }
  ): Promise<AIGenerationResult> {
    const p = prompt.toLowerCase().trim();

    // 1. Audit / Analysis Intent
    if (p.includes('audit') || p.includes('analyze') || p.includes('inspect') || p.includes('check accessibility')) {
      const nodesToAudit = currentSelection && currentSelection.length > 0 ? currentSelection : [];
      const audit = this.auditDesign(nodesToAudit);
      return {
        intent: 'audit-design',
        prompt,
        generatedNodes: [],
        audit,
        description: `Audit completed with score ${audit.score}/100. Found ${audit.issues.length} potential improvements.`,
      };
    }

    // 2. Color Palette Intent
    if (p.includes('palette') || p.includes('color scheme') || p.includes('colors')) {
      const palette = this.generatePalette(p);
      return {
        intent: 'generate-palette',
        prompt,
        generatedNodes: [],
        palette,
        description: `Generated harmonious 5-token palette tailored for '${prompt}'.`,
      };
    }

    // 3. Selection Edit Intent
    if (
      currentSelection &&
      currentSelection.length > 0 &&
      (p.startsWith('make') ||
        p.startsWith('change') ||
        p.startsWith('set') ||
        p.startsWith('turn') ||
        p.includes('radius') ||
        p.includes('border') ||
        p.includes('shadow') ||
        p.includes('darker') ||
        p.includes('lighter'))
    ) {
      const modifiedNodes = currentSelection.map((node) => this.applyNaturalLanguageEdit(p, node));
      return {
        intent: 'edit-selection',
        prompt,
        generatedNodes: modifiedNodes,
        description: `Updated properties on ${modifiedNodes.length} selected element(s).`,
      };
    }

    // 4. Wireframe vs High-Fidelity UI Generation
    const isWireframe = p.includes('wireframe') || p.includes('lo-fi') || p.includes('low fidelity') || p.includes('sketch');
    const generated = this.generateUIStructure(p, canvasCenter.x, canvasCenter.y, isWireframe);

    return {
      intent: isWireframe ? 'generate-wireframe' : 'generate-ui',
      prompt,
      generatedNodes: [generated],
      description: `Generated ${isWireframe ? 'wireframe' : 'UI component'}: ${generated.name}.`,
    };
  }

  /**
   * Generates a complete Figma-standard component tree based on design keywords
   */
  public generateUIStructure(
    prompt: string,
    originX: number,
    originY: number,
    isWireframe = false
  ): FrameNode {
    const p = prompt.toLowerCase();
    const idPrefix = `ai_${Date.now()}`;

    // Common styling presets
    const bgCard = isWireframe ? '#f1f5f9' : '#1e293b';
    const textPrimary = isWireframe ? '#0f172a' : '#f8fafc';
    const textSecondary = isWireframe ? '#64748b' : '#94a3b8';
    const accent = isWireframe ? '#475569' : '#3b82f6';
    const borderCol = isWireframe ? '#cbd5e1' : '#334155';

    // 1. Pricing Card Component
    if (p.includes('price') || p.includes('pricing') || p.includes('tier') || p.includes('plan')) {
      const frame: FrameNode = {
        id: `${idPrefix}_pricing`,
        name: isWireframe ? 'Pricing Card [Wireframe]' : 'Pricing Card Component',
        type: 'frame',
        x: originX,
        y: originY,
        width: 320,
        height: 440,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        isArtboard: false,
        layoutMode: 'vertical',
        primaryAxisAlign: 'start',
        counterAxisAlign: 'start',
        itemSpacing: 16,
        padding: [24, 24, 24, 24],
        cornerRadius: 16,
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [
          { id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.25)', x: 0, y: 12, blur: 24, visible: true },
        ],
        children: [
          this.createText(`${idPrefix}_title`, 'Pro Membership', originX + 24, originY + 24, 18, 600, textPrimary),
          this.createText(`${idPrefix}_desc`, 'Everything your growing team needs to scale.', originX + 24, originY + 54, 12, 400, textSecondary),
          this.createText(`${idPrefix}_price`, '$29 / mo', originX + 24, originY + 90, 32, 700, isWireframe ? textPrimary : '#60a5fa'),
          this.createDivider(`${idPrefix}_div`, originX + 24, originY + 140, 272, borderCol),
          this.createText(`${idPrefix}_f1`, '✓ Unlimited canvas projects', originX + 24, originY + 160, 13, 500, textPrimary),
          this.createText(`${idPrefix}_f2`, '✓ High-res vector & PDF exports', originX + 24, originY + 190, 13, 500, textPrimary),
          this.createText(`${idPrefix}_f3`, '✓ Full MCP Command Center access', originX + 24, originY + 220, 13, 500, textPrimary),
          this.createText(`${idPrefix}_f4`, '✓ Real-time collaboration & tokens', originX + 24, originY + 250, 13, 500, textPrimary),
          this.createButton(`${idPrefix}_btn`, 'Get Started Now', originX + 24, originY + 340, 272, 44, accent, '#ffffff'),
        ],
      };
      return frame;
    }

    // 2. Login / Auth Modal
    if (p.includes('login') || p.includes('auth') || p.includes('signin') || p.includes('signup')) {
      const frame: FrameNode = {
        id: `${idPrefix}_login`,
        name: isWireframe ? 'Login Screen [Wireframe]' : 'Authentication Modal',
        type: 'frame',
        x: originX,
        y: originY,
        width: 360,
        height: 420,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 16,
        padding: [28, 28, 28, 28],
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.3)', x: 0, y: 16, blur: 32, visible: true }],
        children: [
          this.createText(`${idPrefix}_lh`, 'Welcome Back', originX + 28, originY + 28, 22, 700, textPrimary),
          this.createText(`${idPrefix}_sub`, 'Enter your credentials to access your workspace', originX + 28, originY + 58, 12, 400, textSecondary),
          this.createInputField(`${idPrefix}_in1`, 'Work Email', 'alex@company.com', originX + 28, originY + 100, 304, borderCol, textSecondary, textPrimary),
          this.createInputField(`${idPrefix}_in2`, 'Password', '••••••••••••', originX + 28, originY + 180, 304, borderCol, textSecondary, textPrimary),
          this.createButton(`${idPrefix}_btn_login`, 'Sign In to Studio', originX + 28, originY + 270, 304, 44, accent, '#ffffff'),
          this.createText(`${idPrefix}_ft`, "Don't have an account? Sign up free", originX + 28, originY + 340, 11, 400, textSecondary),
        ],
      };
      return frame;
    }

    // 3. Creator / User Profile Card
    if (p.includes('profile') || p.includes('avatar') || p.includes('user card') || p.includes('creator')) {
      const frame: FrameNode = {
        id: `${idPrefix}_profile`,
        name: isWireframe ? 'Profile Card [Wireframe]' : 'Creator Profile Card',
        type: 'frame',
        x: originX,
        y: originY,
        width: 300,
        height: 310,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 16,
        padding: [24, 24, 24, 24],
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.18)', x: 0, y: 8, blur: 20, visible: true }],
        children: [
          {
            id: `${idPrefix}_avatar`,
            name: 'Avatar',
            type: 'ellipse',
            x: originX + 24,
            y: originY + 24,
            width: 56,
            height: 56,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            fills: [{ id: 'f_av', type: 'solid', color: isWireframe ? '#cbd5e1' : '#3b82f6', opacity: 1, visible: true }],
            strokes: [{ id: 's_av', color: '#ffffff', width: 2, align: 'inside', style: 'solid', opacity: 1, visible: true }],
            effects: [],
          },
          this.createText(`${idPrefix}_name`, 'Sarah Jenkins', originX + 96, originY + 30, 16, 700, textPrimary),
          this.createText(`${idPrefix}_handle`, '@sarahdesigns · Lead Designer', originX + 96, originY + 54, 11, 400, textSecondary),
          this.createText(`${idPrefix}_bio`, 'Crafting scalable design systems and accessible digital experiences.', originX + 24, originY + 98, 12, 400, textSecondary),
          this.createDivider(`${idPrefix}_div`, originX + 24, originY + 155, 252, borderCol),
          this.createText(`${idPrefix}_st1`, '12.4K', originX + 36, originY + 175, 15, 700, textPrimary),
          this.createText(`${idPrefix}_st1_l`, 'Followers', originX + 36, originY + 198, 10, 400, textSecondary),
          this.createText(`${idPrefix}_st2`, '148', originX + 130, originY + 175, 15, 700, textPrimary),
          this.createText(`${idPrefix}_st2_l`, 'Projects', originX + 130, originY + 198, 10, 400, textSecondary),
          this.createText(`${idPrefix}_st3`, '4.9 ★', originX + 215, originY + 175, 15, 700, '#fbbf24'),
          this.createText(`${idPrefix}_st3_l`, 'Rating', originX + 215, originY + 198, 10, 400, textSecondary),
          this.createButton(`${idPrefix}_fbtn`, 'Follow Creator', originX + 24, originY + 240, 252, 40, accent, '#ffffff'),
        ],
      };
      return frame;
    }

    // 4. Analytics / Stat Card
    if (p.includes('stat') || p.includes('analytics') || p.includes('metric') || p.includes('dashboard')) {
      const frame: FrameNode = {
        id: `${idPrefix}_stat`,
        name: isWireframe ? 'Stat Metric Card [Wireframe]' : 'Dashboard Metric Card',
        type: 'frame',
        x: originX,
        y: originY,
        width: 280,
        height: 160,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 12,
        padding: [20, 20, 20, 20],
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.15)', x: 0, y: 4, blur: 12, visible: true }],
        children: [
          this.createText(`${idPrefix}_lbl`, 'Total Active Users', originX + 20, originY + 20, 12, 500, textSecondary),
          this.createText(`${idPrefix}_val`, '128,490', originX + 20, originY + 44, 28, 700, textPrimary),
          this.createPill(`${idPrefix}_pill`, '+18.4% vs last mo', originX + 20, originY + 95, '#10b981', '#064e3b'),
        ],
      };
      return frame;
    }

    // 4. Navigation Bar
    if (p.includes('navbar') || p.includes('nav') || p.includes('header') || p.includes('menu')) {
      const frame: FrameNode = {
        id: `${idPrefix}_nav`,
        name: isWireframe ? 'Navbar Header [Wireframe]' : 'Desktop Navigation Bar',
        type: 'frame',
        x: originX,
        y: originY,
        width: 800,
        height: 64,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 8,
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.1)', x: 0, y: 2, blur: 8, visible: true }],
        children: [
          this.createText(`${idPrefix}_logo`, '❖ VC-Canvas', originX + 24, originY + 22, 16, 700, textPrimary),
          this.createText(`${idPrefix}_m1`, 'Products', originX + 200, originY + 24, 13, 500, textSecondary),
          this.createText(`${idPrefix}_m2`, 'Design Systems', originX + 290, originY + 24, 13, 500, textSecondary),
          this.createText(`${idPrefix}_m3`, 'Pricing', originX + 420, originY + 24, 13, 500, textSecondary),
          this.createButton(`${idPrefix}_nbtn`, 'Launch App', originX + 660, originY + 14, 116, 36, accent, '#ffffff'),
        ],
      };
      return frame;
    }

    // 5. E-Commerce Product Card
    if (p.includes('product') || p.includes('ecommerce') || p.includes('store') || p.includes('shop') || p.includes('item')) {
      const frame: FrameNode = {
        id: `${idPrefix}_product`,
        name: isWireframe ? 'Product Card [Wireframe]' : 'E-Commerce Product Card',
        type: 'frame',
        x: originX,
        y: originY,
        width: 280,
        height: 380,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 16,
        padding: [16, 16, 16, 16],
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.2)', x: 0, y: 10, blur: 20, visible: true }],
        children: [
          {
            id: `${idPrefix}_pimg`,
            name: 'Image Placeholder',
            type: 'rectangle',
            x: originX + 16,
            y: originY + 16,
            width: 248,
            height: 170,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            cornerRadius: 12,
            fills: [{ id: 'f1', type: 'solid', color: isWireframe ? '#e2e8f0' : '#0f172a', opacity: 1, visible: true }],
            strokes: [],
            effects: [],
          },
          this.createPill(`${idPrefix}_tag`, 'Featured', originX + 28, originY + 28, '#3b82f6', '#1e3a8a'),
          this.createText(`${idPrefix}_title`, 'Studio Wireless Headphones', originX + 16, originY + 200, 16, 600, textPrimary),
          this.createText(`${idPrefix}_rate`, '★ 4.9 · (128 reviews)', originX + 16, originY + 226, 11, 400, '#fbbf24'),
          this.createText(`${idPrefix}_price`, '$249.00', originX + 16, originY + 255, 20, 700, textPrimary),
          this.createButton(`${idPrefix}_cart_btn`, 'Add to Cart', originX + 16, originY + 305, 248, 44, accent, '#ffffff'),
        ],
      };
      return frame;
    }

    // 6. Landing Page Hero Section
    if (p.includes('hero') || p.includes('landing') || p.includes('banner')) {
      const frame: FrameNode = {
        id: `${idPrefix}_hero`,
        name: isWireframe ? 'Hero Section [Wireframe]' : 'Landing Page Hero Section',
        type: 'frame',
        x: originX,
        y: originY,
        width: 800,
        height: 360,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: bgCard,
        clipContent: true,
        cornerRadius: 20,
        padding: [36, 36, 36, 36],
        strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
        fills: [],
        effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.25)', x: 0, y: 16, blur: 32, visible: true }],
        children: [
          this.createPill(`${idPrefix}_pill`, '✨ Introducing VC-Canvas 2.0', originX + 36, originY + 36, '#8b5cf6', '#4c1d95'),
          this.createText(`${idPrefix}_headline`, 'Design Systems Without Limits.', originX + 36, originY + 80, 36, 800, textPrimary),
          this.createText(
            `${idPrefix}_sub`,
            'The professional offline-first vector design suite with native MCP integration, infinite canvas, and AI-accelerated workflows.',
            originX + 36,
            originY + 140,
            14,
            400,
            textSecondary
          ),
          this.createButton(`${idPrefix}_cta1`, 'Get Started Free', originX + 36, originY + 215, 160, 48, accent, '#ffffff'),
          this.createButton(`${idPrefix}_cta2`, 'Watch Demo (2m)', originX + 210, originY + 215, 160, 48, isWireframe ? '#cbd5e1' : '#334155', textPrimary),
          this.createText(`${idPrefix}_proof`, '✓ No credit card required   ✓ 100% offline-ready   ✓ Unlimited local projects', originX + 36, originY + 290, 11, 400, textSecondary),
        ],
      };
      return frame;
    }

    // Default: Clean Card Container
    const defaultFrame: FrameNode = {
      id: `${idPrefix}_card`,
      name: isWireframe ? 'Component Card [Wireframe]' : 'Design Feature Card',
      type: 'frame',
      x: originX,
      y: originY,
      width: 320,
      height: 220,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: bgCard,
      clipContent: true,
      cornerRadius: 12,
      strokes: [{ id: 's1', color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
      fills: [],
      effects: [{ id: 'e1', type: 'drop-shadow', color: 'rgba(0,0,0,0.2)', x: 0, y: 8, blur: 16, visible: true }],
      children: [
        this.createText(`${idPrefix}_dh`, 'Smart Design Component', originX + 24, originY + 24, 18, 600, textPrimary),
        this.createText(
          `${idPrefix}_db`,
          'Generated automatically by the AI Assistant Engine. Fully editable and responsive.',
          originX + 24,
          originY + 60,
          13,
          400,
          textSecondary
        ),
        this.createButton(`${idPrefix}_dbtn`, 'Explore Features', originX + 24, originY + 140, 160, 40, accent, '#ffffff'),
      ],
    };
    return defaultFrame;
  }

  /**
   * Applies Natural Language Edit instructions directly to a SceneNode
   */
  public applyNaturalLanguageEdit(prompt: string, node: SceneNode): SceneNode {
    const p = prompt.toLowerCase();
    const updated: any = { ...node };

    // 1. Color / Fill edits
    if (p.includes('blue')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#3b82f6', opacity: 1, visible: true }];
    } else if (p.includes('dark') || p.includes('black')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#0f172a', opacity: 1, visible: true }];
    } else if (p.includes('purple')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#8b5cf6', opacity: 1, visible: true }];
    } else if (p.includes('green') || p.includes('emerald')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#10b981', opacity: 1, visible: true }];
    } else if (p.includes('red') || p.includes('rose')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#ef4444', opacity: 1, visible: true }];
    } else if (p.includes('white') || p.includes('light')) {
      updated.fills = [{ id: 'f_ai', type: 'solid', color: '#ffffff', opacity: 1, visible: true }];
    }

    // 2. Corner Radius
    const radiusMatch =
      p.match(/(?:corner\s*radius|radius|corner)(?:\s+(?:to|of|=|is))?\s*(\d+)/i) ||
      p.match(/(\d+)(?:px)?\s*(?:corner\s*radius|radius|corner)/i);
    if (radiusMatch && radiusMatch[1]) {
      updated.cornerRadius = parseInt(radiusMatch[1], 10);
    } else if (p.includes('round') && updated.cornerRadius !== undefined) {
      updated.cornerRadius = 16;
    }

    // 3. Opacity
    const opacityMatch = p.match(/(\d+)%\s*opacity/i) || p.match(/opacity\s*(\d+)%/i);
    if (opacityMatch && opacityMatch[1]) {
      updated.opacity = parseInt(opacityMatch[1], 10) / 100;
    }

    // 4. Drop Shadow
    if (p.includes('shadow')) {
      updated.effects = [
        ...(updated.effects || []),
        { id: `eff_${Date.now()}`, type: 'drop-shadow', color: 'rgba(0,0,0,0.3)', x: 0, y: 10, blur: 20, visible: true },
      ];
    }

    // 5. Border / Stroke
    if (p.includes('border') || p.includes('stroke')) {
      updated.strokes = [
        { id: `str_${Date.now()}`, color: '#38bdf8', width: 2, align: 'inside', style: 'solid', opacity: 1, visible: true },
      ];
    }

    // 6. Text modifications
    if (node.type === 'text') {
      const textNode = updated as TextNode;
      if (p.includes('bold')) textNode.fontWeight = 700;
      if (p.includes('italic')) textNode.textDecoration = 'none';
      const sizeMatch = p.match(/(\d+)px/i);
      if (sizeMatch && sizeMatch[1]) {
        textNode.fontSize = parseInt(sizeMatch[1], 10);
      }
    }

    return updated;
  }

  /**
   * Evaluates design quality, contrast, and layout standards
   */
  public auditDesign(nodes: SceneNode[]): AIDesignAuditResult {
    const issues: AIDesignAuditResult['issues'] = [];
    let passed = 0;
    let total = 0;

    const checkNode = (n: SceneNode) => {
      // 1. Check coordinates on 4px grid
      total++;
      if (n.x % 4 !== 0 || n.y % 4 !== 0) {
        issues.push({
          severity: 'info',
          category: 'layout',
          message: `Node '${n.name}' has non-grid coordinates (${n.x}, ${n.y}).`,
          nodeId: n.id,
          suggestion: `Snap position to nearest 4px/8px grid multiple: (${Math.round(n.x / 4) * 4}, ${Math.round(n.y / 4) * 4}).`,
        });
      } else {
        passed++;
      }

      // 2. Check minimum touch target size
      total++;
      if (n.width < 32 || n.height < 32) {
        issues.push({
          severity: 'warning',
          category: 'spacing',
          message: `Node '${n.name}' dimensions (${n.width}x${n.height}) may be too small for accessible touch targets (min 44x44px recommended).`,
          nodeId: n.id,
          suggestion: 'Increase bounding size to at least 44x44px.',
        });
      } else {
        passed++;
      }

      // 3. Check text readability
      if (n.type === 'text') {
        const tn = n as TextNode;
        total++;
        if (tn.fontSize < 12) {
          issues.push({
            severity: 'error',
            category: 'typography',
            message: `Text '${tn.name}' font size (${tn.fontSize}px) is below minimum legible body text guidelines.`,
            nodeId: n.id,
            suggestion: 'Increase font size to at least 12px (preferably 14px or 16px).',
          });
        } else {
          passed++;
        }
      }

      if (n.children) {
        for (const child of n.children) checkNode(child);
      }
    };

    if (nodes.length === 0) {
      return {
        score: 100,
        passedChecks: 1,
        totalChecks: 1,
        issues: [],
        summary: 'No elements selected for audit. Document baseline is healthy.',
      };
    }

    for (const node of nodes) {
      checkNode(node);
    }

    const score = total > 0 ? Math.round((passed / total) * 100) : 100;
    return {
      score,
      passedChecks: passed,
      totalChecks: total,
      issues,
      summary: `Audited ${nodes.length} element(s). Scored ${score}/100 with ${issues.length} recommendation(s).`,
    };
  }

  /**
   * Generates a coherent 5-color palette from a semantic prompt
   */
  public generatePalette(prompt: string): { name: string; hex: string }[] {
    const p = prompt.toLowerCase();
    if (p.includes('neon') || p.includes('cyber') || p.includes('dark')) {
      return [
        { name: 'Dark Surface', hex: '#090d16' },
        { name: 'Card Background', hex: '#111827' },
        { name: 'Neon Cyan Accent', hex: '#06b6d4' },
        { name: 'Electric Violet', hex: '#8b5cf6' },
        { name: 'High Contrast Text', hex: '#f8fafc' },
      ];
    }
    if (p.includes('warm') || p.includes('sunset') || p.includes('orange')) {
      return [
        { name: 'Deep Espresso', hex: '#1c1917' },
        { name: 'Amber Glow', hex: '#f59e0b' },
        { name: 'Coral Sunset', hex: '#f97316' },
        { name: 'Cream Surface', hex: '#fef3c7' },
        { name: 'Rich Charcoal', hex: '#292524' },
      ];
    }
    if (p.includes('forest') || p.includes('green') || p.includes('nature')) {
      return [
        { name: 'Deep Forest', hex: '#064e3b' },
        { name: 'Emerald Peak', hex: '#10b981' },
        { name: 'Soft Sage', hex: '#a7f3d0' },
        { name: 'Earthy Background', hex: '#022c22' },
        { name: 'Pure White Text', hex: '#ffffff' },
      ];
    }

    // Default: Clean Modern SaaS
    return [
      { name: 'Primary Indigo', hex: '#4f46e5' },
      { name: 'Secondary Sky', hex: '#0ea5e9' },
      { name: 'Slate Dark', hex: '#0f172a' },
      { name: 'Slate Light', hex: '#f1f5f9' },
      { name: 'Vibrant Accent', hex: '#ec4899' },
    ];
  }

  // --- Helpers for generating nodes ---
  private createText(id: string, text: string, x: number, y: number, size: number, weight: number, color: string): TextNode {
    const isMultiLine = text.includes('\n');
    const width = isMultiLine
      ? 260
      : Math.max(120, Math.ceil(text.length * size * 0.75) + 30);
    const lineHeight = Math.round(size * 1.35);

    return {
      id,
      name: text.length > 24 ? `${text.substring(0, 22)}...` : text,
      type: 'text',
      x,
      y,
      width,
      height: isMultiLine ? Math.round(lineHeight * text.split('\n').length) : lineHeight,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text,
      fontSize: size,
      fontFamily: 'Inter',
      fontWeight: weight,
      textAlign: 'left',
      letterSpacing: 0,
      lineHeight,
      fills: [{ id: `f_${id}`, type: 'solid', color, opacity: 1, visible: true }],
      strokes: [],
      effects: [],
    };
  }

  private createDivider(id: string, x: number, y: number, width: number, color: string): LineNode {
    return {
      id,
      name: 'Divider',
      type: 'line',
      x,
      y,
      width,
      height: 0,
      rotation: 0,
      opacity: 0.6,
      visible: true,
      locked: false,
      strokes: [{ id: `s_${id}`, color, width: 1, align: 'center', style: 'solid', opacity: 1, visible: true }],
      fills: [],
      effects: [],
    };
  }

  private createButton(
    id: string,
    label: string,
    x: number,
    y: number,
    width: number,
    height: number,
    bgColor: string,
    textColor: string
  ): FrameNode {
    return {
      id,
      name: `Button: ${label}`,
      type: 'frame',
      x,
      y,
      width,
      height,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: bgColor,
      clipContent: true,
      cornerRadius: 8,
      strokes: [],
      fills: [{ id: `f_${id}`, type: 'solid', color: bgColor, opacity: 1, visible: true }],
      effects: [{ id: `e_${id}`, type: 'drop-shadow', color: 'rgba(0,0,0,0.15)', x: 0, y: 2, blur: 4, visible: true }],
      children: [
        {
          id: `${id}_lbl`,
          name: label,
          type: 'text',
          x: x + 16,
          y: y + Math.round((height - 18) / 2),
          width: width - 32,
          height: 18,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: label,
          fontSize: 13,
          fontFamily: 'Inter',
          fontWeight: 600,
          textAlign: 'center',
          letterSpacing: 0,
          lineHeight: 18,
          fills: [{ id: `f_${id}_lbl`, type: 'solid', color: textColor, opacity: 1, visible: true }],
          strokes: [],
          effects: [],
        },
      ],
    };
  }

  private createPill(id: string, text: string, x: number, y: number, textColor: string, bgColor: string): FrameNode {
    return {
      id,
      name: `Pill: ${text}`,
      type: 'frame',
      x,
      y,
      width: text.length * 8 + 16,
      height: 24,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: bgColor,
      clipContent: true,
      cornerRadius: 12,
      strokes: [],
      fills: [{ id: `f_${id}`, type: 'solid', color: bgColor, opacity: 1, visible: true }],
      effects: [],
      children: [
        this.createText(`${id}_txt`, text, x + 8, y + 4, 11, 600, textColor),
      ],
    };
  }

  private createInputField(
    id: string,
    label: string,
    placeholder: string,
    x: number,
    y: number,
    width: number,
    borderCol: string,
    labelCol: string,
    placeholderCol: string
  ): FrameNode {
    return {
      id,
      name: `Field: ${label}`,
      type: 'frame',
      x,
      y,
      width,
      height: 64,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      backgroundColor: 'transparent',
      clipContent: false,
      strokes: [],
      fills: [],
      effects: [],
      children: [
        this.createText(`${id}_lbl`, label, x, y, 12, 500, labelCol),
        {
          id: `${id}_box`,
          name: 'Input Box',
          type: 'rectangle',
          x,
          y: y + 20,
          width,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          cornerRadius: 6,
          fills: [{ id: `f_${id}_box`, type: 'solid', color: '#090d16', opacity: 0.6, visible: true }],
          strokes: [{ id: `s_${id}_box`, color: borderCol, width: 1, align: 'inside', style: 'solid', opacity: 1, visible: true }],
          effects: [],
        },
        this.createText(`${id}_ph`, placeholder, x + 12, y + 32, 12, 400, placeholderCol),
      ],
    };
  }
}
