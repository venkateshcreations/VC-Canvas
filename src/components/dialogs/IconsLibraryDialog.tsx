import React, { useState, useMemo, useEffect, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LucideProps,
  X,
  Search,
  Sparkles,
  Plus,
  Upload,
  Globe,
  Trash2,
  Copy,
  Download,
  Check,
  Filter,
  Image as ImageIcon,
  Code,
  Layers,
  // General
  Home,
  Settings,
  User,
  Users,
  UserPlus,
  UserCheck,
  Bell,
  BellOff,
  Search as SearchIcon,
  Menu,
  Check as CheckIcon,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Info,
  Edit3,
  Copy as CopyIcon,
  Share2,
  ExternalLink,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Bookmark,
  Heart,
  Star,
  Flag,
  MoreHorizontal,
  MoreVertical,
  Plus as PlusIcon,
  Minus,
  Power,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Move,
  ZoomIn,
  ZoomOut,
  // Navigation
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Compass,
  Navigation,
  MapPin,
  Map,
  CornerDownLeft,
  CornerDownRight,
  // Communication
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  Send,
  AtSign,
  Inbox,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Radio,
  Share,
  // Commerce
  ShoppingCart,
  ShoppingBag,
  CreditCard,
  DollarSign,
  Wallet,
  Tag,
  Receipt,
  Percent,
  Package,
  Truck,
  Gift,
  Coins,
  Banknote,
  Store,
  // Media & Device
  Play,
  Pause,
  Camera,
  Image as ImageIconLucide,
  Music,
  Headphones,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Tv,
  Watch,
  HardDrive,
  Wifi,
  WifiOff,
  Battery,
  BatteryCharging,
  Cast,
  Film,
  Disc,
  // Design & Code
  Palette,
  Paintbrush,
  PenTool,
  Type,
  Layout,
  Grid,
  Sliders,
  SlidersHorizontal,
  Pipette,
  Terminal,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Database,
  Server,
  Cpu,
  Shield,
  ShieldCheck,
  Key,
  Crop,
  Scissors,
  Paperclip,
  Link,
  MousePointer,
  Sparkle,
  Wand2,
  Box,
  Kanban,
  Table,
  Zap,
  Flame,
  Rocket,
  Award,
  Trophy,
  Target,
  TrendingUp,
  BarChart2,
  PieChart,
  Activity,
  Cloud,
  CloudRain,
  Sun,
  Moon,
} from 'lucide-react';
import { useDocumentStore } from '../../core/document/DocumentStore';
import { ImageNode } from '../../core/document/types';
import { VectorShapeRenderer } from '../../core/canvas/VectorShapeRenderer';

export interface BuiltinIconEntry {
  name: string;
  category: string;
  component: React.ComponentType<LucideProps>;
}

export interface ImportedIconEntry {
  id: string;
  name: string;
  category: string;
  format: 'svg' | 'png' | 'webp' | 'jpg';
  dataUrl: string;
  svgContent?: string;
  createdAt: number;
  source: 'local' | 'url';
}

