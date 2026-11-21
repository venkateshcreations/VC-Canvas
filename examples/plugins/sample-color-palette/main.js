// main.js - Harmonic Palette Generator
canvasforge.showUI({
  title: 'Harmonic Palette Generator',
  width: 320,
  height: 240,
});

canvasforge.onMessage((msg) => {
  if (msg.type === 'apply-palette') {
    const colors = msg.colors || ['#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe'];
    let startX = 100;
    const startY = 100;

    for (let i = 0; i < colors.length; i++) {
      canvasforge.createRectangle({
        name: `Swatch ${i + 1}`,
        x: startX + i * 90,
        y: startY,
        width: 80,
        height: 80,
        cornerRadius: 10,
        fills: [{ type: 'solid', color: colors[i], opacity: 1 }],
      });
    }

    canvasforge.commit();
    canvasforge.notify(`Created ${colors.length} color swatches on canvas!`, { type: 'success' });
    canvasforge.close();
  }
});
