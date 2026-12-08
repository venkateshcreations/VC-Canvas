import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------------ */
/*  NovaCommerce — Admin Dashboard                                     */
/*  Native VC-Canvas Studio document generator                         */
/* ------------------------------------------------------------------ */

const C = {
  bg: '#0B0F19',
  page: '#070A11',
  sidebar: '#0C1220',
  card: '#101827',
  cardSoft: '#0E1624',
  inset: '#0B1220',
  border: '#1E293B',
  borderSoft: '#172033',
  text: '#F8FAFC',
  secondary: '#A3B1C6',
  muted: '#64748B',
  faint: '#475569',
  accent: '#34D399',
  accentDeep: '#059669',
  accentInk: '#052E22',
  indigo: '#818CF8',
  sky: '#38BDF8',
  amber: '#FBBF24',
  rose: '#FB7185',
  violet: '#A78BFA',
};

const FONT = "Inter, sans-serif";
const MONO = "JetBrains Mono, monospace";

let uid = 0;
const nid = (name) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)}-${(++uid).toString(36)}`;

function mkBase(type, name, x, y, w, h) {
  return {
    id: nid(name),
    name,
    type,
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    fills: [],
    strokes: [],
    effects: [],
  };
}

function solid(color, opacity = 1) {
  return { id: nid('fill'), type: 'solid', color, opacity, visible: true };
}
function linear(stops, angle = 180) {
  return { id: nid('gradient'), type: 'gradient-linear', opacity: 1, visible: true, stops, angle };
}
function radial(stops) {
  return { id: nid('radial'), type: 'gradient-radial', opacity: 1, visible: true, stops };
}
function stroke(color, width = 1, extra = {}) {
  return {
    id: nid('stroke'),
    color,
    width,
    align: 'inside',
    style: 'solid',
    opacity: 1,
    visible: true,
    ...extra,
  };
}
const hiddenStroke = () => ({ ...stroke('transparent', 0), visible: false });

function frameNode(name, x, y, w, h, opt = {}) {
  const n = mkBase('frame', name, x, y, w, h);
  n.fills = opt.fill ? [typeof opt.fill === 'string' ? solid(opt.fill) : opt.fill] : [];
  n.strokes = [hiddenStroke()];
  n.backgroundColor = typeof opt.fill === 'string' ? opt.fill : 'transparent';
  n.clipContent = opt.clip ?? false;
  n.cornerRadius = opt.radius ?? 0;
  n.children = [];
  n.layoutMode = 'none';
  n.isArtboard = opt.artboard ?? false;
  return n;
}

function rectNode(name, x, y, w, h, fill, radius = 0, opt = {}) {
  const n = mkBase('rectangle', name, x, y, w, h);
  n.cornerRadius = radius;
  n.fills = fill ? [typeof fill === 'string' ? solid(fill) : fill] : [];
  n.strokes = opt.stroke ? [stroke(opt.stroke, opt.strokeWidth ?? 1, opt.strokeExtra)] : [];
  if (opt.dash) n.strokes = [stroke(opt.stroke ?? C.border, opt.strokeWidth ?? 1, { style: opt.dash })];
  if (opt.shadow) {
    n.effects = [
      {
        id: nid('shadow'),
        type: 'drop-shadow',
        color: opt.shadow.color ?? 'rgba(0,0,0,0.35)',
        x: opt.shadow.x ?? 0,
        y: opt.shadow.y ?? 8,
        blur: opt.shadow.blur ?? 24,
        spread: opt.shadow.spread ?? 0,
        visible: true,
      },
    ];
  }
  return n;
}

function ellipseNode(name, x, y, w, h, fill, opt = {}) {
  const n = mkBase('ellipse', name, x, y, w, h);
  n.fills = fill ? [typeof fill === 'string' ? solid(fill) : fill] : [];
  n.strokes = opt.stroke ? [stroke(opt.stroke, opt.strokeWidth ?? 1, opt.strokeExtra)] : [];
  if (opt.shadow) {
    n.effects = [
      {
        id: nid('shadow'),
        type: 'drop-shadow',
        color: opt.shadow.color ?? 'rgba(0,0,0,0.35)',
        x: opt.shadow.x ?? 0,
        y: opt.shadow.y ?? 8,
        blur: opt.shadow.blur ?? 24,
        spread: 0,
        visible: true,
      },
    ];
  }
  return n;
}

function textNode(name, x, y, w, str, opt = {}) {
  const size = opt.size ?? 13;
  const n = mkBase('text', name, x, y, w, opt.h ?? Math.ceil(size * 1.4));
  n.text = str;
  n.fontSize = size;
  n.fontFamily = opt.family ?? FONT;
  n.fontWeight = opt.weight ?? 400;
  n.textAlign = opt.align ?? 'left';
  n.letterSpacing = opt.ls ?? 0;
  n.lineHeight = opt.lh ?? Math.round(size * 1.35);
  n.textDecoration = opt.decoration ?? 'none';
  n.autoResize = 'fixed';
  n.fills = [solid(opt.color ?? C.text)];
  return n;
}

function pathNode(name, x, y, w, h, d, opt = {}) {
  const n = mkBase('path', name, x, y, w, h);
  n.pathData = d;
  n.isClosed = opt.closed ?? false;
  n.fills = opt.fill ? [typeof opt.fill === 'string' ? solid(opt.fill) : opt.fill] : [];
  n.strokes = opt.color ? [stroke(opt.color, opt.width ?? 1.6, { style: opt.dash ?? 'solid' })] : [];
  return n;
}

function groupNode(name, x, y, w, h) {
  const n = mkBase('group', name, x, y, w, h);
  n.children = [];
  return n;
}

/* ------------------------------------------------------------------ */
/*  Text metrics + shape helpers                                       */
/* ------------------------------------------------------------------ */

function tw(str, size, weight = 400) {
  const narrow = "iIljtfr.,:;!|'` ";
  const wide = 'mwMW@%';
  let units = 0;
  for (const ch of String(str)) {
    if (narrow.includes(ch)) units += 0.32;
    else if (wide.includes(ch)) units += 0.86;
    else if (ch >= 'A' && ch <= 'Z') units += 0.64;
    else if (ch >= '0' && ch <= '9') units += 0.6;
    else units += 0.53;
  }
  const wf = weight >= 700 ? 1.09 : weight >= 600 ? 1.05 : weight >= 500 ? 1.02 : 1;
  return units * size * wf;
}

function smoothD(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function donutD(cx, cy, rO, rI, a1, a2) {
  const rad = (a) => (a * Math.PI) / 180;
  const pt = (r, a) => [rO + r * Math.cos(rad(a)), rO + r * Math.sin(rad(a))];
  const [x1, y1] = pt(rO, a1);
  const [x2, y2] = pt(rO, a2);
  const [x3, y3] = pt(rI, a2);
  const [x4, y4] = pt(rI, a1);
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rO} ${rO} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rI} ${rI} 0 ${large} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
}

/* ------------------------------------------------------------------ */
/*  Per-screen helper context                                          */
/* ------------------------------------------------------------------ */

function makeH(ox, oy) {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const H = {
    ox,
    oy,
    X,
    Y,
    add(parent, node) {
      node.parentId = parent.id;
      parent.children.push(node);
      return node;
    },
    frame(parent, name, x, y, w, h, opt = {}) {
      return H.add(parent, frameNode(name, X(x), Y(y), w, h, opt));
    },
    rect(parent, name, x, y, w, h, fill, radius = 0, opt = {}) {
      return H.add(parent, rectNode(name, X(x), Y(y), w, h, fill, radius, opt));
    },
    ellipse(parent, name, x, y, w, h, fill, opt = {}) {
      return H.add(parent, ellipseNode(name, X(x), Y(y), w, h, fill, opt));
    },
    path(parent, name, x, y, w, h, d, opt = {}) {
      return H.add(parent, pathNode(name, X(x), Y(y), w, h, d, opt));
    },
    text(parent, name, x, y, w, str, opt = {}) {
      return H.add(parent, textNode(name, X(x), Y(y), w, str, opt));
    },
    ctext(parent, name, x, y, w, h, str, opt = {}) {
      const size = opt.size ?? 12;
      const ty = y + (h - size) / 2 - 0.5;
      return H.add(
        parent,
        textNode(name, X(x), Y(ty), w, str, { ...opt, align: 'center' })
      );
    },
    rtext(parent, name, rightX, y, w, str, opt = {}) {
      return H.add(parent, textNode(name, X(rightX - w), Y(y), w, str, { ...opt, align: 'right' }));
    },
    icon(parent, name, x, y, d, color = C.muted, width = 1.6, size = 20, fill = null) {
      return H.add(
        parent,
        pathNode(name, X(x), Y(y), size, size, d, { color: fill ? null : color, width, fill })
      );
    },
    group(parent, name, x, y, w, h) {
      return H.add(parent, groupNode(name, X(x), Y(y), w, h));
    },
    card(parent, name, x, y, w, h, opt = {}) {
      const radius = opt.radius ?? 16;
      const card = H.group(parent, name, x, y, w, h);
      H.rect(card, `${name} BG`, x, y, w, h, opt.fill ?? C.card, radius);
      if (opt.border !== false) {
        H.rect(card, `${name} Border`, x, y, w, h, null, radius, {
          stroke: opt.borderColor ?? C.border,
          strokeWidth: 1,
        });
      }
      return card;
    },
    pill(parent, name, x, y, str, opt = {}) {
      const size = opt.size ?? 10.5;
      const h = opt.h ?? 22;
      const w = opt.w ?? Math.ceil(tw(str, size, 600)) + (opt.px ?? 10) * 2;
      H.rect(parent, `${name} BG`, x, y, w, h, opt.bg ?? 'rgba(148,163,184,0.12)', h / 2, {
        stroke: opt.border,
      });
      if (opt.dot) {
        H.ellipse(parent, `${name} Dot`, x + 8, y + h / 2 - 2.5, 5, 5, opt.dot);
        H.text(parent, name, x + 18, y + (h - size) / 2 - 0.5, w - 20, str, {
          size,
          weight: 600,
          color: opt.color ?? C.secondary,
          ls: opt.ls ?? 0,
        });
      } else {
        H.ctext(parent, name, x, y, w, h, str, {
          size,
          weight: 600,
          color: opt.color ?? C.secondary,
          ls: opt.ls ?? 0,
        });
      }
      return w;
    },
    avatar(parent, name, x, y, size, initials, c1 = C.indigo, c2 = C.violet) {
      H.ellipse(
        parent,
        name,
        x,
        y,
        size,
        size,
        linear(
          [
            { position: 0, color: c1 },
            { position: 1, color: c2 },
          ],
          135
        )
      );
      H.ctext(parent, `${name} Initials`, x, y, size, size, initials, {
        size: Math.round(size * 0.32),
        weight: 600,
        color: '#FFFFFF',
      });
    },
    thumb(parent, name, x, y, size, initials, c1, c2) {
      H.rect(
        parent,
        name,
        x,
        y,
        size,
        size,
        linear(
          [
            { position: 0, color: c1 },
            { position: 1, color: c2 },
          ],
          135
        ),
        Math.round(size * 0.24)
      );
      H.ellipse(parent, `${name} Sheen`, x + size * 0.5, y - size * 0.25, size * 0.8, size * 0.8, 'rgba(255,255,255,0.10)');
      H.ctext(parent, `${name} Label`, x, y, size, size, initials, {
        size: Math.round(size * 0.3),
        weight: 700,
        color: 'rgba(255,255,255,0.92)',
        ls: 0.4,
      });
    },
    toggle(parent, name, x, y, on) {
      H.rect(parent, `${name} Track`, x, y, 38, 22, on ? C.accent : '#334155', 11);
      H.ellipse(parent, `${name} Knob`, x + (on ? 18 : 2), y + 2, 18, 18, '#FFFFFF');
    },
    input(parent, name, x, y, w, value, opt = {}) {
      const h = opt.h ?? 40;
      H.rect(parent, `${name} Field`, x, y, w, h, opt.bg ?? C.inset, 10, { stroke: opt.border ?? C.border });
      H.text(parent, `${name} Value`, x + 12, y + (h - 12.5) / 2 - 0.5, w - 24, value, {
        size: 12.5,
        weight: 400,
        color: opt.color ?? C.secondary,
      });
      if (opt.icon) H.icon(parent, `${name} Icon`, x + w - 30, y + (h - 20) / 2, opt.icon, C.muted, 1.6, 20);
    },
  };
  return H;
}

/* ------------------------------------------------------------------ */
/*  Shared chrome                                                      */
/* ------------------------------------------------------------------ */

