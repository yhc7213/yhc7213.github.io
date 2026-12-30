// The night over the alley. The drawings stay flat colour and ink; this lays light over them:
// a small light map (ambient plus a pool for every lamp) is multiplied onto the scene, then the lamps
// themselves get a soft halo. Stalls also throw a paper-cut shadow. Turn it off with ?light=0.
let on = !/[?&]light=0/.test(location.search);
// what is left of each colour where no lamp reaches
const AMB = { moon: '#7a88cc', dusk: '#dba39a', snow: '#9fb0dc', blossom: '#aaa0d0', rain: '#7690bc', sea: '#a0b0dc', maple: '#b095ac', fest: '#8a82d0' };
const WARM = { moon: '255,214,140', dusk: '255,196,120', snow: '255,222,170', blossom: '255,206,170', rain: '255,214,150', sea: '255,218,160', maple: '255,196,120', fest: '255,206,140' };
const sprites = new Map();
function blob(rgb) { // one soft round light, drawn once and stamped
  let s = sprites.get(rgb);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 128;
    const c = s.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.3, `rgba(${rgb},.62)`); g.addColorStop(0.62, `rgba(${rgb},.2)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(0, 0, 128, 128); sprites.set(rgb, s);
  }
  return s;
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
const stamp = (c, rgb, x, y, rx, ry, a) => { c.globalAlpha = Math.min(1, a); c.drawImage(blob(rgb), x - rx, y - ry, rx * 2, ry * 2); };

// light spilled on the paving, laid before anything stands on it
export function spill(c, pools) {
  if (!on) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, rx, ry, a, rgb] of pools) stamp(c, rgb, x, y, rx, ry, a);
  c.restore();
}
export const lit = () => on;

// Phones that cannot keep up go back to the plain drawing: a steady run of frames slower than about 22 a second
// turns the light off. (30 a second is what a phone saving its battery does, and that is fine.)
let slow = 0;
export function pace(dt) { if (!on || document.hidden) return; slow = dt > 0.045 && dt < 0.25 ? slow + 1 : Math.max(0, slow - 2); if (slow > 150) on = false; }

const map = document.createElement('canvas');
let beat = 0;
// lights: [x, y, rx, ry, strength, rgb?], halos: [x, y, r, strength, '#hex'] in alley units
export function lay(scene, theme, lights, halos) {
  if (!on) return;
  const { c, cv } = scene, q = 0.2, w = Math.max(1, Math.ceil(cv.width * q)), h = Math.max(1, Math.ceil(cv.height * q));
  const fresh = beat++ % 4 === 0 || map.width !== w || map.height !== h;          // the lamps waver slowly: a new map every fourth frame will do
  if (map.width !== w || map.height !== h) { map.width = w; map.height = h; }
  if (fresh) {
  const m = map.getContext('2d'), k = scene.scale * scene.dpr * q, warm = WARM[theme.id];
  m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.globalCompositeOperation = 'source-over'; m.fillStyle = AMB[theme.id] || '#6f7cb0'; m.fillRect(0, 0, w, h);
  m.setTransform(k, 0, 0, k, scene.ox * scene.dpr * q, scene.oy * scene.dpr * q); m.globalCompositeOperation = 'lighter';
  for (const [x, y, rx, ry, a, rgb] of lights) stamp(m, rgb || warm, x, y, rx, ry, a);
  m.globalAlpha = 1;
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true;
  c.globalCompositeOperation = 'multiply'; c.drawImage(map, 0, 0, cv.width, cv.height); c.restore();
  c.save(); c.globalCompositeOperation = 'screen';
  for (const [x, y, r, a, col] of halos) stamp(c, hex(col), x, y, r, r, a);
  c.restore();
}

// the shape of a stall's picture in one dark colour, renewed with the picture
const cuts = new WeakMap();
export function cutShadow(c, pic, stampAt, x, y, w, h, dir) {
  if (!on) return;
  let s = cuts.get(pic);
  if (!s) { s = { cv: document.createElement('canvas'), at: -1 }; cuts.set(pic, s); }
  if (s.at < 0 || stampAt < s.at || stampAt - s.at > 0.5) {
    const W = Math.ceil(pic.width / 2), H = Math.ceil(pic.height / 2);
    if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; }
    const g = s.cv.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(pic, 0, 0, W, H);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c1020'; g.fillRect(0, 0, W, H); s.at = stampAt;
  }
  c.save();
  c.globalAlpha = 0.3; c.drawImage(s.cv, x - dir * 4, y + 1.5, w, h);                    // the sheet stands a little off the one behind
  c.globalAlpha = 0.34; c.transform(1, 0, dir * 0.62, -0.26, 0, 0); c.drawImage(s.cv, x, y, w, h);     // and falls long across the paving, away from the lane's lamps
  c.restore();
}
