import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Generate SVG Icon
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#09090b"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="50%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
    <linearGradient id="glow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0ea5e9"/>
      <stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
  </defs>
  <!-- Background Rounded Rect -->
  <rect x="16" y="16" width="480" height="480" rx="96" fill="url(#bg)" stroke="#27272a" stroke-width="8"/>
  <!-- Forge Anvil / Prism Geometry -->
  <polygon points="128,140 384,140 320,240 192,240" fill="url(#accent)"/>
  <polygon points="192,240 320,240 256,380" fill="url(#glow)"/>
  <circle cx="256" cy="240" r="32" fill="#ffffff" opacity="0.9"/>
  <!-- Accent Sparks -->
  <circle cx="160" cy="110" r="10" fill="#38bdf8"/>
  <circle cx="352" cy="110" r="8" fill="#a855f7"/>
  <circle cx="256" cy="410" r="12" fill="#ec4899"/>
</svg>`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgIcon, 'utf8');
console.log('Created public/favicon.svg');

// Generate 256x256 RGBA PNG using pure Node.js and zlib
function createPNG(width, height) {
  // RGBA buffer: width * height * 4
  const rowSize = width * 4 + 1; // 1 filter byte per scanline
  const buffer = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    buffer[rowOffset] = 0; // Filter: None

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;

      // Dark sleek gradient background with indigo/violet glowing diamond
      const dx = (x - width / 2) / (width / 2);
      const dy = (y - height / 2) / (height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Diamond shape test: |dx| + |dy| <= 0.65
      const isDiamond = Math.abs(dx) + Math.abs(dy) <= 0.65;
      const isInnerDiamond = Math.abs(dx) + Math.abs(dy) <= 0.35;

      if (dist > 0.95) {
        // Transparent border corners
        buffer[pixelOffset] = 0;
        buffer[pixelOffset + 1] = 0;
        buffer[pixelOffset + 2] = 0;
        buffer[pixelOffset + 3] = 0;
      } else if (isInnerDiamond) {
        // Bright cyan/white core
        buffer[pixelOffset] = 255;
        buffer[pixelOffset + 1] = 255;
        buffer[pixelOffset + 2] = 255;
        buffer[pixelOffset + 3] = 255;
      } else if (isDiamond) {
        // Electric Indigo/Purple gradient
        const t = (dx + 1) / 2;
        buffer[pixelOffset] = Math.round(99 + t * (168 - 99));   // R: 6366f1 to a855f7
        buffer[pixelOffset + 1] = Math.round(102 + t * (85 - 102)); // G
        buffer[pixelOffset + 2] = Math.round(241 + t * (247 - 241)); // B
        buffer[pixelOffset + 3] = 255;
      } else {
        // Dark metallic slate background: #18181b
        buffer[pixelOffset] = 24;
        buffer[pixelOffset + 1] = 24;
        buffer[pixelOffset + 2] = 27;
        buffer[pixelOffset + 3] = 255;
      }
    }
  }

  // Compress IDAT
  const compressedData = zlib.deflateSync(buffer);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // CRC32 helper
  function crc32(buf) {
    let c = 0xffffffff;
    for (let n = 0; n < buf.length; n++) {
      c = crcTable[(c ^ buf[n]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c;
  }

  function makeChunk(type, data) {
    const len = data.length;
    const chunk = Buffer.alloc(12 + len);
    chunk.writeUInt32BE(len, 0);
    chunk.write(type, 4, 4, 'ascii');
    data.copy(chunk, 8);
    const crcVal = crc32(chunk.subarray(4, 8 + len));
    chunk.writeUInt32BE(crcVal, 8 + len);
    return chunk;
  }

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // 8 bits per channel
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0; // Deflate
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // No interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // IDAT chunk
  const idatChunk = makeChunk('IDAT', compressedData);

  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const pngBuffer = createPNG(256, 256);
fs.writeFileSync(path.join(publicDir, 'icon.png'), pngBuffer);
console.log(`Created public/icon.png (${pngBuffer.length} bytes)`);
