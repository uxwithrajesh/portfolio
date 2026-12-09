/* Strata prototype — core: state, helpers, icons, charts, shell */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = id => id.toLowerCase().replace(/_/g, '-');
const bySlug = s => D.ASSETS.find(a => slug(a.id) === s);

/* ---------- icons ---------- */
const IP = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  tri: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  oct: '<path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9z"/><path d="M12 8v4M12 16h.01"/>',
  dotc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkc: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  unlink: '<path d="M9 17H7A5 5 0 0 1 7 7M15 7h2a5 5 0 0 1 4 8"/><path d="M8 12h3M2 2l20 20"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  pulse: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  thermo: '<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L2 10l8-8z" transform="scale(.9) translate(1.5 1.5)"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  chev: '<path d="m9 18 6-6-6-6"/>', back: '<path d="m15 18-6-6 6-6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  out: '<path d="M7 17 17 7M7 7h10v10"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.3 1.4 2.8 2.5 2.8z"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>', battery: '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2M6 11v2M10 11v2"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>', camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>', handover: '<path d="M17 3l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 21l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  bars: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>', dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', swatch: '<circle cx="13.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="10.5" r="2.5"/><circle cx="8.5" cy="7.5" r="2.5"/><circle cx="6.5" cy="12.5" r="2.5"/><path d="M12 2a10 10 0 1 0 0 20c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.7-.4-1-.3-.3-.4-.6-.4-1a1.5 1.5 0 0 1 1.5-1.5H16a6 6 0 0 0 6-6c0-5-4.5-9-10-9z"/>'
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${IP[n] || ''}</svg>`;

/* ---------- health language ---------- */
const band = hi => hi == null ? 'off' : hi >= 3 ? 'crit' : hi >= 2 ? 'warn' : hi >= 1 ? 'attn' : 'ok';
const BANDNAME = { ok: 'Healthy', attn: 'Attention', warn: 'Warning', crit: 'Critical', off: 'No current data' };
const SEVNAME = { crit: 'Critical', warn: 'Warning', attn: 'Attention', ok: 'Healthy', off: 'Offline' };
const SEVICON = { crit: 'oct', warn: 'tri', attn: 'dotc', ok: 'checkc', off: 'unlink' };
const COL = k => getComputedStyle(document.documentElement).getPropertyValue({ ok: '--ok', attn: '--attn-fill', warn: '--warn', crit: '--crit', off: '--off', brand: '--brand', ai: '--ai', ink: '--ink', ink2: '--ink-2', ink3: '--ink-3', line: '--line-2' }[k] || k).trim();
const sev = (k, label) => `<span class="sev ${k}">${ic(SEVICON[k])}${label || SEVNAME[k]}</span>`;
const prov = k => ({ m: '<span class="prov m" title="Measured by a sensor or test">● Measured</span>', c: '<span class="prov c" title="Calculated from measured data">ƒ Calculated</span>', p: '<span class="prov p" title="Predicted by a model; not a sensor reading">~ Predicted</span>', ai: '<span class="prov ai" title="Interpretation generated by AI">✦ AI interpretation</span>', r: '<span class="prov r">Recommendation</span>' }[k] || '');
const FRESH = { online: 'Live', delayed: 'Delayed', stale: 'Stale', offline: 'Offline', missing: 'Missing', lab: 'Lab / manual', unavailable: 'Unavailable' };
const fresh = (f, age) => `<span class="fresh ${f}"><span class="dot ${f === 'online' ? 'live' : ''}" ${f === 'lab' ? 'style="background:var(--brand)"' : ''}></span>${FRESH[f]}${age ? ' · ' + esc(age) + (f === 'online' || f === 'delayed' ? ' ago' : f === 'lab' ? ' old' : ' ago') : ''}</span>`;
const hiCell = (hi, stale) => { const b = stale ? 'off' : band(hi); return `<span class="hibar"><b class="${stale ? 'is-stale' : ''}">${hi == null ? '—' : hi.toFixed(2)}</b><i><b style="width:${Math.min(100, (hi || 0) / 4 * 100)}%;background:${COL(b)}"></b></i></span>`; };
const asset = id => D.ASSETS.find(a => a.id === id);
const site = id => D.SITES.find(s => s.id === id);
const region = id => D.REGIONS.find(r => r.id === id);
const person = id => D.PEOPLE[id] ? D.PEOPLE[id].name : D.OTHERS[id] || '—';

/* ---------- state ---------- */
const KEY = 'strata-proto-v1';
const fresh0 = () => ({ user: null, theme: 'light', scope: null, time: '7d', inc: { status: 'New', esc: false, wo: false, submitted: false, findings: '', root: '', log: [{ t: '14:32:08', who: 'Strata', what: 'Alarm raised: top oil 71.8 °C exceeded 70.0 °C threshold for 3 consecutive readings', k: 'crit' }] }, preview: null, lic: { twin: true, ir: true, insp: true }, tasks: {}, ack: {} });
let S;
try { S = Object.assign(fresh0(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh0(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const me = () => D.PEOPLE[S.preview || S.user] || D.PEOPLE.ravi;
const meId = () => S.preview || S.user;
const role = () => me().role;
const now = () => { const m = S.clk || 887; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
function logInc(what, k = '') { S.clk = (S.clk || 887) + [3, 6, 9, 14, 22][S.inc.log.length % 5]; S.inc.log.unshift({ t: now(), who: me().name, what, k }); save(); }

/* ---------- scope ---------- */
function inScope(siteId, sc = me().scope) {
  const s = site(siteId); if (!s) return false;
  if (sc.lvl === 'company') return true;
  if (sc.lvl === 'region') return s.region === sc.id;
  if (sc.lvl === 'sub') return s.sub === sc.id;
  return s.id === sc.id;
}
const scopeAssets = (sc = curScope()) => D.ASSETS.filter(a => inScope(a.site, sc) && inScope(a.site));
const scopeAlarms = (sc = curScope()) => D.ALARMS.filter(a => inScope(asset(a.asset).site, sc) && inScope(asset(a.asset).site)).map(liveAlarm);
function curScope() { const u = me().scope; if (!S.scope) return u; return S.scope; }
function scopeName(sc = curScope()) {
  return sc.lvl === 'company' ? D.ORG.name : sc.lvl === 'region' ? region(sc.id).name + ' region' : sc.lvl === 'sub' ? D.SUBS.find(x => x.id === sc.id).name + ' sub-region' : site(sc.id).name + ' substation';
}
function setScope(sc) { S.scope = sc; save(); render(); }
function liveAlarm(a) {
  if (a.id !== 'A-1042') return a;
  const st = S.inc.status;
  return { ...a, status: st, owner: { New: null, Acknowledged: 'ravi', 'Under investigation': 'meera', Assigned: 'kiran', 'In progress': 'kiran', Resolved: 'meera', Closed: 'meera' }[st], val: st === 'Resolved' || st === 'Closed' ? '63.2 °C' : a.val, sev: st === 'Closed' ? 'ok' : a.sev };
}
const activeAlarms = sc => scopeAlarms(sc).filter(a => a.status !== 'Closed');
function focusAsset() { const a = asset('TX_R2_S1_004_RM'); const fixed = ['Resolved', 'Closed'].includes(S.inc.status); return fixed ? { ...a, hi: 1.03, pred: 1.12 } : a; }
function comps(id) { const c = D.COMPONENTS[id]; if (!c) return null; const fixed = ['Resolved', 'Closed'].includes(S.inc.status); return fixed ? c.map(x => x.id === 'cooling' ? { ...x, hi: 0.95, params: x.params.map(p => p.n.startsWith('Fan bank 2') ? { ...p, v: '12', st: 'ok' } : p.n === 'Cooling efficiency' ? { ...p, v: '95', st: 'ok' } : p) } : x.id === 'active' ? { ...x, params: x.params.map(p => p.n === 'Top oil temperature' ? { ...p, v: '63.2', st: 'ok' } : p) } : x) : c; }
const A$ = id => id === 'TX_R2_S1_004_RM' ? focusAsset() : asset(id);

/* ---------- charts ---------- */
// series: [{name, pts:[[x,y]], kind:'m'|'c'|'p', color, band:[[x,lo,hi]]}]
function lineChart(el, o) {
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W) return;
    const pl = 44, pr = 16, pt = o.unit ? 22 : 12, pb = 26;
    const xs = o.series.flatMap(s => s.pts.map(p => p[0]));
    const x0 = o.xMin ?? Math.min(...xs), x1 = o.xMax ?? Math.max(...xs);
    const y0 = o.yMin, y1 = o.yMax;
    const X = v => pl + (v - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
    let g = '';
    const ticks = o.yTicks || 4;
    for (let i = 0; i <= ticks; i++) { const v = y0 + (y1 - y0) * i / ticks; g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${COL('line')}" stroke-width="1" opacity=".6"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="10.5" fill="${COL('ink3')}">${+v.toFixed(o.dp ?? 0)}</text>`; }
    (o.xLabels || []).forEach(([v, l]) => { if (W < 420 && o.xLabels.length > 4 && o.xLabels.indexOf([v, l]) % 2) return; g += `<text x="${X(v)}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="${COL('ink3')}">${l}</text>`; });
    if (o.unit) g += `<text x="4" y="11" font-size="10.5" font-weight="700" fill="${COL('ink3')}">${o.unit}</text>`;
    if (o.nowX != null) g += `<line x1="${X(o.nowX)}" x2="${X(o.nowX)}" y1="${pt}" y2="${H - pb}" stroke="${COL('ink3')}" stroke-dasharray="2 3"/><text x="${X(o.nowX) + 4}" y="${pt + 10}" font-size="10.5" font-weight="700" fill="${COL('ink2')}">Now</text>`;
    o.series.forEach(s => {
      if (s.band) { const up = s.band.map(b => `${X(b[0])},${Y(b[2])}`).join(' '), lo = s.band.slice().reverse().map(b => `${X(b[0])},${Y(b[1])}`).join(' '); g += `<polygon points="${up} ${lo}" fill="${s.color}" opacity=".13"/>`; }
      const segs = []; let cur = [];
      s.pts.forEach(p => { if (p[1] == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(p); }); if (cur.length) segs.push(cur);
      segs.forEach(sg => { const d = sg.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(''); if (s.fill) g += `<path d="${d}L${X(sg[sg.length - 1][0])},${Y(y0)}L${X(sg[0][0])},${Y(y0)}Z" fill="${s.color}" opacity=".10"/>`; g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.kind === 'm' ? 2.4 : 2}" ${s.kind === 'p' ? 'stroke-dasharray="6 5"' : s.kind === 'c' ? 'stroke-dasharray="1.5 3.5" stroke-linecap="round"' : ''}/>`; });
      const last = s.pts.filter(p => p[1] != null).slice(-1)[0];
      if (last && s.kind === 'm') g += `<circle cx="${X(last[0])}" cy="${Y(last[1])}" r="4" fill="${s.color}" stroke="${COL('--glass-2') || '#fff'}" stroke-width="2"/>`;
    });
    (o.thresholds || []).forEach(t => { g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(t.v)}" y2="${Y(t.v)}" stroke="${COL('crit')}" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W - pr}" y="${Y(t.v) - 5}" text-anchor="end" font-size="10.5" font-weight="800" fill="${COL('crit')}">${t.l}</text>`; });
    (o.gaps || []).forEach(gp => { g += `<rect x="${X(gp[0])}" y="${pt}" width="${X(gp[1]) - X(gp[0])}" height="${H - pt - pb}" fill="${COL('off')}" opacity=".12"/><text x="${(X(gp[0]) + X(gp[1])) / 2}" y="${H - pb - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="${COL('off')}">No data</text>`; });
    g += `<rect class="hit" x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}" fill="transparent"/>`;
    el.querySelector('svg').innerHTML = g;
    el.querySelector('.hit').onmousemove = e => {
      const r = el.getBoundingClientRect(), xv = x0 + (e.clientX - r.left - pl) / (W - pl - pr) * (x1 - x0);
      let html = []; o.series.forEach(s => { const p = s.pts.reduce((b, q) => Math.abs(q[0] - xv) < Math.abs(b[0] - xv) ? q : b, s.pts[0]); if (p && p[1] != null && Math.abs(p[0] - xv) < (x1 - x0) / 20) html.push(`${s.name}: ${p[1]}${o.u || ''}`); });
      let tip = el.querySelector('.tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; el.appendChild(tip); }
      if (!html.length) { tip.style.display = 'none'; return; }
      tip.style.display = 'block'; tip.innerHTML = (o.fmtX ? o.fmtX(xv) + '<br>' : '') + html.join('<br>'); tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px';
    };
    el.querySelector('.hit').onmouseleave = () => { const t = el.querySelector('.tip'); if (t) t.style.display = 'none'; };
  };
  el.innerHTML = '<svg role="img" aria-label="' + esc(o.label || 'chart') + '"></svg>';
  const ro = new ResizeObserver(draw); ro.observe(el); draw();
}
const legend = items => `<div class="chart-legend">${items.map(([n, c, k]) => `<span><i class="${k === 'p' || k === 'c' ? 'dash' : ''}" style="border-color:${c};${k === 'c' ? 'border-top-style:dotted' : ''}"></i>${n}</span>`).join('')}</div>`;
// helper series
const hh = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
function topOilSeries(fixed) {
  const m = [], load = [];
  for (let h = 0; h <= 14.75; h += .25) {
    let v = 52 + 6 * Math.sin((h - 3) / 24 * Math.PI) + (h > 10 ? (h - 10) * 2.8 : 0) + Math.sin(h * 3) * .5;
    if (h > 14.4) v = 71.8;
    m.push([h, +v.toFixed(1)]);
    load.push([h, +(150 + 95 * Math.sin((h - 4) / 20 * Math.PI) + (h > 10 ? 25 : 0)).toFixed(0)]);
  }
  if (fixed) { for (let h = 15; h <= 18; h += .25) m.push([h, +(71.8 - (h - 14.75) * 2.7).toFixed(1)]); }
  return { m, load };
}

/* ---------- UI bits ---------- */
const TB = document.createElement('div'); TB.className = 'toasts'; TB.setAttribute('aria-live', 'polite');
function toast(msg, k = 'ok') { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic(k === 'ok' ? 'checkc' : k === 'ai' ? 'spark' : 'tri') + `<span>${msg}</span>`; TB.appendChild(t); while (TB.children.length > 3) TB.firstChild.remove(); setTimeout(() => t.remove(), 3500); }
function openDrawer(html, onMount) { closeOverlay(); const w = document.createElement('div'); w.className = 'scrim'; w.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true">${html}</aside>`; w.onclick = e => { if (e.target === w) closeOverlay(); }; document.body.appendChild(w); $$('[data-close]', w).forEach(b => b.onclick = closeOverlay); onMount && onMount(w); $('button,input,select', w)?.focus(); }
function openModal(html, onMount) { closeOverlay(); const w = document.createElement('div'); w.className = 'scrim modal-wrap'; w.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`; w.onclick = e => { if (e.target === w) closeOverlay(); }; document.body.appendChild(w); $$('[data-close]', w).forEach(b => b.onclick = closeOverlay); onMount && onMount(w); $('input,select,textarea,button', w)?.focus(); }
function closeOverlay() { $$('.scrim').forEach(s => s.remove()); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeOverlay(); $('.menu')?.remove(); $('.sres')?.remove(); const ap = $('.ai-panel'); if (ap) ap.remove(); } if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); } if (e.key === 'Escape') $('.cmdk')?.remove(); });
const dh = (title, sub = '') => `<div class="dh"><div><h3>${title}</h3>${sub ? `<div class="muted" style="font-size:13px;margin-top:2px">${sub}</div>` : ''}</div><button class="ibtn x" data-close aria-label="Close">${ic('x')}</button></div>`;
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const sample = (t = 'Sample data for the prototype') => `<span class="faint" style="font-size:11.5px">${t}</span>`;
