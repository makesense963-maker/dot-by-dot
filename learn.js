{
const $ = id => document.getElementById(id), S = Stage, C = S.C;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dbd-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('dbd-' + k, JSON.stringify(v)); } catch {} } };
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
const fmt = n => Math.round(n).toLocaleString('en-IN');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- The café: 84 days, 4 drinks ----------
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], DR = { Chai:C.gold, Coffee:C.wine, Lassi:C.pearl, Soda:C.cobalt }, PRICE = { Chai:20, Coffee:60, Lassi:50, Soda:40 };
const sales = [], r0 = rnd(11);
for (let d = 0; d < 84; d++) { const wd = d % 7, temp = Math.round(Math.min(41, Math.max(20, 30 + 6 * Math.sin(d / 13) + normal(r0) * 2.6))), b = [.85,.88,.92,.95,1.12,1.4,1.3][wd];
  const cups = { Chai:72 - (temp - 30) * 1.4, Coffee:44 - (temp - 30) * .7, Lassi:(30 + (temp - 30) * 2.2), Soda:24 + (temp - 30) * .9 };
  for (const k in cups) sales.push({ day:d + 1, weekday:DAYS[wd], drink:k, cups:Math.max(2, Math.round(k === 'Lassi' ? cups[k] + normal(r0) * 5 : cups[k] * b + normal(r0) * 4)), price:PRICE[k], temp }); }
const sum = (a, f) => a.reduce((x, y) => x + f(y), 0), total = sum(sales, r => r.cups);
const band = r => r.temp < 27 ? 'Cool' : r.temp < 33 ? 'Warm' : 'Hot';

// ---------- Progress beads ----------
const order = ['raw','clean','bars','fit','groups','net','words'], names = ['Data','Cleaning','Grouping','Fitting a line','Finding groups','Neural networks','Language models'];
let done = new Set(store.get('done', []));
$('string').innerHTML = order.map((o, i) => `<a href="#${o}" data-o="${o}" aria-label="${names[i]}" title="${names[i]}"><i></i></a>`).join('');
let who = store.get('name', '');
function progress() { for (const a of $('string').children) a.classList.toggle('done', done.has(a.dataset.o)); $('endp').textContent = `You have played with ${done.size} of the 7 lessons${done.size < 7 ? '. The grey beads at the top show what is left.' : ' and the string is complete. Pick week one of the plan and start today.'}`; $('endh').textContent = who ? `${who}, look how far the dots have come` : 'Look how far the dots have come'; }
const mark = o => { if (!done.has(o)) { done.add(o); store.set('done', [...done]); progress(); } };
const chips = (id, list, on, pick) => { const b = $(id); b.innerHTML = list.map(x => `<button class="chip" data-v="${x[0]}" aria-pressed="${x[0] === on}">${x[1]}</button>`).join(''); b.onclick = e => { const t = e.target.closest('button'); if (!t) return; for (const c of b.children) c.setAttribute('aria-pressed', c === t); pick(t.dataset.v); }; };

// ---------- Scenes ----------
let active = '';
const show = id => { if (active === id) scenes[id].draw(); };
const palette = [C.gold, C.cobalt, C.pearl, C.wine, C.coral];

function word(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently:true }); c.width = 900; c.height = 260;
  let f = 190; do { x.font = `800 ${f}px Unbounded, Figtree, sans-serif`; f -= 6; } while (x.measureText(text).width > 850 && f > 40);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 450, 135);
  const d = x.getImageData(0, 0, 900, 260).data, layers = 2, cap = S.N * .86 / layers; let st = 6, pts;
  for (;; st += .5) { pts = []; for (let row = 0, py = st; py < 260; py += st * .87, row++) for (let px = st + (row % 2) * st / 2; px < 900; px += st) if (d[((py | 0) * 900 + (px | 0)) * 4 + 3] > 130) pts.push([px, py]); if (pts.length <= cap) break; }
  if (!pts.length) return;
  let lo = 1e9, hi = -1e9, bot = 0; for (const q of pts) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); bot = Math.max(bot, q[1]); }
  const u = Math.min(12.5 / (hi - lo), .032), r = st * u * .5, r1 = rnd(5), mix = [C.cobalt, C.cobalt, C.cobalt, C.pearl, C.gold, C.wine];
  for (let l = 0; l < layers; l++) for (const q of pts) { const k = mix[r1() * mix.length | 0]; S.put((q[0] - (lo + hi) / 2) * u, (bot - q[1]) * u + r, (l - .5) * -r * 1.8, r * (.92 + r1() * .13), k, k === C.gold ? .95 : 0); }
}
const hero = t => ({ bg:'#ff9f8c', draw() { S.begin(); word(t()); S.done(S.small ? 120 : 330, [C.cobalt, C.pearl, C.gold, C.wine]); S.labels([]); S.camera({ mode:'up', w:15, dist:16, y:2.1, pitch:.13 }); } });

let rawBy = 'heap', barBy = 'drink';
const groupers = { drink:[r => r.drink, Object.keys(DR)], weekday:[r => r.weekday, DAYS], heat:[band, ['Cool','Warm','Hot']] };
const perBead = total / (S.N * .97);
const heatCol = { Cool:C.cobalt, Warm:C.gold, Hot:C.coral }, groupCol = (by, k, i) => by === 'drink' ? DR[k] : by === 'heat' ? heatCol[k] : i > 4 ? C.gold : C.wine;
function tally(by) { const [f, keys] = groupers[by]; return keys.map(k => ({ k, v:sum(sales.filter(r => f(r) === k), r => r.cups) })); }