const ICON = {
  bag: 'M4 6h12l-1 11H5L4 6Z M7 6a3 3 0 0 1 6 0',
  box: 'M10 2.5 17 6v8l-7 3.5L3 14V6l7-3.5Z M3 6l7 3.5L17 6 M10 9.5v8',
  users: 'M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M2.5 16c0-2.2 2-4 4.5-4s4.5 1.8 4.5 4 M13.5 4.5a2.2 2.2 0 1 1 0 4.4 M14.5 12c2 .3 3.5 1.9 3.5 4',
  chart: 'M4 16V11 M8 16V7 M12 16V9 M16 16V4',
  megaphone: 'M3 11V8.5L13 4v11L3 11Z M6 11.5V15 M15 7.5c1.2.4 2 1.4 2 2.5s-.8 2.1-2 2.5',
  sliders: 'M3 6h14 M3 14h14',
  search: 'M8.5 3.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z M12.5 12.5 17 17',
  bell: 'M5.5 14h9l-1.2-1.8V8.5a3.3 3.3 0 0 0-6.6 0v3.7L5.5 14Z M8.5 16a1.5 1.5 0 0 0 3 0',
  chevronDown: 'M4 7l6 6 6-6',
  chevronRight: 'M7 4l6 6-6 6',
  arrowUpRight: 'M5 15 15 5 M7 5h8v8',
  arrowDownRight: 'M5 5l10 10 M15 7v8H7',
  plus: 'M10 4v12 M4 10h12',
  download: 'M10 3v9 M6 8l4 4 4-4 M3 16h14',
  filter: 'M2.5 5h15l-6 7v4.5l-3 1.5v-6L2.5 5Z',
  check: 'M3.5 10.5 8 15l8.5-9',
  clock: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z M10 6v4.5l3 2',
  truck: 'M2 5h10v9H2Z M12 8h3l3 3v3h-6 M5 14a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z M15 14a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  card: 'M2.5 5.5h15v9h-15Z M2.5 8.5h15',
  pin: 'M10 17s5-4.2 5-8a5 5 0 0 0-10 0c0 3.8 5 8 5 8Z M10 7.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z',
  calendar: 'M3 5h14v12H3Z M3 8.5h14 M7 2.5v3 M13 2.5v3',
  copy: 'M7 7h10v10H7Z M4 4h9v3 M4 4v9h3',
  x: 'M5 5l10 10 M15 5 5 15',
  edit: 'M4 16h3l9-9-3-3-9 9v3Z M11.5 5.5l3 3',
  external: 'M11 4h5v5 M16 4l-7 7 M14 12v4H4V6h4',
  help: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z M8 8a2 2 0 1 1 2.6 1.9c-.6.3-.6.9-.6 1.6 M10 14.5h.01',
  eye: 'M2 10s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5Z M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  grid: 'M3 3h6v6H3Z M11 3h6v6h-6Z M3 11h6v6H3Z M11 11h6v6h-6Z',
  list: 'M4 5h12 M4 10h12 M4 15h12',
  tag: 'M3 10.5V4h6.5L17 11.5 11.5 17 3 10.5Z M6.5 7.5h.01',
  spark: 'M10 2.5l1.9 5.1 5.1 1.9-5.1 1.9L10 16.5l-1.9-5.1L3 9.5l5.1-1.9L10 2.5Z',
};

function chrome(H, screen, active, title, subtitle) {
  /* ambient glows (behind chrome) */
  H.ellipse(
    screen,
    'Glow Emerald',
    860,
    -340,
    980,
    980,
    radial([
      { position: 0, color: 'rgba(52,211,153,0.10)' },
      { position: 0.55, color: 'rgba(52,211,153,0.03)' },
      { position: 1, color: 'rgba(52,211,153,0)' },
    ])
  );
  H.ellipse(
    screen,
    'Glow Indigo',
    -360,
    560,
    820,
    820,
    radial([
      { position: 0, color: 'rgba(129,140,248,0.08)' },
      { position: 1, color: 'rgba(129,140,248,0)' },
    ])
  );

  const g = H.group(screen, 'Chrome', 0, 0, 1440, 1024);

  /* sidebar */
  const side = H.frame(g, 'Sidebar', 0, 0, 248, 1024, { fill: C.sidebar });
  H.rect(side, 'Sidebar Edge', 247, 0, 1, 1024, C.borderSoft);

  H.rect(
    side,
    'Logo Mark',
    24,
    26,
    36,
    36,
    linear(
      [
        { position: 0, color: '#6EE7B7' },
        { position: 1, color: '#059669' },
      ],
      135
    ),
    10
  );
  H.icon(side, 'Logo Spark', 32, 34, ICON.spark, '#FFFFFF', 1, 20, '#FFFFFF');
  H.text(side, 'Wordmark', 72, 29, 160, 'NovaCommerce', { size: 14.5, weight: 600, color: C.text, ls: -0.2 });
  H.text(side, 'Wordmark Sub', 73, 49, 150, 'SELLER SUITE', { size: 8, weight: 600, color: C.muted, ls: 1.6 });

  H.text(side, 'Section Workspace', 24, 96, 120, 'WORKSPACE', { size: 9.5, weight: 600, color: '#55647D', ls: 1.5 });

  const nav = [
    ['Overview', 'grid'],
    ['Orders', 'bag'],
    ['Products', 'box'],
    ['Customers', 'users'],
    ['Analytics', 'chart'],
    ['Marketing', 'megaphone'],
  ];
  nav.forEach(([label, icon], i) => {
    const y = 120 + i * 44;
    const isActive = label === active;
    if (isActive) {
      H.rect(side, 'Active Item BG', 16, y, 216, 40, 'rgba(52,211,153,0.10)', 10);
      H.rect(side, 'Active Accent', 16, y + 10, 3, 20, C.accent, 2);
    }
    if (icon === 'grid') {
      const col = isActive ? C.accent : C.muted;
      [0, 1].forEach((r) =>
        [0, 1].forEach((c) =>
          H.rect(side, `Nav Grid ${r}${c}`, 33 + c * 8, y + 13 + r * 8, 6, 6, null, 1.5, {
            stroke: col,
            strokeWidth: 1.5,
          })
        )
      );
    } else {
      H.icon(side, `Nav ${label}`, 31, y + 10, ICON[icon], isActive ? C.accent : C.muted, 1.6, 20);
    }
    H.text(side, `Nav ${label} Label`, 60, y + (40 - 12.5) / 2 - 0.5, 150, label, {
      size: 12.5,
      weight: isActive ? 600 : 500,
      color: isActive ? C.text : C.secondary,
    });
    if (label === 'Orders') {
      H.pill(side, 'Nav Orders Badge', 190, y + 11, '18', {
        size: 9.5,
        h: 18,
        px: 6,
        bg: 'rgba(251,113,133,0.14)',
        color: C.rose,
      });
    }
  });

  H.text(side, 'Section Manage', 24, 404, 120, 'MANAGE', { size: 9.5, weight: 600, color: '#55647D', ls: 1.5 });
  const manage = [
    ['Settings', 'sliders'],
    ['Integrations', 'external'],
  ];
  manage.forEach(([label, icon], i) => {
    const y = 428 + i * 44;
    const isActive = label === active;
    if (isActive) {
      H.rect(side, 'Active Item BG', 16, y, 216, 40, 'rgba(52,211,153,0.10)', 10);
      H.rect(side, 'Active Accent', 16, y + 10, 3, 20, C.accent, 2);
    }
    H.icon(side, `Nav ${label}`, 31, y + 10, ICON[icon], isActive ? C.accent : C.muted, 1.6, 20);
    H.text(side, `Nav ${label} Label`, 60, y + (40 - 12.5) / 2 - 0.5, 150, label, {
      size: 12.5,
      weight: isActive ? 600 : 500,
      color: isActive ? C.text : C.secondary,
    });
  });

  /* promo card */
  const promo = H.group(side, 'Pro Promo', 16, 792, 216, 122);
  H.rect(
    promo,
    'Pro Promo BG',
    16,
    792,
    216,
    122,
    linear(
      [
        { position: 0, color: '#102A24' },
        { position: 1, color: '#0A1A18' },
      ],
      135
    ),
    14
  );
  H.rect(promo, 'Pro Promo Border', 16, 792, 216, 122, null, 14, { stroke: 'rgba(52,211,153,0.28)' });
  H.icon(promo, 'Pro Spark', 30, 806, ICON.spark, C.accent, 1, 18, C.accent);
  H.text(promo, 'Pro Title', 30, 830, 180, 'Unlock Nova Pro', { size: 12.5, weight: 600, color: C.text });
  H.text(promo, 'Pro Body', 30, 848, 180, 'Advanced analytics & automation', {
    size: 9.5,
    color: C.secondary,
    lh: 13,
  });
  H.rect(promo, 'Upgrade Button', 30, 874, 116, 26, C.accent, 7);
  H.ctext(promo, 'Upgrade Label', 30, 874, 116, 26, 'Upgrade plan', { size: 10.5, weight: 600, color: C.accentInk });

  /* user */
  H.avatar(side, 'User Avatar', 24, 950, 32, 'AC', C.indigo, C.violet);
  H.text(side, 'User Name', 66, 951, 130, 'Ava Chen', { size: 12, weight: 600, color: C.text });
  H.text(side, 'User Role', 66, 968, 130, 'Store owner', { size: 10, color: C.muted });
  H.icon(side, 'User Chevron', 214, 958, ICON.chevronDown, C.muted, 1.5, 14);

  /* topbar */
  const top = H.frame(g, 'Topbar', 248, 0, 1192, 72, { fill: C.bg });
  H.rect(top, 'Topbar Divider', 248, 71, 1192, 1, C.borderSoft);
  H.text(top, 'Page Title', 280, 18, 480, title, { size: 20, weight: 600, color: C.text, ls: -0.3 });
  H.text(top, 'Page Subtitle', 280, 44, 520, subtitle, { size: 11.5, color: C.muted });

  /* search */
  H.rect(top, 'Search Box', 812, 16, 256, 40, C.inset, 10, { stroke: C.border });
  H.icon(top, 'Search Icon', 828, 26, ICON.search, C.muted, 1.6, 20);
  H.text(top, 'Search Placeholder', 856, 27, 160, 'Search anything...', { size: 11.5, color: C.muted });
  H.rect(top, 'Search Kbd', 1018, 26, 36, 20, '#162033', 5);
  H.ctext(top, 'Search Kbd Label', 1018, 26, 36, 20, '⌘K', { size: 9.5, weight: 500, color: C.muted });

  /* notification + help */
  H.rect(top, 'Notifications Button', 1084, 16, 40, 40, C.inset, 10, { stroke: C.border });
  H.icon(top, 'Notifications Icon', 1094, 26, ICON.bell, C.secondary, 1.6, 20);
  H.ellipse(top, 'Notifications Dot', 1112, 22, 7, 7, C.rose);
  H.rect(top, 'Help Button', 1134, 16, 40, 40, C.inset, 10, { stroke: C.border });
  H.icon(top, 'Help Icon', 1144, 26, ICON.help, C.secondary, 1.6, 20);

  H.rect(top, 'Topbar Divider Vertical', 1194, 18, 1, 36, C.borderSoft);
  H.avatar(top, 'Topbar Avatar', 1212, 18, 36, 'AC', C.indigo, C.violet);
  H.text(top, 'Topbar User Name', 1258, 22, 130, 'Ava Chen', { size: 12.5, weight: 600, color: C.text });
  H.text(top, 'Topbar User Role', 1258, 39, 130, 'Administrator', { size: 10, color: C.muted });
  H.icon(top, 'Topbar User Chevron', 1392, 30, ICON.chevronDown, C.muted, 1.5, 14);

  return g;
}

/* ------------------------------------------------------------------ */
/*  Reusable content pieces                                            */
/* ------------------------------------------------------------------ */

function statCard(H, parent, x, y, w, h, label, value, delta, up, iconName, tint) {
  const card = H.card(parent, `KPI ${label}`, x, y, w, h);
  H.rect(card, 'KPI Icon BG', x + 20, y + 18, 30, 30, `${tint}22`, 8);
  H.icon(card, 'KPI Icon', x + 25, y + 23, ICON[iconName], tint, 1.6, 20);
  H.text(card, 'KPI Label', x + 60, y + 20, w - 80, label, { size: 11, weight: 500, color: C.secondary });
  H.text(card, 'KPI Value', x + 20, y + 42, w - 40, value, { size: 27, weight: 600, color: C.text, ls: -0.6 });
  const pillW = Math.ceil(tw(delta, 10, 600)) + 16;
  H.rect(card, 'KPI Delta BG', x + 20, y + h - 30, pillW, 20, up ? 'rgba(52,211,153,0.12)' : 'rgba(251,113,133,0.12)', 10);
  H.text(card, 'KPI Delta Arrow', x + 27, y + h - 26.5, 10, up ? '↑' : '↓', {
    size: 10,
    weight: 600,
    color: up ? C.accent : C.rose,
  });
  H.text(card, 'KPI Delta', x + 38, y + h - 26.5, pillW - 12, delta, {
    size: 10,
    weight: 600,
    color: up ? C.accent : C.rose,
  });
  H.text(card, 'KPI Delta Note', x + 20 + pillW + 8, y + h - 26.5, 120, 'vs last month', {
    size: 9.5,
    color: C.muted,
  });
  return card;
}

