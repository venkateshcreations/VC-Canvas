export interface FramePreset {
  id: string;
  category: 'Desktop' | 'Tablet' | 'Mobile' | 'Social';
  name: string;
  width: number;
  height: number;
}

export const FRAME_PRESETS: FramePreset[] = [
  // Desktop Presets
  { id: 'desktop_1440', category: 'Desktop', name: 'Desktop 1440', width: 1440, height: 900 },
  { id: 'macbook_air', category: 'Desktop', name: 'MacBook Air 13"', width: 1280, height: 832 },
  { id: 'macbook_pro', category: 'Desktop', name: 'MacBook Pro 16"', width: 1728, height: 1117 },
  { id: 'fhd_screen', category: 'Desktop', name: 'Full HD (1080p)', width: 1920, height: 1080 },

  // Tablet Presets
  { id: 'ipad_pro_11', category: 'Tablet', name: 'iPad Pro 11"', width: 834, height: 1194 },
  { id: 'ipad_pro_12', category: 'Tablet', name: 'iPad Pro 12.9"', width: 1024, height: 1366 },
  { id: 'ipad_mini', category: 'Tablet', name: 'iPad Mini', width: 744, height: 1133 },

  // Mobile Presets
  { id: 'iphone_15_pro', category: 'Mobile', name: 'iPhone 15 Pro', width: 393, height: 852 },
  { id: 'iphone_15_max', category: 'Mobile', name: 'iPhone 15 Pro Max', width: 430, height: 932 },
  { id: 'iphone_se', category: 'Mobile', name: 'iPhone SE', width: 375, height: 667 },
  { id: 'pixel_8', category: 'Mobile', name: 'Google Pixel 8', width: 412, height: 915 },

  // Social Presets
  { id: 'insta_post', category: 'Social', name: 'Instagram Post (1:1)', width: 1080, height: 1080 },
  { id: 'insta_story', category: 'Social', name: 'Instagram Story (9:16)', width: 1080, height: 1920 },
  { id: 'twitter_header', category: 'Social', name: 'Twitter / X Header', width: 1500, height: 500 },
  { id: 'youtube_thumb', category: 'Social', name: 'YouTube Thumbnail', width: 1280, height: 720 },
];
