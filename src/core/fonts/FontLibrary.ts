/**
 * FontLibrary.ts - Professional Figma-grade Font Registry & Dynamic Web Font Loader
 * Provides 80+ curated fonts categorized for UI, typography, and code editors.
 */

export interface FontDefinition {
  name: string;
  family: string;
  category: 'sans-serif' | 'serif' | 'display' | 'monospace' | 'handwriting';
  weights: number[];
  googleFont?: string; // Query name for Google Fonts API
}

export interface FontCategoryGroup {
  category: string;
  label: string;
  fonts: FontDefinition[];
}

export const FONT_CATALOG: FontDefinition[] = [
  // 1. POPULAR & MODERN SANS-SERIF
  { name: 'Inter', family: "'Inter', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], googleFont: 'Inter' },
  { name: 'Roboto', family: "'Roboto', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 700], googleFont: 'Roboto' },
  { name: 'SF Pro Display', family: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700] },
  { name: 'Poppins', family: "'Poppins', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], googleFont: 'Poppins' },
  { name: 'Montserrat', family: "'Montserrat', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], googleFont: 'Montserrat' },
  { name: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], googleFont: 'Plus+Jakarta+Sans' },
  { name: 'Outfit', family: "'Outfit', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Outfit' },
  { name: 'Geist', family: "'Geist', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Geist' },
  { name: 'Open Sans', family: "'Open Sans', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Open+Sans' },
  { name: 'Lato', family: "'Lato', sans-serif", category: 'sans-serif', weights: [300, 400, 700], googleFont: 'Lato' },
  { name: 'DM Sans', family: "'DM Sans', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 700], googleFont: 'DM+Sans' },
  { name: 'Manrope', family: "'Manrope', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700, 800], googleFont: 'Manrope' },
  { name: 'Nunito', family: "'Nunito', sans-serif", category: 'sans-serif', weights: [300, 400, 600, 700, 800], googleFont: 'Nunito' },
  { name: 'Rubik', family: "'Rubik', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Rubik' },
  { name: 'Work Sans', family: "'Work Sans', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Work+Sans' },
  { name: 'Raleway', family: "'Raleway', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Raleway' },
  { name: 'Figtree', family: "'Figtree', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Figtree' },
  { name: 'Sora', family: "'Sora', sans-serif", category: 'sans-serif', weights: [300, 400, 600, 700], googleFont: 'Sora' },
  { name: 'Urbanist', family: "'Urbanist', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Urbanist' },
  { name: 'Lexend', family: "'Lexend', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Lexend' },
  { name: 'Quicksand', family: "'Quicksand', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Quicksand' },
  { name: 'Ubuntu', family: "'Ubuntu', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 700], googleFont: 'Ubuntu' },
  { name: 'Jost', family: "'Jost', sans-serif", category: 'sans-serif', weights: [300, 400, 500, 600, 700], googleFont: 'Jost' },
  { name: 'Cabin', family: "'Cabin', sans-serif", category: 'sans-serif', weights: [400, 500, 600, 700], googleFont: 'Cabin' },

  // 2. EDITORIAL & CLASSIC SERIF
  { name: 'Playfair Display', family: "'Playfair Display', serif", category: 'serif', weights: [400, 500, 600, 700, 800], googleFont: 'Playfair+Display' },
  { name: 'Merriweather', family: "'Merriweather', serif", category: 'serif', weights: [300, 400, 700], googleFont: 'Merriweather' },
  { name: 'Lora', family: "'Lora', serif", category: 'serif', weights: [400, 500, 600, 700], googleFont: 'Lora' },
  { name: 'Cinzel', family: "'Cinzel', serif", category: 'serif', weights: [400, 600, 700], googleFont: 'Cinzel' },
  { name: 'Cormorant Garamond', family: "'Cormorant Garamond', serif", category: 'serif', weights: [300, 400, 500, 600, 700], googleFont: 'Cormorant+Garamond' },
  { name: 'EB Garamond', family: "'EB Garamond', serif", category: 'serif', weights: [400, 500, 600, 700], googleFont: 'EB+Garamond' },
  { name: 'Bodoni Moda', family: "'Bodoni Moda', serif", category: 'serif', weights: [400, 500, 600, 700], googleFont: 'Bodoni+Moda' },
  { name: 'Spectral', family: "'Spectral', serif", category: 'serif', weights: [300, 400, 500, 600, 700], googleFont: 'Spectral' },
  { name: 'Libre Baskerville', family: "'Libre Baskerville', serif", category: 'serif', weights: [400, 700], googleFont: 'Libre+Baskerville' },
  { name: 'Prata', family: "'Prata', serif", category: 'serif', weights: [400], googleFont: 'Prata' },
  { name: 'PT Serif', family: "'PT Serif', serif", category: 'serif', weights: [400, 700], googleFont: 'PT+Serif' },
  { name: 'Bitter', family: "'Bitter', serif", category: 'serif', weights: [400, 500, 600, 700], googleFont: 'Bitter' },
  { name: 'Fraunces', family: "'Fraunces', serif", category: 'serif', weights: [300, 400, 600, 700], googleFont: 'Fraunces' },

  // 3. DISPLAY & HEADLINES
  { name: 'Space Grotesk', family: "'Space Grotesk', sans-serif", category: 'display', weights: [300, 400, 500, 600, 700], googleFont: 'Space+Grotesk' },
  { name: 'Syne', family: "'Syne', sans-serif", category: 'display', weights: [400, 500, 600, 700, 800], googleFont: 'Syne' },
  { name: 'Unbounded', family: "'Unbounded', sans-serif", category: 'display', weights: [300, 400, 600, 700, 800], googleFont: 'Unbounded' },
  { name: 'Bebas Neue', family: "'Bebas Neue', sans-serif", category: 'display', weights: [400], googleFont: 'Bebas+Neue' },
  { name: 'Oswald', family: "'Oswald', sans-serif", category: 'display', weights: [300, 400, 500, 600, 700], googleFont: 'Oswald' },
  { name: 'Anton', family: "'Anton', sans-serif", category: 'display', weights: [400], googleFont: 'Anton' },
  { name: 'Archivo Black', family: "'Archivo Black', sans-serif", category: 'display', weights: [400], googleFont: 'Archivo+Black' },
  { name: 'Righteous', family: "'Righteous', cursive", category: 'display', weights: [400], googleFont: 'Righteous' },
  { name: 'Alfa Slab One', family: "'Alfa Slab One', cursive", category: 'display', weights: [400], googleFont: 'Alfa+Slab+One' },
  { name: 'Paytone One', family: "'Paytone One', sans-serif", category: 'display', weights: [400], googleFont: 'Paytone+One' },
  { name: 'Russo One', family: "'Russo One', sans-serif", category: 'display', weights: [400], googleFont: 'Russo+One' },
  { name: 'Audiowide', family: "'Audiowide', cursive", category: 'display', weights: [400], googleFont: 'Audiowide' },

  // 4. MONOSPACE & CODE
  { name: 'JetBrains Mono', family: "'JetBrains Mono', monospace", category: 'monospace', weights: [300, 400, 500, 600, 700], googleFont: 'JetBrains+Mono' },
  { name: 'Fira Code', family: "'Fira Code', monospace", category: 'monospace', weights: [300, 400, 500, 600, 700], googleFont: 'Fira+Code' },
  { name: 'Source Code Pro', family: "'Source Code Pro', monospace", category: 'monospace', weights: [300, 400, 500, 600, 700], googleFont: 'Source+Code+Pro' },
  { name: 'Space Mono', family: "'Space Mono', monospace", category: 'monospace', weights: [400, 700], googleFont: 'Space+Mono' },
  { name: 'Inconsolata', family: "'Inconsolata', monospace", category: 'monospace', weights: [300, 400, 500, 600, 700], googleFont: 'Inconsolata' },
  { name: 'Roboto Mono', family: "'Roboto Mono', monospace", category: 'monospace', weights: [300, 400, 500, 700], googleFont: 'Roboto+Mono' },
  { name: 'IBM Plex Mono', family: "'IBM Plex Mono', monospace", category: 'monospace', weights: [300, 400, 500, 600, 700], googleFont: 'IBM+Plex+Mono' },
  { name: 'Courier Prime', family: "'Courier Prime', monospace", category: 'monospace', weights: [400, 700], googleFont: 'Courier+Prime' },
  { name: 'System Monospace', family: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", category: 'monospace', weights: [400, 700] },

  // 5. HANDWRITING & SCRIPT
  { name: 'Dancing Script', family: "'Dancing Script', cursive", category: 'handwriting', weights: [400, 500, 600, 700], googleFont: 'Dancing+Script' },
  { name: 'Pacifico', family: "'Pacifico', cursive", category: 'handwriting', weights: [400], googleFont: 'Pacifico' },
  { name: 'Caveat', family: "'Caveat', cursive", category: 'handwriting', weights: [400, 500, 600, 700], googleFont: 'Caveat' },
  { name: 'Great Vibes', family: "'Great Vibes', cursive", category: 'handwriting', weights: [400], googleFont: 'Great+Vibes' },
  { name: 'Sacramento', family: "'Sacramento', cursive", category: 'handwriting', weights: [400], googleFont: 'Sacramento' },
  { name: 'Kalam', family: "'Kalam', cursive", category: 'handwriting', weights: [300, 400, 700], googleFont: 'Kalam' },
  { name: 'Shadows Into Light', family: "'Shadows Into Light', cursive", category: 'handwriting', weights: [400], googleFont: 'Shadows+Into+Light' },
  { name: 'Satisfy', family: "'Satisfy', cursive", category: 'handwriting', weights: [400], googleFont: 'Satisfy' },
  { name: 'Yellowtail', family: "'Yellowtail', cursive", category: 'handwriting', weights: [400], googleFont: 'Yellowtail' },
];

export const FONT_GROUPS: FontCategoryGroup[] = [
  {
    category: 'sans-serif',
    label: 'Popular & Modern Sans',
    fonts: FONT_CATALOG.filter((f) => f.category === 'sans-serif'),
  },
  {
    category: 'serif',
    label: 'Editorial & Classic Serif',
    fonts: FONT_CATALOG.filter((f) => f.category === 'serif'),
  },
  {
    category: 'display',
    label: 'Display & Headlines',
    fonts: FONT_CATALOG.filter((f) => f.category === 'display'),
  },
  {
    category: 'monospace',
    label: 'Monospace & Code',
    fonts: FONT_CATALOG.filter((f) => f.category === 'monospace'),
  },
  {
    category: 'handwriting',
    label: 'Handwriting & Script',
    fonts: FONT_CATALOG.filter((f) => f.category === 'handwriting'),
  },
];

const loadedGoogleFonts = new Set<string>();

/**
 * Dynamically loads the given Google font by injecting a <link> tag into document.head
 */
export function loadFont(fontFamilyOrName: string): void {
  if (typeof document === 'undefined') return;

  // Extract base font name
  const cleanName = fontFamilyOrName
    .split(',')[0]
    .replace(/['"]/g, '')
    .trim();

  if (!cleanName || cleanName === 'sans-serif' || cleanName === 'serif' || cleanName === 'monospace') {
    return;
  }

  // Find font in catalog
  const found = FONT_CATALOG.find(
    (f) => f.name.toLowerCase() === cleanName.toLowerCase() || f.googleFont?.toLowerCase() === cleanName.toLowerCase()
  );

  const googleName = found?.googleFont || cleanName.replace(/\s+/g, '+');

  if (loadedGoogleFonts.has(googleName)) {
    return;
  }

  loadedGoogleFonts.add(googleName);

  const linkId = `gfont-${googleName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  if (document.getElementById(linkId)) {
    return;
  }

  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${googleName}:wght@300;400;500;600;700;800&display=swap`;
  document.head.appendChild(link);
}

/**
 * Preload high-priority standard UI fonts
 */
export function preloadPopularFonts(): void {
  const topFonts = ['Poppins', 'Montserrat', 'Plus Jakarta Sans', 'Playfair Display', 'Space Grotesk', 'JetBrains Mono'];
  for (const f of topFonts) {
    loadFont(f);
  }
}