function spark(H, parent, name, x, y, w, h, data, color) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => [
    x + (i / (data.length - 1)) * w,
    y + h - ((v - min) / Math.max(0.001, max - min)) * h,
  ]);
  H.path(parent, `${name} Line`, 0, 0, 1440, 1024, smoothD(pts), { color, width: 2 });
  const last = pts[pts.length - 1];
  H.ellipse(parent, `${name} Dot`, last[0] - 2.5, last[1] - 2.5, 5, 5, color);
}

function menuDots(H, parent, x, y) {
  H.ellipse(parent, 'Menu Dot 1', x, y, 4, 4, C.muted);
  H.ellipse(parent, 'Menu Dot 2', x + 7, y, 4, 4, C.muted);
  H.ellipse(parent, 'Menu Dot 3', x + 14, y, 4, 4, C.muted);
}

/* ------------------------------------------------------------------ */
/*  01 — Overview                                                      */
/* ------------------------------------------------------------------ */

function buildOverview(H, screen) {
  const X = 280;
  const Y = 96;

  const kpis = [
    ['Total revenue', '$84,290', '+12.4%', true, 'chart', C.accent, [4, 5, 4.4, 6, 5.6, 7.2, 6.8, 8.4, 7.6, 9.2]],
    ['Orders', '1,429', '+8.2%', true, 'bag', C.indigo, [5, 6, 5.4, 7, 6.2, 7.6, 7.1, 8, 7.6, 8.8]],
    ['Avg. order value', '$58.98', '+3.1%', true, 'tag', C.sky, [6, 5.6, 6.4, 6, 6.8, 6.4, 7, 6.7, 7.4, 7.2]],
    ['Conversion rate', '3.84%', '0.4%', false, 'eye', C.rose, [7.4, 7.8, 7.2, 7.6, 7.1, 7.3, 6.9, 7.1, 6.8, 6.6]],
  ];
  kpis.forEach(([label, value, delta, up, icon, tint, data], i) => {
    const x = X + i * 286;
    const card = statCard(H, screen, x, Y, 270, 132, label, value, delta, up, icon, tint);
    spark(H, card, `Spark ${label}`, x + 178, Y + 88, 70, 26, data, tint);
  });

  /* revenue chart */
  const rev = H.card(screen, 'Revenue Chart Card', X, Y + 152, 728, 340);
  H.text(rev, 'Revenue Title', X + 24, Y + 152 + 22, 260, 'Revenue overview', { size: 15, weight: 600 });
  H.text(rev, 'Revenue Subtitle', X + 24, Y + 152 + 46, 300, 'Gross revenue · last 30 days', {
    size: 11.5,
    color: C.muted,
  });

  const segX = X + 556;
  H.rect(rev, 'Range Control', segX, Y + 172, 148, 32, C.inset, 9, { stroke: C.border });
  ['7D', '30D', '90D'].forEach((label, i) => {
    const active = label === '30D';
    const x = segX + 4 + i * 47;
    if (active) H.rect(rev, 'Range Active', x, Y + 176, 46, 24, 'rgba(52,211,153,0.14)', 7);
    H.ctext(rev, `Range ${label}`, x, Y + 176, 46, 24, label, {
      size: 10.5,
      weight: 600,
      color: active ? C.accent : C.muted,
    });
  });

  H.text(rev, 'Revenue Big', X + 24, Y + 224, 220, '$84,290.00', { size: 26, weight: 600, ls: -0.8 });
  H.rect(rev, 'Revenue Delta BG', X + 232, Y + 232, 66, 22, 'rgba(52,211,153,0.12)', 11);
  H.text(rev, 'Revenue Delta', X + 242, Y + 236.5, 56, '↑ 12.4%', { size: 10.5, weight: 600, color: C.accent });
  H.text(rev, 'Revenue Delta Note', X + 306, Y + 236.5, 200, 'vs. previous 30 days', {
    size: 10.5,
    color: C.muted,
  });

  const chartX = X + 64;
  const chartY = Y + 292;
  const chartW = 640;
  const chartH = 128;
  const chartBottom = chartY + chartH;

  [0, 1, 2, 3].forEach((i) => {
    const ly = chartY + (i / 3) * chartH;
    H.path(rev, `Grid ${i}`, 0, 0, 1440, 1024, `M ${chartX} ${ly} H ${chartX + chartW}`, {
      color: '#1B2537',
      width: 1,
    });
    const lbl = ['$0', '$2k', '$4k', '$6k'][3 - i];
    H.rtext(rev, `Y Label ${i}`, chartX - 12, ly - 6, 40, lbl, { size: 9, color: C.faint, family: MONO });
  });

  const vals = [2.4, 3.1, 2.8, 3.6, 4.2, 3.9, 4.8, 4.5, 5.2, 4.9, 5.6, 6.2];
  const maxV = 6.4;
  const local = vals.map((v, i) => [(i / (vals.length - 1)) * chartW, chartH - (v / maxV) * chartH]);
  const lineD = smoothD(local);
  const areaD = `${lineD} L ${chartW} ${chartH} L 0 ${chartH} Z`;
  H.path(rev, 'Revenue Area', chartX, chartY, chartW, chartH, areaD, {
    fill: linear(
      [
        { position: 0, color: 'rgba(52,211,153,0.30)' },
        { position: 1, color: 'rgba(52,211,153,0)' },
      ],
      90
    ),
  });
  H.path(rev, 'Revenue Line', chartX, chartY, chartW, chartH, lineD, { color: C.accent, width: 2.5 });

  const peak = local[10];
  const peakX = chartX + peak[0];
  const peakY = chartY + peak[1];
  H.path(rev, 'Peak Guide', chartX, chartY, chartW, chartH, `M ${peak[0]} ${peak[1]} V ${chartH}`, {
    color: 'rgba(52,211,153,0.35)',
    width: 1,
  });
  H.ellipse(rev, 'Peak Dot Outer', peakX - 6, peakY - 6, 12, 12, 'rgba(52,211,153,0.22)');
  H.ellipse(rev, 'Peak Dot', peakX - 3, peakY - 3, 6, 6, C.accent);

  const ttX = peakX - 132;
  const ttY = peakY - 70;
  H.rect(rev, 'Tooltip', ttX, ttY, 132, 56, '#0E1728', 10, { stroke: 'rgba(52,211,153,0.35)' });
  H.text(rev, 'Tooltip Date', ttX + 12, ttY + 10, 108, 'Nov 24', { size: 9.5, color: C.muted });
  H.text(rev, 'Tooltip Value', ttX + 12, ttY + 24, 108, '$5,640.00', { size: 13.5, weight: 600 });
  H.text(rev, 'Tooltip Delta', ttX + 86, ttY + 10, 36, '+18.2%', { size: 9, weight: 600, color: C.accent, align: 'right' });

  ['Nov 1', 'Nov 6', 'Nov 12', 'Nov 18', 'Nov 24', 'Nov 30'].forEach((label, i) => {
    const lx = chartX + (i / 5) * chartW;
    H.text(rev, `X Label ${label}`, lx - 20, chartBottom + 14, 40, label, {
      size: 9,
      color: C.faint,
      align: 'center',
    });
  });

  /* channel card */
  const ch = H.card(screen, 'Channels Card', X + 744, Y + 152, 384, 340);
  H.text(ch, 'Channels Title', X + 744 + 24, Y + 174, 260, 'Sales by channel', { size: 15, weight: 600 });
  H.text(ch, 'Channels Subtitle', X + 744 + 24, Y + 198, 260, 'Last 30 days', { size: 11.5, color: C.muted });
  menuDots(H, ch, X + 744 + 328, Y + 178);

  const cx = X + 744 + 100;
  const cy = Y + 152 + 172;
  const segs = [
    { label: 'Online store', value: 0.52, color: C.accent, amount: '743' },
    { label: 'Marketplace', value: 0.24, color: C.indigo, amount: '343' },
    { label: 'Social', value: 0.15, color: C.amber, amount: '214' },
    { label: 'Retail', value: 0.09, color: C.sky, amount: '129' },
  ];
  let angle = -90;
  segs.forEach((seg) => {
    const sweep = seg.value * 360;
    const d = donutD(0, 0, 64, 46, angle + 2.2, angle + sweep - 2.2);
    H.path(ch, `Donut ${seg.label}`, cx - 64, cy - 64, 128, 128, d, { fill: seg.color });
    angle += sweep;
  });
  H.ctext(ch, 'Donut Total', cx - 44, cy - 20, 88, 24, '1,429', { size: 19, weight: 600, ls: -0.5 });
  H.ctext(ch, 'Donut Total Label', cx - 44, cy + 6, 88, 14, 'orders', { size: 9.5, color: C.muted });

  segs.forEach((seg, i) => {
    const ly = Y + 152 + 100 + i * 40;
    H.ellipse(ch, `Legend Dot ${seg.label}`, X + 744 + 206, ly + 5, 8, 8, seg.color);
    H.text(ch, `Legend ${seg.label}`, X + 744 + 222, ly, 110, seg.label, { size: 11.5, weight: 500, color: C.secondary });
    H.text(ch, `Legend Value ${seg.label}`, X + 744 + 222, ly + 16, 110, `${seg.amount} orders`, {
      size: 9.5,
      color: C.muted,
    });
    H.rtext(ch, `Legend Pct ${seg.label}`, X + 744 + 360, ly + 1, 40, `${Math.round(seg.value * 100)}%`, {
      size: 11.5,
      weight: 600,
      color: C.text,
    });
  });
  H.rect(ch, 'Channel Footer Divider', X + 744 + 24, Y + 152 + 292, 336, 1, C.borderSoft);
  H.text(ch, 'Channel Footer', X + 744 + 24, Y + 152 + 306, 260, 'Online store leads with 52% of orders', {
    size: 10,
    color: C.muted,
  });
  H.text(ch, 'Channel Footer Delta', X + 744 + 330, Y + 152 + 306, 30, '↑ 12%', { size: 9.5, weight: 600, color: C.accent, align: 'right' });

  /* recent orders */
  const ro = H.card(screen, 'Recent Orders Card', X, Y + 512, 728, 352);
  H.text(ro, 'Recent Orders Title', X + 24, Y + 534, 300, 'Recent orders', { size: 15, weight: 600 });
  H.text(ro, 'Recent Orders Subtitle', X + 24, Y + 558, 300, 'Latest transactions across your store', {
    size: 11.5,
    color: C.muted,
  });
  H.text(ro, 'Recent Orders Link', X + 620, Y + 538, 84, 'View all →', { size: 11, weight: 500, color: C.accent, align: 'right' });

  const cols = [
    ['ORDER', X + 24],
    ['CUSTOMER', X + 152],
    ['STATUS', X + 388],
    ['DATE', X + 512],
  ];
  cols.forEach(([label, x]) =>
    H.text(ro, `Orders Col ${label}`, x, Y + 596, 120, label, { size: 9, weight: 600, color: C.faint, ls: 1 })
  );
  H.rtext(ro, 'Orders Col TOTAL', X + 704, Y + 596, 80, 'TOTAL', { size: 9, weight: 600, color: C.faint, ls: 1 });

  const orders = [
    ['#NV-88214', 'Olivia Martin', 'Paid', 'Nov 30', '$248.00', C.accent],
    ['#NV-88213', 'Ethan Wright', 'Processing', 'Nov 30', '$112.50', C.amber],
    ['#NV-88212', 'Sophia Lee', 'Shipped', 'Nov 29', '$76.20', C.sky],
    ['#NV-88211', 'Noah Bennett', 'Refunded', 'Nov 29', '$189.99', C.rose],
    ['#NV-88210', 'Mia Thompson', 'Paid', 'Nov 28', '$64.00', C.accent],
  ];
  orders.forEach(([id, name, status, date, total, color], i) => {
    const ry = Y + 616 + i * 44;
    if (i === 0) H.rect(ro, 'Row Highlight', X + 16, ry - 6, 696, 40, 'rgba(255,255,255,0.025)', 8);
    H.text(ro, `Order Id ${i}`, X + 24, ry + 5, 120, id, { size: 11, weight: 500, color: C.secondary, family: MONO });
    H.avatar(ro, `Order Avatar ${i}`, X + 152, ry, 26, name.split(' ').map((p) => p[0]).join(''), C.indigo, C.violet);
    H.text(ro, `Order Customer ${i}`, X + 186, ry + 4, 170, name, { size: 11.5, weight: 500 });
    H.pill(ro, `Order Status ${i}`, X + 388, ry + 1, status, {
      size: 9.5,
      h: 22,
      px: 8,
      bg: `${color}1F`,
      color,
      dot: color,
    });
    H.text(ro, `Order Date ${i}`, X + 512, ry + 5, 80, date, { size: 10.5, color: C.muted });
    H.rtext(ro, `Order Total ${i}`, X + 704, ry + 4, 80, total, { size: 11.5, weight: 600 });
    if (i < orders.length - 1) H.rect(ro, `Order Divider ${i}`, X + 24, ry + 34, 680, 1, C.borderSoft);
  });
  H.text(ro, 'Recent Orders Footer', X + 24, Y + 830, 300, 'Showing 5 of 1,429 orders', { size: 10, color: C.muted });
  H.text(ro, 'Recent Orders Updated', X + 560, Y + 830, 144, 'Updated 2 min ago', { size: 10, color: C.faint, align: 'right' });

  /* top products */
  const tp = H.card(screen, 'Top Products Card', X + 744, Y + 512, 384, 352);
  H.text(tp, 'Top Products Title', X + 744 + 24, Y + 534, 260, 'Top products', { size: 15, weight: 600 });
  H.text(tp, 'Top Products Subtitle', X + 744 + 24, Y + 558, 260, 'By units sold · last 30 days', {
    size: 11.5,
    color: C.muted,
  });
  menuDots(H, tp, X + 744 + 328, Y + 538);

  const products = [
    ['Aurora Runner', 'Footwear', 'AR', '312 sold', '$18,720', '#34D399', '#059669'],
    ['Nimbus Hoodie', 'Apparel', 'NH', '248 sold', '$12,400', '#818CF8', '#6366F1'],
    ['Solstice Tote', 'Accessories', 'ST', '196 sold', '$9,800', '#FBBF24', '#F59E0B'],
    ['Drift Sunglasses', 'Accessories', 'DS', '164 sold', '$6,560', '#38BDF8', '#0EA5E9'],
  ];
  products.forEach(([name, cat, ini, sold, revenue, c1, c2], i) => {
    const ry = Y + 512 + 74 + i * 66;
    H.thumb(tp, `Product Thumb ${name}`, X + 744 + 24, ry, 44, ini, c1, c2);
    H.text(tp, `Product Name ${name}`, X + 744 + 80, ry + 4, 180, name, { size: 12.5, weight: 500 });
    H.text(tp, `Product Category ${name}`, X + 744 + 80, ry + 22, 120, cat, { size: 10, color: C.muted });
    H.rtext(tp, `Product Sold ${name}`, X + 744 + 360, ry + 4, 100, revenue, { size: 11.5, weight: 600 });
    H.rtext(tp, `Product Units ${name}`, X + 744 + 360, ry + 21, 100, sold, { size: 9.5, color: C.muted });
    if (i < products.length - 1) H.rect(tp, `Product Divider ${i}`, X + 744 + 24, ry + 54, 336, 1, C.borderSoft);
  });
}

