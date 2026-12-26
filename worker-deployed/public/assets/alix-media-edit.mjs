export const filters = Object.freeze({
  Normal: 'none',
  Warm: 'sepia(.23) saturate(1.2)',
  Sunlit: 'brightness(1.13) saturate(1.19)',
  'Retro Film': 'sepia(.36) contrast(1.17) saturate(.85)',
  'Black & White': 'grayscale(1)',
  Cinematic: 'contrast(1.26) saturate(.77)',
  Vintage: 'sepia(.5) contrast(.91)',
  Cool: 'hue-rotate(12deg) saturate(.84)',
  'Soft Glow': 'brightness(1.08) contrast(.88) saturate(1.08)',
  Portrait: 'brightness(1.04) contrast(1.06) saturate(1.11)',
});
export const filterCss = (name) => Object.hasOwn(filters, name) ? filters[name] : 'none';
export const fonts = Object.freeze({
  Classic: 'system-ui, sans-serif',
  Modern: 'Arial, sans-serif',
  Bold: 'system-ui, sans-serif',
  Typewriter: 'monospace',
  Neon: 'system-ui, sans-serif',
  Handwritten: 'cursive',
});
export function frameImage(srcWidth, srcHeight, width, height, fit, x = .5, y = .5) {
  const scale = (fit === 'contain' ? Math.min : Math.max)(width / srcWidth, height / srcHeight);
  return { width: srcWidth * scale, height: srcHeight * scale,
    x: (width - srcWidth * scale) * x, y: (height - srcHeight * scale) * y };
}
export const editHistory = (scene) => ({ past: [], now: scene, future: [] });
export function editScene(history, apply) {
  const now = apply(history.now);
  return now === history.now ? history : { past: [...history.past.slice(-39), history.now], now, future: [] };
}
export function stepScene(history, redo) {
  const { past, now, future } = history;
  if (redo) return future.length ? { past: [...past, now], now: future[0], future: future.slice(1) } : history;
  return past.length ? { past: past.slice(0,-1), now: past.at(-1), future: [now,...future] } : history;
}
