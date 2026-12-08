import { TriggerType, TransitionType, TransitionEasing } from '../document/types';

export interface AnimationPreset {
  id: string;
  name: string;
  description: string;
  trigger: TriggerType;
  transition: TransitionType;
  duration: number;
  easing: TransitionEasing;
  direction?: 'right' | 'left' | 'up' | 'down';
  delay?: number;
  spring?: {
    stiffness: number;
    damping: number;
    mass: number;
  };
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: 'hover-lift',
    name: 'Hover Lift',
    description: 'Crisp smart-animate lift on pointer hover',
    trigger: 'while-hover',
    transition: 'smart-animate',
    duration: 220,
    easing: 'quick',
  },
  {
    id: 'hover-glow',
    name: 'Hover Glow',
    description: 'Smooth dissolve highlight while hovering',
    trigger: 'while-hover',
    transition: 'dissolve',
    duration: 250,
    easing: 'ease-out',
  },
  {
    id: 'press-scale',
    name: 'Press Scale',
    description: 'Tactile micro-feedback while pressing',
    trigger: 'while-pressing',
    transition: 'smart-animate',
    duration: 140,
    easing: 'quick',
  },
  {
    id: 'spring-pop',
    name: 'Spring Pop',
    description: 'Playful bouncy spring entrance on click',
    trigger: 'click',
    transition: 'smart-animate',
    duration: 420,
    easing: 'bouncy',
    spring: { stiffness: 320, damping: 16, mass: 1 },
  },
  {
    id: 'gentle-fade',
    name: 'Gentle Fade',
    description: 'Soft, relaxed dissolve transition',
    trigger: 'click',
    transition: 'dissolve',
    duration: 350,
    easing: 'gentle',
    spring: { stiffness: 120, damping: 20, mass: 1 },
  },
  {
    id: 'slide-reveal',
    name: 'Slide Reveal',
    description: 'Directional move-in from the right',
    trigger: 'click',
    transition: 'move-in',
    duration: 320,
    easing: 'ease-out',
    direction: 'right',
  },
  {
    id: 'slow-cinematic',
    name: 'Slow Cinematic',
    description: 'Delayed, dramatic smart-animate sequence',
    trigger: 'after-delay',
    transition: 'smart-animate',
    duration: 700,
    easing: 'slow',
    delay: 600,
  },
  {
    id: 'instant-snap',
    name: 'Instant Snap',
    description: 'Zero-latency immediate state switch',
    trigger: 'click',
    transition: 'instant',
    duration: 0,
    easing: 'linear',
  },
];

/**
 * Converts spring physics parameters (stiffness, damping, mass) into an
 * estimated settling duration (ms), a CSS cubic-bezier easing string, and
 * normalized SVG polyline points (viewBox 0 0 100 40) for curve previewing.
 */
export function springToBezier(
  stiffness: number,
  damping: number,
  mass: number
): { duration: number; cssEasing: string; previewPoints: string } {
  const m = Math.max(0.1, mass);
  const k = Math.max(1, stiffness);
  const c = Math.max(0.5, damping);

  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  // Estimate settling time in seconds, clamped to [120ms, 2000ms]
  const rawSeconds =
    zeta < 1 ? 4.2 / Math.max(0.5, zeta * omega0) : (4.5 * zeta) / omega0;
  const settlingSeconds = Math.max(0.12, Math.min(2.0, rawSeconds));
  const duration = Math.round(settlingSeconds * 1000);

  // Compute CSS cubic-bezier approximation
  const overshoot =
    zeta < 1 ? Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta)) : 0;
  const x1 = Number(Math.max(0.1, Math.min(0.45, 0.28 - (omega0 - 15) * 0.004)).toFixed(2));
  const y1 = Number(Math.min(1.65, 1 + overshoot * 1.4).toFixed(2));
  const x2 = Number(Math.max(0.25, Math.min(0.75, 0.45 + zeta * 0.25)).toFixed(2));
  const cssEasing = `cubic-bezier(${x1}, ${y1}, ${x2}, 1)`;

  // Sample analytical step response for SVG polyline (0..100 x 0..40)
  // Baseline (0) at y = 34, target (1) at y = 8, allowing overshoot above y = 8
  const samples = 32;
  const points: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const progress = i / samples;
    const t = progress * settlingSeconds;
    let value: number;

    if (zeta < 0.999) {
      const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
      const decay = Math.exp(-zeta * omega0 * t);
      value =
        1 -
        decay *
          (Math.cos(omegaD * t) +
            (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(omegaD * t));
    } else if (zeta <= 1.001) {
      value = 1 - Math.exp(-omega0 * t) * (1 + omega0 * t);
    } else {
      const sqrtTerm = Math.sqrt(zeta * zeta - 1);
      const r1 = -omega0 * (zeta - sqrtTerm);
      const r2 = -omega0 * (zeta + sqrtTerm);
      value = 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
    }

    const px = Number((progress * 100).toFixed(1));
    const py = Number(Math.max(1, Math.min(39, 34 - value * 26)).toFixed(1));
    points.push(`${px},${py}`);
  }

  return {
    duration,
    cssEasing,
    previewPoints: points.join(' '),
  };
}

/**
 * Generates normalized SVG polyline points (viewBox 0 0 100 40) for standard
 * and spring-based TransitionEasing presets.
 */
export function getEasingPreviewPoints(easing: TransitionEasing): string {
  if (easing === 'bouncy') {
    return springToBezier(320, 16, 1).previewPoints;
  }
  if (easing === 'gentle') {
    return springToBezier(120, 20, 1).previewPoints;
  }
  if (easing === 'quick') {
    return springToBezier(400, 32, 1).previewPoints;
  }
  if (easing === 'slow') {
    return springToBezier(80, 18, 1).previewPoints;
  }

  const bezierMap: Record<'linear' | 'ease-in' | 'ease-out' | 'ease-in-out', [number, number, number, number]> = {
    linear: [0, 0, 1, 1],
    'ease-in': [0.42, 0, 1, 1],
    'ease-out': [0, 0, 0.58, 1],
    'ease-in-out': [0.42, 0, 0.58, 1],
  };

  const [x1, y1, x2, y2] = bezierMap[easing] || bezierMap['ease-out'];
  const samples = 24;
  const points: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const inv = 1 - t;
    const bx = 3 * inv * inv * t * x1 + 3 * inv * t * t * x2 + t * t * t;
    const by = 3 * inv * inv * t * y1 + 3 * inv * t * t * y2 + t * t * t;
    const px = Number((bx * 100).toFixed(1));
    const py = Number((34 - by * 26).toFixed(1));
    points.push(`${px},${py}`);
  }
  return points.join(' ');
}