/* ------------------------------------------------------------------ */
/*  02 · Orders                                                        */
/* ------------------------------------------------------------------ */

function buildOrders(H, screen) {
  const X = 280;
  const Y = 96;

  const tb = H.group(screen, 'Orders Toolbar', X, Y, 1128, 40);
  H.input(tb, 'Orders Search', X, Y, 300, 'Search orders, customers...', { icon: ICON.search });

  const chips = ['All orders', 'Paid', 'Processing', 'Shipped', 'Refunded'];
  let chipX = X + 316;
  chips.forEach((label, i) => {
    const active = i === 0;
    const w = Math.ceil(tw(label, 10.5, 600)) + 28;
    H.rect(tb, `Chip ${label} BG`, chipX, Y + 4, w, 32, active ? 'rgba(52,211,153,0.12)' : C.card, 9, {
      stroke: active ? 'rgba(52,211,153,0.35)' : C.border,
    });
    H.ctext(tb, `Chip ${label}`, chipX, Y + 4, w, 32, label, {
      size: 10.5,
      weight: 600,
      color: active ? C.accent : C.secondary,
    });
    chipX += w + 8;
  });

  H.rect(tb, 'Export Button', X + 872, Y, 104, 40, C.card, 10, { stroke: C.border });
  H.icon(tb, 'Export Icon', X + 886, Y + 10, ICON.download, C.secondary, 1.6, 20);
  H.text(tb, 'Export Label', X + 912, Y + 12, 60, 'Export', { size: 11.5, weight: 600, color: C.secondary });
  H.rect(tb, 'Create Order Button', X + 984, Y, 144, 40, C.accent, 10);
  H.text(tb, 'Create Order Label', X + 1006, Y + 12, 120, '+ Create order', {
    size: 11.5,
    weight: 600,
    color: C.accentInk,
  });

  const stats = [
    ['All orders', '1,429', C.accent, ICON.bag],
    ['Awaiting fulfillment', '42', C.amber, ICON.clock],
    ['In transit', '86', C.sky, ICON.truck],
    ['Refunded', '12', C.rose, ICON.x],
  ];
  stats.forEach(([label, value, color, icon], i) => {
    const x = X + i * 286;
    const card = H.card(screen, `Orders Stat ${label}`, x, 152, 270, 92);
    H.text(card, `Orders Stat Label ${label}`, x + 20, 172, 200, label, { size: 11, color: C.muted });
    H.text(card, `Orders Stat Value ${label}`, x + 20, 192, 160, value, {
      size: 26,
      weight: 600,
      color: C.text,
      ls: -0.4,
    });
    H.icon(card, `Orders Stat Icon ${label}`, x + 226, 172, icon, color, 1.6, 20);
  });

  const t = H.card(screen, 'Orders Table', X, 264, 1128, 696);
  H.text(t, 'Orders Table Title', X + 24, 288, 300, 'All orders', { size: 15, weight: 600 });
  H.text(t, 'Orders Table Subtitle', X + 24, 312, 400, '1,429 orders · updated 2 min ago', {
    size: 11,
    color: C.muted,
  });

  H.rect(t, 'Orders Table Search', X + 760, 284, 240, 36, C.inset, 9, { stroke: C.border });
  H.icon(t, 'Orders Table Search Icon', X + 774, 292, ICON.search, C.muted, 1.5, 20);
  H.text(t, 'Orders Table Search Placeholder', X + 800, 295, 180, 'Search orders...', {
    size: 10.5,
    color: C.muted,
  });
  H.rect(t, 'Orders Filter Button', X + 1008, 284, 96, 36, C.inset, 9, { stroke: C.border });
  H.icon(t, 'Orders Filter Icon', X + 1020, 292, ICON.filter, C.secondary, 1.5, 20);
  H.text(t, 'Orders Filter Label', X + 1044, 295, 56, 'Filters', {
    size: 10.5,
    weight: 500,
    color: C.secondary,
  });

  const tabs = [
    ['All', '1,429'],
    ['Unfulfilled', '42'],
    ['Unshipped', '86'],
    ['Returns', '12'],
  ];
  let tabX = X + 24;
  tabs.forEach(([label, count], i) => {
    const lw = Math.ceil(tw(label, 11, 600));
    const cw = Math.ceil(tw(count, 9, 600)) + 14;
    const active = i === 0;
    H.text(t, `Orders Tab ${label}`, tabX, 344, lw + 8, label, {
      size: 11,
      weight: 600,
      color: active ? C.text : C.muted,
    });
    H.rect(t, `Orders Tab ${label} Count BG`, tabX + lw + 8, 342, cw, 18, 'rgba(148,163,184,0.10)', 9);
    H.ctext(t, `Orders Tab ${label} Count`, tabX + lw + 8, 342, cw, 18, count, {
      size: 9,
      weight: 600,
      color: C.secondary,
    });
    if (active) H.rect(t, 'Orders Tab Active Underline', tabX, 374, lw + 8 + cw, 2, C.accent, 1);
    tabX += lw + cw + 40;
  });
  H.rect(t, 'Orders Tabs Divider', X + 24, 376, 1080, 1, C.borderSoft);

  const cols = [
    ['ORDER', X + 56],
    ['CUSTOMER', X + 196],
    ['DATE', X + 420],
    ['STATUS', X + 600],
    ['ITEMS', X + 730],
  ];
  cols.forEach(([label, x]) =>
    H.text(t, `Orders Col ${label}`, x, 398, 120, label, { size: 9, weight: 600, color: C.faint, ls: 1 })
  );
  H.rtext(t, 'Orders Col TOTAL', X + 1064, 398, 80, 'TOTAL', { size: 9, weight: 600, color: C.faint, ls: 1 });
  H.rect(t, 'Orders Header Divider', X + 24, 418, 1080, 1, C.borderSoft);

  const rows = [
    ['#NV-88214', 'Olivia Martin', 'Nov 30, 2026', '09:42', 'Paid', '2 items', '$248.00', C.accent],
    ['#NV-88213', 'Ethan Wright', 'Nov 30, 2026', '09:18', 'Processing', '1 item', '$112.50', C.amber],
    ['#NV-88212', 'Sophia Lee', 'Nov 29, 2026', '17:56', 'Shipped', '3 items', '$76.20', C.sky],
    ['#NV-88211', 'Noah Bennett', 'Nov 29, 2026', '14:02', 'Refunded', '1 item', '$189.99', C.rose],
    ['#NV-88210', 'Mia Thompson', 'Nov 28, 2026', '19:24', 'Paid', '2 items', '$64.00', C.accent],
    ['#NV-88209', 'Liam Patel', 'Nov 28, 2026', '11:35', 'Shipped', '4 items', '$312.40', C.sky],
    ['#NV-88208', 'Emma Garcia', 'Nov 27, 2026', '16:08', 'Paid', '1 item', '$89.00', C.accent],
    ['#NV-88207', 'James Kim', 'Nov 27, 2026', '10:47', 'Processing', '2 items', '$156.75', C.amber],
    ['#NV-88206', 'Ava Robinson', 'Nov 26, 2026', '15:12', 'Delivered', '1 item', '$42.30', C.violet],
  ];
  rows.forEach(([id, name, date, time, status, items, total, color], i) => {
    const ry = 424 + i * 52;
    if (i === 0) H.rect(t, 'Orders Row Highlight', X + 16, ry - 4, 1096, 48, 'rgba(255,255,255,0.02)', 8);
    H.rect(t, `Orders Row Check ${i}`, X + 24, ry + 19, 14, 14, null, 4, {
      stroke: C.border,
      strokeWidth: 1.2,
    });
    H.text(t, `Orders Row Id ${i}`, X + 56, ry + 20, 130, id, {
      size: 11,
      weight: 500,
      color: C.secondary,
      family: MONO,
    });
    H.avatar(
      t,
      `Orders Row Avatar ${i}`,
      X + 196,
      ry + 13,
      26,
      name
        .split(' ')
        .map((p) => p[0])
        .join(''),
      C.indigo,
      C.violet
    );
    H.text(t, `Orders Row Customer ${i}`, X + 232, ry + 19, 170, name, { size: 11.5, weight: 500 });
    H.text(t, `Orders Row Date ${i}`, X + 420, ry + 11, 110, date, { size: 10.5, color: C.secondary });
    H.text(t, `Orders Row Time ${i}`, X + 420, ry + 27, 80, time, { size: 9.5, color: C.muted });
    H.pill(t, `Orders Row Status ${i}`, X + 600, ry + 15, status, {
      size: 9.5,
      h: 22,
      px: 8,
      bg: `${color}1F`,
      color,
      dot: color,
    });
    H.text(t, `Orders Row Items ${i}`, X + 730, ry + 20, 80, items, { size: 10.5, color: C.secondary });
    H.rtext(t, `Orders Row Total ${i}`, X + 1064, ry + 19, 90, total, { size: 11.5, weight: 600 });
    menuDots(H, t, X + 1076, ry + 16);
    if (i < rows.length - 1) H.rect(t, `Orders Row Divider ${i}`, X + 24, ry + 51, 1080, 1, C.borderSoft);
  });

  H.text(t, 'Orders Footer Text', X + 24, 918, 300, 'Showing 1-9 of 1,429 orders', { size: 10, color: C.muted });
  H.rtext(t, 'Orders Footer Pages', X + 900, 918, 120, 'Page 1 of 159', { size: 10, color: C.faint });
  const pageBtns = [
    ['‹', false],
    ['1', true],
    ['2', false],
    ['3', false],
    ['›', false],
  ];
  pageBtns.forEach(([label, active], i) => {
    const bx = X + 932 + i * 36;
    H.rect(t, `Orders Page ${label} BG`, bx, 912, 28, 28, active ? 'rgba(52,211,153,0.14)' : C.inset, 8, {
      stroke: active ? 'rgba(52,211,153,0.35)' : C.border,
    });
    H.ctext(t, `Orders Page ${label}`, bx, 912, 28, 28, label, {
      size: 10,
      weight: 600,
      color: active ? C.accent : C.secondary,
    });
  });
}

