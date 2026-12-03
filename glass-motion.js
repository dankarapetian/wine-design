// The liquid bounds follow the bowl and fill line in each atlas photograph.
const glasses = [
  { id: 'weisswein', x: .50, radius: .12, surface: .38, depth: .14 },
  { id: 'rotwein', x: .50, radius: .21, surface: .385, depth: .13 },
  { id: 'rose', x: .50, radius: .14, surface: .38, depth: .14 },
  { id: 'schaumwein', x: .52, radius: .058, surface: .215, depth: .31 },
  { id: 'spirituosen', x: .50, radius: .18, surface: .49, depth: .24 },
  { id: 'brandy', x: .50, radius: .177, surface: .47, depth: .14 },
  { id: 'vermouth', x: .50, radius: .22, surface: .275, depth: .11 }
];
const size = 320;
const atlas = new Image();
atlas.src = 'assets/glass-collection.webp';

function makePainter(target, glass, index) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const cell = atlas.width / 4;
  tile.getContext('2d').drawImage(atlas, (index % 4) * cell, Math.floor(index / 4) * cell, cell, cell, 0, 0, size, size);
  const canvas = tile.cloneNode();
  canvas.setAttribute('aria-hidden', 'true');
  target.append(canvas);
  const ctx = canvas.getContext('2d');
  const cx = size * glass.x, radius = size * glass.radius, surface = size * glass.surface, depth = size * glass.depth;
  return time => {
    ctx.drawImage(tile, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, surface + depth * .38, radius, depth * .82, 0, 0, Math.PI * 2);
    ctx.clip();
    // Bend only the reflection and meniscus, keeping the stem and rim steady.
    for (let x = -radius; x < radius; x += 2) {
      const edge = 1 - (x / radius) ** 2;
      const offset = 2.8 * edge * Math.sin(time * 1.65 + x / radius * 2.7 + index);
      ctx.drawImage(tile, cx+x, surface-8, 2, depth+13, cx+x, surface-8+offset, 2, depth+13);
    }
    if (glass.id === 'schaumwein') {
      for (let i = 0; i < 13; i++) {
        const rise = (time * .24 + i * .38197) % 1;
        const x = cx + Math.sin(i * 3.1 + rise * 2) * radius * .62;
        ctx.beginPath();
        ctx.arc(x, surface + (1-rise) * depth, .7 + rise, 0, Math.PI*2);
        ctx.strokeStyle = 'rgba(255,235,172,' + (.68*Math.sin(rise*Math.PI)) + ')';
        ctx.stroke();
      }
    }
    ctx.restore();
  };
}

export async function animateGlasses() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  try { await atlas.decode(); } catch { return; }
  const painters = new Map();
  const visible = new Set();
  let frame = 0, previous = 0;
  function tick(now) {
    frame = 0;
    if (now - previous >= 40) {
      visible.forEach(el => painters.get(el)(now / 1000));
      previous = now;
    }
    sync();
  }
  function sync() {
    const running = !reduced.matches && !document.hidden && visible.size > 0;
    if (running && !frame) frame = requestAnimationFrame(tick);
    if (!running && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  });
  for (const [index, glass] of glasses.entries()) {
    const el = document.querySelector('[data-category="' + glass.id + '"] .category-glass');
    if (!el) continue;
    const paint = makePainter(el, glass, index);
    paint(0);
    painters.set(el, paint);
    observer.observe(el);
  }
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
}