const BUILTIN_ICONS: BuiltinIconEntry[] = [
  // General & System
  { name: 'Home', category: 'General', component: Home },
  { name: 'Settings', category: 'General', component: Settings },
  { name: 'User', category: 'General', component: User },
  { name: 'Users', category: 'General', component: Users },
  { name: 'User Plus', category: 'General', component: UserPlus },
  { name: 'User Check', category: 'General', component: UserCheck },
  { name: 'Bell', category: 'General', component: Bell },
  { name: 'Bell Off', category: 'General', component: BellOff },
  { name: 'Search', category: 'General', component: SearchIcon },
  { name: 'Menu', category: 'General', component: Menu },
  { name: 'Check', category: 'General', component: CheckIcon },
  { name: 'Check Circle', category: 'General', component: CheckCircle2 },
  { name: 'Close Circle', category: 'General', component: XCircle },
  { name: 'Trash', category: 'General', component: Trash2 },
  { name: 'Edit', category: 'General', component: Edit3 },
  { name: 'Copy', category: 'General', component: CopyIcon },
  { name: 'Share', category: 'General', component: Share2 },
  { name: 'External Link', category: 'General', component: ExternalLink },
  { name: 'Refresh', category: 'General', component: RefreshCw },
  { name: 'Eye', category: 'General', component: Eye },
  { name: 'Eye Off', category: 'General', component: EyeOff },
  { name: 'Lock', category: 'General', component: Lock },
  { name: 'Unlock', category: 'General', component: Unlock },
  { name: 'Bookmark', category: 'General', component: Bookmark },
  { name: 'Heart', category: 'General', component: Heart },
  { name: 'Star', category: 'General', component: Star },
  { name: 'Flag', category: 'General', component: Flag },
  { name: 'Info', category: 'General', component: Info },
  { name: 'Alert Circle', category: 'General', component: AlertCircle },
  { name: 'Alert Triangle', category: 'General', component: AlertTriangle },
  { name: 'Help', category: 'General', component: HelpCircle },
  { name: 'More Horizontal', category: 'General', component: MoreHorizontal },
  { name: 'More Vertical', category: 'General', component: MoreVertical },
  { name: 'Plus', category: 'General', component: PlusIcon },
  { name: 'Minus', category: 'General', component: Minus },
  { name: 'Power', category: 'General', component: Power },
  { name: 'Log In', category: 'General', component: LogIn },
  { name: 'Log Out', category: 'General', component: LogOut },
  { name: 'Maximize', category: 'General', component: Maximize2 },
  { name: 'Minimize', category: 'General', component: Minimize2 },
  { name: 'Move', category: 'General', component: Move },
  { name: 'Zoom In', category: 'General', component: ZoomIn },
  { name: 'Zoom Out', category: 'General', component: ZoomOut },

  // Navigation
  { name: 'Arrow Left', category: 'Navigation', component: ArrowLeft },
  { name: 'Arrow Right', category: 'Navigation', component: ArrowRight },
  { name: 'Arrow Up', category: 'Navigation', component: ArrowUp },
  { name: 'Arrow Down', category: 'Navigation', component: ArrowDown },
  { name: 'Chevron Left', category: 'Navigation', component: ChevronLeft },
  { name: 'Chevron Right', category: 'Navigation', component: ChevronRight },
  { name: 'Chevron Up', category: 'Navigation', component: ChevronUp },
  { name: 'Chevron Down', category: 'Navigation', component: ChevronDown },
  { name: 'Chevrons Left', category: 'Navigation', component: ChevronsLeft },
  { name: 'Chevrons Right', category: 'Navigation', component: ChevronsRight },
  { name: 'Corner Down Left', category: 'Navigation', component: CornerDownLeft },
  { name: 'Corner Down Right', category: 'Navigation', component: CornerDownRight },
  { name: 'Compass', category: 'Navigation', component: Compass },
  { name: 'Navigation', category: 'Navigation', component: Navigation },
  { name: 'Map Pin', category: 'Navigation', component: MapPin },
  { name: 'Map', category: 'Navigation', component: Map },

  // Communication
  { name: 'Mail', category: 'Communication', component: Mail },
  { name: 'Message Circle', category: 'Communication', component: MessageCircle },
  { name: 'Message Square', category: 'Communication', component: MessageSquare },
  { name: 'Phone', category: 'Communication', component: Phone },
  { name: 'Phone Call', category: 'Communication', component: PhoneCall },
  { name: 'Send', category: 'Communication', component: Send },
  { name: 'At Sign', category: 'Communication', component: AtSign },
  { name: 'Inbox', category: 'Communication', component: Inbox },
  { name: 'Video', category: 'Communication', component: Video },
  { name: 'Video Off', category: 'Communication', component: VideoOff },
  { name: 'Mic', category: 'Communication', component: Mic },
  { name: 'Mic Off', category: 'Communication', component: MicOff },
  { name: 'Volume', category: 'Communication', component: Volume2 },
  { name: 'Volume Mute', category: 'Communication', component: VolumeX },
  { name: 'Radio', category: 'Communication', component: Radio },

  // Commerce
  { name: 'Shopping Cart', category: 'Commerce', component: ShoppingCart },
  { name: 'Shopping Bag', category: 'Commerce', component: ShoppingBag },
  { name: 'Credit Card', category: 'Commerce', component: CreditCard },
  { name: 'Dollar Sign', category: 'Commerce', component: DollarSign },
  { name: 'Wallet', category: 'Commerce', component: Wallet },
  { name: 'Tag', category: 'Commerce', component: Tag },
  { name: 'Receipt', category: 'Commerce', component: Receipt },
  { name: 'Percent', category: 'Commerce', component: Percent },
  { name: 'Package', category: 'Commerce', component: Package },
  { name: 'Truck', category: 'Commerce', component: Truck },
  { name: 'Gift', category: 'Commerce', component: Gift },
  { name: 'Coins', category: 'Commerce', component: Coins },
  { name: 'Banknote', category: 'Commerce', component: Banknote },
  { name: 'Store', category: 'Commerce', component: Store },

  // Media & Device
  { name: 'Play', category: 'Devices & Media', component: Play },
  { name: 'Pause', category: 'Devices & Media', component: Pause },
  { name: 'Camera', category: 'Devices & Media', component: Camera },
  { name: 'Image', category: 'Devices & Media', component: ImageIconLucide },
  { name: 'Music', category: 'Devices & Media', component: Music },
  { name: 'Headphones', category: 'Devices & Media', component: Headphones },
  { name: 'Smartphone', category: 'Devices & Media', component: Smartphone },
  { name: 'Tablet', category: 'Devices & Media', component: Tablet },
  { name: 'Laptop', category: 'Devices & Media', component: Laptop },
  { name: 'Monitor', category: 'Devices & Media', component: Monitor },
  { name: 'TV', category: 'Devices & Media', component: Tv },
  { name: 'Watch', category: 'Devices & Media', component: Watch },
  { name: 'Hard Drive', category: 'Devices & Media', component: HardDrive },
  { name: 'Wifi', category: 'Devices & Media', component: Wifi },
  { name: 'Wifi Off', category: 'Devices & Media', component: WifiOff },
  { name: 'Battery', category: 'Devices & Media', component: Battery },
  { name: 'Battery Charging', category: 'Devices & Media', component: BatteryCharging },
  { name: 'Cast', category: 'Devices & Media', component: Cast },
  { name: 'Film', category: 'Devices & Media', component: Film },
  { name: 'Disc', category: 'Devices & Media', component: Disc },

  // Design & Code
  { name: 'Palette', category: 'Design & Code', component: Palette },
  { name: 'Paintbrush', category: 'Design & Code', component: Paintbrush },
  { name: 'Pen Tool', category: 'Design & Code', component: PenTool },
  { name: 'Type', category: 'Design & Code', component: Type },
  { name: 'Layout', category: 'Design & Code', component: Layout },
  { name: 'Grid', category: 'Design & Code', component: Grid },
  { name: 'Layers', category: 'Design & Code', component: Layers },
  { name: 'Sliders', category: 'Design & Code', component: Sliders },
  { name: 'Sliders Horizontal', category: 'Design & Code', component: SlidersHorizontal },
  { name: 'Pipette', category: 'Design & Code', component: Pipette },
  { name: 'Code', category: 'Design & Code', component: Code },
  { name: 'Terminal', category: 'Design & Code', component: Terminal },
  { name: 'Git Branch', category: 'Design & Code', component: GitBranch },
  { name: 'Git Commit', category: 'Design & Code', component: GitCommit },
  { name: 'Git Pull Request', category: 'Design & Code', component: GitPullRequest },
  { name: 'Database', category: 'Design & Code', component: Database },
  { name: 'Server', category: 'Design & Code', component: Server },
  { name: 'CPU', category: 'Design & Code', component: Cpu },
  { name: 'Shield', category: 'Design & Code', component: Shield },
  { name: 'Shield Check', category: 'Design & Code', component: ShieldCheck },
  { name: 'Key', category: 'Design & Code', component: Key },
  { name: 'Crop', category: 'Design & Code', component: Crop },
  { name: 'Scissors', category: 'Design & Code', component: Scissors },
  { name: 'Paperclip', category: 'Design & Code', component: Paperclip },
  { name: 'Link', category: 'Design & Code', component: Link },
  { name: 'Mouse Pointer', category: 'Design & Code', component: MousePointer },
  { name: 'Sparkles', category: 'Design & Code', component: Sparkles },
  { name: 'Wand', category: 'Design & Code', component: Wand2 },
  { name: 'Box', category: 'Design & Code', component: Box },
  { name: 'Kanban', category: 'Design & Code', component: Kanban },
  { name: 'Table', category: 'Design & Code', component: Table },
  { name: 'Zap', category: 'Design & Code', component: Zap },
  { name: 'Flame', category: 'Design & Code', component: Flame },
  { name: 'Rocket', category: 'Design & Code', component: Rocket },
  { name: 'Award', category: 'Design & Code', component: Award },
  { name: 'Trophy', category: 'Design & Code', component: Trophy },
  { name: 'Target', category: 'Design & Code', component: Target },
  { name: 'Trending Up', category: 'Design & Code', component: TrendingUp },
  { name: 'Bar Chart', category: 'Design & Code', component: BarChart2 },
  { name: 'Pie Chart', category: 'Design & Code', component: PieChart },
  { name: 'Activity', category: 'Design & Code', component: Activity },
  { name: 'Cloud', category: 'Design & Code', component: Cloud },
  { name: 'Cloud Rain', category: 'Design & Code', component: CloudRain },
  { name: 'Sun', category: 'Design & Code', component: Sun },
  { name: 'Moon', category: 'Design & Code', component: Moon },
];

