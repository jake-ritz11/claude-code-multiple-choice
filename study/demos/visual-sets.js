// Visual question sets: every preview is a mock of what the option produces, so nothing has to be described in words.
// Loaded before the main script, which merges these into SETS and renders `kind:'mock'` options from their `h` markup.
(() => {
const P = { bg: '#faf9f5', ink: '#1f1e1d', sub: '#73726c', line: '#e3e0d6', a: '#2f5bea', b: '#d97757', c: '#1f7a4d', d: '#7a3e9d' };
const css = `
.vx{background:${P.bg};color:${P.ink};border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.45;display:flex;flex-direction:column;gap:7px;overflow:hidden;min-width:0}
.vx svg{display:block;width:100%;height:auto}
.vx .s{color:${P.sub};font-size:11px}
.vx .row{display:flex;gap:6px;align-items:center}
.vx .ph{background:#e9e5da;border-radius:4px}
.vx .btn{display:inline-flex;align-items:center;justify-content:center;padding:5px 11px;font-size:11.5px;font-weight:600;border-radius:6px;background:${P.a};color:#fff;white-space:nowrap}
.vx code{font:11px ui-monospace,monospace;background:#ece8dd;padding:1px 4px;border-radius:4px;color:${P.ink}}
.vx .stat{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.vx .stat div{background:#fff;border:1px solid ${P.line};border-radius:6px;padding:6px 8px}
.vx .stat b{display:block;font-size:16px;letter-spacing:-.02em}
.vx table{border-collapse:collapse;width:100%;font-size:11px}
.vx td,.vx th{padding:3px 4px;border-bottom:1px solid ${P.line};text-align:left;font-weight:400}
.vx th{color:${P.sub}}
.vx .track{height:22px;position:relative;border-radius:11px;background:#ece8dd}
.vx .track i{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:${P.a};animation:vxmove 1.6s infinite alternate}
@keyframes vxmove{to{left:calc(100% - 19px)}}
@keyframes vxshim{from{background-position:-160px 0}to{background-position:160px 0}}
@keyframes vxspin{to{transform:rotate(360deg)}}
@keyframes vxbar{from{width:0}to{width:100%}}
@keyframes vxup{0%,15%{transform:translateY(26px);opacity:0}35%,85%{transform:none;opacity:1}100%{transform:translateY(26px);opacity:0}}
@keyframes vxfade{0%,15%{opacity:0}35%,85%{opacity:1}100%{opacity:0}}
@keyframes vxpop{0%,15%{transform:scale(.6);opacity:0}30%{transform:scale(1.06);opacity:1}38%,85%{transform:none;opacity:1}100%{transform:scale(.6);opacity:0}}
.vx .sk{height:9px;border-radius:5px;background:linear-gradient(90deg,#e9e5da 0,#f4f1ea 50%,#e9e5da 100%) 0 0/160px 100%;animation:vxshim 1.2s linear infinite}
@media(prefers-reduced-motion:reduce){.vx,.vx *{animation:none!important}}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const vx = (inner, style = '') => `<div class="vx" style="${style}">${inner}</div>`;
const lines = (n, w = [100, 92, 96, 70]) => Array.from({ length: n }, (_, i) => `<div class="ph" style="height:6px;width:${w[i % w.length]}%"></div>`).join('');

// Line chart; a series with dash:1 is drawn dashed (used for "now").
function lineChart(series, { max, w = 260, h = 112, labels = 0, legend = '' } = {}) {
  const n = series[0].p.length, mx = max || Math.max(...series.flatMap((s) => s.p)), L = 8, R = labels ? 58 : 8;
  const X = (i) => L + (i * (w - L - R)) / (n - 1), Y = (v) => h - 12 - (v / mx) * (h - 22);
  const grid = [0.25, 0.5, 0.75, 1].map((f) => `<line x1="${L}" x2="${w - R}" y1="${Y(mx * f)}" y2="${Y(mx * f)}" stroke="${P.line}"/>`).join('');
  const path = (s) => `<path d="${s.p.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}" fill="none" stroke="${s.c}" stroke-width="${s.dash ? 1.5 : 2.2}" ${s.dash ? 'stroke-dasharray="4 3"' : ''} stroke-linejoin="round"/>`;
  const ends = labels ? series.map((s) => `<text x="${X(n - 1) + 5}" y="${Y(s.p[n - 1]) + 4}" font-size="10" fill="${s.c}" font-weight="600">${esc(s.n)}</text>`).join('') : '';
  return `<svg viewBox="0 0 ${w} ${h}">${grid}<line x1="${L}" x2="${w - R}" y1="${h - 12}" y2="${h - 12}" stroke="${P.sub}" stroke-opacity=".5"/>${series.map(path).join('')}${ends}</svg>${legend}`;
}
function areaChart(p, c) {
  const w = 260, h = 112, mx = Math.max(...p), X = (i) => 8 + (i * 244) / (p.length - 1), Y = (v) => h - 12 - (v / mx) * (h - 22);
  const d = p.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
  return `<svg viewBox="0 0 ${w} ${h}"><path d="${d}L${X(p.length - 1)} ${h - 12}L8 ${h - 12}Z" fill="${c}" fill-opacity=".18"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2"/><line x1="8" x2="252" y1="${h - 12}" y2="${h - 12}" stroke="${P.sub}" stroke-opacity=".5"/></svg>`;
}
function barChart(p, c) {
  const w = 260, h = 112, mx = Math.max(...p), bw = 244 / p.length;
  return `<svg viewBox="0 0 ${w} ${h}">${p.map((v, i) => { const bh = (v / mx) * (h - 22); return `<rect x="${8 + i * bw + 2}" y="${h - 12 - bh}" width="${bw - 4}" height="${bh}" rx="2" fill="${c}"/>`; }).join('')}<line x1="8" x2="252" y1="${h - 12}" y2="${h - 12}" stroke="${P.sub}" stroke-opacity=".5"/></svg>`;
}
const legendRow = (s) => `<div class="row" style="flex-wrap:wrap;gap:10px">${s.map((x) => `<span class="row" style="gap:4px"><i style="width:9px;height:9px;border-radius:2px;background:${x.c}"></i>${esc(x.n)}</span>`).join('')}</div>`;

// A small word diff: removed words struck, new words highlighted.
const wdiff = (a, b) => { const A = a.split(' '), B = b.split(' '), keep = new Set(A.filter((x) => B.includes(x))); return A.filter((x) => !keep.has(x)).map((x) => `<s style="color:#b3261e">${esc(x)}</s>`).join(' ') + ' ' + B.map((x) => (keep.has(x) ? esc(x) : `<b style="background:#e6f4ea;color:#1e7a3c;font-weight:500;border-radius:3px;padding:0 2px">${esc(x)}</b>`)).join(' '); };

// Contrast of two hex colors, WCAG formula.
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return ((x + 0.05) / (y + 0.05)).toFixed(1); };

const ctx = (files, n = 'Four') => `<p class="dim">Read ${files.map((f) => `<code>${f}</code>`).join(', ')}</p><p>${n} decisions before I start. Each preview shows what that option looks like.</p>`;

/* ---------- Charts ---------- */
const NOW_XP = [100, 150, 225, 340, 510, 760, 1140, 1710, 2560, 3840];
const xp = (p, c, same) => vx(lineChart(same ? [{ p, c, n: 'Now' }] : [{ p: NOW_XP, c: P.sub, dash: 1, n: 'Now' }, { p, c, n: 'This option' }], { max: 3840 }) + `<div class="row s" style="justify-content:space-between"><span>Level 1</span><span>Level 10: ${same ? '3,840' : `<s>3,840</s> → <b style="color:${P.ink}">${p[9].toLocaleString('en-US')}</b>`} XP</span></div>` + (same ? '' : `<div class="row s" style="gap:12px"><span class="row" style="gap:4px"><i style="width:12px;border-top:1.5px dashed ${P.sub}"></i>Now</span><span class="row" style="gap:4px"><i style="width:12px;border-top:2px solid ${c}"></i>This option</span></div>`));
const SIGN = [120, 135, 160, 150, 190, 230, 260, 240, 300, 340, 380, 420];
const signTable = vx(`<table><tr><th>Month</th><th>Signups</th></tr>${[['Sep', 300], ['Oct', 340], ['Nov', 380], ['Dec', 420]].map(([m, v]) => `<tr><td>${m}</td><td>${v}</td></tr>`).join('')}</table><span class="s">8 more rows above</span>`);
const S3 = [{ n: 'Web', p: [40, 48, 55, 60, 72, 80, 92, 101] }, { n: 'iOS', p: [20, 26, 35, 41, 46, 58, 66, 79] }, { n: 'Android', p: [10, 14, 18, 26, 30, 33, 41, 47] }];
const withC = (cs) => S3.map((s, i) => ({ ...s, c: cs[i] }));
const legendChart = (pos) => {
  const s = withC([P.a, P.b, P.c]);
  if (pos === 'direct') return vx(lineChart(s, { labels: 1 }));
  if (pos === 'top') return vx(legendRow(s) + lineChart(s));
  return vx(`<div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center"><div>${lineChart(s)}</div><div style="display:flex;flex-direction:column;gap:4px">${s.map((x) => `<span class="row" style="gap:4px"><i style="width:9px;height:9px;border-radius:2px;background:${x.c}"></i>${x.n}</span>`).join('')}</div></div>`);
};
const palChart = (cs, note) => vx(legendRow(withC(cs)) + lineChart(withC(cs)) + `<span class="s">${note}</span>`);