// Cleaning
const fixed = { dup:false, gap:false, big:false }, COLS = 9, ROWS = 9, gaps = [[1,3],[4,6],[6,2],[7,7]];
// Fit
const fitP = [], rf = rnd(4); for (const r of sales) if (r.drink === 'Lassi') fitP.push({ x:r.temp, y:r.cups, z:(rf() - .5) * 1.6 });
let m = -.6, b0 = 48, best = Infinity, learning = false; const X0 = 30;
const err = () => sum(fitP, q => Math.abs(q.y - (b0 + m * (q.x - X0)))) / fitP.length;
// Groups
const rg = rnd(21), cents = [[-3,1.6,-1.8],[3,1.5,1.4],[.4,5,-1.6],[-2.6,4.4,2.2]], cust = [];
for (let i = 0; i < 600; i++) { const q = cents[i % 4]; cust.push({ p:[q[0] + normal(rg) * .75, Math.max(.2, q[1] + normal(rg) * .62), q[2] + normal(rg) * .75], g:-1 }); }
let K = 4, means = [], steps = 0, moved = true; const scatter = () => { means = Array.from({ length:K }, () => [(Math.random() - .5) * 8, .6 + Math.random() * 6, (Math.random() - .5) * 5]); for (const q of cust) q.g = -1; steps = 0; moved = true; }; scatter();

// Neural network, 2-8-8-1, trained with Adam
const L = [2, 8, 8, 1]; let net, pts = [], shape = 'ring', training = false, rounds = 0;
function fresh() { net = []; for (let l = 1; l < L.length; l++) { const w = Array.from({ length:L[l] * (L[l-1] + 1) }, () => normal(Math.random) * .5); net.push({ w, m:w.map(() => 0), v:w.map(() => 0), g:w.map(() => 0) }); } rounds = 0; }
function run(x, y) { const a = [[x, y]]; for (let l = 0; l < 3; l++) { const ni = L[l], o = []; for (let j = 0; j < L[l+1]; j++) { let s = net[l].w[j * (ni + 1) + ni]; for (let i = 0; i < ni; i++) s += net[l].w[j * (ni + 1) + i] * a[l][i]; o.push(l === 2 ? 1 / (1 + Math.exp(-s)) : Math.tanh(s)); } a.push(o); } return a; }
function teach() { for (const l of net) l.g.fill(0);
  for (const q of pts) { const a = run(q[0], q[1]); let d = [a[3][0] - q[2]]; for (let l = 2; l >= 0; l--) { const ni = L[l], nd = new Array(ni).fill(0); for (let j = 0; j < d.length; j++) { for (let i = 0; i < ni; i++) { net[l].g[j * (ni + 1) + i] += d[j] * a[l][i]; nd[i] += d[j] * net[l].w[j * (ni + 1) + i]; } net[l].g[j * (ni + 1) + ni] += d[j]; } if (l) d = nd.map((e, i) => e * (1 - a[l][i] ** 2)); } }
  rounds++; for (const l of net) for (let i = 0; i < l.w.length; i++) { const g = l.g[i] / pts.length; l.m[i] = .9 * l.m[i] + .1 * g; l.v[i] = .999 * l.v[i] + .001 * g * g; l.w[i] -= .03 * (l.m[i] / (1 - .9 ** rounds)) / (Math.sqrt(l.v[i] / (1 - .999 ** rounds)) + 1e-8); } }
const inside = { ring:(x, y) => x * x + y * y < .36, cross:(x, y) => x * y > 0, wave:(x, y) => y > .55 * Math.sin(x * 4) };
function makePts() { const r = rnd(8); pts = []; while (pts.length < 170) { const x = r() * 2 - 1, y = r() * 2 - 1; if (shape === 'ring' && Math.abs(Math.hypot(x, y) - .6) < .06) continue; if (shape === 'cross' && Math.min(Math.abs(x), Math.abs(y)) < .05) continue; pts.push([x, y, +inside[shape](x, y)]); } }
fresh(); makePts();
const G = S.small ? 30 : 46;

// Words
const text = `the cat sat on the warm roof . the cat drank the warm milk . the dog sat on the cat . the dog ate the cake . my friend ate the mango . my friend drank the hot chai . my friend loves the rain . the rain fell on the roof . the rain fell on the city . the city loves the rain . the city woke up slowly . the moon rose over the city . the moon rose over the sea . my cat loves the moon . my dog loves the cake . my friend sat on the train . the train woke the dog . the train left the city . the chai was hot and sweet . the mango was ripe and sweet . the cake was warm and soft . the milk was cold and sweet . the sea was calm and blue . the moon was round and bright . the roof was hot and dry . my chai was sweet and strong . the rain was soft and slow . my friend woke up early . my dog drank the milk . the dog loves my friend .`.split(/\s+/);
const follow = {}; text.forEach((w, i) => { const n = text[i+1]; if (n) { (follow[w] ||= {})[n] = (follow[w][n] || 0) + 1; } });
let sent = ['my'], bold = 1;
function odds() { const f = follow[sent.at(-1)] || { '.':1 }, e = Object.entries(f).map(([w, n]) => [w, n ** (1 / bold)]), s = sum(e, x => x[1]); return e.map(([w, n]) => [w, n / s]).sort((a, b) => b[1] - a[1]); }
const cols5 = [C.gold, C.cobalt, C.pearl, C.wine, C.coral];
// Stack beads as a square column; returns its height
function column(x, z, count, side, r, color, mt = 0) { const n = side * side; for (let i = 0; i < count; i++) { const l = i / n | 0, q = i % n; S.put(x + (q % side - (side - 1) / 2) * r * 2.02, r + l * r * 2, z + ((q / side | 0) - (side - 1) / 2) * r * 2.02, r * .99, color, mt); } return Math.ceil(count / n) * r * 2; }