/* ------------------------------------------------------------------ */
/*  03 · Order Detail                                                  */
/* ------------------------------------------------------------------ */

function buildOrderDetail(H, screen) {
  const X = 280;
  const Y = 96;

  H.text(screen, 'Order Back Link', X, Y + 4, 160, '← Back to orders', { size: 11, weight: 500, color: C.secondary });

  H.rect(screen, 'Order Refund Button', X + 776, Y, 96, 40, C.card, 10, { stroke: C.border });
  H.ctext(screen, 'Order Refund Label', X + 776, Y, 96, 40, 'Refund', {
    size: 11.5,
    weight: 600,
    color: C.secondary,
  });
  H.rect(screen, 'Order Print Button', X + 880, Y, 112, 40, C.card, 10, { stroke: C.border });
  H.ctext(screen, 'Order Print Label', X + 880, Y, 112, 40, 'Print invoice', {
    size: 11.5,
    weight: 600,
    color: C.secondary,
  });
  H.rect(screen, 'Order Fulfill Button', X + 1000, Y, 128, 40, C.accent, 10);
  H.ctext(screen, 'Order Fulfill Label', X + 1000, Y, 128, 40, 'Fulfill order', {
    size: 11.5,
    weight: 600,
    color: C.accentInk,
  });

  const items = H.card(screen, 'Order Items Card', X, 152, 728, 400);
  H.text(items, 'Order Items Title', X + 24, 176, 200, 'Order items', { size: 15, weight: 600 });
  H.pill(items, 'Order Items Count', X + 640, 174, '3 items', { size: 9.5, h: 20, px: 8 });

  const lines = [
    ['Aurora Runner', 'AR-1024 · Footwear', 'AR', '1', '$120.00', '#34D399', '#059669'],
    ['Nimbus Hoodie', 'NH-2048 · Apparel', 'NH', '2', '$100.00', '#818CF8', '#6366F1'],
    ['Drift Sunglasses', 'DS-4096 · Accessories', 'DS', '1', '$40.00', '#38BDF8', '#0EA5E9'],
  ];
  lines.forEach(([name, meta, ini, qty, amount, c1, c2], i) => {
    const ry = 216 + i * 56;
    H.thumb(items, `Order Line Thumb ${name}`, X + 24, ry, 40, ini, c1, c2);
    H.text(items, `Order Line Name ${name}`, X + 76, ry + 3, 220, name, { size: 12, weight: 500 });
    H.text(items, `Order Line Meta ${name}`, X + 76, ry + 21, 220, meta, { size: 9.5, color: C.muted });
    H.rtext(items, `Order Line Qty ${name}`, X + 620, ry + 10, 40, `×${qty}`, { size: 10.5, color: C.muted });
    H.rtext(items, `Order Line Amount ${name}`, X + 704, ry + 10, 80, amount, { size: 11.5, weight: 600 });
  });
  H.rect(items, 'Order Items Divider', X + 24, 384, 680, 1, C.borderSoft);

  const totals = [
    ['Subtotal', '$260.00', C.secondary],
    ['Shipping', 'Free', C.accent],
    ['Tax', '$12.00', C.secondary],
    ['Discount', '-$24.00', C.accent],
  ];
  totals.forEach(([label, value, color], i) => {
    const ry = 404 + i * 22;
    H.text(items, `Order Total Label ${label}`, X + 24, ry, 160, label, { size: 10.5, color: C.muted });
    H.rtext(items, `Order Total Value ${label}`, X + 704, ry, 90, value, { size: 10.5, weight: 500, color });
  });
  H.rect(items, 'Order Totals Divider', X + 24, 500, 680, 1, C.borderSoft);
  H.text(items, 'Order Grand Total Label', X + 24, 508, 120, 'Total', { size: 12.5, weight: 600 });
  H.rtext(items, 'Order Grand Total Value', X + 704, 504, 100, '$248.00', {
    size: 16,
    weight: 700,
    color: C.text,
  });

  const pay = H.card(screen, 'Order Payment Card', X, 572, 728, 160);
  H.text(pay, 'Order Payment Title', X + 24, 596, 200, 'Payment', { size: 15, weight: 600 });
  H.pill(pay, 'Order Payment Status', X + 640, 594, 'Paid', {
    size: 9.5,
    h: 20,
    px: 8,
    bg: 'rgba(52,211,153,0.14)',
    color: C.accent,
    dot: C.accent,
  });
  H.icon(pay, 'Order Payment Icon', X + 24, 624, ICON.card, C.secondary, 1.5, 20);
  H.text(pay, 'Order Payment Method', X + 52, 624, 240, 'Visa •••• 4242', { size: 12, weight: 500 });
  H.rtext(pay, 'Order Payment Amount', X + 704, 622, 100, '$248.00', { size: 13, weight: 600 });
  H.rect(pay, 'Order Payment Divider', X + 24, 652, 680, 1, C.borderSoft);
  H.text(pay, 'Order Payment Billing Label', X + 24, 666, 200, 'BILLING ADDRESS', {
    size: 9,
    weight: 600,
    color: C.faint,
    ls: 1,
  });
  H.text(pay, 'Order Payment Billing', X + 24, 684, 560, 'Olivia Martin · 482 Harbor Lane, San Francisco, CA 94110', {
    size: 10.5,
    color: C.secondary,
  });

  const note = H.card(screen, 'Order Note Card', X, 752, 728, 184);
  H.text(note, 'Order Note Title', X + 24, 776, 200, 'Order note', { size: 15, weight: 600 });
  H.text(note, 'Order Note Subtitle', X + 24, 800, 300, 'Visible to your team only', { size: 10, color: C.muted });
  H.rect(note, 'Order Note Field', X + 24, 824, 680, 64, C.inset, 10, { stroke: C.border });
  H.text(note, 'Order Note Placeholder', X + 36, 834, 400, 'Add a note for this order...', {
    size: 11,
    color: C.muted,
  });
  H.rect(note, 'Order Note Save', X + 604, 896, 100, 28, C.accent, 8);
  H.ctext(note, 'Order Note Save Label', X + 604, 896, 100, 28, 'Save note', {
    size: 10.5,
    weight: 600,
    color: C.accentInk,
  });

  const cust = H.card(screen, 'Order Customer Card', 1024, 152, 384, 232);
  H.avatar(cust, 'Order Customer Avatar', 1048, 176, 44, 'OM', C.indigo, C.violet);
  H.text(cust, 'Order Customer Name', 1108, 178, 220, 'Olivia Martin', { size: 14, weight: 600 });
  H.text(cust, 'Order Customer Email', 1108, 198, 260, 'olivia.martin@example.com', {
    size: 10.5,
    color: C.muted,
  });
  H.text(cust, 'Order Customer Since', 1048, 232, 300, 'Customer since Mar 2024', { size: 10, color: C.muted });
  H.rect(cust, 'Order Customer Divider', 1048, 256, 336, 1, C.borderSoft);
  H.text(cust, 'Order Customer Orders', 1048, 270, 120, '8 orders', { size: 11.5, weight: 600 });
  H.text(cust, 'Order Customer Spent', 1112, 270, 160, '· $1,284 lifetime', { size: 11, color: C.muted });
  H.pill(cust, 'Order Customer Tier', 1048, 300, 'VIP customer', {
    size: 9.5,
    h: 20,
    px: 8,
    bg: 'rgba(167,139,250,0.14)',
    color: C.violet,
    dot: C.violet,
  });
  H.text(cust, 'Order Customer Link', 1200, 302, 160, 'View profile →', {
    size: 10.5,
    weight: 500,
    color: C.accent,
    align: 'right',
  });

  const ship = H.card(screen, 'Order Shipping Card', 1024, 404, 384, 252);
  H.text(ship, 'Order Shipping Title', 1048, 428, 200, 'Shipping', { size: 15, weight: 600 });
  H.pill(ship, 'Order Shipping Status', 1310, 426, 'In transit', {
    size: 9.5,
    h: 20,
    px: 8,
    bg: 'rgba(56,189,248,0.14)',
    color: C.sky,
    dot: C.sky,
  });
  H.text(ship, 'Order Shipping Name', 1048, 452, 300, 'Olivia Martin', { size: 11.5, weight: 500 });
  H.text(ship, 'Order Shipping Line 1', 1048, 470, 300, '482 Harbor Lane', { size: 10.5, color: C.secondary });
  H.text(ship, 'Order Shipping Line 2', 1048, 488, 300, 'San Francisco, CA 94110', {
    size: 10.5,
    color: C.secondary,
  });
  H.text(ship, 'Order Shipping Line 3', 1048, 506, 300, 'United States', { size: 10.5, color: C.secondary });
  H.rect(ship, 'Order Shipping Divider', 1048, 524, 336, 1, C.borderSoft);
  H.icon(ship, 'Order Shipping Truck', 1048, 536, ICON.truck, C.muted, 1.5, 20);
  H.text(ship, 'Order Shipping Method', 1076, 538, 240, 'Express · 2-3 business days', {
    size: 10.5,
    color: C.secondary,
  });
  H.text(ship, 'Order Shipping Tracking Label', 1048, 566, 200, 'TRACKING NUMBER', {
    size: 9,
    weight: 600,
    color: C.faint,
    ls: 1,
  });
  H.rect(ship, 'Order Shipping Tracking Field', 1048, 580, 336, 32, C.inset, 8, { stroke: C.border });
  H.text(ship, 'Order Shipping Tracking Value', 1060, 588, 260, 'NV1Z-88214-4471', {
    size: 10.5,
    color: C.secondary,
    family: MONO,
  });
  H.icon(ship, 'Order Shipping Copy', 1348, 586, ICON.copy, C.muted, 1.5, 20);

  const timeline = H.card(screen, 'Order Timeline Card', 1024, 676, 384, 260);
  H.text(timeline, 'Order Timeline Title', 1048, 700, 200, 'Timeline', { size: 15, weight: 600 });
  const steps = [
    ['Order placed', 'Nov 30, 09:42', true],
    ['Payment confirmed', 'Nov 30, 09:43', true],
    ['Packed', 'Dec 1, 08:10', true],
    ['Shipped', 'Awaiting carrier pickup', false],
    ['Delivered', 'Estimated Dec 3', false],
  ];
  steps.forEach(([label, meta, done], i) => {
    const ry = 736 + i * 36;
    if (i < steps.length - 1) H.rect(timeline, `Order Timeline Line ${i}`, 1051, ry + 12, 1, 24, C.border);
    H.ellipse(timeline, `Order Timeline Dot ${i}`, 1048, ry + 2, 8, 8, done ? C.accent : '#334155');
    H.text(timeline, `Order Timeline Label ${i}`, 1070, ry - 1, 260, label, {
      size: 11.5,
      weight: done ? 500 : 400,
      color: done ? C.text : C.muted,
    });
    H.text(timeline, `Order Timeline Meta ${i}`, 1070, ry + 15, 280, meta, { size: 9.5, color: C.faint });
  });
}

/* ------------------------------------------------------------------ */
/*  04 · Products                                                      */
/* ------------------------------------------------------------------ */