const charts = {
  label: 'Charts',
  user: 'Make the stats dashboard easier to read.',
  ctx: ctx(['dashboard/Stats.tsx', 'game/levels.ts']),
  qs: [
    { kind: 'mock', kn: 'Graph → old vs new curve', why: 'Both curves on one chart: today dashed, this option solid, and the number that changes most.', q: 'How fast should the XP needed per level grow?', opts: [
      { l: 'Gentle curve', d: 'Early levels quicker, late levels still a climb', rec: 1, h: xp([100, 283, 520, 800, 1118, 1470, 1852, 2263, 2700, 3162], P.a), t: 'xp(level) = 100 * level^1.5' },
      { l: 'Linear', d: 'Every level costs 300 more than the last', h: xp([300, 600, 900, 1200, 1500, 1800, 2100, 2400, 2700, 3000], P.c), t: 'xp(level) = 300 * level' },
      { l: 'Steep early', d: 'A hard start that flattens out', h: xp([400, 800, 1100, 1350, 1550, 1700, 1820, 1920, 2000, 2060], P.d), t: 'xp(level) = 2100 * (1 - 0.82^level)' },
      { l: 'Keep current', d: 'Each level costs 1.5 times the last', same: 1, h: xp(NOW_XP, P.sub, 1), t: 'xp(level) = 100 * 1.5^(level - 1)' }] },
    { kind: 'mock', kn: 'Chart type → the chart', why: 'The same twelve months drawn each way.', q: 'Which chart should show monthly signups?', opts: [
      { l: 'Bars', d: 'Easy to compare one month with another', rec: 1, h: vx(barChart(SIGN, P.a) + '<span class="s">Jan – Dec, signups a month</span>'), t: 'type: "bar"' },
      { l: 'Line', d: 'Shows the trend first', h: vx(lineChart([{ p: SIGN, c: P.a }]) + '<span class="s">Jan – Dec, signups a month</span>'), t: 'type: "line"' },
      { l: 'Area', d: 'The trend, with weight under it', h: vx(areaChart(SIGN, P.a) + '<span class="s">Jan – Dec, signups a month</span>'), t: 'type: "area"' },
      { l: 'Keep the table', d: 'Exact numbers, no picture', same: 1, h: signTable, t: 'type: "table"' }] },
    { kind: 'mock', kn: 'Legend → placed on the chart', why: 'The same chart with the legend in each place.', q: 'Where should the chart legend go?', opts: [
      { l: 'Label the lines', d: 'Names sit at the end of each line', rec: 1, h: legendChart('direct'), t: 'legend: false, labels: "end"' },
      { l: 'Legend on top', d: 'A row of keys above the chart', h: legendChart('top'), t: 'legend: "top"' },
      { l: 'Keep it on the right', d: 'A column of keys beside the chart', same: 1, h: legendChart('right'), t: 'legend: "right"' }] },
    { kind: 'mock', kn: 'Palette → applied to the chart', why: 'Each palette on the real chart, with a note on who can tell the lines apart.', q: 'Which colors for the three series?', opts: [
      { l: 'Distinct hues', d: 'Blue, orange and green', rec: 1, h: palChart([P.a, P.b, P.c], 'Tells apart for the common color blindnesses'), t: '#2f5bea, #d97757, #1f7a4d' },
      { l: 'Shades of blue', d: 'One hue, three steps', h: palChart(['#1b3a99', '#2f5bea', '#9db3f5'], 'Calm, but the middle and light lines are close'), t: '#1b3a99, #2f5bea, #9db3f5' },
      { l: 'Brand and greys', d: 'Web stands out, the rest step back', h: palChart([P.b, '#55534e', '#aaa79e'], 'Draws the eye to one series'), t: '#d97757, #55534e, #aaa79e' },
      { l: 'Keep current', d: 'Red, green and yellow', same: 1, h: palChart(['#e53935', '#43a047', '#f2c200'], 'Red and green look alike to about 1 in 12 men'), t: '#e53935, #43a047, #f2c200' }] },
  ],
};

/* ---------- Type ---------- */
const TXT = 'I rebuilt the card from screenshots, then gave its preview box a job: show what each choice changes.';
const typo = (hf, bf, hw = 650, extra = '') => vx(`<div style="font:${hw} 19px/1.2 ${hf};letter-spacing:-.01em">Recent work</div><div style="font:400 12.5px/1.55 ${bf};color:#3d3c38">${TXT}</div>${extra}`);
const SANS = 'Inter,ui-sans-serif,system-ui,sans-serif', SERIF = 'Georgia,"Times New Roman",serif', MONO = 'ui-monospace,Menlo,monospace';
const bodySize = (px, cpl) => vx(`<div style="font:400 ${px}px/1.55 ${SANS};color:#3d3c38">${TXT}</div><span class="s">${px}px · about ${cpl} characters a line in the post column</span>`);
const lh = (v) => vx(`<div style="font:400 12.5px/${v} ${SANS};color:#3d3c38">${TXT} ${TXT}</div><span class="s">line-height ${v}</span>`);
const type = {
  label: 'Type',
  user: 'Pick fonts and text sizes for the blog.',
  ctx: ctx(['styles/type.css', 'pages/post.tsx']),
  qs: [
    { kind: 'mock', kn: 'Fonts → set in a real paragraph', why: 'A heading and a paragraph set in each pairing.', q: 'Which fonts for headings and body?', now: typo('Arial,sans-serif', 'Arial,sans-serif', 700), opts: [
      { l: 'Sans throughout', d: 'Inter for both, quiet and even', rec: 1, h: typo(SANS, SANS), t: 'heading: Inter; body: Inter' },
      { l: 'Serif headings', d: 'Georgia headings over Inter text', h: typo(SERIF, SANS, 600), t: 'heading: Georgia; body: Inter' },
      { l: 'Mono accents', d: 'Monospace headings, sans body', h: typo(MONO, SANS, 600), t: 'heading: ui-monospace; body: Inter' },
      { l: 'Keep current', d: 'Arial for both', same: 1, h: typo('Arial,sans-serif', 'Arial,sans-serif', 700), t: 'heading: Arial; body: Arial' }] },
    { kind: 'mock', kn: 'Size → set at that size', why: 'The paragraph at each size, with how long the lines run.', q: 'How big should body text be?', now: bodySize(15, 84), opts: [
      { l: '17px', d: 'Comfortable on a laptop, lines near 70 characters', rec: 1, h: bodySize(17, 72), t: 'font-size: 17px' },
      { l: '16px', d: 'The browser default', h: bodySize(16, 78), t: 'font-size: 16px' },
      { l: '19px', d: 'Large and relaxed, fewer words a line', h: bodySize(19, 64), t: 'font-size: 19px' },
      { l: 'Keep 15px', d: 'Small; lines run long', same: 1, h: bodySize(15, 84), t: 'font-size: 15px' }] },
    { kind: 'mock', kn: 'Line height → set in two paragraphs', why: 'Two paragraphs at each line height.', q: 'What line height for posts?', now: lh(1.3), opts: [
      { l: '1.6', d: 'Room between lines without drifting apart', rec: 1, h: lh(1.6), t: 'line-height: 1.6' },
      { l: '1.45', d: 'Tighter, more text per screen', h: lh(1.45), t: 'line-height: 1.45' },
      { l: '1.8', d: 'Airy, slower to read', h: lh(1.8), t: 'line-height: 1.8' },
      { l: 'Keep 1.3', d: 'Lines close together', same: 1, h: lh(1.3), t: 'line-height: 1.3' }] },
    { kind: 'mock', kn: 'Weight → the heading set', why: 'The heading at each weight over the same paragraph.', q: 'How heavy should headings be?', now: typo(SANS, SANS, 900), opts: [
      { l: 'Semibold', d: 'Clear without shouting', rec: 1, h: typo(SANS, SANS, 600), t: 'font-weight: 600' },
      { l: 'Bold', d: 'Strong, the usual heading', h: typo(SANS, SANS, 700), t: 'font-weight: 700' },
      { l: 'Regular, larger', d: 'Size does the work', h: vx(`<div style="font:400 23px/1.15 ${SANS};letter-spacing:-.02em">Recent work</div><div style="font:400 12.5px/1.55 ${SANS};color:#3d3c38">${TXT}</div>`), t: 'font-weight: 400; font-size: 23px' },
      { l: 'Keep black', d: 'The heaviest weight', same: 1, h: typo(SANS, SANS, 900), t: 'font-weight: 900' }] },
  ],
};

