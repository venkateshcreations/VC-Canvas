// main.js - QR Code Frame Generator
const size = 160;
const frame = canvasforge.createFrame({
  name: 'QR Code Container',
  x: 200,
  y: 200,
  width: size,
  height: size,
  cornerRadius: 12,
  layoutMode: 'none',
  fills: [{ type: 'solid', color: '#ffffff', opacity: 1 }],
});

// Top-left eye
canvasforge.createRectangle({
  name: 'Eye TL Outer',
  x: 216,
  y: 216,
  width: 36,
  height: 36,
  cornerRadius: 6,
  fills: [{ type: 'solid', color: '#18181b', opacity: 1 }],
});

canvasforge.createRectangle({
  name: 'Eye TL Inner',
  x: 224,
  y: 224,
  width: 20,
  height: 20,
  cornerRadius: 3,
  fills: [{ type: 'solid', color: '#ffffff', opacity: 1 }],
});

// Top-right eye
canvasforge.createRectangle({
  name: 'Eye TR Outer',
  x: 308,
  y: 216,
  width: 36,
  height: 36,
  cornerRadius: 6,
  fills: [{ type: 'solid', color: '#18181b', opacity: 1 }],
});

// Bottom-left eye
canvasforge.createRectangle({
  name: 'Eye BL Outer',
  x: 216,
  y: 308,
  width: 36,
  height: 36,
  cornerRadius: 6,
  fills: [{ type: 'solid', color: '#18181b', opacity: 1 }],
});

canvasforge.commit();
canvasforge.notify('Inserted QR Code Frame onto Canvas', { type: 'success' });
canvasforge.close();