const scenes = {
  top: hero(() => who || 'hello'),
  raw: { bg:'#f7b4cc', draw() {
    const r = rnd(3), lab = [];
    if (rawBy === 'heap') { S.begin({ swirl:true }); for (const d of tally('drink')) for (let i = 0; i < Math.round(d.v / perBead); i++) { const u = r() * 2 - 1, a = r() * 6.283, q = 3.9 * Math.cbrt(r()), f = Math.sqrt(1 - u * u); S.put(q * f * Math.cos(a), 4 + q * u * .85, q * f * Math.sin(a), .1 + r() * .07, DR[d.k]); } S.done(); S.camera({ y:3.7, w:10 }); }
    else { S.begin(); const g = tally(rawBy), n = g.length;
      const [f, keys] = groupers[rawBy], gap = n > 4 ? 1.75 : n > 3 ? 2.9 : 3.6, rad = .115, spread = n > 4 ? .8 : 1.15;
      keys.forEach((k, gi) => { const x = (gi - (n - 1) / 2) * gap; let i = 0, tall = 0; for (const d in DR) { const c = Math.round(sum(sales.filter(s => f(s) === k && s.drink === d), s => s.cups) / perBead); for (let j = 0; j < c; j++, i++) { const a = r() * 6.283, h = i * .0107 * (1.15 / spread) ** 2 * .46, q = spread * Math.sqrt(r()) * .95; tall = Math.max(tall, h); S.put(x + Math.cos(a) * q, rad + h, Math.sin(a) * q, rad, DR[d]); } } lab.push({ t:k, x, y:tall + .35 }); });
      S.done(); S.camera({ y:2.6, pitch:.24, w:12.5 }); }
    S.labels(lab); } },
  clean: { bg:'#a5ddd2', draw() { S.begin(); const g = 1, r = .37; const hues = [C.cobalt, C.wine, C.gold];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const dup = y === 5, hole = gaps.some(q => q[0] === x && q[1] === y), big = x === 6 && y === 6; let Y = (ROWS - 1 - y) * .78 + .5; if (fixed.dup && y > 5) Y += .78; 
      const c = dup ? C.pearl : hues[Math.floor(x / 3)], X = (x - 4) * g;
      if (dup && fixed.dup) { S.put((x - 4) * 1.5, .3, 5.5, 0, C.pearl); continue; }
      S.put(X, Y, big && !fixed.big ? .7 : 0, hole && !fixed.gap ? 0 : big && !fixed.big ? 1.05 : r, big && !fixed.big ? C.coral : hole ? C.gold : c, hole ? .95 : 0); }
    S.done(); S.labels(fixed.big ? [] : [{ t:'9,999 cups', x:2, y:1.95, z:1.7 }]); S.camera({ y:3.5, w:11.5, yaw:-.32, pitch:.1 }); } },
  bars: { bg:'#ffc75e', draw() { S.begin(); const g = tally(barBy), n = g.length, side = n > 4 ? 5 : 7, r = n > 4 ? .135 : .145, gap = n > 4 ? 1.72 : 2.75; 
    S.labels(g.map((d, i) => { const x = (i - (n - 1) / 2) * gap, h = column(x, 0, Math.round(d.v / perBead), side, r, groupCol(barBy, d.k, i)); return { t:d.k, s:fmt(d.v), x, y:h + .2 }; }));
    S.done(); S.camera({ y:3, pitch:.22, yaw:-.3, w:13 }); } },
  fit: { bg:'#9fd0f4', draw() { S.begin(); const px = x => (x - X0) * .42, py = y => y * .105; 
    for (const q of fitP) S.put(px(q.x), Math.max(.2, py(q.y)), q.z, .19, C.pearl);
    const n = S.small ? 110 : 160; for (let i = 0; i < n; i++) { const x = 20 + i / (n - 1) * 21, y = b0 + m * (x - X0); S.put(px(x), Math.max(.08, py(y)), 0, .085, C.gold, .95); }
    const e = Math.min(14, Math.floor(S.left() / fitP.length)); for (const q of fitP) { const y = b0 + m * (q.x - X0); for (let i = 0; i < e; i++) { const f = (i + .5) / e; S.put(px(q.x), Math.max(.04, py(q.y + (y - q.y) * f)), q.z * (1 - f), .032, C.coral); } }
    S.done(); S.labels([{ t:'20°C', x:px(20), y:-.45, z:1 }, { t:'40°C', x:px(40), y:-.45, z:1 }, { t:'cups of lassi', x:px(20) + .3, y:7.1 }]); S.camera({ y:3, pitch:.1, w:11.5, yaw:-.1 }); } },
  groups: { bg:'#ffa98f', draw() { S.begin(); means.forEach(q => S.put(q[0], q[1], q[2], .52, C.gold, 1)); const pc = [C.cobalt, C.wine, C.pearl, C.teal, C.pink]; for (const q of cust) S.put(q.p[0], q.p[1], q.p[2], .15, q.g < 0 ? '#e9b7a6' : pc[q.g]); S.done(); S.labels([]); S.camera({ y:3.1, pitch:.2, w:11.5, yaw:.35 }); } },
  net: { bg:'#14204f', night:true, draw() { S.begin(); const w = 8.4, r = w / G * .52;
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const x = i / (G - 1) * 2 - 1, y = j / (G - 1) * 2 - 1, o = run(x, y)[3][0]; S.put(x * w / 2, .25 + o * 3.1, -y * w / 2, r, mix(o)); }
    for (const q of pts) S.put(q[0] * w / 2, q[2] ? 4.1 : .9 + run(q[0], q[1])[3][0] * 3.1, -q[1] * w / 2, .14, q[2] ? C.gold : '#6fa0ff', q[2] ? .9 : 0);
    S.done(); S.labels([]); S.camera({ y:1.9, pitch:.52, w:12, yaw:.5 }); } },
  words: { bg:'#e3bdf0', draw() { S.begin(); const o = odds().slice(0, 5), n = o.length, total = S.N * .62; S.labels(o.map(([w, p], i) => { const x = (i - (n - 1) / 2) * 2.3, h = column(x, 0, Math.max(6, Math.round(p * total)), 6, .145, cols5[i], i ? 0 : .95); return { t:w === '.' ? 'full stop' : w, s:Math.round(p * 100) + '%', x, y:h + .2 }; })); S.done(); S.camera({ y:3.4, pitch:.18, w:12.5, yaw:-.25 }); } },
  end: hero(() => who || 'bravo')
};
const mixC = {}; function mix(o) { const q = Math.round(o * 24); return mixC[q] ||= (() => { const a = [36, 64, 230], b = [255, 171, 8], m = [214, 70, 110], t = q / 24, u = t < .5 ? a.map((v, i) => v + (m[i] - v) * t * 2) : m.map((v, i) => v + (b[i] - v) * (t - .5) * 2); return '#' + u.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); })(); }