/* ---------- Layout ---------- */
const ROWS = ['Name', 'Email', 'Theme', 'Notifications', 'Language', 'Privacy', 'Billing', 'Sign out'];
const dens = (pad, fit) => vx(`<div style="height:112px;overflow:hidden;border:1px solid ${P.line};border-radius:6px;background:#fff">${ROWS.map((r) => `<div class="row" style="justify-content:space-between;padding:${pad}px 10px;border-bottom:1px solid ${P.line}"><span>${r}</span><span class="s">›</span></div>`).join('')}</div><span class="s">${fit} rows fit before scrolling</span>`);
const field = (l) => `<div style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="s">${l}</span><div style="height:16px;border:1px solid ${P.line};border-radius:4px;background:#fff"></div></div>`;
const form = (kind) => {
  if (kind === 'one') return vx(['Name', 'Email', 'Company', 'Role'].map(field).join('') + '<span class="btn" style="align-self:flex-start">Save</span>');
  if (kind === 'two') return vx(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${['Name', 'Email', 'Company', 'Role'].map(field).join('')}</div><span class="btn" style="align-self:flex-start">Save</span>`);
  return vx(['Name', 'Email', 'Company', 'Role'].map((l) => `<div style="display:grid;grid-template-columns:52px 1fr;gap:6px;align-items:center"><span class="s">${l}</span><div style="height:16px;border:1px solid ${P.line};border-radius:4px;background:#fff"></div></div>`).join('') + '<span class="btn" style="align-self:flex-end">Save</span>');
};
const save = (where) => {
  const top = where === 'top' ? '<div class="row" style="justify-content:space-between"><b>Settings</b><span class="btn">Save</span></div>' : '<b>Settings</b>';
  const body = `<div style="display:flex;flex-direction:column;gap:5px">${lines(5)}</div>`;
  const end = where === 'end' ? '<div class="s" style="text-align:center">… scroll …</div><span class="btn" style="align-self:flex-start">Save</span>' : '';
  const bar = where === 'bar' ? `<div class="row" style="justify-content:flex-end;gap:6px;border-top:1px solid ${P.line};margin:2px -12px -10px;padding:7px 12px;background:#fff"><span class="s">Unsaved changes</span><span class="btn">Save</span></div>` : '';
  return vx(top + body + end + bar, 'height:150px;justify-content:space-between');
};
const nav = (kind) => {
  const item = (on) => `<div style="height:6px;border-radius:3px;background:${on ? P.a : '#d8d3c6'};width:${on ? 80 : 64}%"></div>`;
  const content = `<div style="flex:1;display:flex;flex-direction:column;gap:5px;padding:8px">${lines(4)}</div>`;
  if (kind === 'side') return vx(`<div style="display:flex;height:112px;border:1px solid ${P.line};border-radius:6px;background:#fff"><div style="width:30%;border-right:1px solid ${P.line};padding:8px 6px;display:flex;flex-direction:column;gap:8px">${[1, 0, 0, 0, 0].map(item).join('')}</div>${content}</div><span class="s">Room for many sections</span>`);
  if (kind === 'top') return vx(`<div style="display:flex;flex-direction:column;height:112px;border:1px solid ${P.line};border-radius:6px;background:#fff"><div class="row" style="gap:10px;padding:6px 8px;border-bottom:1px solid ${P.line}">${['General', 'Account', 'Billing'].map((t, i) => `<span style="${i ? 'color:' + P.sub : 'font-weight:600;color:' + P.a}">${t}</span>`).join('')}</div>${content}</div><span class="s">Fits three to five sections</span>`);
  return vx(`<div style="display:flex;flex-direction:column;height:112px;border:1px solid ${P.line};border-radius:6px;background:#fff">${content}<div class="row" style="justify-content:space-around;padding:6px;border-top:1px solid ${P.line}">${[1, 0, 0, 0].map((on) => `<i style="width:14px;height:14px;border-radius:4px;background:${on ? P.a : '#d8d3c6'}"></i>`).join('')}</div></div><span class="s">Thumb reach on a phone</span>`);
};
const layout = {
  label: 'Layout',
  user: 'Tidy up the settings screen.',
  ctx: ctx(['pages/settings.tsx', 'components/Form.tsx']),
  qs: [
    { kind: 'mock', kn: 'Density → the list at that spacing', why: 'The same list at each spacing, and how much of it fits.', q: 'How dense should the settings list be?', now: dens(3, 8), opts: [
      { l: 'Comfortable', d: 'Easy to tap, most rows still fit', rec: 1, h: dens(6, 5), t: 'row padding: 6px' },
      { l: 'Spacious', d: 'Calm, fewer rows at once', h: dens(10, 4), t: 'row padding: 10px' },
      { l: 'Keep compact', d: 'Everything visible, small targets', same: 1, h: dens(3, 8), t: 'row padding: 3px' }] },
    { kind: 'mock', kn: 'Form → the form laid out', why: 'The same four fields in each layout.', q: 'How should the profile form lay out?', now: form('two'), opts: [
      { l: 'One column', d: 'Top to bottom, fastest to fill in', rec: 1, h: form('one'), t: 'columns: 1' },
      { l: 'Labels on the left', d: 'Shorter, easy to scan', h: form('left'), t: 'labels: "left"' },
      { l: 'Keep two columns', d: 'Compact, eyes zigzag', same: 1, h: form('two'), t: 'columns: 2' }] },
    { kind: 'mock', kn: 'Placement → the screen with it', why: 'The screen with Save in each place.', q: 'Where should Save sit?', now: save('end'), opts: [
      { l: 'Sticky bar', d: 'Always in view once something changes', rec: 1, h: save('bar'), t: 'save: sticky footer' },
      { l: 'Top right', d: 'Next to the title', h: save('top'), t: 'save: header' },
      { l: 'Keep at the end', d: 'After the last field', same: 1, h: save('end'), t: 'save: end of form' }] },
    { kind: 'mock', kn: 'Navigation → the app frame', why: 'The app frame with each kind of navigation.', q: 'How should people move between settings sections?', now: nav('top'), opts: [
      { l: 'Sidebar', d: 'A list on the left', rec: 1, h: nav('side'), t: 'nav: sidebar' },
      { l: 'Bottom tabs', d: 'Icons along the bottom', h: nav('bottom'), t: 'nav: bottom tabs' },
      { l: 'Keep top tabs', d: 'Tabs under the title', same: 1, h: nav('top'), t: 'nav: top tabs' }] },
  ],
};

/* ---------- Components ---------- */
const ICONS = [
  'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z',
  'M10.5 3a7.5 7.5 0 015.9 12.1l4.3 4.3-1.4 1.4-4.3-4.3A7.5 7.5 0 1110.5 3z',
  'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  'M12 3a6 6 0 016 6v4l2 3H4l2-3V9a6 6 0 016-6zm-2 15h4a2 2 0 01-4 0z',
  'M12 2l2.2 2.6 3.4-.4.6 3.4 3 1.6-1.4 3.1 1.4 3.1-3 1.6-.6 3.4-3.4-.4L12 22l-2.2-2.6-3.4.4-.6-3.4-3-1.6L4.2 12 2.8 8.9l3-1.6.6-3.4 3.4.4z'];
const iconRow = (style) => vx(`<div class="row" style="justify-content:space-around;padding:8px 0">${ICONS.map((d) => {
  const a = style === 'out' ? `fill="none" stroke="${P.ink}" stroke-width="1.7"` : style === 'fill' ? `fill="${P.ink}"` : `fill="${P.a}" fill-opacity=".25" stroke="${P.a}" stroke-width="1.7"`;
  return `<svg viewBox="0 0 24 24" style="width:24px;height:24px" stroke-linejoin="round"><path d="${d}" ${a}/></svg>`;
}).join('')}</div><span class="s">Home, Search, Saved, Alerts, Settings</span>`);
const shape = (r) => vx(`<div style="background:#fff;border:1px solid ${P.line};border-radius:${r === 99 ? 14 : r}px;padding:9px;display:flex;flex-direction:column;gap:6px"><div class="ph" style="height:34px;border-radius:${r === 99 ? 10 : Math.max(0, r - 3)}px"></div><b>Project title</b><span class="btn" style="align-self:flex-start;border-radius:${r}px">Open</span></div><span class="s">radius ${r === 99 ? 'full' : r + 'px'}</span>`);
const cardStyle = (k) => { const st = k === 'border' ? `border:1px solid ${P.line};background:#fff` : k === 'shadow' ? 'background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.06),0 4px 12px rgba(0,0,0,.08)' : k === 'heavy' ? 'background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.28)' : 'background:#ece8dd'; return vx(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${[0, 1].map(() => `<div style="${st};border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:5px"><div class="ph" style="height:26px"></div>${lines(2)}</div>`).join('')}</div>`, 'padding:12px'); };
const btnStyle = (k) => { const s = k === 'solid' ? `background:${P.a};color:#fff` : k === 'outline' ? `background:transparent;color:${P.a};box-shadow:inset 0 0 0 1.5px ${P.a}` : k === 'soft' ? `background:#e3e9fd;color:#1b3a99` : `background:linear-gradient(#5b7ff0,#2f5bea);color:#fff;box-shadow:0 2px 0 #1b3a99`; return vx(`<div class="row" style="gap:8px;padding:6px 0"><span class="btn" style="${s}">Save changes</span><span class="btn" style="background:transparent;color:${P.sub}">Cancel</span></div>`); };
const components = {
  label: 'Components',
  user: 'Restyle the buttons, cards and icons.',
  ctx: ctx(['components/Icon.tsx', 'components/Card.tsx', 'components/Button.tsx']),
  qs: [
    { kind: 'mock', kn: 'Icons → drawn in that style', why: 'The same five icons drawn in each style.', q: 'Which icon style for the toolbar?', now: iconRow('fill'), opts: [
      { l: 'Outline', d: 'Light lines, quiet in a busy toolbar', rec: 1, h: iconRow('out'), t: 'icons: outline, 1.7px stroke' },
      { l: 'Duotone', d: 'Tinted fill with an outline', h: iconRow('duo'), t: 'icons: duotone' },
      { l: 'Keep filled', d: 'Solid shapes', same: 1, h: iconRow('fill'), t: 'icons: filled' }] },
    { kind: 'mock', kn: 'Radius → on a card and button', why: 'A card and its button at each corner radius.', q: 'How round should corners be?', now: shape(0), opts: [
      { l: '8px', d: 'Soft, still structured', rec: 1, h: shape(8), t: 'border-radius: 8px' },
      { l: '14px', d: 'Friendly and round', h: shape(14), t: 'border-radius: 14px' },
      { l: 'Pill buttons', d: 'Fully round buttons, round cards', h: shape(99), t: 'border-radius: 9999px' },
      { l: 'Keep square', d: 'Sharp corners', same: 1, h: shape(0), t: 'border-radius: 0' }] },
    { kind: 'mock', kn: 'Card → two cards side by side', why: 'Two cards in each style.', q: 'How should cards stand off the page?', now: cardStyle('heavy'), opts: [
      { l: 'Border', d: 'A hairline, flat and clean', rec: 1, h: cardStyle('border'), t: 'border: 1px solid #e3e0d6' },
      { l: 'Soft shadow', d: 'Lifted slightly', h: cardStyle('shadow'), t: 'box-shadow: 0 4px 12px rgb(0 0 0 / .08)' },
      { l: 'Filled', d: 'A tint, no edge', h: cardStyle('fill'), t: 'background: #ece8dd' },
      { l: 'Keep heavy shadow', d: 'Floats high off the page', same: 1, h: cardStyle('heavy'), t: 'box-shadow: 0 8px 24px rgb(0 0 0 / .28)' }] },
    { kind: 'mock', kn: 'Button → the button pair', why: 'The main button beside Cancel in each style.', q: 'Which style for the main button?', now: btnStyle('glossy'), opts: [
      { l: 'Solid', d: 'Clearly the main action', rec: 1, h: btnStyle('solid'), t: 'variant: solid' },
      { l: 'Soft', d: 'Tinted, less weight', h: btnStyle('soft'), t: 'variant: soft' },
      { l: 'Outline', d: 'Light, for busy screens', h: btnStyle('outline'), t: 'variant: outline' },
      { l: 'Keep glossy', d: 'Gradient with a bevel', same: 1, h: btnStyle('glossy'), t: 'variant: glossy' }] },
  ],
};

/* ---------- Architecture ---------- */
const box = (x, y, w, label, hl) => `<rect x="${x}" y="${y}" width="${w}" height="26" rx="5" fill="${hl ? '#e3e9fd' : '#fff'}" stroke="${hl ? P.a : P.line}"/><text x="${x + w / 2}" y="${y + 17}" font-size="10.5" text-anchor="middle" fill="${P.ink}">${label}</text>`;
const arrow = (x1, y1, x2, y2, label) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${P.sub}" stroke-width="1.3" marker-end="url(#vxa)"/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" font-size="9" text-anchor="middle" fill="${P.sub}">${label}</text>` : ''}`;
const defs = `<defs><marker id="vxa" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="${P.sub}"/></marker></defs>`;
const diagram = (k) => {
  let s;
  if (k === 'cache') s = box(4, 30, 56, 'App') + arrow(62, 43, 96, 43) + box(98, 30, 62, 'Cache', 1) + arrow(162, 43, 196, 43, 'miss') + box(198, 30, 56, 'API') + `<text x="129" y="76" font-size="9.5" text-anchor="middle" fill="${P.c}">hit: about 5 ms</text>`;
  else if (k === 'edge') s = box(4, 30, 56, 'App') + arrow(62, 43, 96, 43) + box(98, 30, 62, 'Edge fn', 1) + arrow(162, 43, 196, 43) + box(198, 30, 56, 'API') + `<text x="129" y="76" font-size="9.5" text-anchor="middle" fill="${P.sub}">runs near the user, adds a hop</text>`;
  else s = box(4, 30, 56, 'App') + arrow(62, 43, 196, 43, 'every request') + box(198, 30, 56, 'API') + `<text x="129" y="76" font-size="9.5" text-anchor="middle" fill="${P.b}">about 180 ms each time</text>`;
  return vx(`<svg viewBox="0 0 258 86">${defs}${s}</svg>`);
};
const tree = (where) => {
  const n = (x, y, l, k) => box(x, y, 64, l, where === k);
  const e = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${P.line}" stroke-width="1.3"/>`;
  // Lines first, so every box sits on top of the lines that meet it.
  const s = e(131, 32, 52, 52) + e(131, 32, 182, 52) + e(182, 78, 142, 98) + e(182, 78, 222, 98) + n(99, 6, 'App', 'store') + n(20, 52, 'Header', 'none') + n(150, 52, where === 'ctx' ? 'Provider' : 'Projects', 'ctx') + n(110, 98, 'Card', 'local') + n(190, 98, 'Filter', 'local');
  const note = { local: 'Each component keeps its own; passed down by props', ctx: 'One provider above the cards; any child can read it', store: 'A global store at the top; read from anywhere' }[where];
  return vx(`<svg viewBox="0 0 262 130">${s}</svg><span class="s">${note}</span><span class="s row" style="gap:5px"><i style="width:10px;height:10px;flex:none;background:#e3e9fd;border:1px solid ${P.a};border-radius:2px"></i>Holds the filter state</span>`);
};
const timeline = (k) => {
  const reqs = k === 'par' ? [[0, 120], [0, 160], [0, 90]] : k === 'wf' ? [[0, 120], [120, 160], [280, 90]] : [[-140, 120], [-140, 160], [0, 90]];
  const end = Math.max(...reqs.map(([a, b]) => a + b)), scale = 200 / 380;
  const rows = reqs.map(([a, b], i) => `<text x="0" y="${18 + i * 20}" font-size="9.5" fill="${P.sub}">${['/projects', '/user', '/stats'][i]}</text><rect x="${60 + Math.max(0, a) * scale + (a < 0 ? 0 : 0)}" y="${9 + i * 20}" width="${(a < 0 ? b + a > 0 ? b + a : 2 : b) * scale}" height="11" rx="3" fill="${a < 0 ? '#c9d6fa' : P.a}"/>`).join('');
  const click = k === 'pre' ? `<line x1="60" x2="60" y1="4" y2="66" stroke="${P.b}" stroke-dasharray="3 2"/><text x="62" y="76" font-size="9" fill="${P.b}">click</text>` : '';
  return vx(`<svg viewBox="0 0 262 80">${rows}${click}<line x1="60" x2="262" y1="66" y2="66" stroke="${P.line}"/></svg><span class="s">Page ready after <b style="color:${P.ink}">${end} ms</b>${k === 'pre' ? ' from the click (the rest loaded on hover)' : ''}</span>`);
};
const pager = (k) => {
  const list = `<div style="display:flex;flex-direction:column;gap:5px">${[0, 1, 2].map(() => `<div class="row" style="background:#fff;border:1px solid ${P.line};border-radius:5px;padding:5px"><i class="ph" style="width:22px;height:16px"></i><div style="flex:1">${lines(1, [70])}</div></div>`).join('')}</div>`;
  const foot = k === 'more' ? '<span class="btn" style="align-self:center;background:#ece8dd;color:#1f1e1d">Load 20 more</span>' : k === 'inf' ? `<div class="row s" style="justify-content:center;gap:6px"><i style="width:12px;height:12px;border:2px solid ${P.line};border-top-color:${P.a};border-radius:50%;animation:vxspin .8s linear infinite"></i>Loading as you scroll</div>` : `<div class="row" style="justify-content:center;gap:4px">${['‹', '1', '2', '3', '…', '9', '›'].map((x, i) => `<span style="min-width:18px;text-align:center;padding:2px 4px;border-radius:4px;${i === 1 ? `background:${P.a};color:#fff` : ''}">${x}</span>`).join('')}</div>`;
  return vx(list + foot);
};
const arch = {
  label: 'Architecture',
  user: 'Speed up the projects page.',
  ctx: ctx(['api/projects.ts', 'state/filters.ts', 'pages/projects.tsx']),
  qs: [
    { kind: 'mock', kn: 'Architecture → boxes and arrows', why: 'Each option as a diagram, with what a request costs.', stack: 1, q: 'How should the app reach the projects API?', now: diagram('direct'), opts: [
      { l: 'Through a cache', d: 'Repeat requests never reach the API', rec: 1, h: diagram('cache'), t: 'App → Cache → API' },
      { l: 'Edge function', d: 'A function near the user calls the API', h: diagram('edge'), t: 'App → Edge fn → API' },
      { l: 'Keep direct', d: 'Every request goes to the API', same: 1, h: diagram('direct'), t: 'App → API' }] },
    { kind: 'mock', kn: 'State → where it lives in the tree', why: 'The component tree with the part that holds the state marked.', stack: 1, q: 'Where should the filter state live?', now: tree('local'), opts: [
      { l: 'Context', d: 'One provider above the cards', rec: 1, h: tree('ctx'), t: 'FilterContext in Projects' },
      { l: 'Global store', d: 'Readable from anywhere in the app', h: tree('store'), t: 'useStore() at the App root' },
      { l: 'Keep local', d: 'Each component holds its own', same: 1, h: tree('local'), t: 'useState in Card and Filter' }] },
    { kind: 'mock', kn: 'Loading → a request timeline', why: 'The three requests on a timeline, and when the page is ready.', stack: 1, q: 'How should the page load its data?', now: timeline('wf'), opts: [
      { l: 'In parallel', d: 'All three requests at once', rec: 1, h: timeline('par'), t: 'Promise.all([projects, user, stats])' },
      { l: 'Prefetch on hover', d: 'Start loading when the link is hovered', h: timeline('pre'), t: 'prefetch on link hover' },
      { l: 'Keep one after another', d: 'Each waits for the last', same: 1, h: timeline('wf'), t: 'await projects; await user; await stats' }] },
    { kind: 'mock', kn: 'Paging → the end of the list', why: 'The bottom of the list with each way to see more.', q: 'How should people see more projects?', now: pager('pages'), opts: [
      { l: 'Load more button', d: 'People choose when to load', rec: 1, h: pager('more'), t: 'pagination: "load-more"' },
      { l: 'Infinite scroll', d: 'Loads as you reach the end', h: pager('inf'), t: 'pagination: "infinite"' },
      { l: 'Keep numbered pages', d: 'Jump to any page', same: 1, h: pager('pages'), t: 'pagination: "pages"' }] },
  ],
};

/* ---------- Motion ---------- */
const EASE = { out: 'cubic-bezier(.2,.8,.2,1)', lin: 'linear', spring: 'cubic-bezier(.34,1.56,.64,1)', in: 'cubic-bezier(.6,0,.9,.4)' };
const curve = (k) => { const m = EASE[k].match(/[\d.]+/g); const [a, b, c, d] = m ? m.map(Number) : [0, 0, 1, 1]; const X = (v) => 6 + v * 60, Y = (v) => 66 - v * 56; return `<svg viewBox="0 0 72 74" style="width:72px;flex:none"><rect x="6" y="10" width="60" height="56" fill="none" stroke="${P.line}"/><path d="M${X(0)} ${Y(0)}C${X(a)} ${Y(b)} ${X(c)} ${Y(d)} ${X(1)} ${Y(1)}" fill="none" stroke="${P.a}" stroke-width="2"/></svg>`; };
const ease = (k) => vx(`<div class="row" style="gap:10px">${curve(k)}<div style="flex:1;display:flex;flex-direction:column;gap:6px"><div class="track"><i style="animation-timing-function:${EASE[k]}"></i></div><span class="s">${EASE[k]}</span></div></div>`);
const loading = (k) => {
  const card = (inner) => `<div style="background:#fff;border:1px solid ${P.line};border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:6px;height:74px;justify-content:center">${inner}</div>`;
  if (k === 'skel') return vx(card(`<div class="row"><div class="sk" style="width:26px;height:26px;border-radius:50%"></div><div style="flex:1;display:flex;flex-direction:column;gap:5px"><div class="sk" style="width:60%"></div><div class="sk" style="width:90%"></div></div></div><div class="sk" style="width:80%"></div>`) + '<span class="s">The shape of the content, shimmering</span>');
  if (k === 'spin') return vx(card(`<i style="align-self:center;width:20px;height:20px;border:2.5px solid ${P.line};border-top-color:${P.a};border-radius:50%;animation:vxspin .8s linear infinite"></i>`) + '<span class="s">A spinner until it all arrives</span>');
  if (k === 'bar') return vx(card(`<div style="height:4px;border-radius:2px;background:#ece8dd;overflow:hidden"><i style="display:block;height:100%;background:${P.a};animation:vxbar 1.8s ease-out infinite"></i></div><span class="s" style="text-align:center">Loading projects…</span>`) + '<span class="s">A bar across the top of the card</span>');
  return vx(card('<span class="s" style="text-align:center">(blank until loaded)</span>') + '<span class="s">Nothing shows, then everything pops in</span>');
};
const menuOpen = (ms, id) => { const f = Math.max(1, Math.round((ms / 1800) * 100)); return vx(`<style>@keyframes vxo${id}{0%{transform:scaleY(0);opacity:0}${f}%{transform:scaleY(1);opacity:1}70%{transform:scaleY(1);opacity:1}${Math.min(99, 70 + f)}%,100%{transform:scaleY(0);opacity:0}}</style><div style="height:96px;position:relative"><span class="btn" style="background:#ece8dd;color:${P.ink}">Menu ▾</span><div style="position:absolute;top:30px;left:0;width:60%;background:#fff;border:1px solid ${P.line};border-radius:6px;padding:6px;display:flex;flex-direction:column;gap:5px;transform-origin:top;animation:vxo${id} 1.8s ${EASE.out} infinite">${lines(3)}</div></div><span class="s">opens in ${ms} ms</span>`); };
const toast = (k) => vx(`<div style="height:120px;position:relative;overflow:hidden;border:1px solid ${P.line};border-radius:6px;background:#fff;padding:10px;display:flex;flex-direction:column;gap:7px"><div class="ph" style="height:9px;width:45%"></div>${lines(3, [90, 80, 60])}<div style="position:absolute;left:50%;bottom:8px;margin-left:-70px;width:140px;background:#1f1e1d;color:#fff;border-radius:6px;padding:6px 9px;font-size:11px;animation:${k === 'up' ? 'vxup' : k === 'fade' ? 'vxfade' : k === 'pop' ? 'vxpop' : 'none'} 2.4s ${EASE.out} infinite">Project saved</div></div>`, 'padding:8px');
const motion = {
  label: 'Motion',
  user: 'Add some life to the menus and loading states.',
  ctx: ctx(['styles/motion.css', 'components/Menu.tsx', 'components/Toast.tsx']),
  qs: [
    { kind: 'mock', kn: 'Easing → the curve, playing', why: 'The easing curve, and a dot moving with it.', q: 'Which easing for the menu?', opts: [
      { l: 'Ease out', d: 'Fast start, gentle stop', rec: 1, h: ease('out'), t: `transition-timing-function: ${EASE.out}` },
      { l: 'Spring', d: 'Overshoots a little, then settles', h: ease('spring'), t: `transition-timing-function: ${EASE.spring}` },
      { l: 'Ease in', d: 'Slow start, sudden stop', h: ease('in'), t: `transition-timing-function: ${EASE.in}` },
      { l: 'Keep linear', d: 'One speed the whole way', same: 1, h: ease('lin'), t: 'transition-timing-function: linear' }] },
    { kind: 'mock', kn: 'Loading → the card while it loads', why: 'The project card while its data loads, playing.', q: 'What should show while a project card loads?', now: loading('none'), opts: [
      { l: 'Skeleton', d: 'Grey shapes where the content will be', rec: 1, h: loading('skel'), t: '<Skeleton lines={2} avatar />' },
      { l: 'Spinner', d: 'A spinner in the middle', h: loading('spin'), t: '<Spinner />' },
      { l: 'Progress bar', d: 'A thin bar filling up', h: loading('bar'), t: '<Progress />' },
      { l: 'Keep blank', d: 'Empty until it arrives', same: 1, h: loading('none'), t: 'null' }] },
    { kind: 'mock', kn: 'Duration → the menu opening', why: 'The menu opening at each speed, on a loop.', q: 'How long should the menu take to open?', opts: [
      { l: '200 ms', d: 'Quick, still visible', rec: 1, h: menuOpen(200, 1), t: 'transition-duration: 200ms' },
      { l: '120 ms', d: 'Snappy, nearly instant', h: menuOpen(120, 2), t: 'transition-duration: 120ms' },
      { l: '450 ms', d: 'Slow enough to watch', h: menuOpen(450, 3), t: 'transition-duration: 450ms' }] },
    { kind: 'mock', kn: 'Entrance → the toast arriving', why: 'The toast arriving and leaving with each entrance.', q: 'How should the "saved" toast appear?', now: toast('none'), opts: [
      { l: 'Slide up', d: 'Rises from the bottom edge', rec: 1, h: toast('up'), t: 'enter: translateY(24px) → 0' },
      { l: 'Fade', d: 'Fades in where it sits', h: toast('fade'), t: 'enter: opacity 0 → 1' },
      { l: 'Pop', d: 'Scales up with a small bounce', h: toast('pop'), t: 'enter: scale(.6) → 1' },
      { l: 'Keep instant', d: 'Appears with no motion', same: 1, h: toast('none'), t: 'enter: none' }] },
  ],
};

/* ---------- Color ---------- */
const dark = (bg, tx, surface) => vx(`<div style="background:${bg};border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:6px"><b style="color:${tx};font-size:13px">Recent work</b><span style="color:${tx};opacity:.75">A design study of the question card.</span><div style="background:${surface};border-radius:5px;padding:7px;display:flex;flex-direction:column;gap:4px"><div style="height:5px;border-radius:3px;background:${tx};opacity:.35;width:70%"></div><div style="height:5px;border-radius:3px;background:${tx};opacity:.2;width:90%"></div></div></div><span class="s">${bg} · text ${ratio(tx, bg)}:1</span>`);
const textOn = (tx) => vx(`<div style="background:#262624;border-radius:6px;padding:10px;color:${tx};font-size:12.5px;line-height:1.5">${TXT}</div><span class="s">${tx} on #262624 · ${ratio(tx, '#262624')}:1${Number(ratio(tx, '#262624')) < 4.5 ? ' · below the 4.5:1 minimum for body text' : ''}</span>`);
const status = (cs) => vx(`<div style="display:flex;flex-direction:column;gap:5px">${[['Deployed', cs[0]], ['Build slow', cs[1]], ['Failed', cs[2]]].map(([l, c]) => `<div class="row" style="gap:7px;background:${c[1]};color:${c[0]};border-radius:5px;padding:5px 8px;font-weight:600"><i style="width:7px;height:7px;border-radius:50%;background:${c[0]}"></i>${l}</div>`).join('')}</div>`);
const hero = (bg) => vx(`<div style="background:${bg};border-radius:6px;padding:16px 12px;display:flex;flex-direction:column;gap:6px"><b style="font-size:15px;letter-spacing:-.02em">Make the card show the change</b><span class="btn" style="align-self:flex-start">See the demos</span></div>`);
const color = {
  label: 'Color',
  user: 'Make a dark mode for the site.',
  ctx: ctx(['styles/theme.css', 'components/Status.tsx']),
  qs: [
    { kind: 'mock', kn: 'Background → the page in it', why: 'The page drawn on each background, with text contrast.', q: 'Which background for dark mode?', opts: [
      { l: 'Warm grey', d: 'Soft, matches the cream light theme', rec: 1, h: dark('#262624', '#f0eee6', '#30302e'), t: '--bg: #262624' },
      { l: 'True black', d: 'Deepest contrast, harsh with white text', h: dark('#000000', '#ffffff', '#141414'), t: '--bg: #000000' },
      { l: 'Blue grey', d: 'Cool, a common default', h: dark('#1b2130', '#e6eaf2', '#252c3d'), t: '--bg: #1b2130' }] },
    { kind: 'mock', kn: 'Text color → with its contrast', why: 'A paragraph in each color, with its contrast ratio.', q: 'Which color for body text on dark?', opts: [
      { l: 'Warm white', d: 'Bright enough, a little softer than white', rec: 1, h: textOn('#e8e6e3'), t: '--text: #e8e6e3' },
      { l: 'Pure white', d: 'The most contrast', h: textOn('#ffffff'), t: '--text: #ffffff' },
      { l: 'Mid grey', d: 'Low glare, harder to read', h: textOn('#8a8885'), t: '--text: #8a8885' }] },
    { kind: 'mock', kn: 'Status colors → the badges', why: 'The three status badges in each set.', q: 'Which colors for build status?', now: status([['#ffffff', '#2e7d32'], ['#ffffff', '#f9a825'], ['#ffffff', '#c62828']]), opts: [
      { l: 'Tinted', d: 'Colored text on a light tint', rec: 1, h: status([['#1e7a3c', '#e6f4ea'], ['#8a5a00', '#fdf3dc'], ['#b3261e', '#fbe9e7']]), t: 'success #1e7a3c/#e6f4ea …' },
      { l: 'Outline', d: 'Color on the edge only', h: vx(`<div style="display:flex;flex-direction:column;gap:5px">${[['Deployed', '#1e7a3c'], ['Build slow', '#8a5a00'], ['Failed', '#b3261e']].map(([l, c]) => `<div class="row" style="gap:7px;color:${c};border:1.5px solid ${c};border-radius:5px;padding:4px 8px;font-weight:600"><i style="width:7px;height:7px;border-radius:50%;background:${c}"></i>${l}</div>`).join('')}</div>`), t: 'success border #1e7a3c …' },
      { l: 'Keep solid', d: 'White on strong color', same: 1, h: status([['#ffffff', '#2e7d32'], ['#ffffff', '#f9a825'], ['#ffffff', '#c62828']]), t: 'success #2e7d32, warn #f9a825, error #c62828' }] },
    { kind: 'mock', kn: 'Gradient → the hero', why: 'The hero section with each background.', q: 'Should the hero have a gradient?', now: hero('#ffffff'), opts: [
      { l: 'Subtle', d: 'A soft wash from cream to blue', rec: 1, h: hero('linear-gradient(135deg,#faf9f5,#e3e9fd)'), t: 'linear-gradient(135deg, #faf9f5, #e3e9fd)' },
      { l: 'Bold', d: 'Orange to purple, loud', h: hero('linear-gradient(135deg,#f6b48f,#c9a7ea)'), t: 'linear-gradient(135deg, #f6b48f, #c9a7ea)' },
      { l: 'Keep flat', d: 'Plain white', same: 1, h: hero('#ffffff'), t: 'background: #ffffff' }] },
  ],
};

/* ---------- Images ---------- */
const photo = (fit) => { const img = `<svg viewBox="0 0 160 90" preserveAspectRatio="${fit === 'cover' ? 'xMidYMid slice' : fit === 'contain' ? 'xMidYMid meet' : 'none'}" style="width:100%;height:100%"><rect width="160" height="90" fill="#bcd3f0"/><circle cx="124" cy="24" r="11" fill="#f6d36b"/><path d="M0 90L46 34L80 70L104 46L160 90Z" fill="#5b8a5e"/><path d="M0 90L30 60L64 90Z" fill="#3f6b46"/></svg>`; return vx(`<div style="width:100%;aspect-ratio:1;background:#e9e5da;border-radius:6px;overflow:hidden;max-height:120px">${img}</div><span class="s">${{ cover: 'Fills the square; the edges are cropped', contain: 'Whole picture, with bars', none: 'Squashed to fit' }[fit]}</span>`); };
const aspect = (r) => vx(`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">${[0, 1, 2].map((i) => `<div style="aspect-ratio:${r};border-radius:4px;background:linear-gradient(135deg,${['#bcd3f0,#8fb0dd', '#f3d1bd,#e0a487', '#cfe3cf,#93bd95'][i]})"></div>`).join('')}</div><span class="s">${r.replace('/', ':')}</span>`);
const avatar = (r) => vx(`<div class="row" style="gap:8px">${['#2f5bea', '#d97757', '#1f7a4d', '#7a3e9d'].map((c, i) => `<i style="width:30px;height:30px;border-radius:${r};background:${c};display:grid;place-items:center;color:#fff;font:600 11px ${SANS};font-style:normal">${'JAMK'[i]}</i>`).join('')}</div>`);
const empty = (k) => vx(`<div style="border:1px dashed ${P.line};border-radius:6px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center">${k === 'ill' ? `<svg viewBox="0 0 48 36" style="width:48px"><rect x="4" y="8" width="40" height="26" rx="3" fill="#ece8dd"/><rect x="10" y="2" width="28" height="8" rx="2" fill="#d8d3c6"/><path d="M18 22h12M24 16v12" stroke="${P.a}" stroke-width="2.4" stroke-linecap="round"/></svg>` : ''}${k !== 'btn' ? '<b>No projects yet</b>' : ''}${k === 'text' ? '<span class="s">Projects you create show up here.</span>' : ''}${k === 'ill' ? '<span class="s">Start one from a template or a blank page.</span>' : ''}${k !== 'text' ? '<span class="btn">New project</span>' : ''}</div>`);
const images = {
  label: 'Images',
  user: 'Fix the project thumbnails and the empty state.',
  ctx: ctx(['components/Thumb.tsx', 'pages/projects.tsx']),
  qs: [
    { kind: 'mock', kn: 'Aspect ratio → the grid', why: 'A row of thumbnails at each ratio.', q: 'Which shape for project thumbnails?', now: aspect('1/1'), opts: [
      { l: '4:3', d: 'Room for screenshots, tidy rows', rec: 1, h: aspect('4/3'), t: 'aspect-ratio: 4 / 3' },
      { l: '16:9', d: 'Wide, like video', h: aspect('16/9'), t: 'aspect-ratio: 16 / 9' },
      { l: 'Keep square', d: '1:1', same: 1, h: aspect('1/1'), t: 'aspect-ratio: 1' }] },
    { kind: 'mock', kn: 'Fit → the image in its frame', why: 'The same wide image in a square frame, each way.', q: 'How should a wide image fit a square frame?', now: photo('none'), opts: [
      { l: 'Crop to fill', d: 'Fills the frame, trims the sides', rec: 1, h: photo('cover'), t: 'object-fit: cover' },
      { l: 'Fit inside', d: 'Whole image, bars above and below', h: photo('contain'), t: 'object-fit: contain' },
      { l: 'Keep stretched', d: 'Squashed to the frame', same: 1, h: photo('none'), t: 'object-fit: fill' }] },
    { kind: 'mock', kn: 'Shape → the avatars', why: 'A row of avatars in each shape.', q: 'Which shape for avatars?', opts: [
      { l: 'Circle', d: 'The usual for people', rec: 1, h: avatar('50%'), t: 'border-radius: 50%' },
      { l: 'Rounded square', d: 'Reads as a team or an app', h: avatar('8px'), t: 'border-radius: 8px' },
      { l: 'Square', d: 'Sharp, matches square cards', h: avatar('0'), t: 'border-radius: 0' }] },
    { kind: 'mock', kn: 'Empty state → the screen', why: 'The empty projects page in each version.', q: 'What should the projects page show before there are any?', now: empty('text'), opts: [
      { l: 'Picture and button', d: 'Says what to do and how', rec: 1, h: empty('ill'), t: '<Empty icon title text action />' },
      { l: 'Button only', d: 'Straight to the action', h: empty('btn'), t: '<Empty action />' },
      { l: 'Keep text only', d: 'A line of text', same: 1, h: empty('text'), t: '<Empty title text />' }] },
  ],
};

/* ---------- Copy ---------- */
const HEAD_NOW = 'The best way to manage your projects';
const headline = (s) => vx(`<div style="font:650 17px/1.2 ${SANS};letter-spacing:-.02em">${esc(s)}</div><span class="btn" style="align-self:flex-start">Get started</span>`) + `<div class="wd" style="font-size:12px">${s === HEAD_NOW ? 'No change' : wdiff(HEAD_NOW, s)}</div>`;
const cta = (s) => vx(`<div class="row" style="gap:8px"><div style="flex:1;height:22px;border:1px solid ${P.line};border-radius:5px;background:#fff;padding:0 7px;display:flex;align-items:center;color:${P.sub}">you@example.com</div><span class="btn">${esc(s)}</span></div>`);
const noRes = (title, body, btn) => vx(`<div style="border:1px solid ${P.line};border-radius:6px;background:#fff;padding:12px;text-align:center;display:flex;flex-direction:column;gap:4px;align-items:center"><span class="s" style="align-self:stretch;text-align:left">Search: <code>dashbord</code></span><b>${esc(title)}</b>${body ? `<span class="s">${body}</span>` : ''}${btn ? `<span class="btn" style="background:#ece8dd;color:${P.ink}">${esc(btn)}</span>` : ''}</div>`);
const log = (html) => vx(`<div style="font-size:12px;line-height:1.55">${html}</div>`);
const copy = {
  label: 'Copy',
  user: 'Rewrite the landing page and changelog copy.',
  ctx: ctx(['pages/index.tsx', 'CHANGELOG.md']),
  qs: [
    { kind: 'mock', kn: 'Headline → set on the page', why: 'The headline set in the hero, with the words that change marked.', q: 'Which headline for the landing page?', opts: [
      { l: 'Say the outcome', d: 'What people get, in a few words', rec: 1, h: headline('Ship projects without the busywork'), t: 'Ship projects without the busywork' },
      { l: 'Say the feature', d: 'What it does', h: headline('Plan, track and ship your projects'), t: 'Plan, track and ship your projects' },
      { l: 'Keep current', d: 'A general promise', same: 1, h: headline(HEAD_NOW), t: HEAD_NOW }] },
    { kind: 'mock', kn: 'Label → on the button', why: 'The sign-up row with each label on the button.', stack: 1, q: 'What should the sign-up button say?', now: cta('Submit'), opts: [
      { l: 'Get started', d: 'Says what happens next', rec: 1, h: cta('Get started'), t: 'Get started' },
      { l: 'Start free', d: 'Answers the price worry', h: cta('Start free'), t: 'Start free' },
      { l: 'Keep "Submit"', d: 'Generic', same: 1, h: cta('Submit'), t: 'Submit' }] },
    { kind: 'mock', kn: 'Message → in the empty result', why: 'The no-results screen for a misspelled search, in each version.', q: 'What should an empty search say?', now: noRes('No results', '', ''), opts: [
      { l: 'Suggest a fix', d: 'Offers the likely spelling', rec: 1, h: noRes('No results for "dashbord"', 'Did you mean <b style="color:#1f1e1d">dashboard</b>?', ''), t: 'No results for "dashbord". Did you mean dashboard?' },
      { l: 'Offer a way out', d: 'A button to clear the search', h: noRes('Nothing matches "dashbord"', 'Try fewer words.', 'Clear search'), t: 'Nothing matches "dashbord". Try fewer words. [Clear search]' },
      { l: 'Keep "No results"', d: 'Two words', same: 1, h: noRes('No results', '', ''), t: 'No results' }] },
    { kind: 'mock', kn: 'Changelog → rendered as posted', why: 'The changelog entry as it renders, code styled as code.', q: 'How should the timeout fix read in the changelog?', opts: [
      { l: 'One line', d: 'Short, with the function named', rec: 1, h: log('<b>Fixed</b> &nbsp;<code>saveRun()</code> no longer hangs when the server never answers; it times out after 5s and retries twice.'), t: 'Fixed: saveRun() no longer hangs when the server never answers; it times out after 5s and retries twice.' },
      { l: 'Before and after', d: 'Shows the change in behaviour', h: log(`<b>Saving</b><div style="display:grid;grid-template-columns:auto 1fr;gap:3px 8px;margin-top:4px"><span class="s">Before</span><span>A slow server left <code>saveRun()</code> waiting forever.</span><span class="s">After</span><span>It stops after <code>5s</code>, retries twice, then shows <i>Couldn't save</i>.</span></div>`), t: 'Before: a slow server left saveRun() waiting forever. After: it stops after 5s, retries twice, then shows "Couldn\'t save".' },
      { l: 'User words only', d: 'No code names', h: log('<b>Fixed</b> &nbsp;Saving no longer gets stuck on a slow connection.'), t: 'Fixed: saving no longer gets stuck on a slow connection.' }] },
  ],
};

/* ---------- Pricing ---------- */
const PLANS = [['Free', 0, '100 builds'], ['Pro', 20, '6,000 builds'], ['Team', 60, '25,000 builds']];
const cards = (yearly, toggle) => vx(`${toggle ? `<div class="row" style="align-self:center;background:#ece8dd;border-radius:6px;padding:2px;gap:0"><span style="padding:2px 8px;border-radius:5px;${yearly ? '' : 'background:#fff;font-weight:600'}">Monthly</span><span style="padding:2px 8px;border-radius:5px;${yearly ? 'background:#fff;font-weight:600' : ''}">Yearly −20%</span></div>` : ''}<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">${PLANS.map(([n, p, b], i) => `<div style="background:#fff;border:1px solid ${i === 1 ? P.a : P.line};border-radius:6px;padding:6px;display:flex;flex-direction:column;gap:2px"><span class="s">${n}</span><b style="font-size:14px">$${yearly ? Math.round(p * 0.8) : p}</b><span class="s" style="font-size:9.5px">${yearly && p ? 'a month, billed yearly' : 'a month'}</span><span style="font-size:10px">${b}</span></div>`).join('')}</div>`);
const ptable = vx(`<table><tr><th></th>${PLANS.map(([n]) => `<th>${n}</th>`).join('')}</tr><tr><td>Price</td>${PLANS.map(([, p]) => `<td>$${p}</td>`).join('')}</tr><tr><td>Builds</td>${PLANS.map(([, , b]) => `<td>${b.split(' ')[0]}</td>`).join('')}</tr><tr><td>Seats</td><td>1</td><td>3</td><td>10</td></tr></table>`);
const tiles = (f) => vx(`<div class="stat">${[['Visitors', 12480], ['Signups', 1234.5], ['Revenue', 98200], ['Churn', 0.0213]].map(([l, v]) => `<div><span class="s">${l}</span><b>${f(v, l)}</b></div>`).join('')}</div>`);
const short = (v, l) => (l === 'Churn' ? (v * 100).toFixed(1) + '%' : (l === 'Revenue' ? '$' : '') + (v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'K' : Math.round(v)));
const full = (v, l) => (l === 'Churn' ? (v * 100).toFixed(2) + '%' : (l === 'Revenue' ? '$' : '') + Math.round(v).toLocaleString('en-US'));
const raw = (v) => String(v);
const dates = (f) => vx(`<div style="display:flex;flex-direction:column;gap:0">${[['Landing page redesign', 0], ['Fix save timeout', 2], ['Dark mode', 9]].map(([t, d]) => `<div class="row" style="justify-content:space-between;padding:5px 0;border-bottom:1px solid ${P.line}"><span>${t}</span><span class="s">${f(d)}</span></div>`).join('')}</div>`);
const DAY = ['Dec 17, 2026', 'Dec 15, 2026', 'Dec 8, 2026'], DMY = ['17/12/2026', '15/12/2026', '08/12/2026'], ISO = ['2026-12-17T09:41:00Z', '2026-12-15T16:02:00Z', '2026-12-08T11:30:00Z'];
const pricing = {
  label: 'Pricing',
  user: 'Clean up the pricing page and the stats tiles.',
  ctx: ctx(['pages/pricing.tsx', 'components/Stat.tsx', 'lib/format.ts']),
  qs: [
    { kind: 'mock', kn: 'Pricing → the plan cards', why: 'The plan cards with each way to show the price.', stack: 1, q: 'How should prices show?', now: cards(false, false), opts: [
      { l: 'Monthly / yearly toggle', d: 'Yearly selected, saving shown', rec: 1, h: cards(true, true), t: 'toggle, default yearly (−20%)' },
      { l: 'Yearly only', d: 'Lower number, billed once a year', h: cards(true, false), t: 'yearly only' },
      { l: 'Keep monthly only', d: 'No toggle', same: 1, h: cards(false, false), t: 'monthly only' }] },
    { kind: 'mock', kn: 'Comparison → the plans laid out', why: 'The three plans laid out each way.', stack: 1, q: 'How should the plans compare?', now: ptable, opts: [
      { l: 'Cards', d: 'One card per plan, Pro highlighted', rec: 1, h: cards(false, false), t: 'layout: cards' },
      { l: 'Keep the table', d: 'Rows of facts, plans across', same: 1, h: ptable, t: 'layout: table' }] },
    { kind: 'mock', kn: 'Number format → the stat tiles', why: 'The four stat tiles in each number format.', stack: 1, q: 'How should big numbers show in the stat tiles?', now: tiles(raw), opts: [
      { l: 'Short', d: '12.5K, easy to scan', rec: 1, h: tiles(short), t: 'Intl.NumberFormat("en", { notation: "compact" })' },
      { l: 'Full with commas', d: '12,480, exact', h: tiles(full), t: 'toLocaleString("en-US")' },
      { l: 'Keep raw', d: 'As the API sends it', same: 1, h: tiles(raw), t: 'String(value)' }] },
    { kind: 'mock', kn: 'Date format → in the list', why: 'The activity list with each date format.', stack: 1, q: 'How should dates show in the activity list?', now: dates((d) => ISO[[0, 2, 9].indexOf(d)]), opts: [
      { l: 'Relative', d: 'Today, 2 days ago', rec: 1, h: dates((d) => (d === 0 ? 'Today' : d < 7 ? `${d} days ago` : DAY[2])), t: 'Today · 2 days ago · Dec 8' },
      { l: 'Month and day', d: 'Dec 15, 2026', h: dates((d) => DAY[[0, 2, 9].indexOf(d)]), t: 'Dec 15, 2026' },
      { l: 'Day first', d: '15/12/2026', h: dates((d) => DMY[[0, 2, 9].indexOf(d)]), t: '15/12/2026' },
      { l: 'Keep ISO', d: 'The raw timestamp', same: 1, h: dates((d) => ISO[[0, 2, 9].indexOf(d)]), t: '2026-12-15T16:02:00Z' }] },
  ],
};

window.MORE_SETS = { charts, type, layout, components, arch, motion, color, images, copy, pricing };
})();