function buildProducts(H, screen) {
  const X = 280;
  const Y = 96;

  const tb = H.group(screen, 'Products Toolbar', X, Y, 1128, 40);
  H.input(tb, 'Products Search', X, Y, 300, 'Search products, SKUs...', { icon: ICON.search });
  H.rect(tb, 'Products Import Button', X + 896, Y, 104, 40, C.card, 10, { stroke: C.border });
  H.icon(tb, 'Products Import Icon', X + 910, Y + 10, ICON.download, C.secondary, 1.6, 20);
  H.text(tb, 'Products Import Label', X + 936, Y + 12, 56, 'Import', {
    size: 11.5,
    weight: 600,
    color: C.secondary,
  });
  H.rect(tb, 'Products Add Button', X + 1008, Y, 120, 40, C.accent, 10);
  H.text(tb, 'Products Add Label', X + 1024, Y + 12, 100, '+ Add product', {
    size: 11.5,
    weight: 600,
    color: C.accentInk,
  });

  const stats = [
    ['Total products', '248', C.indigo, ICON.box],
    ['Active', '214', C.accent, ICON.check],
    ['Low stock', '18', C.amber, ICON.clock],
    ['Out of stock', '6', C.rose, ICON.x],
  ];
  stats.forEach(([label, value, color, icon], i) => {
    const x = X + i * 286;
    const card = H.card(screen, `Products Stat ${label}`, x, 152, 270, 92);
    H.text(card, `Products Stat Label ${label}`, x + 20, 172, 200, label, { size: 11, color: C.muted });
    H.text(card, `Products Stat Value ${label}`, x + 20, 192, 160, value, {
      size: 26,
      weight: 600,
      color: C.text,
      ls: -0.4,
    });
    H.icon(card, `Products Stat Icon ${label}`, x + 226, 172, icon, color, 1.6, 20);
  });

  const t = H.card(screen, 'Products Table', X, 264, 1128, 696);
  H.text(t, 'Products Table Title', X + 24, 288, 300, 'Product catalog', { size: 15, weight: 600 });
  H.text(t, 'Products Table Subtitle', X + 24, 312, 460, '248 products · 214 active · 18 low stock', {
    size: 11,
    color: C.muted,
  });
  H.rect(t, 'Products Table Search', X + 760, 284, 240, 36, C.inset, 9, { stroke: C.border });
  H.icon(t, 'Products Table Search Icon', X + 774, 292, ICON.search, C.muted, 1.5, 20);
  H.text(t, 'Products Table Search Placeholder', X + 800, 295, 180, 'Search products...', {
    size: 10.5,
    color: C.muted,
  });
  H.rect(t, 'Products Columns Button', X + 1008, 284, 96, 36, C.inset, 9, { stroke: C.border });
  H.icon(t, 'Products Columns Icon', X + 1020, 292, ICON.list, C.secondary, 1.5, 20);
  H.text(t, 'Products Columns Label', X + 1044, 295, 56, 'Columns', {
    size: 10.5,
    weight: 500,
    color: C.secondary,
  });

  const tabs = [
    ['All products', '248'],
    ['Active', '214'],
    ['Drafts', '22'],
    ['Archived', '12'],
  ];
  let tabX = X + 24;
  tabs.forEach(([label, count], i) => {
    const lw = Math.ceil(tw(label, 11, 600));
    const cw = Math.ceil(tw(count, 9, 600)) + 14;
    const active = i === 0;
    H.text(t, `Products Tab ${label}`, tabX, 344, lw + 8, label, {
      size: 11,
      weight: 600,
      color: active ? C.text : C.muted,
    });
    H.rect(t, `Products Tab ${label} Count BG`, tabX + lw + 8, 342, cw, 18, 'rgba(148,163,184,0.10)', 9);
    H.ctext(t, `Products Tab ${label} Count`, tabX + lw + 8, 342, cw, 18, count, {
      size: 9,
      weight: 600,
      color: C.secondary,
    });
    if (active) H.rect(t, 'Products Tab Active Underline', tabX, 374, lw + 8 + cw, 2, C.accent, 1);
    tabX += lw + cw + 40;
  });
  H.rect(t, 'Products Tabs Divider', X + 24, 376, 1080, 1, C.borderSoft);

  const cols = [
    ['PRODUCT', X + 56],
    ['SKU', X + 400],
    ['PRICE', X + 520],
    ['STOCK', X + 620],
    ['SALES', X + 760],
    ['STATUS', X + 880],
  ];
  cols.forEach(([label, x]) =>
    H.text(t, `Products Col ${label}`, x, 398, 120, label, { size: 9, weight: 600, color: C.faint, ls: 1 })
  );
  H.rect(t, 'Products Header Divider', X + 24, 418, 1080, 1, C.borderSoft);

  const rows = [
    { name: 'Aurora Runner', cat: 'Footwear', ini: 'AR', sku: 'AR-1024', price: '$120.00', stock: 84, sales: 312, status: 'Active', c1: '#34D399', c2: '#059669' },
    { name: 'Nimbus Hoodie', cat: 'Apparel', ini: 'NH', sku: 'NH-2048', price: '$50.00', stock: 12, sales: 248, status: 'Active', c1: '#818CF8', c2: '#6366F1' },
    { name: 'Solstice Tote', cat: 'Accessories', ini: 'ST', sku: 'ST-3072', price: '$50.00', stock: 56, sales: 196, status: 'Active', c1: '#FBBF24', c2: '#F59E0B' },
    { name: 'Drift Sunglasses', cat: 'Accessories', ini: 'DS', sku: 'DS-4096', price: '$40.00', stock: 0, sales: 164, status: 'Active', c1: '#38BDF8', c2: '#0EA5E9' },
    { name: 'Cirrus Tee', cat: 'Apparel', ini: 'CT', sku: 'CT-5120', price: '$28.00', stock: 132, sales: 142, status: 'Active', c1: '#A78BFA', c2: '#8B5CF6' },
    { name: 'Lumen Cap', cat: 'Accessories', ini: 'LC', sku: 'LC-6144', price: '$24.00', stock: 8, sales: 98, status: 'Active', c1: '#FB7185', c2: '#E11D48' },
    { name: 'Meridian Jacket', cat: 'Outerwear', ini: 'MJ', sku: 'MJ-7168', price: '$180.00', stock: 34, sales: 76, status: 'Draft', c1: '#60A5FA', c2: '#3B82F6' },
    { name: 'Atlas Duffel', cat: 'Travel', ini: 'AD', sku: 'AD-8192', price: '$95.00', stock: 22, sales: 64, status: 'Archived', c1: '#2DD4BF', c2: '#0D9488' },
  ];
  rows.forEach((row, i) => {
    const ry = 424 + i * 52;
    const stockColor = row.stock === 0 ? C.rose : row.stock < 20 ? C.amber : C.secondary;
    const stockLabel = row.stock === 0 ? 'Out of stock' : row.stock < 20 ? `${row.stock} low` : `${row.stock} in stock`;
    const statusColor = row.status === 'Active' ? C.accent : row.status === 'Draft' ? C.amber : C.muted;
    if (i === 0) H.rect(t, 'Products Row Highlight', X + 16, ry - 4, 1096, 48, 'rgba(255,255,255,0.02)', 8);
    H.rect(t, `Products Row Check ${i}`, X + 24, ry + 19, 14, 14, null, 4, {
      stroke: C.border,
      strokeWidth: 1.2,
    });
    H.thumb(t, `Products Row Thumb ${i}`, X + 56, ry + 8, 36, row.ini, row.c1, row.c2);
    H.text(t, `Products Row Name ${i}`, X + 104, ry + 13, 240, row.name, { size: 11.5, weight: 500 });
    H.text(t, `Products Row Cat ${i}`, X + 104, ry + 29, 200, row.cat, { size: 9.5, color: C.muted });
    H.text(t, `Products Row Sku ${i}`, X + 400, ry + 20, 100, row.sku, {
      size: 10.5,
      color: C.secondary,
      family: MONO,
    });
    H.text(t, `Products Row Price ${i}`, X + 520, ry + 20, 80, row.price, { size: 11.5, weight: 500 });
    H.ellipse(t, `Products Row Stock Dot ${i}`, X + 620, ry + 24, 5, 5, stockColor);
    H.text(t, `Products Row Stock ${i}`, X + 632, ry + 20, 120, stockLabel, { size: 10.5, color: stockColor });
    H.text(t, `Products Row Sales ${i}`, X + 760, ry + 20, 100, `${row.sales} sold`, {
      size: 10.5,
      color: C.secondary,
    });
    H.pill(t, `Products Row Status ${i}`, X + 880, ry + 15, row.status, {
      size: 9.5,
      h: 22,
      px: 8,
      bg: `${statusColor}1F`,
      color: statusColor,
      dot: statusColor,
    });
    menuDots(H, t, X + 1076, ry + 16);
    if (i < rows.length - 1) H.rect(t, `Products Row Divider ${i}`, X + 24, ry + 51, 1080, 1, C.borderSoft);
  });

  H.text(t, 'Products Footer Text', X + 24, 918, 300, 'Showing 1-8 of 248 products', { size: 10, color: C.muted });
  H.rtext(t, 'Products Footer Pages', X + 900, 918, 120, 'Page 1 of 31', { size: 10, color: C.faint });
  const pageBtns = [
    ['‹', false],
    ['1', true],
    ['2', false],
    ['3', false],
    ['›', false],
  ];
  pageBtns.forEach(([label, active], i) => {
    const bx = X + 932 + i * 36;
    H.rect(t, `Products Page ${label} BG`, bx, 912, 28, 28, active ? 'rgba(52,211,153,0.14)' : C.inset, 8, {
      stroke: active ? 'rgba(52,211,153,0.35)' : C.border,
    });
    H.ctext(t, `Products Page ${label}`, bx, 912, 28, 28, label, {
      size: 10,
      weight: 600,
      color: active ? C.accent : C.secondary,
    });
  });
}

/* ------------------------------------------------------------------ */
/*  05 · Customers                                                     */
/* ------------------------------------------------------------------ */

