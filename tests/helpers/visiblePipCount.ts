export async function visiblePipCount(die: import('@playwright/test').Locator, rings=false) {
  return die.locator('canvas').evaluate((canvas,rings) => {
    const drawing = canvas as HTMLCanvasElement;
    const pixels = drawing.getContext('2d')!.getImageData(0, 0, drawing.width, drawing.height).data;
    const dark = new Uint8Array(drawing.width * drawing.height);
    const seen = new Uint8Array(dark.length);
    // Trained Basic pips are rings. Include diagonal antialiased arcs at mobile resolution.
    const threshold=rings?85:45;
    for (let index = 0; index < dark.length; index++) {
      const pixel = index * 4;
      if (pixels[pixel + 3] > 180 && pixels[pixel] < threshold && pixels[pixel + 1] < threshold && pixels[pixel + 2] < threshold)
        dark[index] = 1;
    }
    const sizes: number[] = [];
    for (let index = 0; index < dark.length; index++) {
      if (!dark[index] || seen[index]) continue;
      seen[index] = 1;
      const pending = [index];
      let size = 0;
      while (pending.length) {
        const current = pending.pop()!;
        size++;
        const x = current % drawing.width;
        const y = Math.floor(current / drawing.width);
        const neighbors=[current - 1, current + 1, current - drawing.width, current + drawing.width];
        if(rings)for(const step of [-drawing.width,drawing.width])neighbors.push(current+step-1,current+step+1);
        for (const neighbor of neighbors) {
          if (neighbor < 0 || neighbor >= dark.length || seen[neighbor] || !dark[neighbor]) continue;
          if (rings ? Math.abs((neighbor % drawing.width) - x)>1 : Math.abs((neighbor % drawing.width) - x) + Math.abs(Math.floor(neighbor / drawing.width) - y) !== 1) continue;
          seen[neighbor] = 1;
          pending.push(neighbor);
        }
      }
      sizes.push(size);
    }
    return sizes.filter(size => size >= 5 && size < 500).length;
  },rings);
}
