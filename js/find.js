// The real video Flyover placed: a map of everywhere it searched, and what it heard.
// Drawn twice: as Flyover's picture in the project hall, and large on the wall of its own room.
import { canvas, texture } from './textures.js';
import { SIZE, OYSTER_BAY, STATES } from './usa.js';

const PINK = '#ff5fae', CREAM = '#f6e2b4', ICE = '#9fc3cf';
const PLANES = [['Boeing 777', '5:16'], ['Boeing 767', '6:10'], ['Pilatus PC-12', '35:56'], ['King Air 350', '51:20']]; // and when each was heard

// The mainland US, `w` wide, with the place it found lit up. Returns where that place is on the canvas.
function map(g, x, y, w) {
  const k = w / SIZE[0], [a, b] = [x + OYSTER_BAY[0] * k, y + OYSTER_BAY[1] * k];
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#173a47'; g.strokeStyle = '#4b93a1'; g.lineWidth = 1.1; g.lineJoin = 'round';
  for (const s of STATES) { const p = new Path2D(s); g.fill(p); g.stroke(p); } g.restore();
  const glow = g.createRadialGradient(a, b, 0, a, b, w * .11); glow.addColorStop(0, '#ff5fae'); glow.addColorStop(.25, '#ff5fae88'); glow.addColorStop(1, '#ff5fae00');
  g.fillStyle = glow; g.fillRect(a - w * .11, b - w * .11, w * .22, w * .22);
  g.strokeStyle = PINK; g.lineWidth = w * .004; g.beginPath(); g.arc(a, b, w * .03, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, w * .0085, 0, 7); g.fill(); return [a, b];
}
const sheet = (w, h) => { const c = canvas(w, h), g = c.getContext('2d'); g.fillStyle = '#0c131b'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; return [c, g]; };

export function findPoster() { const [c, g] = sheet(1200, 800); map(g, 60, 62, 1080); return texture(c, { repeat: false }); }

export const WIDE = 1480, TALL = 940;
export function findSlab() {
  const [c, g] = sheet(WIDE, TALL), write = (t, x, y, font, color) => { g.font = font; g.fillStyle = color; g.fillText(t, x, y); };
  write('It placed a real video', 60, 66, '68px Bevan', CREAM);
  const [x, y] = map(g, 40, 132, 1010), at = x + 122;
  g.strokeStyle = PINK; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 34, y + 12); g.lineTo(at - 14, y + 44); g.stroke();
  write('Oyster Bay,', at, y + 44, '50px Bevan', '#ffb3d8'); write('New York', at, y + 102, '50px Bevan', '#ffb3d8');
  write('about 90 m from', at, y + 166, '600 40px Zilla', CREAM); write('the camera', at, y + 212, '600 40px Zilla', CREAM);
  g.fillStyle = '#4b93a1'; g.fillRect(60, 796, WIDE - 120, 3);
  PLANES.forEach(([name, t], i) => { write(name, 60 + i * 350, 838, '600 44px Zilla', CREAM); write(`heard at ${t}`, 60 + i * 350, 888, '600 38px Zilla', ICE); });
  return { map: texture(c, { repeat: false }), x, y };
}