function buildCustomers(H, screen) {
  const X = 280;

  const stats = [
    ['Total customers', '24,860', '+6.4%'],
    ['New this month', '1,284', '+14.2%'],
    ['Returning rate', '42%', '+2.1%'],
    ['Avg. lifetime value', '$186', '+3.8%'],
  ];
  stats.forEach(([label, value, delta], i) => {
    const x = X + i * 286;
    const card = H.card(screen, `Customers Stat ${label}`, x, 96, 270, 104);
    H.text(card, `Customers Stat Label ${label}`, x + 20, 114, 200, label, { size: 11, color: C.muted });
    H.text(card, `Customers Stat Value ${label}`, x + 20, 136, 160, value, {
      size: 24,
      weight: 600,
      color: C.text,
      ls: -0.4,
    });
    H.text(card, `Customers Stat Delta ${label}`, x + 20, 170, 120, `↑ ${delta}`, {
      size: 10,
      weight: 600,
      color: C.accent,
    });
  });

  const t = H.card(screen, 'Customers Table', X, 220, 728, 740);
  H.text(t, 'Customers Table Title', X + 24, 244, 300, 'All customers', { size: 15, weight: 600 });
  H.text(t, 'Customers Table Subtitle', X + 24, 268, 360, '24,860 customers · 1,284 new this month', {
    size: 11,
    color: C.muted,
  });
  H.rect(t, 'Customers Table Search', X + 504, 240, 200, 36, C.inset, 9, { stroke: C.border });
  H.icon(t, 'Customers Table Search Icon', X + 516, 248, ICON.search, C.muted, 1.5, 20);
  H.text(t, 'Customers Table Search Placeholder', X + 542, 251, 150, 'Search customers...', {
    size: 10,
    color: C.muted,
  });

  const tabs = [
    ['All', '24,860'],
    ['VIP', '4,480'],
    ['Returning', '10,440'],
    ['New', '9,940'],
  ];
  let tabX = X + 24;
  tabs.forEach(([label, count], i) => {
    const lw = Math.ceil(tw(label, 11, 600));
    const cw = Math.ceil(tw(count, 9, 600)) + 14;
    const active = i === 0;
    H.text(t, `Customers Tab ${label}`, tabX, 312, lw + 8, label, {
      size: 11,
      weight: 600,
      color: active ? C.text : C.muted,
    });
    H.rect(t, `Customers Tab ${label} Count BG`, tabX + lw + 8, 310, cw, 18, 'rgba(148,163,184,0.10)', 9);
    H.ctext(t, `Customers Tab ${label} Count`, tabX + lw + 8, 310, cw, 18, count, {
      size: 9,
      weight: 600,
      color: C.secondary,
    });
    if (active) H.rect(t, 'Customers Tab Active Underline', tabX, 340, lw + 8 + cw, 2, C.accent, 1);
    tabX += lw + cw + 40;
  });
  H.rect(t, 'Customers Tabs Divider', X + 24, 342, 680, 1, C.borderSoft);

  const cols = [
    ['CUSTOMER', X + 24],
    ['ORDERS', X + 400],
    ['SPENT', X + 480],
    ['SEGMENT', X + 540],
  ];
  cols.forEach(([label, x]) =>
    H.text(t, `Customers Col ${label}`, x, 362, 120, label, { size: 9, weight: 600, color: C.faint, ls: 1 })
  );
  H.rtext(t, 'Customers Col LAST', X + 704, 362, 70, 'LAST ORDER', { size: 9, weight: 600, color: C.faint, ls: 1 });
  H.rect(t, 'Customers Header Divider', X + 24, 384, 680, 1, C.borderSoft);

  const rows = [
    ['Olivia Martin', 'olivia.martin@example.com', 8, '$1,284', 'VIP', 'Nov 30', C.violet],
    ['Ethan Wright', 'ethan.wright@example.com', 5, '$642', 'Returning', 'Nov 30', C.sky],
    ['Sophia Lee', 'sophia.lee@example.com', 12, '$2,140', 'VIP', 'Nov 29', C.violet],
    ['Noah Bennett', 'noah.bennett@example.com', 3, '$318', 'New', 'Nov 29', C.accent],
    ['Mia Thompson', 'mia.thompson@example.com', 6, '$488', 'Returning', 'Nov 28', C.sky],
    ['Liam Patel', 'liam.patel@example.com', 4, '$512', 'New', 'Nov 28', C.accent],
    ['Emma Garcia', 'emma.garcia@example.com', 9, '$1,024', 'VIP', 'Nov 27', C.violet],
    ['James Kim', 'james.kim@example.com', 2, '$176', 'New', 'Nov 27', C.accent],
  ];
  rows.forEach(([name, email, orders, spent, seg, last, color], i) => {
    const ry = 392 + i * 56;
    if (i === 0) H.rect(t, 'Customers Row Highlight', X + 16, ry - 4, 696, 52, 'rgba(255,255,255,0.02)', 8);
    H.avatar(
      t,
      `Customer Row Avatar ${i}`,
      X + 24,
      ry + 12,
      32,
      name
        .split(' ')
        .map((p) => p[0])
        .join(''),
      C.indigo,
      C.violet
    );
    H.text(t, `Customer Row Name ${i}`, X + 68, ry + 13, 240, name, { size: 11.5, weight: 500 });
    H.text(t, `Customer Row Email ${i}`, X + 68, ry + 30, 300, email, { size: 9.5, color: C.muted });
    H.text(t, `Customer Row Orders ${i}`, X + 400, ry + 21, 60, String(orders), { size: 11, weight: 500 });
    H.text(t, `Customer Row Spent ${i}`, X + 480, ry + 21, 80, spent, { size: 11, weight: 500 });
    H.pill(t, `Customer Row Segment ${i}`, X + 540, ry + 18, seg, {
      size: 9.5,
      h: 20,
      px: 8,
      bg: `${color}1F`,
      color,
      dot: color,
    });
    H.rtext(t, `Customer Row Last ${i}`, X + 704, ry + 21, 70, last, { size: 10.5, color: C.secondary });
    if (i < rows.length - 1) H.rect(t, `Customer Row Divider ${i}`, X + 24, ry + 55, 680, 1, C.borderSoft);
  });
  H.text(t, 'Customers Footer Text', X + 24, 906, 300, 'Showing 1-8 of 24,860 customers', {
    size: 10,
    color: C.muted,
  });
  H.rtext(t, 'Customers Footer Pages', X + 704, 906, 140, 'Page 1 of 3,108', { size: 10, color: C.faint });

  const top = H.card(screen, 'Top Customers Card', 1024, 220, 384, 352);
  H.text(top, 'Top Customers Title', 1048, 244, 260, 'Top customers', { size: 15, weight: 600 });
  H.text(top, 'Top Customers Subtitle', 1048, 268, 260, 'By lifetime spend', { size: 11, color: C.muted });
  const tops = [
    ['Sophia Lee', '$2,140', 2140, C.violet],
    ['Olivia Martin', '$1,284', 1284, C.indigo],
    ['Emma Garcia', '$1,024', 1024, C.sky],
    ['Ethan Wright', '$642', 642, C.amber],
  ];
  tops.forEach(([name, spent, val, color], i) => {
    const ry = 296 + i * 60;
    H.avatar(
      top,
      `Top Customer Avatar ${i}`,
      1048,
      ry,
      32,
      name
        .split(' ')
        .map((p) => p[0])
        .join(''),
      color,
      C.violet
    );
    H.text(top, `Top Customer Name ${i}`, 1092, ry + 1, 180, name, { size: 11.5, weight: 500 });
    H.rtext(top, `Top Customer Spent ${i}`, 1360, ry + 1, 80, spent, { size: 11, weight: 600 });
    H.rect(top, `Top Customer Bar Track ${i}`, 1092, ry + 26, 240, 4, 'rgba(148,163,184,0.12)', 2);
    H.rect(top, `Top Customer Bar Fill ${i}`, 1092, ry + 26, Math.round((val / 2140) * 240), 4, color, 2);
  });

  const seg = H.card(screen, 'Customer Segments Card', 1024, 592, 384, 368);
  H.text(seg, 'Customer Segments Title', 1048, 616, 260, 'Segments', { size: 15, weight: 600 });
  H.text(seg, 'Customer Segments Subtitle', 1048, 640, 280, 'Distribution of 24,860 customers', {
    size: 11,
    color: C.muted,
  });
  H.rect(seg, 'Segments Bar VIP', 1048, 668, 59, 14, C.violet, 4);
  H.rect(seg, 'Segments Bar Returning', 1111, 668, 138, 14, C.sky, 4);
  H.rect(seg, 'Segments Bar New', 1253, 668, 131, 14, C.accent, 4);

  const segs = [
    ['VIP', '4,480', '18%', C.violet],
    ['Returning', '10,440', '42%', C.sky],
    ['New', '9,940', '40%', C.accent],
  ];
  segs.forEach(([label, count, pct, color], i) => {
    const ry = 706 + i * 40;
    H.ellipse(seg, `Segment Legend Dot ${label}`, 1048, ry + 4, 8, 8, color);
    H.text(seg, `Segment Legend Label ${label}`, 1066, ry, 100, label, { size: 11, weight: 500 });
    H.text(seg, `Segment Legend Count ${label}`, 1150, ry, 100, count, { size: 10.5, color: C.muted });
    H.rtext(seg, `Segment Legend Pct ${label}`, 1360, ry, 40, pct, { size: 11, weight: 600 });
  });
  H.rect(seg, 'Segment Divider', 1048, 836, 336, 1, C.borderSoft);
  H.text(seg, 'Segment Insight', 1048, 852, 320, 'Returning customers drive 61% of revenue', {
    size: 10.5,
    color: C.secondary,
  });
  H.text(seg, 'Segment Insight Sub', 1048, 870, 320, 'VIP retention up 4.2% quarter over quarter', {
    size: 9.5,
    color: C.muted,
  });
}

/* ------------------------------------------------------------------ */
/*  06 · Analytics                                                     */
/* ------------------------------------------------------------------ */

function buildAnalytics(H, screen) {
  const X = 280;

  const metrics = [
    ['Sessions', '48,290', '↑ 9.2%', C.accent],
    ['Conversion rate', '3.84%', '↓ 0.4%', C.rose],
    ['Revenue / session', '$1.75', '↑ 2.8%', C.accent],
    ['Returning visitors', '32.6%', '↑ 1.4%', C.accent],
  ];
  metrics.forEach(([label, value, delta, color], i) => {
    const x = X + i * 286;
    const card = H.card(screen, `Analytics Metric ${label}`, x, 96, 270, 96);
    H.text(card, `Analytics Metric Label ${label}`, x + 20, 114, 200, label, { size: 11, color: C.muted });
    H.text(card, `Analytics Metric Value ${label}`, x + 20, 134, 160, value, {
      size: 22,
      weight: 600,
      color: C.text,
      ls: -0.4,
    });
    H.text(card, `Analytics Metric Delta ${label}`, x + 20, 164, 120, delta, {
      size: 10,
      weight: 600,
      color,
    });
  });

  const ch = H.card(screen, 'Analytics Chart Card', X, 212, 1128, 328);
  H.text(ch, 'Analytics Chart Title', X + 24, 236, 300, 'Traffic & conversions', { size: 15, weight: 600 });
  H.text(ch, 'Analytics Chart Subtitle', X + 24, 260, 400, 'Sessions per day · last 30 days', {
    size: 11,
    color: C.muted,
  });
  H.ellipse(ch, 'Analytics Legend Dot Current', X + 976, 242, 8, 8, C.indigo);
  H.text(ch, 'Analytics Legend Current', X + 990, 238, 90, 'This period', { size: 10.5, color: C.secondary });
  H.ellipse(ch, 'Analytics Legend Dot Previous', X + 1082, 242, 8, 8, '#475569');
  H.text(ch, 'Analytics Legend Previous', X + 1096, 238, 90, 'Previous', { size: 10.5, color: C.muted });

  const chartX = X + 64;
  const chartY = 300;
  const chartW = 1000;
  const chartH = 180;
  [0, 1, 2, 3].forEach((k) => {
    const gy = chartY + chartH - (k / 3) * chartH;
    H.rect(ch, `Analytics Grid ${k}`, chartX, gy, chartW, 1, k === 0 ? C.border : C.borderSoft);
    H.rtext(ch, `Analytics Y Label ${k}`, chartX - 8, gy - 6, 44, k === 0 ? '0' : `${k}k`, {
      size: 9,
      color: C.faint,
    });
  });

  const cur = [1.4, 1.65, 1.5, 1.85, 2.0, 1.9, 2.2, 2.1, 2.45, 2.3, 2.6, 2.5];
  const prev = [1.3, 1.4, 1.45, 1.5, 1.7, 1.65, 1.9, 1.8, 2.05, 1.95, 2.15, 2.2];
  const px = (i) => chartX + (i * chartW) / (cur.length - 1);
  const py = (v) => chartY + chartH - (v / 2.8) * chartH;
  const curPts = cur.map((v, i) => [(i * chartW) / (cur.length - 1), chartH - (v / 3) * chartH]);
  const prevPts = prev.map((v, i) => [(i * chartW) / (cur.length - 1), chartH - (v / 3) * chartH]);
  const areaD = `${smoothD(curPts)} L ${chartW} ${chartH} L 0 ${chartH} Z`;
  H.path(ch, 'Analytics Area', chartX, chartY, chartW, chartH, areaD, {
    fill: linear(
      [
        { position: 0, color: 'rgba(129,140,248,0.28)' },
        { position: 1, color: 'rgba(129,140,248,0)' },
      ],
      90
    ),
  });
  H.path(ch, 'Analytics Line Current', chartX, chartY, chartW, chartH, smoothD(curPts), {
    color: C.indigo,
    width: 2,
  });
  H.path(ch, 'Analytics Line Previous', chartX, chartY, chartW, chartH, smoothD(prevPts), {
    color: '#475569',
    width: 1.5,
    dash: 'dashed',
  });
  H.ellipse(ch, 'Analytics End Dot', px(cur.length - 1) - 4, py(cur[cur.length - 1]) - 4, 8, 8, C.indigo);

  ['Nov 1', 'Nov 8', 'Nov 15', 'Nov 22', 'Nov 30'].forEach((label, i) => {
    const lx = chartX + (i * chartW) / 4;
    H.ctext(ch, `Analytics X Label ${label}`, lx - 30, chartY + chartH + 14, 60, 16, label, {
      size: 9,
      color: C.faint,
    });
  });

  const fn = H.card(screen, 'Analytics Funnel Card', X, 560, 368, 400);
  H.text(fn, 'Analytics Funnel Title', X + 24, 584, 260, 'Conversion funnel', { size: 15, weight: 600 });
  H.text(fn, 'Analytics Funnel Subtitle', X + 24, 608, 300, 'Visitors to purchase · last 30 days', {
    size: 11,
    color: C.muted,
  });
  const funnel = [
    ['Visits', '48,290', '100%', 320, '#34D399'],
    ['Product views', '31,420', '65.1%', 208, '#2DD4BF'],
    ['Add to cart', '8,940', '18.5%', 59, '#38BDF8'],
    ['Checkout', '4,210', '8.7%', 28, '#818CF8'],
    ['Purchases', '1,854', '3.8%', 14, '#A78BFA'],
  ];
  funnel.forEach(([label, value, pct, bw, color], i) => {
    const ry = 640 + i * 54;
    H.text(fn, `Funnel Label ${label}`, X + 24, ry, 140, label, { size: 11, weight: 500 });
    H.rtext(fn, `Funnel Value ${label}`, X + 344, ry - 1, 140, `${value} · ${pct}`, { size: 10, color: C.muted });
    H.rect(fn, `Funnel Track ${label}`, X + 24, ry + 22, 320, 8, 'rgba(148,163,184,0.10)', 4);
    H.rect(fn, `Funnel Fill ${label}`, X + 24, ry + 22, bw, 8, color, 4);
  });
  H.rect(fn, 'Analytics Funnel Divider', X + 24, 900, 320, 1, C.borderSoft);
  H.text(fn, 'Analytics Funnel Footer', X + 24, 916, 320, 'Largest drop-off: cart to checkout (54%)', {
    size: 10,
    color: C.muted,
  });

  const cn = H.card(screen, 'Analytics Channels Card', X + 380, 560, 368, 400);
  H.text(cn, 'Analytics Channels Title', X + 404, 584, 260, 'Top channels', { size: 15, weight: 600 });
  H.text(cn, 'Analytics Channels Subtitle', X + 404, 608, 300, 'Sessions by acquisition source', {
    size: 11,
    color: C.muted,
  });
  const channels = [
    ['Organic search', '18,420', 120, C.accent],
    ['Direct', '12,860', 84, C.sky],
    ['Paid social', '8,240', 54, C.indigo],
    ['Email', '5,180', 34, C.violet],
    ['Referral', '3,590', 23, C.amber],
  ];
  channels.forEach(([label, value, bw, color], i) => {
    const ry = 644 + i * 52;
    H.ellipse(cn, `Channel Dot ${label}`, X + 404, ry + 4, 8, 8, color);
    H.text(cn, `Channel Label ${label}`, X + 420, ry, 140, label, { size: 11, weight: 500 });
    H.rect(cn, `Channel Track ${label}`, X + 560, ry + 4, 120, 6, 'rgba(148,163,184,0.10)', 3);
    H.rect(cn, `Channel Fill ${label}`, X + 560, ry + 4, bw, 6, color, 3);
    H.rtext(cn, `Channel Value ${label}`, X + 724, ry - 1, 70, value, { size: 10.5, weight: 600 });
  });
  H.rect(cn, 'Analytics Channels Divider', X + 404, 900, 320, 1, C.borderSoft);
  H.text(cn, 'Analytics Channels Footer', X + 404, 916, 320, 'Paid social up 18% vs last month', {
    size: 10,
    color: C.muted,
  });

  const dv = H.card(screen, 'Analytics Devices Card', X + 760, 560, 368, 400);
  H.text(dv, 'Analytics Devices Title', X + 784, 584, 260, 'Devices', { size: 15, weight: 600 });
  H.text(dv, 'Analytics Devices Subtitle', X + 784, 608, 300, 'Sessions by device type', {
    size: 11,
    color: C.muted,
  });
  const cx = X + 784 + 160;
  const cy = 728;
  const rO = 56;
  const rI = 40;
  const arcs = [
    [-90, 118.8, C.accent],
    [121.8, 244.2, C.indigo],
    [247.2, 276, C.amber],
  ];
  arcs.forEach(([a1, a2, color], i) => {
    H.path(dv, `Device Arc ${i}`, cx - rO, cy - rO, rO * 2, rO * 2, donutD(rO, rO, rO, rI, a1, a2), {
      fill: color,
    });
  });
  H.ctext(dv, 'Analytics Devices Total', cx - 70, cy - 14, 140, 20, '48,290', { size: 18, weight: 600 });
  H.ctext(dv, 'Analytics Devices Total Label', cx - 70, cy + 8, 140, 14, 'sessions', { size: 9, color: C.muted });

  const devices = [
    ['Desktop', '28,008', '58%', C.accent],
    ['Mobile', '16,419', '34%', C.indigo],
    ['Tablet', '3,863', '8%', C.amber],
  ];
  devices.forEach(([label, value, pct, color], i) => {
    const ry = 800 + i * 32;
    H.ellipse(dv, `Device Legend Dot ${label}`, X + 784, ry + 4, 8, 8, color);
    H.text(dv, `Device Legend Label ${label}`, X + 802, ry, 100, label, { size: 10.5, weight: 500 });
    H.rtext(dv, `Device Legend Value ${label}`, X + 1104, ry, 140, `${value} · ${pct}`, {
      size: 10,
      color: C.muted,
    });
  });
  H.text(dv, 'Analytics Devices Footer', X + 784, 916, 320, 'Mobile traffic up 6.2% this month', {
    size: 10,
    color: C.muted,
  });
}