const CATEGORIES = [
  'All',
  'General',
  'Navigation',
  'Communication',
  'Commerce',
  'Devices & Media',
  'Design & Code',
  'Custom',
];

const PRESET_COLORS = [
  '#FFFFFF',
  '#09090B',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
];

const STORAGE_KEY = 'canvasforge_imported_icons';

interface IconsLibraryDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IconsLibraryDialog: React.FC<IconsLibraryDialogProps> = ({ isOpen, onClose }) => {
  const { addNode, selectedIds, document: doc, setSelectedIds, viewport } = useDocumentStore();
  const [activeTab, setActiveTab] = useState<'all' | 'builtin' | 'imported'>('all');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [formatFilter, setFormatFilter] = useState<'all' | 'svg' | 'raster'>('all');
  const [iconColor, setIconColor] = useState('#FFFFFF');
  const [iconSize, setIconSize] = useState<number>(24);
  const [strokeWidth, setStrokeWidth] = useState<number>(2);

  // Imported Icons from LocalStorage
  const [importedIcons, setImportedIcons] = useState<ImportedIconEntry[]>([]);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlNameInput, setUrlNameInput] = useState('');
  const [urlCategoryInput, setUrlCategoryInput] = useState('Custom');
  const [urlError, setUrlError] = useState('');
  const [copiedIconName, setCopiedIconName] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load imported icons on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setImportedIcons(parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to load imported icons from storage', e);
    }
  }, []);

  // Save imported icons to localStorage
  const saveImportedIcons = (updated: ImportedIconEntry[]) => {
    setImportedIcons(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save imported icons to storage', e);
    }
  };

  // Convert Lucide React icon component to SVG string and data URL
  const getBuiltinIconDataUrl = (
    icon: BuiltinIconEntry,
    color = iconColor,
    size = iconSize,
    stroke = strokeWidth
  ): { svgString: string; dataUrl: string } => {
    const el = React.createElement(icon.component, {
      color,
      size,
      strokeWidth: stroke,
    });
    let svgString = renderToStaticMarkup(el);
    if (!svgString.includes('xmlns=')) {
      svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const dataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`;
    return { svgString, dataUrl };
  };

  // Insert Builtin Icon onto Canvas
  const handleInsertBuiltin = (icon: BuiltinIconEntry) => {
    const { dataUrl } = getBuiltinIconDataUrl(icon, iconColor, iconSize, strokeWidth);

    // Preload image into cache so it renders immediately
    VectorShapeRenderer.preloadImage(dataUrl);

    const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
    const selectedNode =
      selectedIds.length === 1
        ? activePage.nodes.find((n) => n.id === selectedIds[0])
        : null;

    let targetParentId: string | undefined = undefined;
    let posX = Math.round(-viewport.panX / viewport.zoom + 300);
    let posY = Math.round(-viewport.panY / viewport.zoom + 200);

    if (selectedNode && selectedNode.type === 'frame') {
      targetParentId = selectedNode.id;
      posX = Math.round(selectedNode.x + (selectedNode.width - iconSize) / 2);
      posY = Math.round(selectedNode.y + (selectedNode.height - iconSize) / 2);
    }

    const newId = `icon_${icon.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}`;

    const newIconNode: ImageNode = {
      id: newId,
      name: `Icon / ${icon.name}`,
      type: 'image',
      x: posX,
      y: posY,
      width: iconSize,
      height: iconSize,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      src: dataUrl,
      fills: [],
      strokes: [],
      effects: [],
      parentId: targetParentId,
    };

    addNode(newIconNode, targetParentId);
    setSelectedIds([newId]);
    onClose();
  };

  // Insert Imported Icon onto Canvas
  const handleInsertImported = (icon: ImportedIconEntry) => {
    let finalDataUrl = icon.dataUrl;

    // If it's an SVG and user chose a different color, recolor it
    if (icon.format === 'svg' && icon.svgContent) {
      let recolored = icon.svgContent;
      // Replace stroke or fill if applicable
      if (recolored.includes('stroke="') || recolored.includes('stroke:')) {
        recolored = recolored.replace(/stroke="[^"]*"/g, `stroke="${iconColor}"`);
      }
      if (recolored.includes('fill="') && !recolored.includes('fill="none"')) {
        recolored = recolored.replace(/fill="(?!none)[^"]*"/g, `fill="${iconColor}"`);
      }
      finalDataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(recolored)))}`;
    }

    // Preload image
    VectorShapeRenderer.preloadImage(finalDataUrl);

    const activePage = doc.pages.find((p) => p.id === doc.activePageId) || doc.pages[0];
    const selectedNode =
      selectedIds.length === 1
        ? activePage.nodes.find((n) => n.id === selectedIds[0])
        : null;

    let targetParentId: string | undefined = undefined;
    let posX = Math.round(-viewport.panX / viewport.zoom + 300);
    let posY = Math.round(-viewport.panY / viewport.zoom + 200);

    if (selectedNode && selectedNode.type === 'frame') {
      targetParentId = selectedNode.id;
      posX = Math.round(selectedNode.x + (selectedNode.width - iconSize) / 2);
      posY = Math.round(selectedNode.y + (selectedNode.height - iconSize) / 2);
    }

    const newId = `custom_icon_${icon.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}`;

    const newIconNode: ImageNode = {
      id: newId,
      name: `Icon / ${icon.name}`,
      type: 'image',
      x: posX,
      y: posY,
      width: iconSize,
      height: iconSize,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      src: finalDataUrl,
      fills: [],
      strokes: [],
      effects: [],
      parentId: targetParentId,
    };

    addNode(newIconNode, targetParentId);
    setSelectedIds([newId]);
    onClose();
  };

  // Copy SVG Code
  const handleCopySvg = (icon: BuiltinIconEntry | ImportedIconEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    let svg = '';
    if ('component' in icon) {
      const { svgString } = getBuiltinIconDataUrl(icon, iconColor, iconSize, strokeWidth);
      svg = svgString;
    } else if (icon.svgContent) {
      svg = icon.svgContent;
    } else {
      svg = `<img src="${icon.dataUrl}" alt="${icon.name}" width="${iconSize}" height="${iconSize}" />`;
    }

    navigator.clipboard.writeText(svg).then(() => {
      setCopiedIconName(icon.name);
      setTimeout(() => setCopiedIconName(null), 1800);
    });
  };

  // Download Icon Asset
  const handleDownload = (icon: BuiltinIconEntry | ImportedIconEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    let url = '';
    let filename = `${icon.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;

    if ('component' in icon) {
      const { svgString } = getBuiltinIconDataUrl(icon, iconColor, iconSize, strokeWidth);
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      url = URL.createObjectURL(blob);
    } else if (icon.format === 'svg') {
      const blob = new Blob([icon.svgContent || ''], { type: 'image/svg+xml' });
      url = URL.createObjectURL(blob);
      filename = `${icon.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    } else {
      url = icon.dataUrl;
      filename = `${icon.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${icon.format}`;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Delete Imported Icon
  const handleDeleteImported = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = importedIcons.filter((i) => i.id !== id);
    saveImportedIcons(updated);
  };

  // Handle Local File Upload
  const handleFileUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const cleanName = baseName
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const reader = new FileReader();

      if (ext === 'svg') {
        reader.onload = (e) => {
          let svgText = (e.target?.result as string) || '';
          if (!svgText.includes('xmlns=')) {
            svgText = svgText.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
          }
          const dataUrl = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgText)))}`;

          const newIcon: ImportedIconEntry = {
            id: `import_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            name: cleanName,
            category: 'Custom',
            format: 'svg',
            dataUrl,
            svgContent: svgText,
            createdAt: Date.now(),
            source: 'local',
          };

          saveImportedIcons([newIcon, ...importedIcons]);
          setActiveTab('imported');
        };
        reader.readAsText(file);
      } else if (['png', 'jpg', 'jpeg', 'webp', 'ico'].includes(ext)) {
        reader.onload = (e) => {
          const dataUrl = (e.target?.result as string) || '';
          const newIcon: ImportedIconEntry = {
            id: `import_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            name: cleanName,
            category: 'Custom',
            format: ext === 'png' ? 'png' : ext === 'webp' ? 'webp' : 'jpg',
            dataUrl,
            createdAt: Date.now(),
            source: 'local',
          };

          saveImportedIcons([newIcon, ...importedIcons]);
          setActiveTab('imported');
        };
        reader.readAsDataURL(file);
      }
    });
  };

  // Handle Online URL Import
  const handleAddUrlIcon = () => {
    setUrlError('');
    if (!urlInput.trim()) {
      setUrlError('Please enter a valid image URL');
      return;
    }

    try {
      new URL(urlInput.trim());
    } catch {
      setUrlError('Invalid URL format');
      return;
    }

    const testImg = new Image();
    testImg.crossOrigin = 'anonymous';

    testImg.onload = () => {
      const isSvg = urlInput.toLowerCase().includes('.svg');
      const baseName =
        urlNameInput.trim() ||
        urlInput.split('/').pop()?.split('?')[0].replace(/\.[^/.]+$/, '') ||
        'Web Icon';
      const cleanName = baseName
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      // If SVG or CORS allows, convert to data URL
      let dataUrl = urlInput.trim();
      try {
        const canvas = document.createElement('canvas');
        canvas.width = testImg.naturalWidth || 64;
        canvas.height = testImg.naturalHeight || 64;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(testImg, 0, 0);
          dataUrl = canvas.toDataURL(isSvg ? 'image/svg+xml' : 'image/png');
        }
      } catch (e) {
        // Fallback to direct URL if canvas tainted
        dataUrl = urlInput.trim();
      }

      const newIcon: ImportedIconEntry = {
        id: `import_url_${Date.now()}`,
        name: cleanName,
        category: urlCategoryInput,
        format: isSvg ? 'svg' : 'png',
        dataUrl,
        createdAt: Date.now(),
        source: 'url',
      };

      saveImportedIcons([newIcon, ...importedIcons]);
      setIsUrlModalOpen(false);
      setUrlInput('');
      setUrlNameInput('');
      setActiveTab('imported');
    };

    testImg.onerror = () => {
      setUrlError('Failed to load image from URL. Check CORS or URL accessibility.');
    };

    testImg.src = urlInput.trim();
  };

  // Filtered Icons List
  const filteredBuiltin = useMemo(() => {
    if (activeTab === 'imported') return [];
    if (formatFilter === 'raster') return [];
    return BUILTIN_ICONS.filter((icon) => {
      const matchCat = activeCategory === 'All' || icon.category === activeCategory;
      const matchSearch =
        !search.trim() ||
        icon.name.toLowerCase().includes(search.toLowerCase()) ||
        icon.category.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeTab, formatFilter, search, activeCategory]);

  const filteredImported = useMemo(() => {
    if (activeTab === 'builtin') return [];
    return importedIcons.filter((icon) => {
      const matchCat =
        activeCategory === 'All' ||
        icon.category === activeCategory ||
        (activeCategory === 'Custom' && (icon.category === 'Custom' || !icon.category));
      const matchSearch =
        !search.trim() ||
        icon.name.toLowerCase().includes(search.toLowerCase()) ||
        icon.category.toLowerCase().includes(search.toLowerCase());
      const matchFormat =
        formatFilter === 'all' ||
        (formatFilter === 'svg' && icon.format === 'svg') ||
        (formatFilter === 'raster' && icon.format !== 'svg');
      return matchCat && matchSearch && matchFormat;
    });
  }, [activeTab, formatFilter, search, activeCategory, importedIcons]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm select-none animate-in fade-in duration-150"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        handleFileUpload(e.dataTransfer.files);
      }}
    >
      <div className="relative w-[780px] max-h-[88vh] bg-[#141417] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* Drag & Drop Overlay */}
        {isDraggingOver && (
          <div className="absolute inset-0 z-50 bg-blue-600/90 backdrop-blur-sm flex flex-col items-center justify-center border-2 border-dashed border-white text-white p-6 animate-in fade-in duration-100">
            <Upload className="w-12 h-12 mb-3 animate-bounce" />
            <span className="text-base font-semibold">Drop icon files to import</span>
            <span className="text-xs text-blue-100 mt-1">Supports .svg, .png, .jpg, .webp</span>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,.png,.jpg,.jpeg,.webp,.ico"
          multiple
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files)}
        />

        {/* Header */}
        <div className="h-14 px-5 border-b border-white/10 flex items-center justify-between shrink-0 bg-zinc-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Icons & Graphics Library</h2>
                <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono font-medium">
                  {BUILTIN_ICONS.length + importedIcons.length} available
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                Vector & raster icons with full canvas sync, import library & SVG export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Import Local Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 transition-colors"
              title="Import local .svg or image files"
            >
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span>Import File</span>
            </button>

            {/* Import URL Button */}
            <button
              onClick={() => setIsUrlModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-200 transition-colors"
              title="Import icon from web URL"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import URL</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Source Tabs */}
        <div className="px-5 pt-2.5 border-b border-white/5 flex items-center gap-2 shrink-0 bg-zinc-950/40">
          <button
            onClick={() => setActiveTab('all')}
            className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'all'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            All Icons ({BUILTIN_ICONS.length + importedIcons.length})
          </button>
          <button
            onClick={() => setActiveTab('builtin')}
            className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'builtin'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Built-in Lucide ({BUILTIN_ICONS.length})
          </button>
          <button
            onClick={() => setActiveTab('imported')}
            className={`pb-2 px-3 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'imported'
                ? 'border-blue-500 text-white font-semibold'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span>My Imported Icons</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                importedIcons.length > 0
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-zinc-800 text-zinc-500'
              }`}
            >
              {importedIcons.length}
            </span>
          </button>
        </div>

        {/* Search, Customizer & Format Filter Bar */}
        <div className="p-4 border-b border-white/5 flex flex-wrap items-center gap-3 shrink-0 bg-zinc-900/20">
          {/* Search Box */}
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search icons (name, category, format)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-blue-500 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-2 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Format Filter */}
          <div className="flex items-center gap-1 bg-zinc-900 border border-white/10 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setFormatFilter('all')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                formatFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              All Formats
            </button>
            <button
              onClick={() => setFormatFilter('svg')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                formatFilter === 'svg'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              SVG Vector
            </button>
            <button
              onClick={() => setFormatFilter('raster')}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                formatFilter === 'raster'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              PNG / Raster
            </button>
          </div>

          {/* Styling Toolbar: Color, Stroke & Size */}
          <div className="flex items-center gap-2 bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1 text-xs">
            {/* Color Swatch & Preset Dots */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-400">Color:</span>
              <div className="flex items-center gap-1">
                {PRESET_COLORS.slice(0, 5).map((c) => (
                  <button
                    key={c}
                    onClick={() => setIconColor(c)}
                    className={`w-3.5 h-3.5 rounded-full border transition-transform ${
                      iconColor === c
                        ? 'border-white scale-125'
                        : 'border-white/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
                <input
                  type="color"
                  value={iconColor}
                  onChange={(e) => setIconColor(e.target.value)}
                  className="w-4 h-4 rounded cursor-pointer border border-white/20 bg-transparent p-0 ml-0.5"
                  title="Custom Color"
                />
              </div>
            </div>

            <span className="text-zinc-700">|</span>

            {/* Stroke Width Selector */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-zinc-400">Stroke:</span>
              <select
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="bg-transparent text-[11px] text-white font-mono outline-none cursor-pointer"
              >
                <option value="1" className="bg-zinc-800">1px</option>
                <option value="1.5" className="bg-zinc-800">1.5px</option>
                <option value="2" className="bg-zinc-800">2px</option>
                <option value="2.5" className="bg-zinc-800">2.5px</option>
                <option value="3" className="bg-zinc-800">3px</option>
              </select>
            </div>

            <span className="text-zinc-700">|</span>

            {/* Size Selector */}
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-zinc-400">Size:</span>
              <select
                value={iconSize}
                onChange={(e) => setIconSize(Number(e.target.value))}
                className="bg-transparent text-[11px] text-white font-mono outline-none cursor-pointer"
              >
                <option value="16" className="bg-zinc-800">16px</option>
                <option value="20" className="bg-zinc-800">20px</option>
                <option value="24" className="bg-zinc-800">24px</option>
                <option value="32" className="bg-zinc-800">32px</option>
                <option value="48" className="bg-zinc-800">48px</option>
                <option value="64" className="bg-zinc-800">64px</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="px-5 py-2 border-b border-white/5 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-zinc-950/20 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Icons Grid Content */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-6 gap-3.5 min-h-[300px]">
          {/* Imported Icons First (if any) */}
          {filteredImported.map((icon) => (
            <div
              key={icon.id}
              onClick={() => handleInsertImported(icon)}
              className="group relative flex flex-col items-center justify-center p-3 rounded-xl bg-zinc-900/60 border border-emerald-500/20 hover:border-emerald-500/60 hover:bg-emerald-600/10 hover:shadow-lg transition-all cursor-pointer"
              title={`Click to place ${icon.name} on canvas`}
            >
              {/* Badge: Custom / Format */}
              <span className="absolute top-1.5 left-1.5 text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-400 uppercase">
                {icon.format}
              </span>

              {/* Action Buttons on Hover */}
              <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => handleCopySvg(icon, e)}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                  title="Copy SVG code"
                >
                  {copiedIconName === icon.name ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
                <button
                  onClick={(e) => handleDownload(icon, e)}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                  title="Download asset"
                >
                  <Download className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => handleDeleteImported(icon.id, e)}
                  className="p-1 rounded bg-zinc-800 hover:bg-red-600 text-zinc-300 hover:text-white"
                  title="Delete from library"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Icon Visual */}
              <div className="w-9 h-9 flex items-center justify-center group-hover:scale-110 transition-transform mt-2">
                {icon.format === 'svg' && icon.svgContent ? (
                  <div
                    className="w-7 h-7 flex items-center justify-center"
                    dangerouslySetInnerHTML={{
                      __html: icon.svgContent.replace(
                        /<svg([^>]*)>/,
                        `<svg$1 width="28" height="28" style="color: ${iconColor}; stroke: ${iconColor};">`
                      ),
                    }}
                  />
                ) : (
                  <img
                    src={icon.dataUrl}
                    alt={icon.name}
                    className="w-7 h-7 object-contain pointer-events-none"
                  />
                )}
              </div>

              <span className="text-[11px] text-zinc-300 group-hover:text-white mt-2 truncate w-full text-center font-medium">
                {icon.name}
              </span>
            </div>
          ))}

          {/* Built-in Lucide Icons */}
          {filteredBuiltin.map((icon) => {
            const IconComp = icon.component;
            return (
              <div
                key={icon.name}
                onClick={() => handleInsertBuiltin(icon)}
                className="group relative flex flex-col items-center justify-center p-3 rounded-xl bg-zinc-900/60 border border-white/5 hover:border-blue-500/50 hover:bg-blue-600/10 hover:shadow-lg transition-all cursor-pointer"
                title={`Click to place ${icon.name} on canvas`}
              >
                {/* Action Buttons on Hover */}
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleCopySvg(icon, e)}
                    className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                    title="Copy SVG markup"
                  >
                    {copiedIconName === icon.name ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    onClick={(e) => handleDownload(icon, e)}
                    className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                    title="Download SVG file"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                </div>

                {/* Icon Visual */}
                <div
                  className="w-9 h-9 flex items-center justify-center group-hover:scale-110 transition-transform mt-2"
                  style={{ color: iconColor }}
                >
                  <IconComp
                    size={26}
                    strokeWidth={strokeWidth}
                    color={iconColor}
                    className="transition-colors"
                  />
                </div>

                <span className="text-[11px] text-zinc-400 group-hover:text-zinc-200 mt-2 truncate w-full text-center">
                  {icon.name}
                </span>
              </div>
            );
          })}

          {/* Empty State */}
          {filteredBuiltin.length === 0 && filteredImported.length === 0 && (
            <div className="col-span-6 flex flex-col items-center justify-center py-16 text-zinc-500">
              <Search className="w-8 h-8 mb-2 stroke-[1.5] text-zinc-600" />
              <p className="text-sm font-medium text-zinc-400">No icons match your search</p>
              <p className="text-xs text-zinc-600 mt-1">Try another keyword or import your own icon asset</p>
              <div className="flex items-center gap-2 mt-4">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs text-white font-medium transition-colors flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import from Computer
                </button>
                <button
                  onClick={() => setIsUrlModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 font-medium transition-colors flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Import from URL
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-11 px-5 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400 shrink-0 bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <span>
              Showing {filteredBuiltin.length + filteredImported.length} icons
            </span>
            {copiedIconName && (
              <span className="text-emerald-400 font-medium flex items-center gap-1 text-[11px] animate-in fade-in">
                <Check className="w-3 h-3" />
                Copied "{copiedIconName}" SVG to clipboard!
              </span>
            )}
          </div>
          <span className="text-[11px] text-zinc-500">
            Click any icon to place on canvas or inside selected frame · Drag & drop files to import
          </span>
        </div>

        {/* Online URL Import Modal */}
        {isUrlModalOpen && (
          <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-100">
            <div className="w-[440px] bg-[#1a1a1e] border border-white/15 rounded-xl shadow-2xl p-5 flex flex-col text-zinc-100">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">Import Icon from Web URL</h3>
                </div>
                <button
                  onClick={() => setIsUrlModalOpen(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-4 space-y-3">
                <div>
                  <label className="text-[11px] font-medium text-zinc-400 block mb-1">
                    Icon Image / SVG URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/icons/logo.svg"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium text-zinc-400 block mb-1">
                    Icon Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Stripe Logo"
                    value={urlNameInput}
                    onChange={(e) => setUrlNameInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium text-zinc-400 block mb-1">
                    Category
                  </label>
                  <select
                    value={urlCategoryInput}
                    onChange={(e) => setUrlCategoryInput(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
                  >
                    <option value="Custom">Custom</option>
                    <option value="General">General</option>
                    <option value="Commerce">Commerce</option>
                    <option value="Devices & Media">Devices & Media</option>
                    <option value="Design & Code">Design & Code</option>
                  </select>
                </div>

                {urlError && (
                  <p className="text-xs text-rose-400 flex items-center gap-1.5 pt-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {urlError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  onClick={() => setIsUrlModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddUrlIcon}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-medium transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Library
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