// ---------- Scroll picks the scene ----------
const blocks = [...document.querySelectorAll('main>section')];
for (const b of blocks) if (scenes[b.id]) b.style.setProperty('--sheet', scenes[b.id].bg);
function scroll() {
  const y = innerHeight * .6; let hit = blocks[0]; for (const b of blocks) if (b.getBoundingClientRect().top < y) hit = b;
  const covered = blocks.some(b => !scenes[b.id] && b.getBoundingClientRect().top <= 0 && b.getBoundingClientRect().bottom >= innerHeight); S.visible(!covered);
  const id = scenes[hit.id] ? hit.id : active || 'top'; if (id === active) return;
  active = id; const s = scenes[id]; document.body.style.backgroundColor = s.bg; document.body.classList.toggle('night', !!s.night); S.shadow?.(s.night ? '#000018' : '#5a0d2c', s.night ? .5 : .3);
  for (const a of $('string').children) { a.classList.toggle('here', a.dataset.o === id); if (a.dataset.o === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } s.draw();
}
addEventListener('scroll', scroll, { passive:true }); addEventListener('resize', scroll);

// ---------- Controls ----------
$('name').value = who;
$('nameform').onsubmit = e => { e.preventDefault(); who = $('name').value.trim(); store.set('name', who); progress(); S.burst(); setTimeout(() => show('top'), S.still ? 0 : 450); };
$('burst').onclick = S.burst;

chips('rawc', [['heap','Leave it in a heap'],['drink','By drink'],['weekday','By weekday'],['heat','By weather']], rawBy, v => { rawBy = v; show('raw'); mark('raw');
  const t = v === 'heap' ? null : tally(v), hi = t && t.reduce((a, b) => b.v > a.v ? b : a);
  const nd = k => new Set(sales.filter(r => band(r) === k).map(r => r.day)).size;
  $('rawsay').textContent = v === 'heap' ? 'Back to a heap. The same beads, and nothing to learn from them.' : v === 'heat' ? `Careful. ${hi.k} looks best, but ${nd(hi.k)} of the 84 days were ${hi.k.toLowerCase()}. Always ask what a pile is made of.` : v === 'drink' ? `${hi.k} wins with ${fmt(hi.v)} cups. Nothing changed except the order, and now you know what to stock.` : `${hi.k} is the busiest day, with ${fmt(hi.v)} cups. Now you know when to bring in extra help.`; });

const cb = [['dup','Delete the repeated row','One row gone. If it had stayed, that day would count twice in every total.'],['gap','Fill the empty cells','The gold beads are filled with the column average. It is a choice, so write down that you made it.'],['big','Correct the impossible number','9,999 cups was a typing slip for 99. Always check with whoever recorded it before you change it.']];
$('cleanc').innerHTML = cb.map(x => `<button class="chip" data-v="${x[0]}" aria-pressed="false">${x[1]}</button>`).join('') + '<button class="chip" data-v="all">Break it again</button>';
$('cleanc').onclick = e => { const k = e.target.dataset.v; if (!k) return; if (k === 'all') { for (const f in fixed) fixed[f] = false; $('cleansay').textContent = 'Broken again. Look for the white row, the gaps and the giant.'; } else { fixed[k] = true; $('cleansay').textContent = cb.find(x => x[0] === k)[2]; } const all = fixed.dup && fixed.gap && fixed.big; if (all) { $('cleansay').textContent += ' The table is clean.'; mark('clean'); } for (const b of $('cleanc').children) if (b.dataset.v !== 'all') b.setAttribute('aria-pressed', fixed[b.dataset.v]); show('clean'); };

const barSay = () => { const t = tally(barBy), hi = t.reduce((a, b) => b.v > a.v ? b : a), lo = t.reduce((a, b) => b.v < a.v ? b : a); $('barssay').textContent = `${hi.k} brings in ${fmt(hi.v)} cups, ${(hi.v / lo.v).toFixed(1)} times as many as ${lo.k}. Together that is ${fmt(total)} cups.`; };
chips('barsc', [['drink','Cups by drink'],['weekday','Cups by weekday'],['heat','Cups by weather']], barBy, v => { barBy = v; barSay(); show('bars'); mark('bars'); }); barSay();
const daily = DAYS && Array.from({ length:84 }, (_, d) => sum(sales.filter(r => r.day === d + 1), r => r.cups)); let party = false;
const avg = () => { const a = [...daily]; if (party) a[40] += 5000; const s = [...a].sort((x, y) => x - y); $('mean').textContent = fmt(sum(a, x => x) / 84); $('median').textContent = fmt((s[41] + s[42]) / 2); };
$('party').onclick = () => { party = !party; $('party').setAttribute('aria-pressed', party); avg(); $('meansay').textContent = party ? 'One strange day dragged the average up. The middle day hardly noticed. When data has extremes, quote the median.' : 'Add the order and watch which number panics.'; mark('bars'); }; avg();

const fitUI = () => { const e = err(); if (!learning) { best = Math.min(best, e); } $('err').textContent = e.toFixed(1); $('best').textContent = best === Infinity ? '?' : best.toFixed(1); $('slope').value = m; $('icept').value = b0; };
for (const id of ['slope', 'icept']) $(id).oninput = () => { learning = false; m = +$('slope').value; b0 = +$('icept').value; fitUI(); show('fit'); mark('fit'); const e = err(); $('fitsay').textContent = e < 5 ? 'That is about as good as a straight line gets. You just trained a model by hand.' : m <= .4 ? 'The beads climb to the right. Tilt the line upwards.' : e < 8 ? 'Close. Small nudges now.' : 'Right direction. Now change the height too.'; };
$('learn').onclick = () => { m = -2; b0 = 12; learning = true; mark('fit'); $('fitsay').textContent = 'Nudging both settings downhill, towards less error…'; if (S.still || !S.ok) { for (let i = 0; i < 900 && learning; i++) fitStep(); } };
function fitStep() { let gm = 0, gb = 0; for (const q of fitP) { const d = b0 + m * (q.x - X0) - q.y; gm += d * (q.x - X0); gb += d; } gm /= fitP.length; gb /= fitP.length; m -= .0032 * gm; b0 -= .045 * gb; if (Math.abs(gm) < .02 && Math.abs(gb) < .02) { learning = false; $('fitsay').textContent = `Learned: each extra degree sells about ${m.toFixed(1)} more lassis. At 35°C, expect ${fmt(b0 + m * 5)} cups.`; } fitUI(); show('fit'); }
fitUI(); best = Infinity; $('best').textContent = '?';

chips('kc', [2,3,4,5].map(n => [n, n + ' centres']), 4, v => { K = +v; scatter(); show('groups'); $('ksay').textContent = `${K} centres dropped at random. Take a step.`; });
$('kshuf').onclick = () => { scatter(); show('groups'); $('ksay').textContent = 'New random start. It may settle somewhere different, which is why analysts run this several times.'; };
$('kstep').onclick = () => { mark('groups'); let ch = 0; for (const q of cust) { let bi = 0, bd = 1e9; means.forEach((c, i) => { const d = sum([0,1,2], a => (q.p[a] - c[a]) ** 2); if (d < bd) { bd = d; bi = i; } }); if (q.g !== bi) { q.g = bi; ch++; } } means = means.map((c, i) => { const g = cust.filter(q => q.g === i); return g.length ? [0,1,2].map(a => sum(g, q => q.p[a]) / g.length) : c; }); if (ch) steps++; show('groups'); $('ksay').textContent = ch ? `Step ${steps}: ${ch} customers changed group, and the centres moved.` : `Settled after ${steps} steps. ${K === 4 ? 'Now a person has to look at each group and name it.' : 'These beads were made from 4 groups. Try 4 centres and compare.'}`; };

function netUI() { let ok = 0; for (const q of pts) ok += (run(q[0], q[1])[3][0] > .5) === !!q[2]; const a = ok / pts.length; $('acc').textContent = Math.round(a * 100) + '%'; $('ep').textContent = rounds;
  const W = $('netsvg').clientWidth || 480, H = 150, x = l => 14 + l * (W - 28) / 3, y = (l, i) => H / 2 + (i - (L[l] - 1) / 2) * (H - 18) / 8; let h = '';
  for (let l = 0; l < 3; l++) for (let j = 0; j < L[l+1]; j++) for (let i = 0; i < L[l]; i++) { const w = net[l].w[j * (L[l] + 1) + i]; h += `<line x1="${x(l)}" y1="${y(l, i)}" x2="${x(l+1)}" y2="${y(l+1, j)}" stroke="${w > 0 ? '#ffb010' : '#7fa4ff'}" stroke-width="${Math.min(4, Math.abs(w) * 1.1).toFixed(2)}" opacity=".75"/>`; }
  L.forEach((n, l) => { for (let i = 0; i < n; i++) h += `<circle cx="${x(l)}" cy="${y(l, i)}" r="6.5" fill="#fff3ea"/>`; }); $('netsvg').innerHTML = h; return a; }
const tr = on => { training = on; $('train').textContent = on ? 'Pause' : rounds ? 'Keep training' : 'Start training'; };
chips('netc', [['ring','Ring'],['cross','Checkerboard'],['wave','Wave']], 'ring', v => { shape = v; makePts(); fresh(); tr(false); netUI(); show('net'); $('netsay').textContent = 'New puzzle, and a network that knows nothing yet.'; });
$('train').onclick = () => { mark('net'); if (S.still || !S.ok) { for (let i = 0; i < 300; i++) teach(); netUI(); show('net'); tr(false); netSay(netUI()); } else { tr(!training); if (training) $('netsay').textContent = 'Each round it checks every bead and adjusts 105 small numbers.'; } };
$('forget').onclick = () => { fresh(); tr(false); netUI(); show('net'); $('netsay').textContent = 'Back to random. Before training it is guessing.'; };
const netSay = a => { if (a > .975) $('netsay').textContent = `It found the shape after ${rounds} rounds, and nobody described the shape to it. On new data it could still be wrong, so real projects test on beads it has never seen.`; };
netUI();

const wordUI = () => { const s = sent.join(' ').replace(/ \./g, '.'); $('sentence').textContent = s[0].toUpperCase() + s.slice(1) + (sent.at(-1) === '.' ? '' : ' …'); $('tempv').textContent = bold < .7 ? 'safe' : bold < 1.5 ? 'balanced' : 'wild'; $('next').disabled = sent.at(-1) === '.'; show('words'); };
$('next').onclick = () => { mark('words'); let r = Math.random(); const o = odds(); let w = o[0][0]; for (const [a, p] of o) { if ((r -= p) <= 0) { w = a; break; } } sent.push(sent.length > 22 ? '.' : w); wordUI(); };
$('again').onclick = () => { sent = [Math.random() < .5 ? 'my' : 'the']; wordUI(); }; $('temp').oninput = () => { bold = +$('temp').value; wordUI(); }; wordUI();

let tick = 0; S.ontick = () => { if (learning && active === 'fit') for (let i = 0; i < 3 && learning; i++) fitStep(); if (training && active === 'net' && ++tick % 2 === 0) { for (let i = 0; i < 2; i++) teach(); const a = netUI(); show('net'); netSay(a); if (rounds >= 1200) tr(false); } };
const gfx = () => $('gfx').textContent = S.ok ? 'Graphics: ' + S.level() : '3D is off: this browser has no WebGL'; S.onquality = gfx; $('gfx').onclick = S.quality; gfx();

// ---------- A small SQL engine ----------
function query(src) {
  const toks = src.replace(/;\s*$/, '').match(/'[^']*'|"[^"]*"|\d+(?:\.\d+)?|[A-Za-z_]\w*|<=|>=|<>|!=|[-+*\/%(),=<>]|\S/g) || []; let i = 0;
  const KW = ['select','from','where','group','order','by','limit','and','or','not','as','asc','desc','having','in','between','distinct','like'], FN = ['sum','avg','count','min','max','round'], COL = Object.keys(sales[0]);
  const pk = () => (toks[i] || '').toLowerCase(), is = w => pk() === w, eat = w => is(w) && ++i, need = w => { if (!eat(w)) throw `I expected ${w.toUpperCase()} ${toks[i] ? `before “${toks[i]}”` : 'at the end'}.`; };
  const aggs = e => e && (e.agg || (e.a || []).some(aggs));
  const prim = () => { const t = toks[i++]; if (t === undefined) throw 'The query stops too early. Something is missing at the end.'; const l = t.toLowerCase();
    if (t === '(') { const e = or(); need(')'); return e; } if (t === '-') { const e = prim(); return { f:r => -e.f(r), a:[e], n:'-' + e.n }; } if (/^\d/.test(t)) return { f:() => +t, n:t }; if (/^['"]/.test(t)) { const s = t.slice(1, -1); return { f:() => s, n:t }; }
    if (FN.includes(l)) { need('('); if (l === 'round') { const e = or(); let d = 0; if (eat(',')) d = +toks[i++]; need(')'); return { f:r => +(+e.f(r)).toFixed(d), a:[e], n:`round(${e.n})` }; } const dis = eat('distinct'); if (eat('*')) { need(')'); if (l !== 'count') throw `${l.toUpperCase()} needs a column name, not *.`; return { agg:1, f:g => g.length, n:'count(*)' }; } const e = or(); need(')'); if (aggs(e)) throw 'One total cannot go inside another.';
      return { agg:1, n:`${l}(${e.n})`, f:g => { let x = g.map(e.f); if (dis) x = [...new Set(x)]; if (l === 'count') return x.length; if (!x.length) return null; if (l === 'min') return x.reduce((a, b) => b < a ? b : a); if (l === 'max') return x.reduce((a, b) => b > a ? b : a); if (typeof x[0] !== 'number') throw `${l.toUpperCase()} needs a column of numbers.`; const s = x.reduce((a, b) => a + b, 0); return l === 'sum' ? s : s / x.length; } }; }
    if (COL.includes(l)) return { f:r => (Array.isArray(r) ? r[0] : r)[l], n:l, col:l }; if (alias[l]) return alias[l]; if (KW.includes(l)) throw `“${t}” is in an unexpected place. Check for a missing or extra comma just before it.`; throw /^\w/.test(t) ? `There is no column called “${t}”. Text values need quotes, like '${t}'.` : `I did not understand “${t}”.`; };
  const bin = (next, ops) => () => { let l = next(); while (ops[pk()]) { const o = pk(), a = l; i++; const b = next(); l = { f:r => ops[o](a.f(r), b.f(r)), a:[a, b], n:`${a.n} ${o} ${b.n}` }; } return l; };
  const mul = bin(prim, { '*':(a, b) => a * b, '/':(a, b) => a / b, '%':(a, b) => a % b }), add = bin(mul, { '+':(a, b) => a + b, '-':(a, b) => a - b });
  const eq = (a, b) => typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b;
  const cmpBase = bin(add, { '=':eq, '<>':(a, b) => !eq(a, b), '!=':(a, b) => !eq(a, b), '<':(a, b) => a < b, '>':(a, b) => a > b, '<=':(a, b) => a <= b, '>=':(a, b) => a >= b });
  const cmp = () => { if (eat('not')) { const e = cmp(); return { f:r => !e.f(r), a:[e], n:'not ' + e.n }; } const e = cmpBase(); if (eat('between')) { const x = add(); need('and'); const y = add(); return { f:r => e.f(r) >= x.f(r) && e.f(r) <= y.f(r), a:[e], n:'between' }; } if (eat('in')) { need('('); const l = [add()]; while (eat(',')) l.push(add()); need(')'); return { f:r => l.some(x => eq(e.f(r), x.f(r))), a:[e], n:'in' }; } return e; };
  const and = bin(cmp, { and:(a, b) => a && b }), orF = bin(and, { or:(a, b) => a || b }); function or() { return orF(); }
  const alias = {};
  need('select'); const distinct = eat('distinct'), out = []; do { if (eat('*')) for (const c of COL) out.push({ f:r => (Array.isArray(r) ? r[0] : r)[c], n:c, col:c }); else { const e = or(); let n = e.n; if (eat('as')) n = toks[i++]; else if (/^[a-z_]\w*$/i.test(toks[i] || '') && !KW.includes(pk())) n = toks[i++]; const o = { ...e, n }; out.push(o); alias[String(n).toLowerCase()] ??= o; } } while (eat(','));
  need('from'); if (pk() !== 'sales') throw 'There is one table here, and it is called sales.'; i++;
  let rows = sales, grouped = false, keys = [], having; if (eat('where')) { const e = or(); if (aggs(e)) throw 'WHERE runs before totals exist. Use HAVING to filter totals.'; rows = rows.filter(e.f); }
  if (eat('group')) { need('by'); do keys.push(add()); while (eat(',')); grouped = true; } if (eat('having')) having = or();
  const ord = []; if (eat('order')) { need('by'); do { const e = add(); const ix = /^\d+$/.test(e.n) ? out[e.n - 1] : e; if (!ix) throw 'ORDER BY points at a column that is not there.'; ord.push([ix, eat('desc') ? -1 : (eat('asc'), 1)]); } while (eat(',')); }
  let lim = Infinity; if (eat('limit')) { lim = +toks[i++]; if (!(lim >= 0)) throw 'LIMIT needs a number after it.'; } if (i < toks.length) throw `I did not expect “${toks[i]}” there. The order is SELECT, FROM, WHERE, GROUP BY, ORDER BY, LIMIT.`;
  if (!out.length) throw 'Say which columns you want after SELECT.';
  if (grouped || out.some(aggs)) { for (const o of out) if (o.col && !keys.some(k => k.n === o.n || k.col === o.col)) throw `Each group holds many values of ${o.col}. Add ${o.col} to GROUP BY, or total it with SUM or AVG.`; const g = new Map(); if (!grouped) g.set('', rows); else for (const r of rows) { const k = JSON.stringify(keys.map(e => e.f(r))); g.has(k) ? g.get(k).push(r) : g.set(k, [r]); } rows = [...g.values()]; if (having) rows = rows.filter(having.f); }
  if (ord.length) rows = [...rows].sort((a, b) => { for (const [e, d] of ord) { const x = e.f(a), y = e.f(b); if (x < y) return -d; if (x > y) return d; } return 0; });
  let res = rows.map(r => out.map(o => o.f(r))); if (distinct) { const s = new Set(); res = res.filter(r => { const k = JSON.stringify(r); return !s.has(k) && s.add(k); }); } return { cols:out.map(o => o.n), rows:res.slice(0, lim) };
}
const tasks = [
  ['See the first 5 rows of the table', 'SELECT * FROM sales LIMIT 5', 'LIMIT keeps a look at a big table quick.', 'SELECT * FROM sales'],
  ['Show only the rows for Lassi', "SELECT * FROM sales WHERE drink = 'Lassi'", 'WHERE keeps the rows that pass a test.', 'SELECT * FROM sales WHERE '],
  ['Total cups for each drink', 'SELECT drink, SUM(cups) FROM sales GROUP BY drink', 'These are the same totals as the bead columns above.', 'SELECT drink, '],
  ['Money earned by each drink, highest first', 'SELECT drink, SUM(cups * price) AS money FROM sales GROUP BY drink ORDER BY money DESC', 'Notice that the most popular drink does not earn the most.', 'SELECT drink, SUM(cups * price) AS money\nFROM sales\n', 1],
  ['Average cups of Lassi on days above 33 degrees', "SELECT AVG(cups) FROM sales WHERE drink = 'Lassi' AND temp > 33", 'Two tests joined with AND. Compare it with the line you fitted.', 'SELECT AVG(cups) FROM sales\nWHERE '],
  ['The single busiest weekday, with its total cups', 'SELECT weekday, SUM(cups) AS total FROM sales GROUP BY weekday ORDER BY total DESC LIMIT 1', 'Group, sort, take the top one. Analysts write this shape every day.', '', 1]];
let ti = 0; const solved = new Set(store.get('sql', [])), drafts = {};
const taskUI = () => $('tasks').innerHTML = tasks.map((t, i) => `<li><button data-i="${i}" aria-current="${i === ti}" class="${solved.has(i) ? 'ok' : ''}"><i></i><span>${t[0]}</span></button></li>`).join('');
function grid(r) { const f = v => v === null ? 'empty' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : v; $('out').innerHTML = `<table><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.slice(0, 60).map(x => `<tr>${x.map(v => `<td>${esc(f(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
const norm = (r, o) => { const x = r.rows.map(a => a.map(v => typeof v === 'number' ? v.toFixed(1) : v).sort().join('|')); return (o ? x : x.sort()).join('\n'); };
function pick(i) { ti = i; taskUI(); $('taskt').textContent = tasks[i][0]; $('sql').value = drafts[i] ?? tasks[i][3]; $('verdict').textContent = ''; }
$('tasks').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
$('sql').oninput = () => drafts[ti] = $('sql').value;
$('hint').onclick = () => { drafts[ti] = $('sql').value = tasks[ti][1].replace(/ (FROM|WHERE|GROUP BY|ORDER BY|LIMIT) /g, '\n$1 '); $('verdict').textContent = 'Here is one way. Read it aloud, change something, then run it.'; };
$('run').onclick = () => { try { const r = query($('sql').value); grid(r); const t = tasks[ti]; if (norm(r, t[4]) === norm(query(t[1]), t[4])) { solved.add(ti); store.set('sql', [...solved]); taskUI(); $('verdict').textContent = 'Correct. ' + t[2]; } else $('verdict').textContent = `It runs and returns ${r.rows.length} ${r.rows.length === 1 ? 'row' : 'rows'}${r.rows.length > 60 ? ' (first 60 shown)' : ''}, but it does not answer this question yet.`; } catch (e) { $('verdict').textContent = typeof e === 'string' ? e : 'That query did not run. Check the spelling and the commas.'; } };
$('sql').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('run').click(); };
pick(0); grid(query(tasks[0][1]));

// ---------- Plan ----------
const weeks = [['Spreadsheets','Excel or Google Sheets',['Sort, filter and freeze a table','Use SUMIFS and XLOOKUP','Build one pivot table']],['Clean data','The unglamorous superpower',['Remove duplicates and blanks','Fix dates and text','Write down every change']],['SQL','Talk to databases',['Finish the 6 tasks above','Learn JOIN','Answer 5 questions of your own']],['Charts and Power BI','Show, do not tell',['Choose the right chart for 4 questions','Build a one-page dashboard','Explain it to a friend in 2 minutes']],['Statistics','Know when to doubt',['Mean, median and spread','Correlation is not cause','Why small samples mislead']],['Python','Only the useful parts',['Variables, lists and loops','Load a CSV with pandas','Repeat your pivot table in code']],['Machine learning','Predict something',['Split data to train and to test','Fit a line, then a decision tree','Measure how wrong it is']],['Your own project','Proof you can do it',['Pick a dataset you care about','Find 3 things worth saying','Publish it and share the link']]];
const ticks = new Set(store.get('ticks', []));
const weekFull = () => [...$('weeks').children].forEach((s, i) => s.classList.toggle('full', [0,1,2].every(j => ticks.has(i + '-' + j))));
$('weeks').innerHTML = weeks.map((w, i) => `<section><p>Week ${i + 1}</p><h3>${w[0]}</h3><p>${w[1]}</p>${w[2].map((t, j) => `<label for="w${i}-${j}"><input type="checkbox" id="w${i}-${j}" ${ticks.has(i + '-' + j) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</section>`).join('');
$('weeks').onchange = e => { const k = e.target.id.slice(1); e.target.checked ? ticks.add(k) : ticks.delete(k); store.set('ticks', [...ticks]); weekFull(); }; weekFull();

// ---------- Quiz (first option is the right one; shown shuffled) ----------
const quiz = [['One salary in a list of 20 is enormous. Which number describes a typical person best?',['The median','The average','The maximum'],'The average is dragged towards the giant. The median is the person in the middle.'],['What does GROUP BY do?',['Puts matching rows together so you can total them','Sorts the rows','Removes duplicate rows'],'Sorting is ORDER BY. Grouping makes one result row for each group.'],['Ice cream sales and sunburn rise together. What can you conclude?',['They move together, and heat may drive both','Ice cream causes sunburn','Sunburn causes ice cream sales'],'Two things moving together is a clue, not a cause. Look for a third thing behind both.'],['You find 40 empty cells in a column. What comes first?',['Find out why they are empty','Replace them all with zero','Delete the column'],'Empty can mean zero, unknown or not recorded. Each one needs a different fix.'],['When a model “learns”, what is changing?',['Numbers inside it, nudged to reduce error','Its code rewrites itself','It stores every example word for word'],'You saw this twice: the tilt and height of the line, then 105 numbers in the network.'],['A model scores 99% on the data it was trained on. Is it good?',['You cannot tell until it meets new data','Yes, 99% is excellent','No, 99% is too low'],'It may have memorised the answers. Keep some data aside and test on that.'],['k-means finds 4 customer groups. Who decides what they mean?',['A person who looks at them','The algorithm names them','Nobody, the numbers are enough'],'The method finds shapes. Meaning comes from knowing the business.'],['A chatbot gives you a confident statistic. What do you do?',['Check it against a source','Trust it, it sounded sure','Ask it if it is sure'],'It produces likely words. Likely and true are often the same, but not always.']];
let qi = 0, score = 0;
function ask() { if (qi >= quiz.length) { $('qn').textContent = 'Finished'; $('q').textContent = `${score} out of ${quiz.length}`; $('why').textContent = score === quiz.length ? 'Every one. You are ready for week one.' : score > 5 ? 'Strong. Look again at the ones you missed and take it once more tomorrow.' : 'A good start. Replay the lessons above, then try again.'; $('opts').innerHTML = ''; $('qnext').textContent = 'Take it again'; $('qnext').hidden = false; return; }
  const [t, o] = quiz[qi]; $('qn').textContent = `Question ${qi + 1} of ${quiz.length}`; $('q').textContent = t; $('why').textContent = ''; $('qnext').hidden = true; $('opts').innerHTML = o.map((x, i) => [x, i]).sort(() => Math.random() - .5).map(([x, i]) => `<button data-i="${i}">${x}</button>`).join(''); }
$('opts').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const ok = b.dataset.i === '0'; score += ok; for (const x of $('opts').children) { x.disabled = true; if (x.dataset.i === '0') x.className = 'right'; } if (!ok) b.className = 'wrong'; $('why').textContent = (ok ? 'Yes. ' : 'Not quite. ') + quiz[qi][2]; $('qnext').textContent = qi === quiz.length - 1 ? 'See my score' : 'Next question'; $('qnext').hidden = false; $('qnext').focus({ preventScroll:true }); };
$('qnext').onclick = () => { if (qi >= quiz.length) { qi = score = 0; } else qi++; ask(); }; ask();

$('links').innerHTML = [['Kaggle Learn','https://www.kaggle.com/learn','Short hands-on courses in Python, pandas, SQL and machine learning'],['SQLBolt','https://sqlbolt.com','SQL lessons you type straight into the page'],['Khan Academy statistics','https://www.khanacademy.org/math/statistics-probability','Patient videos for every statistics idea in the plan'],['Elements of AI','https://www.elementsofai.com','What AI is and is not, with no coding'],['3Blue1Brown','https://www.3blue1brown.com','Look for the neural networks series: the clearest pictures of how networks learn'],['Google Machine Learning Crash Course','https://developers.google.com/machine-learning/crash-course','Where to go once week seven feels comfortable']].map(l => `<li><a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a><p>${l[2]}</p></li>`).join('');

progress(); scroll(); S.start?.();
document.fonts?.load('800 100px Unbounded').then(() => show('top')).catch(() => {});
window.__app = { query, scenes, tasks, show, state:() => ({ m, b0, rounds, active }) };
}