/* ------------------------------------------------------------------ */
/*  07 · Settings                                                      */
/* ------------------------------------------------------------------ */

function buildSettings(H, screen) {
  const X = 280;

  const nav = H.card(screen, 'Settings Nav', X, 96, 248, 464);
  H.text(nav, 'Settings Nav Label', X + 24, 120, 200, 'STORE SETTINGS', {
    size: 9.5,
    weight: 600,
    color: '#55647D',
    ls: 1.5,
  });
  const items = [
    ['Store profile', 'tag'],
    ['Branding', 'edit'],
    ['Notifications', 'bell'],
    ['Payments', 'card'],
    ['Shipping', 'truck'],
    ['Team', 'users'],
  ];
  items.forEach(([label, icon], i) => {
    const ry = 144 + i * 44;
    const active = i === 0;
    if (active) {
      H.rect(nav, 'Settings Nav Active BG', X + 16, ry, 216, 40, 'rgba(52,211,153,0.10)', 10);
      H.rect(nav, 'Settings Nav Active Accent', X + 16, ry + 10, 3, 20, C.accent, 2);
    }
    H.icon(nav, `Settings Nav Icon ${label}`, X + 31, ry + 10, ICON[icon], active ? C.accent : C.muted, 1.6, 20);
    H.text(nav, `Settings Nav Text ${label}`, X + 60, ry + 13, 160, label, {
      size: 12.5,
      weight: active ? 600 : 500,
      color: active ? C.text : C.secondary,
    });
  });

  const pf = H.card(screen, 'Settings Profile Card', 544, 96, 864, 324);
  H.text(pf, 'Settings Profile Title', 568, 120, 300, 'Store profile', { size: 15, weight: 600 });
  H.text(pf, 'Settings Profile Subtitle', 568, 144, 400, 'Basic information about your storefront', {
    size: 11,
    color: C.muted,
  });

  const fields = [
    ['Store name', 'NovaCommerce', 568],
    ['Store URL', 'novacommerce.store', 988],
    ['Support email', 'support@novacommerce.store', 568],
    ['Phone', '+1 (415) 555-0132', 988],
    ['Country', 'United States', 568],
    ['Currency', 'USD - US Dollar', 988],
  ];
  fields.forEach(([label, value, fx], i) => {
    const row = Math.floor(i / 2);
    const ly = 168 + row * 64;
    H.text(pf, `Settings Field Label ${label}`, fx, ly, 200, label, { size: 10, weight: 500, color: C.muted });
    H.input(pf, `Settings Field ${label}`, fx, ly + 16, 396, value, { h: 36 });
  });
  H.rect(pf, 'Settings Profile Divider', 568, 360, 816, 1, C.borderSoft);
  H.text(pf, 'Settings Profile Hint', 568, 374, 400, 'Changes save automatically', { size: 10, color: C.muted });
  H.rect(pf, 'Settings Save Button', 1274, 368, 110, 32, C.accent, 8);
  H.ctext(pf, 'Settings Save Label', 1274, 368, 110, 32, 'Save changes', {
    size: 10.5,
    weight: 600,
    color: C.accentInk,
  });

  const br = H.card(screen, 'Settings Branding Card', 544, 444, 864, 268);
  H.text(br, 'Settings Branding Title', 568, 468, 300, 'Branding', { size: 15, weight: 600 });
  H.text(br, 'Settings Branding Subtitle', 568, 492, 400, 'Logo, color, and storefront identity', {
    size: 11,
    color: C.muted,
  });

  H.thumb(br, 'Settings Logo Preview', 568, 512, 56, 'NC', '#34D399', '#059669');
  H.rect(br, 'Settings Logo Button', 636, 520, 104, 30, C.inset, 8, { stroke: C.border });
  H.ctext(br, 'Settings Logo Button Label', 636, 520, 104, 30, 'Change logo', {
    size: 10,
    weight: 600,
    color: C.secondary,
  });
  H.text(br, 'Settings Logo Remove', 752, 528, 80, 'Remove', { size: 10, color: C.muted });

  H.text(br, 'Settings Brand Color Label', 568, 584, 160, 'Brand color', {
    size: 10,
    weight: 500,
    color: C.muted,
  });
  H.rect(br, 'Settings Brand Color Swatch', 568, 600, 24, 24, C.accent, 6);
  H.text(br, 'Settings Brand Color Hex', 600, 604, 100, '#34D399', {
    size: 11,
    color: C.secondary,
    family: MONO,
  });

  const swatches = [C.accent, C.indigo, C.sky, C.amber, C.rose];
  swatches.forEach((color, i) => {
    H.rect(br, `Settings Swatch ${i}`, 900 + i * 34, 600, 24, 24, color, 7, {
      stroke: i === 0 ? '#FFFFFF' : null,
      strokeWidth: i === 0 ? 1.5 : 1,
    });
  });

  H.text(br, 'Settings Tagline Label', 568, 640, 160, 'Tagline', { size: 10, weight: 500, color: C.muted });
  H.input(br, 'Settings Tagline', 568, 656, 816, 'Modern essentials for everyday movement', { h: 36 });

  const nt = H.card(screen, 'Settings Notifications Card', 544, 736, 864, 224);
  H.text(nt, 'Settings Notifications Title', 568, 760, 300, 'Notifications', { size: 15, weight: 600 });
  const notes = [
    ['Order updates', 'Get notified for every new order', true],
    ['Low stock alerts', 'When inventory drops below 10 units', true],
    ['Weekly summary', 'Performance digest every Monday', false],
  ];
  notes.forEach(([label, desc, on], i) => {
    const ry = 792 + i * 52;
    H.text(nt, `Settings Notification Label ${label}`, 568, ry, 300, label, { size: 11.5, weight: 500 });
    H.text(nt, `Settings Notification Desc ${label}`, 568, ry + 17, 400, desc, { size: 9.5, color: C.muted });
    H.toggle(nt, `Settings Notification Toggle ${label}`, 1346, ry + 4, on);
    if (i < notes.length - 1) H.rect(nt, `Settings Notification Divider ${i}`, 568, ry + 44, 816, 1, C.borderSoft);
  });
}

/* ------------------------------------------------------------------ */
/*  Document assembly                                                  */
/* ------------------------------------------------------------------ */

function screenFrame(name, x, y) {
  const f = frameNode(name, x, y, 1440, 1024, { fill: C.bg, artboard: true, clip: true });
  f.strokes = [hiddenStroke()];
  return f;
}

const screens = [];

const SCREEN_DEFS = [
  ['01 · Overview', 'Overview', 'Overview', "Tuesday, Dec 1 · Here's what's happening in your store", buildOverview, 0, 0],
  ['02 · Orders', 'Orders', 'Orders', 'Track, manage, and fulfill customer orders', buildOrders, 1, 0],
  ['03 · Order Detail', 'Orders', 'Order #NV-88214', 'Placed Nov 30, 2026 at 09:42 · Paid via Visa •••• 4242', buildOrderDetail, 2, 0],
  ['04 · Products', 'Products', 'Products', 'Manage your catalog, inventory, and pricing', buildProducts, 3, 0],
  ['05 · Customers', 'Customers', 'Customers', 'Understand and grow your customer base', buildCustomers, 0, 1],
  ['06 · Analytics', 'Analytics', 'Analytics', 'Performance across your store and channels', buildAnalytics, 1, 1],
  ['07 · Settings', 'Settings', 'Settings', 'Manage your store profile and preferences', buildSettings, 2, 1],
];

SCREEN_DEFS.forEach(([name, active, title, subtitle, build, col, row]) => {
  const x = col * 1560;
  const y = row * 1144;
  const f = screenFrame(name, x, y);
  const H = makeH(x, y);
  chrome(H, f, active, title, subtitle);
  build(H, f);
  screens.push(f);
});

/* ------------------------------------------------------------------ */
/*  Output                                                             */
/* ------------------------------------------------------------------ */

const page = {
  id: 'page-screens',
  name: 'Screens',
  backgroundColor: C.page,
  nodes: screens,
};

const doc = {
  version: '1.0.0',
  id: 'nova-commerce-admin',
  name: 'NovaCommerce — Admin Dashboard',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  activePageId: page.id,
  startingFrameId: screens[0].id,
  pages: [page],
  metadata: {
    author: 'NovaCommerce Design',
    description: 'E-commerce admin dashboard — 7 screens, dark emerald design system.',
    canvasforgeVersion: '1.0.0',
  },
};

fs.mkdirSync(path.join(__dirname, 'screens'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'NovaCommerce.vccanvas'), JSON.stringify(doc, null, 2));

screens.forEach((s, i) => {
  const slug = s.name.replace(/^0\d · /, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const one = {
    ...doc,
    id: `nova-commerce-${slug}`,
    activePageId: page.id,
    startingFrameId: s.id,
    pages: [{ ...page, nodes: [s] }],
  };
  fs.writeFileSync(path.join(__dirname, 'screens', `${String(i + 1).padStart(2, '0')}-${slug}.vccanvas`), JSON.stringify(one, null, 2));
});

const countNodes = (n) => 1 + (n.children || []).reduce((a, c) => a + countNodes(c), 0);
console.log(`Screens: ${screens.length}`);
console.log(`Nodes: ${screens.reduce((a, s) => a + countNodes(s), 0)}`);
console.log(`Wrote ${path.join(__dirname, 'NovaCommerce.vccanvas')}`);
