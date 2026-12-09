/* Strata prototype — Monitor screens: login, overview, substations, site, assets, alarms, alarm investigation */
const SR = { crit: 3, warn: 2, attn: 1, ok: 0, off: 0 };
function siteWorst(id) { let w = 'ok'; D.ASSETS.filter(a => a.site === id).forEach(a => { const b = a.data === 'stale' ? 'ok' : band(A$(a.id).hi); if (SR[b] > SR[w]) w = b; }); activeAlarms({ lvl: 'site', id }).forEach(a => { if (SR[a.sev] > SR[w]) w = a.sev; }); return w; }
const crumbsFor = (sc, extra = []) => {
  const c = [[D.ORG.name, 'overview']];
  const u = me().scope;
  const s = sc.lvl === 'site' ? site(sc.id) : null, rg = sc.lvl === 'region' ? sc.id : s ? s.region : sc.lvl === 'sub' ? D.SUBS.find(x => x.id === sc.id).region : null;
  if (rg) c.push([region(rg).name, 'overview']);
  if (s) c.push([s.name, 'site-' + slug(s.id)]);
  const keep = u.lvl === 'company' ? 0 : u.lvl === 'region' ? 1 : 2;
  return [...c.slice(keep), ...extra];
};

/* ---------- login: one screen, live grid topology ---------- */
SC.login = () => `<main class="signin">
  <section class="sg-art" aria-label="Animated grid topology">
    <canvas id="topo" aria-hidden="true"></canvas>
    <div class="sg-brand">${logo()}<div><b>Strata</b><small>Asset intelligence</small></div></div>
    <div class="sg-chip c1" id="chipA"><span class="dot" style="background:#f43f5e"></span><div><b>TX_R2_S1_004_RM</b><span>Top oil 71.8 °C · threshold 70.0 °C</span></div></div>
    <div class="sg-chip c2"><span class="dot live" style="background:#00f0ff"></span><div><b>233 data points</b><span>Live · 1 s heartbeat</span></div></div>
    <div class="sg-chip c3" id="chipB"><span class="dot" style="background:#10b981"></span><div><b>HI 1.42 → 1.03</b><span>Fan bank 2 repaired · verified</span></div></div>
    <div class="sg-copy"><h1>Know what's happening across your grid, why, and what to do next.</h1><p>Monitoring, health intelligence and maintenance for substations and the equipment inside them.</p>
      <div class="sg-steps">${['Detect', 'Diagnose', 'Dispatch', 'Verify'].map((s, i) => `<span data-i="${i}">${s}</span>`).join('')}</div></div>
  </section>
  <section class="sg-form glass">
    <div><h2>Sign in</h2><p class="muted">Use your Northgrid Power account.</p></div>
    <button class="btn pri lg" style="width:100%" id="sso">${ic('shield', 's')}Continue with single sign-on</button>
    <div class="sg-or"><span>or</span></div>
    <form class="sg-em" id="emf"><label class="sr" for="em">Work email</label><input id="em" type="email" placeholder="Work email" autocomplete="off"><button class="btn" type="submit">Continue</button></form>
    <div><div class="sg-lbl">Prototype · choose a persona</div>
    <div class="sg-personas">${Object.entries(D.PEOPLE).map(([k, p]) => `<button class="sg-p" data-u="${k}"><span class="av" style="background:${p.col}">${p.ini}</span><span><b>${p.name.split(' ')[0]}</b><small>${p.title}</small></span></button>`).join('')}</div></div>
    <p class="faint" style="font-size:11.5px;margin:0">Prototype only: nothing you type is checked or stored.</p>
  </section></main>`;
SC.loginMount = () => {
  const enter = u => { S.user = u; S.scope = null; save(); location.hash = D.PEOPLE[u].land; render(); };
  $$('.sg-p').forEach(b => b.onclick = () => enter(b.dataset.u));
  $('#sso').onclick = () => enter('ravi'); $('#emf').onsubmit = e => { e.preventDefault(); enter('ravi'); };
  topology($('#topo'));
};
function topology(cv) {
  const ctx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, nodes = [], edges = [], pulses = [], dpr = Math.min(2, devicePixelRatio || 1);
  const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
  function build() {
    nodes = []; edges = []; pulses = [];
    const cols = 7, rows = 5;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (rnd() < .18) continue;
      const u = (c + .5 + (rnd() - .5) * .6) / cols, v = (r + .5 + (rnd() - .5) * .5) / rows;
      nodes.push({ u, v, big: rnd() < .3, ph: rnd() * 6, st: 0 });
    }
    // perspective plane: farther rows are smaller and closer together
    nodes.forEach(n => { const d = .55 + n.v * .45; n.x = W * (.5 + (n.u - .5) * (0.55 + n.v * .5)); n.y = H * (.14 + Math.pow(n.v, 1.15) * .46); n.s = d; });
    nodes.forEach((n, i) => { const near = nodes.map((m, j) => [j, Math.hypot(m.x - n.x, m.y - n.y)]).filter(q => q[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 2); near.forEach(([j]) => { if (!edges.some(e => (e[0] === j && e[1] === i))) edges.push([i, j]); }); });
    edges.forEach((e, k) => { if (k % 2 === 0) pulses.push({ e: k, t: rnd(), sp: .18 + rnd() * .25, c: rnd() < .5 ? '0,240,255' : '169,155,255' }); });
    alertN = nodes.reduce((b, n, i) => n.big && Math.abs(n.u - .55) + Math.abs(n.v - .55) < Math.abs(nodes[b].u - .55) + Math.abs(nodes[b].v - .55) ? i : b, 0);
  }
  let alertN = 0;
  function size() { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); build(); }
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const chipA = $('#chipA'), chipB = $('#chipB'), steps = $$('.sg-steps span');
  function frame(ms) {
    if (!cv.isConnected) { ro.disconnect(); return; }
    const t = ms / 1000, cyc = (t % 12) / 12, phase = cyc < .25 ? 0 : cyc < .5 ? 1 : cyc < .75 ? 2 : 3; // detect, diagnose, dispatch, verify
    ctx.clearRect(0, 0, W, H);
    // perspective floor grid
    ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) { const v = i / 12, y = H * (.14 + Math.pow(v, 1.15) * .46); ctx.strokeStyle = `rgba(159,180,255,${.05 + v * .08})`; ctx.beginPath(); ctx.moveTo(W * (.5 - (.55 + v * .5) / 2), y); ctx.lineTo(W * (.5 + (.55 + v * .5) / 2), y); ctx.stroke(); }
    for (let i = 0; i <= 10; i++) { const u = i / 10 - .5; ctx.strokeStyle = 'rgba(159,180,255,.07)'; ctx.beginPath(); ctx.moveTo(W * (.5 + u * .55), H * .14); ctx.lineTo(W * (.5 + u * 1.05), H * .6); ctx.stroke(); }
    // edges
    edges.forEach(([a, b]) => { const A = nodes[a], B = nodes[b]; const g = ctx.createLinearGradient(A.x, A.y, B.x, B.y); g.addColorStop(0, 'rgba(126,230,220,.35)'); g.addColorStop(1, 'rgba(169,155,255,.35)'); ctx.strokeStyle = g; ctx.lineWidth = 1.2 * (A.s + B.s) / 2; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); });
    // pulses
    pulses.forEach(p => { if (!reduce) p.t = (p.t + p.sp / 60) % 1; const [a, b] = edges[p.e], A = nodes[a], B = nodes[b], x = A.x + (B.x - A.x) * p.t, y = A.y + (B.y - A.y) * p.t; const g = ctx.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(${p.c},.95)`); g.addColorStop(1, `rgba(${p.c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); });
    // nodes
    nodes.forEach((n, i) => {
      const bob = reduce ? 0 : Math.sin(t * 1.2 + n.ph) * 2, r = (n.big ? 7 : 4) * n.s;
      let col = '126,230,220';
      if (i === alertN) col = phase === 3 ? '16,185,129' : phase === 2 ? '245,158,11' : '244,63,94';
      if (n.big || i === alertN) { const k = reduce ? .5 : ((t * .8 + n.ph) % 1.5) / 1.5; ctx.strokeStyle = `rgba(${col},${(i === alertN ? .9 : .45) * (1 - k)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(n.x, n.y + bob, r + k * (i === alertN ? 34 : 18), (r + k * (i === alertN ? 34 : 18)) * .45, 0, 0, 7); ctx.stroke(); }
      const g = ctx.createRadialGradient(n.x, n.y + bob, 0, n.x, n.y + bob, r * 3); g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y + bob, r * 3, 0, 7); ctx.fill();
      ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(n.x, n.y + bob, r, 0, 7); ctx.fill();
      if (n.big) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(n.x, n.y + bob, r * .38, 0, 7); ctx.fill(); }
    });
    // narrative chips follow the alert node
    const an = nodes[alertN];
    if (chipA && an) { chipA.style.left = (an.x + 22) + 'px'; chipA.style.top = (an.y - 64) + 'px'; chipA.style.opacity = phase < 2 ? 1 : 0; chipB.style.left = (an.x + 22) + 'px'; chipB.style.top = (an.y - 64) + 'px'; chipB.style.opacity = phase === 3 ? 1 : 0; steps.forEach((s, i) => s.classList.toggle('on', i === phase)); }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
/* ---------- overview ---------- */
const TIME = { today: 'Today', yest: 'Yesterday', '7d': 'Last 7 days', '30d': 'Last 30 days', custom: 'Custom' };
const DESC = { 'A-1042': 'Fan bank 2 slow to stage; top oil rising 0.42 °C/min under afternoon load.', 'A-1041': 'Health index above the 2.0 alarm threshold. DGA sample scheduled.', 'A-1043': 'Cell 14 below float limit; rest of the string balanced.', 'A-1039': 'Paper ageing drives the score. OEM team assigned.', 'A-1040': 'HV-B bushing tan δ rising over 30 days.', 'A-1037': 'Moisture in oil above limit; sampling assigned.', 'A-1038': 'Busbar joint hotspot found in IR survey; re-scan after retorque.', 'A-1044': 'PD sensor UHF-03 has not reported since 08:41.', 'A-1045': 'UPS feed stale for 50 minutes; values not used in HI.', 'A-1036': 'Model predicts HI will cross 2.0 within 30 days.' };
const LINKS = [['S_R1_S1_RMON', 'S_R1_S2_RMON'], ['S_R1_S1_RMON', 'CP_R3_S1_RMON'], ['CP_R3_S1_RMON', 'S_R2_S2_RMON'], ['CP_R3_S1_RMON', 'S_R2_S1_RMON'], ['S_R2_S1_RMON', 'S_R2_S3_RMON'], ['S_R2_S1_RMON', 'S_R2_S2_RMON'], ['S_R1_S2_RMON', 'S_R2_S3_RMON']];
function spark(sev, seed) {
  const pts = Array.from({ length: 16 }, (_, i) => { const base = sev === 'ok' ? 18 + Math.sin(i * .9 + seed) * 3 : 26 - i * (sev === 'crit' ? 1.35 : .8) + Math.sin(i * 1.3 + seed) * 2.2; return [i * 14, Math.max(3, base)]; });
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1].toFixed(1)).join(''); const l = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 210 34" preserveAspectRatio="none" aria-hidden="true"><path class="ln" d="${d}" fill="none" stroke="${COL(sev === 'off' ? 'off' : sev)}" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="${l[0]}" cy="${l[1]}" r="3.5" fill="${COL(sev)}"/></svg>`;
}
SC.overview = () => {
  let sc = curScope();
  const u = me().scope;
  if (!(u.lvl === 'company' || (sc.lvl === 'region' && u.lvl === 'region' && sc.id === u.id) || (sc.lvl === 'site' && inScope(sc.id)))) { sc = u; S.scope = null; }
  const as = scopeAssets(sc), act = activeAlarms(sc);
  const bands = { ok: 0, attn: 0, warn: 0, crit: 0, off: 0 };
  as.forEach(a => bands[a.data === 'stale' ? 'off' : band(A$(a.id).hi)]++);
  const sensT = as.reduce((s, a) => s + a.sensors[1], 0), sensOn = as.reduce((s, a) => s + a.sensors[0], 0);
  const sites = D.SITES.filter(s => inScope(s.id, sc) && inScope(s.id));
  const inSc = w => inScope(asset(w.asset).site, sc) && inScope(asset(w.asset).site);
  const wo = D.WORK.filter(w => inSc(w) && w.st !== 'Done').length + (S.inc.wo && !['Resolved', 'Closed'].includes(S.inc.status) && inScope('S_R2_S1_RMON', sc) ? 1 : 0);
  const over = D.WORK.filter(w => w.over && inSc(w)).length;
  const dl = { today: [1, 0], yest: [0, 1], '7d': [3, 2], '30d': [7, 5], custom: [3, 2] }[S.time];
  const kids = sc.lvl === 'company' ? D.REGIONS.map(r => ({ k: 'region', id: r.id, name: r.name, code: r.code, sc: { lvl: 'region', id: r.id } })) : D.SITES.filter(s => inScope(s.id, sc) && inScope(s.id)).map(s => ({ k: 'site', id: s.id, name: s.name, code: s.id, sc: { lvl: 'site', id: s.id } }));
  const ranked = act.slice().sort((a, b) => SR[b.sev] - SR[a.sev] || A$(b.asset).hi - A$(a.asset).hi || (a.status === 'New' ? -1 : 1));
  const top = ranked[0];
  const title = sc.lvl === 'company' ? 'Company overview' : scopeName(sc);
  const crit = act.filter(a => a.sev === 'crit').length;
  // donut
  const order = ['ok', 'attn', 'warn', 'crit', 'off'], C = 2 * Math.PI * 52; let accO = 0;
  const segs = order.filter(k => bands[k]).map(k => { const len = bands[k] / as.length * C, gap = 3; const sgm = `<circle class="seg" cx="60" cy="60" r="52" fill="none" stroke="${COL(k)}" stroke-width="13" stroke-linecap="round" stroke-dasharray="0 ${C}" data-d="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-accO}"/>`; accO += len; return sgm; }).join('');
  const canAck = top && top.id === 'A-1042' && top.status === 'New' && ['operator', 'engineer', 'manager'].includes(role()) && !S.preview;
  const feedCard = kd => {
    const ka = activeAlarms(kd.sc).sort((a, b) => SR[b.sev] - SR[a.sev]), kas = D.ASSETS.filter(a => inScope(a.site, kd.sc)), t = ka[0];
    const worst = kd.k === 'site' ? siteWorst(kd.id) : t ? t.sev : 'ok';
    const owners = [...new Set(ka.map(a => a.owner).filter(Boolean))].slice(0, 2).map(o => D.PEOPLE[o] || { ini: (D.OTHERS[o] || '?').split(' ').map(x => x[0]).join('').slice(0, 2), col: '#94a3b8' });
    const avgHi = kas.reduce((s, a) => s + A$(a.id).hi, 0) / kas.length;
    return `<article class="feed-card tint-${worst === 'off' ? 'ok' : worst}" data-name="${esc((kd.name + ' ' + kd.code).toLowerCase())}">
      <div class="flex" style="justify-content:space-between">${sev(worst, SEVNAME[worst] + (t ? ' · ' + { health: 'Health', condition: 'Condition', monitoring: 'Data' }[t.fam] : ''))}${owners.length ? `<span class="avs">${owners.map(p => `<span class="av" style="background:${p.col}">${p.ini}</span>`).join('')}</span>` : `<span></span>`}</div>
      <div><h3>${esc(kd.name)}</h3><div class="code">${kd.code} (${kas.length} units)</div></div>
      <div class="metric">${t ? `<div class="top"><span>${esc(t.name.replace(' (cell 14)', ''))}</span><span class="big" style="color:${COL(t.sev)}">${esc(t.val.split(' in ')[0].replace('No data for ', ''))}</span></div><div class="lim" style="text-align:right">/ ${esc(t.th)}</div>${spark(t.sev, kd.code.length)}<p>${esc(DESC[t.id] || '')}</p>` : `<div class="top"><span>Average health index</span><span class="big" style="color:${COL('ok')}">${avgHi.toFixed(2)}</span></div>${spark('ok', 2)}<p>All ${kas.length} assets within expected range. No open alarms.</p>`}</div>
      <div class="feed-foot"><span>${ka.length ? `${ka.length} open · ${ka.filter(a => a.sev === 'crit').length} critical` : 'Next round: 12 Dec'}</span><button class="btn sm blk" data-sc='${JSON.stringify(kd.sc)}' data-k="${kd.k}">${t ? 'Investigate' : 'Open'}</button></div>
    </article>`;
  };
  const famL = { health: 'Health', condition: 'Condition', monitoring: 'Data' };
  const feedRow = kd => {
    const ka = activeAlarms(kd.sc).sort((a, b) => SR[b.sev] - SR[a.sev]), kas = D.ASSETS.filter(a => inScope(a.site, kd.sc)), t = ka[0];
    const worst = kd.k === 'site' ? siteWorst(kd.id) : t ? t.sev : 'ok';
    const avgHi = kas.reduce((s, a) => s + A$(a.id).hi, 0) / kas.length;
    return `<article class="fcard tint-${worst === 'off' ? 'ok' : worst}" data-name="${esc((kd.name + ' ' + kd.code).toLowerCase())}">
      <div class="fc-top"><div style="min-width:0"><div class="flex" style="gap:8px">${sev(worst)}<h3>${esc(kd.name)}</h3></div><div class="code">${kd.code} · ${kas.length} assets · ${ka.length} open</div></div>
        <div class="fc-val"><b style="color:${COL(t ? t.sev : 'ok')}">${t ? esc(t.val.split(' in ')[0].replace('No data for ', '').replace(' since last reading', '')) : avgHi.toFixed(2)}</b><span>${t ? '/ ' + esc(t.th) : 'avg HI'}</span></div></div>
      <div class="fc-mid"><span class="fc-what">${t ? esc(t.name.split(' (')[0]) + ' · ' + famL[t.fam] : 'All assets within range'}</span>${spark(t ? t.sev : 'ok', kd.code.length)}</div>
      <div class="fc-foot"><span>${t ? esc(DESC[t.id] || '') : 'No open alarms'}</span><button class="btn sm blk" data-sc='${JSON.stringify(kd.sc)}' data-k="${kd.k}">${t ? 'Investigate' : 'Open'}</button></div>
    </article>`;
  };
  const xs = myActions(), nAct = xs.filter(x => x.sev !== 'info').length;
  const secH = (n, t, sub, r = '') => `<div class="sec-h"><span class="sec-n">${n}</span><h2>${t}</h2><span class="sec-sub">${sub}</span><span class="sec-r">${r}</span></div>`;
  const kpis = [
    ['Active alarms', act.length, `${crit} critical`, crit ? 'crit' : '', 'alarms'],
    ['Active warnings', act.filter(a => a.sev === 'warn').length, `+${dl[1]} in period`, 'warn', 'alarms'],
    ['Critical assets', bands.crit, 'HI 3.0 or more', bands.crit ? 'crit' : 'ok', 'assets:crit'],
    ['Needs attention', bands.attn + bands.warn, `${bands.attn} attn · ${bands.warn} warn`, 'warn', 'assets:attn'],
    ['Healthy assets', bands.ok, `of ${as.length} total`, 'ok', 'assets:ok'],
    ['Offline sensors', sensT - sensOn, `of ${sensT} points`, 'off', 'alarms:monitoring'],
    ['Pending work', wo, `${over} overdue`, over ? 'crit' : '', 'maintenance'],
    ['MTTR', { today: '—', yest: '5.1 h', '7d': '6.4 h', '30d': '8.9 h', custom: '6.4 h' }[S.time], TIME[S.time], '', 'maintenance']
  ];
  return {
    crumbs: crumbsFor(sc, [['Overview']]),
    html: `<div class="ph" style="padding-top:2px"><div><nav class="crumbs" style="padding:0 0 6px">${crumbsFor(sc, [['Overview']]).map((c, i, arr) => i === arr.length - 1 ? `<b>${esc(c[0])}</b>` : `<a href="#${c[1]}" ${c[1] === 'overview' ? 'data-up="1"' : ''}>${esc(c[0])}</a>${ic('chev', 's')}`).join('')}</nav><h1>${esc(title)}</h1><p>${sites.length} substation${sites.length === 1 ? '' : 's'} · ${as.length} assets · ${(sensOn / sensT * 100).toFixed(1)}% of data points live · as of 14:46:20 IST</p></div>
      <div class="acts"><div class="seg" role="group" aria-label="Time range">${Object.entries(TIME).map(([k, l]) => `<button data-t="${k}" class="${S.time === k ? 'on' : ''}">${l}</button>`).join('')}</div>${sc.lvl !== u.lvl ? `<button class="btn" id="up">${ic('back', 's')}${esc(scopeName(u))}</button>` : ''}</div></div>

    <section class="sec" aria-label="Status now">${secH(1, 'Status now', TIME[S.time])}
      <div class="kpi8">${kpis.map(k => `<button class="stat" data-go="${k[4]}"><span class="l">${k[0]}</span><span class="v count" data-v="${k[1]}" style="color:${k[3] ? COL(k[3]) : 'inherit'}">${k[1]}</span><span class="d">${k[2]}</span></button>`).join('')}</div></section>

    <section class="sec" aria-label="Needs attention">${secH(2, 'Needs attention', 'What to act on first')}
      <div class="row3">
        <article class="glass panel ${xs.some(x => x.sev === 'crit') ? 'tint-crit' : ''}"><div class="ph2"><div><div class="flex" style="gap:8px"><span class="dot ${nAct ? 'live' : ''}" style="background:${nAct ? COL('crit') : COL('ok')}"></span><h3 class="eyebrow">Needs your action</h3></div><div class="sub">${esc(me().title)} · ${nAct ? nAct + ' item' + (nAct === 1 ? '' : 's') : 'all caught up'}</div></div>${xs.length > 4 ? `<button class="btn sm" id="allActs">All ${xs.length}</button>` : ''}</div>
          <div class="list">${xs.slice(0, 4).map(x => actRow(x, 'tight')).join('') || '<div class="empty" style="padding:14px">Nothing waiting for you.</div>'}</div></article>
        <article class="glass panel"><div class="ph2"><div><h3 class="eyebrow">Priority issues</h3><div class="sub">By severity, health impact, time open</div></div><a class="btn sm" href="#alarms">All ${act.length}</a></div>
          <div class="list">${ranked.slice(0, 4).map(a => `<a class="act tight" href="#alarm-${a.id.toLowerCase()}"><span class="aico ${a.sev}">${ic(SEVICON[a.sev], 's')}</span><div style="min-width:0;flex:1"><div class="t">${esc(a.name.split(' (')[0])}</div><div class="s"><span class="mono">${a.asset}</span> · ${a.status}</div></div><span class="vchip ${a.sev}">${esc(a.val.split(' in ')[0].replace('No data for ', '').replace(' since last reading', ''))}</span></a>`).join('') || '<div class="empty">No open issues</div>'}</div></article>
        <article class="glass panel"><div class="ph2"><div><h3 class="eyebrow">Fleet health</h3><div class="sub">HI 0 to 4, lower is better</div></div><a class="btn sm" href="#health">Details</a></div>
          <div class="fh-body"><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="Health distribution"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--off-bg)" stroke-width="13"/>${segs}</svg><div class="c"><div><b class="count" data-v="${as.length}">${as.length}</b><small>ASSETS</small></div></div></div>
          <div class="fh-leg">${[['ok', 'Healthy', '< 1.0'], ['attn', 'Attention', '1–2'], ['warn', 'Warning', '2–3'], ['crit', 'Critical', '≥ 3'], ['off', 'Stale data', '']].filter(r => r[0] !== 'off' || bands.off).map(([k, l, r]) => `<button data-go="assets:${k === 'warn' ? 'attn' : k === 'off' ? 'all' : k}"><span class="dot" style="background:${COL(k)}"></span>${l}<span class="faint">${r}</span><b>${bands[k]}</b></button>`).join('')}</div></div></article>
      </div></section>

    <section class="sec" aria-label="Where it is happening">${secH(3, 'Where it is happening', `${kids.length} ${sc.lvl === 'company' ? 'regions' : kids.length === 1 ? 'substation' : 'substations'} · live grid`)}
      <div class="row2">
        <article class="glass panel holo"><div class="ph2"><div><div class="flex" style="gap:10px"><h3 class="eyebrow">Grid map</h3><span class="mtag brand">GIS · WGS84</span></div><div class="sub">Drag to rotate · select a pin to open the substation</div></div>
          <div class="flex" style="gap:8px"><div class="seg" role="group" aria-label="Map view">${[['holo', 'Holo GIS'], ['mimic', 'Mimic'], ['sld', 'SLD']].map(([k, l]) => `<button data-v="${k}" class="${(S.mview || 'holo') === k ? 'on' : ''}">${l}</button>`).join('')}</div><button class="circ" style="width:32px;height:32px;box-shadow:none" id="fs" aria-label="Full screen">${ic('out', 's')}</button></div></div>
          ${(S.mview || 'holo') === 'holo' ? holoHTML('stage', top) : `<div class="holo-stage" id="stage"><div class="map" style="position:absolute;inset:16px;border:0;background:none">${mapSVG(sc)}</div></div>`}</article>
        <article class="glass panel feedp"><div class="ph2"><div><div class="flex" style="gap:8px"><span class="dot live" style="background:var(--cyan)"></span><h3 class="eyebrow">Live ${sc.lvl === 'company' ? 'region' : 'substation'} feed</h3></div><div class="sub">Worst reading per ${sc.lvl === 'company' ? 'region' : 'site'}</div></div></div>
          ${kids.length > 3 ? `<label class="flt">${ic('search', 's')}<input id="fflt" placeholder="Filter by name or code" aria-label="Filter feed"></label>` : ''}
          <div class="fc-list">${kids.map(feedRow).join('')}</div></article>
      </div></section>

    <section class="sec" aria-label="Operations">${secH(4, 'Operations', 'Alarms, work and data health')}
      <div class="row3">
        <article class="glass panel"><div class="ph2"><div><h3 class="eyebrow">Alarm summary</h3><div class="sub">Open, by family and severity</div></div></div>
          <div class="tblwrap"><table class="tbl"><thead><tr><th>Family</th><th class="num">Crit.</th><th class="num">Warn.</th><th class="num">Attn.</th><th class="num">Total</th></tr></thead><tbody>${[['health', 'Health index'], ['condition', 'Condition'], ['monitoring', 'Monitoring']].map(([f, l]) => { const x = act.filter(a => a.fam === f); return `<tr class="click" data-fam="${f}"><td><b>${l}</b></td>${['crit', 'warn', 'attn'].map(k => `<td class="num mono" style="color:${x.filter(a => a.sev === k).length ? COL(k) : 'var(--ink-3)'};font-weight:700">${x.filter(a => a.sev === k).length}</td>`).join('')}<td class="num mono"><b>${x.length}</b></td></tr>`; }).join('')}</tbody></table></div></article>
        <article class="glass panel"><div class="ph2"><div><h3 class="eyebrow">Maintenance</h3><div class="sub">Open work in scope</div></div><a class="btn sm" href="#maintenance">Board</a></div>
          ${['Proposed', 'Approved', 'Assigned', 'In progress'].map(st => { const n = D.WORK.filter(w => w.st === st && inSc(w)).length + (st === 'Proposed' && S.inc.wo && S.inc.status === 'Under investigation' ? 1 : 0); return `<div class="hbar" style="grid-template-columns:90px minmax(0,1fr) 30px"><span>${st}</span><span class="tr"><b style="width:${n * 25}%;background:linear-gradient(90deg,#6366f1,#00f0ff)"></b></span><b class="mono" style="text-align:right">${n}</b></div>`; }).join('')}
          <div class="flex wrap" style="gap:8px;margin-top:12px">${sev(over ? 'crit' : 'ok', over + ' overdue')}${sev('ok', '1 of 3 technicians free')}</div></article>
        <article class="glass panel"><div class="ph2"><div><h3 class="eyebrow">Data feeds</h3><div class="sub">${sensT} data points by status</div></div><button class="btn sm" data-go="alarms:monitoring">Issues</button></div>
          ${[['Online', sensOn - 3, 'ok'], ['Delayed', 1, 'attn'], ['Stale', as.some(a => a.data === 'stale') ? 4 : 0, 'off'], ['Offline', Math.max(0, sensT - sensOn - (as.some(a => a.data === 'stale') ? 4 : 0)), 'off'], ['Lab / manual', 2, 'brand']].map(([l, v, k]) => `<div class="hbar" style="grid-template-columns:84px minmax(0,1fr) 36px"><span>${l}</span><span class="tr"><b style="width:${Math.max(0, v) / sensT * 100}%;background:${COL(k)}"></b></span><b class="mono" style="text-align:right">${Math.max(0, v)}</b></div>`).join('')}</article>
      </div></section>

    ${kids.length > 1 ? `<section class="sec" aria-label="Comparison">${secH(5, sc.lvl === 'company' ? 'Regional comparison' : 'Substation comparison', TIME[S.time] + ' · average of calculated asset health')}
      <article class="glass panel"><div class="tblwrap"><table class="tbl"><thead><tr><th>${sc.lvl === 'company' ? 'Region' : 'Substation'}</th><th class="num">Assets</th><th>Average HI</th><th>Worst asset</th><th class="num">Critical</th><th class="num">Warning</th><th class="num">Offline points</th><th class="num">Open work</th><th class="num">MTTR</th></tr></thead><tbody>
        ${kids.map((kd, i) => { const ka = D.ASSETS.filter(a => inScope(a.site, kd.sc)), al = activeAlarms(kd.sc), avg = ka.reduce((s, a) => s + A$(a.id).hi, 0) / ka.length, w = ka.slice().sort((a, b) => A$(b.id).hi - A$(a.id).hi)[0]; return `<tr class="click" data-sc='${JSON.stringify(kd.sc)}' data-k="${kd.k}"><td><b>${esc(kd.name)}</b><div class="mono faint" style="font-size:11px">${kd.code}</div></td><td class="num">${ka.length}</td><td>${hiCell(avg)}</td><td><span class="mono" style="font-size:12px">${w.id}</span> ${sev(band(A$(w.id).hi), A$(w.id).hi.toFixed(2))}</td><td class="num mono" style="color:var(--crit);font-weight:700">${al.filter(a => a.sev === 'crit').length}</td><td class="num mono" style="color:var(--warn);font-weight:700">${al.filter(a => a.sev === 'warn').length}</td><td class="num">${ka.reduce((s, a) => s + a.sensors[1] - a.sensors[0], 0)}</td><td class="num">${D.WORK.filter(x => x.st !== 'Done' && inScope(asset(x.asset).site, kd.sc)).length}</td><td class="num">${[6.4, 5.2, 8.1, 4.9, 7.3, 6.0][i]} h</td></tr>`; }).join('')}</tbody></table></div></article></section>` : ''}`,
    mount() {
      $$('[data-t]').forEach(b => b.onclick = () => { if (b.dataset.t === 'custom') return customRange(); S.time = b.dataset.t; save(); render(); });
      $$('[data-go]').forEach(b => b.onclick = () => { const [h, f] = b.dataset.go.split(':'); S.filt = f || null; save(); go(h); });
      $$('[data-sc]').forEach(b => b.onclick = () => { const s = JSON.parse(b.dataset.sc); if (b.dataset.k === 'site') go('site-' + slug(s.id)); else setScope(s); });
      $$('tr[data-fam]').forEach(r => r.onclick = () => { S.filt = r.dataset.fam; save(); go('alarms'); });
      $('#up') && ($('#up').onclick = () => setScope(null));
      $$('[data-up]').forEach(a => a.onclick = e => { e.preventDefault(); setScope(null); });
      $('#fflt') && ($('#fflt').oninput = e => { const v = e.target.value.trim().toLowerCase(); $$('.fcard[data-name]').forEach(c => c.style.display = !v || c.dataset.name.includes(v) ? '' : 'none'); });
      $('#allActs') && ($('#allActs').onclick = inboxDrawer); bindActs();
      $$('[data-v]', $('.holo')).forEach(b => b.dataset.v && b.tagName === 'BUTTON' && (b.onclick = () => { if (b.dataset.v === 'sld') return toast('Single-line diagram view connects to the existing SLD module (sample)', 'ai'); S.mview = b.dataset.v; save(); render(); }));
      $('#fs').onclick = () => { const st = $('#stage'); try { st.requestFullscreen ? st.requestFullscreen() : null; } catch (e) { } };
      // donut + count-up animations
      const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => $$('.donut .seg').forEach(c => c.setAttribute('stroke-dasharray', c.dataset.d)));
      if (!rm) $$('.count').forEach(el => { const raw = el.dataset.v, n = parseFloat(raw); if (isNaN(n) || /h$|—/.test(raw)) return; const suf = raw.replace(/^[\d.]+/, ''), dp = (raw.split('.')[1] || '').replace(/\D/g, '').length, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 900), e2 = 1 - Math.pow(1 - k, 3); el.textContent = (n * e2).toFixed(dp) + suf; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      if ((S.mview || 'holo') === 'holo') mountHolo('stage', sites, sc, { alarm: top }); else bindMap();
    }
  };
};

/* ---------- reusable holographic map ---------- */
function holoHTML(id, alarm, cls = '') {
  return `<div class="holo-stage ${cls}" id="${id}">
    <span class="chip"><span class="dot live"></span>Live grid <span class="hz">1 s</span></span>
    ${alarm ? `<a class="focus-card" data-fc href="#alarm-${alarm.id.toLowerCase()}">${fcHTML(alarm)}</a>` : `<a class="focus-card" data-fc style="display:none"></a>`}
    <div class="zoomc"><button data-z="-.35" aria-label="Zoom in">+</button><button data-z=".35" aria-label="Zoom out">−</button><button data-z="0" aria-label="Reset view">${ic('pin', 's')}</button></div>
    <div class="glegend">${['crit', 'warn', 'attn', 'ok'].map(k => `<span><i style="background:${COL(k)}"></i>${SEVNAME[k]}</span>`).join('')}</div>
  </div>`;
}
const fcHTML = t => `<div class="fh"><span style="color:${COL(t.sev)}">● ${SEVNAME[t.sev]} · ${{ health: 'Health', condition: 'Condition', monitoring: 'Data' }[t.fam]}</span><span class="faint">${t.id}</span></div><div class="id">${t.asset}</div><div class="vv" style="color:${COL(t.sev)}">${esc(t.name.split(' (')[0])}: ${esc(t.val)} <span class="faint" style="font-weight:400">/ ${esc(t.th)}</span></div><div class="kvr"><span>${site(asset(t.asset).site).name}</span><b>${t.status}</b></div>`;
function mountHolo(id, sites, sc, o = {}) {
  const stg = $('#' + id); if (!stg) return null;
  const fc = $('[data-fc]', stg), dflt = o.alarm || null;
  const showFor = s => { if (!fc) return; const t = s ? activeAlarms({ lvl: 'site', id: s.id }).sort((a, b) => SR[b.sev] - SR[a.sev])[0] : dflt; if (!s && !t) { fc.style.display = 'none'; return; } fc.style.display = ''; if (!t) { fc.href = '#site-' + slug(s.id); fc.innerHTML = `<div class="fh"><span style="color:${COL('ok')}">● Healthy</span><span class="faint">${s.kv}</span></div><div class="id">${esc(s.name)}</div><div class="vv faint">No open alarms · ${D.ASSETS.filter(a => a.site === s.id).length} assets</div>`; return; } fc.href = '#alarm-' + t.id.toLowerCase(); fc.innerHTML = fcHTML(t); };
  const ctl = Globe.mount(stg, { sites, links: LINKS, worst: siteWorst, dist: o.dist, focus: o.focus, count: x => D.ASSETS.filter(a => a.site === x).length + ' assets', onPick: s => go('site-' + slug(s.id)), onHover: s => { showFor(s || (o.focus ? site(o.focus) : null)); o.onHover && o.onHover(s); } });
  if (!ctl) { const m = document.createElement('div'); m.className = 'map'; m.style.cssText = 'position:absolute;inset:60px 60px 56px 18px;border:0;background:none'; m.innerHTML = mapSVG(sc); stg.appendChild(m); $$('.zoomc', stg).forEach(z => z.style.display = 'none'); bindMap(); return null; }
  $$('[data-z]', stg).forEach(b => b.onclick = () => +b.dataset.z ? ctl.zoom(+b.dataset.z) : (o.focus ? ctl.focus(o.focus) : ctl.reset()));
  if (o.focus) showFor(site(o.focus));
  return ctl;
}
function customRange() { openModal(dh('Custom date range') + `<div class="grid" style="grid-template-columns:1fr 1fr"><div class="field"><label for="d1">From</label><input id="d1" type="date" value="2026-11-25"></div><div class="field"><label for="d2">To</label><input id="d2" type="date" value="2026-12-09"></div></div><div class="flex"><button class="btn pri" id="dok">Apply</button><button class="btn" data-close>Cancel</button></div>`, w => $('#dok', w).onclick = () => { S.time = 'custom'; save(); closeOverlay(); render(); }); }

function mapSVG(sc) {
  const R = { R1: 'M20,50 C80,30 200,28 255,40 L265,175 L230,300 L70,310 C40,250 25,150 20,50Z', R3: 'M255,40 L455,48 C470,100 465,160 450,200 L265,190 L265,175Z', R2: 'M265,190 L450,200 C520,190 600,170 620,210 C630,280 600,360 520,380 L300,380 L230,300Z' };
  const LBL = { R1: [40, 290], R3: [290, 70], R2: [520, 368] };
  const lines = [['S_R1_S1_RMON', 'S_R1_S2_RMON'], ['S_R1_S1_RMON', 'CP_R3_S1_RMON'], ['CP_R3_S1_RMON', 'S_R2_S2_RMON'], ['CP_R3_S1_RMON', 'S_R2_S1_RMON'], ['S_R2_S1_RMON', 'S_R2_S3_RMON'], ['S_R2_S1_RMON', 'S_R2_S2_RMON'], ['S_R1_S2_RMON', 'S_R2_S3_RMON']];
  const vis = s => inScope(s.id);
  const VB = { R1: '0 20 300 310', R2: '215 165 425 245', R3: '230 30 250 190' };
  const u = me().scope, zr = sc.lvl === 'region' ? sc.id : sc.lvl === 'site' ? site(sc.id).region : u.lvl === 'region' ? u.id : null;
  let g = `<svg viewBox="${zr ? VB[zr] : '0 0 640 400'}" role="img" aria-label="Map of regions and substations"><defs><pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="${COL('ink3')}" opacity=".25"/></pattern></defs><rect width="640" height="400" fill="url(#dots)"/>`;
  D.REGIONS.forEach(r => {
    const mine = me().scope.lvl === 'company' || (me().scope.lvl === 'region' && me().scope.id === r.id) || (me().scope.lvl === 'site' && site(me().scope.id).region === r.id);
    const act = sc.lvl === 'region' && sc.id === r.id;
    g += `<g class="${mine ? 'rg' : ''}" ${mine ? `data-rg="${r.id}" tabindex="0" role="button" aria-label="${r.name} region"` : ''}><path d="${R[r.id]}" fill="${mine ? COL('brand') : COL('off')}" fill-opacity="${act ? .16 : mine ? .08 : .05}" stroke="${mine ? COL('brand') : COL('off')}" stroke-opacity="${mine ? .5 : .3}" stroke-width="1.5"/>${mine || !zr ? `<text x="${LBL[r.id][0]}" y="${LBL[r.id][1]}" font-size="12" font-weight="800" fill="${mine ? COL('ink2') : COL('off')}">${r.name}${mine ? '' : ' · outside your scope'}</text>` : ''}</g>`;
  });
  lines.forEach(([a, b]) => { const A1 = site(a), B = site(b); if (vis(A1) && vis(B)) g += `<line x1="${A1.x}" y1="${A1.y}" x2="${B.x}" y2="${B.y}" stroke="${COL('brand')}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="${a.includes('R1_S2') || b.includes('S3') ? '5 4' : ''}"/>`; });
  D.SITES.filter(vis).forEach(s => {
    const w = siteWorst(s.id), unack = activeAlarms({ lvl: 'site', id: s.id }).some(a => a.sev === 'crit' && a.status === 'New');
    g += `<g class="pin" data-site="${slug(s.id)}" tabindex="0" role="button" aria-label="${s.name}, ${SEVNAME[w]}">${unack ? `<circle cx="${s.x}" cy="${s.y}" r="11" fill="${COL(w)}" class="pulse"/>` : ''}<circle class="c" cx="${s.x}" cy="${s.y}" r="11" fill="${COL(w)}" stroke="#fff" stroke-width="3"/><text x="${s.x}" y="${s.y + 4}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${D.ASSETS.filter(a => a.site === s.id).length}</text><text x="${s.x}" y="${s.y + 28}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${COL('ink')}" paint-order="stroke" stroke="${COL('--glass-2')}" stroke-width="4">${s.name}</text></g>`;
  });
  return g + '</svg>';
}
function bindMap() {
  $$('.map [data-rg]').forEach(r => { const f = () => setScope({ lvl: 'region', id: r.dataset.rg }); r.onclick = f; r.onkeydown = e => e.key === 'Enter' && f(); });
  $$('.map .pin').forEach(p => { const f = e => { e.stopPropagation(); go('site-' + p.dataset.site); }; p.onclick = f; p.onkeydown = e => e.key === 'Enter' && f(e); });
}

/* ---------- substations ---------- */
SC.substations = () => {
  const sites = D.SITES.filter(s => inScope(s.id)).sort((a, b) => SR[siteWorst(b.id)] - SR[siteWorst(a.id)]);
  const top = activeAlarms(me().scope).sort((a, b) => SR[b.sev] - SR[a.sev])[0];
  let ctl;
  return {
    crumbs: crumbsFor(me().scope, [['Substations']]),
    html: `<div class="ph"><div><h1>Substations</h1><p>${sites.length} substation${sites.length === 1 ? '' : 's'} in ${esc(scopeName(me().scope))} · hover a row to find it on the globe</p></div><div class="acts"><div class="seg">${[['holo', 'Holo GIS'], ['mimic', 'Mimic']].map(([k, l]) => `<button data-mv="${k}" class="${(S.mview || 'holo') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div></div>
    <div class="grid g12"><section class="c7 glass panel holo"><div class="ptitle"><div><div class="flex" style="gap:10px"><h2>Grid map</h2><span class="mtag brand">GIS · WGS84</span></div><p>Pins show each substation's most severe state; arcs show live power flow</p></div></div>
      ${(S.mview || 'holo') === 'holo' ? holoHTML('sstage', top, 'md') : `<div class="holo-stage md" id="sstage"><div class="map" style="position:absolute;inset:16px;border:0;background:none">${mapSVG(me().scope)}</div></div>`}</section>
    <section class="c5 glass panel"><div class="ptitle"><div><h2>All substations</h2><p>Sorted by most severe state</p></div></div><div class="list">${sites.map(s => { const al = activeAlarms({ lvl: 'site', id: s.id }); const as = D.ASSETS.filter(a => a.site === s.id); const w = siteWorst(s.id); return `<a class="row siterow" data-sid="${s.id}" href="#site-${slug(s.id)}">${sev(w)}<div><div class="t">${s.name} <span class="faint" style="font-weight:600">${s.kv}</span></div><div class="s mono">${s.id}</div></div><div style="margin-left:auto;text-align:right" class="s">${as.length} assets<br>${al.length} alarm${al.length === 1 ? '' : 's'} · ${as.reduce((x, a) => x + a.sensors[1] - a.sensors[0], 0)} offline pts</div></a>`; }).join('')}</div></section></div>`,
    mount() {
      $$('[data-mv]').forEach(b => b.onclick = () => { S.mview = b.dataset.mv; save(); render(); });
      if ((S.mview || 'holo') === 'holo') ctl = mountHolo('sstage', sites, me().scope, { alarm: top, dist: 3.6, onHover: s => $$('.siterow').forEach(r => r.classList.toggle('on', !!s && r.dataset.sid === s.id)) }); else bindMap();
      $$('.siterow').forEach(r => { r.onmouseenter = r.onfocus = () => { ctl && ctl.focus(r.dataset.sid); $$('.siterow').forEach(x => x.classList.toggle('on', x === r)); }; });
    }
  };
};
SC.site = arg => {
  const s = D.SITES.find(x => slug(x.id) === arg);
  if (!s || !inScope(s.id)) return { crumbs: [['Substations', 'substations'], ['Not available']], html: `<section class="glass panel locked"><div>${ic('lock', 'l')}<h2>This substation is outside your scope</h2><a class="btn" href="#substations">Back to substations</a></div></section>` };
  const as = D.ASSETS.filter(a => a.site === s.id), al = activeAlarms({ lvl: 'site', id: s.id });
  const rooms = [...new Set(as.map(a => a.loc))];
  return {
    crumbs: crumbsFor({ lvl: 'site', id: s.id }),
    html: `<div class="ph"><div><div class="flex">${sev(siteWorst(s.id))}<span class="tag mono">${s.id}</span></div><h1 style="margin-top:6px">${s.name} substation</h1><p>${s.kv} · ${region(s.region).name} region, ${D.SUBS.find(x => x.id === s.sub).name} sub-region</p></div><div class="acts"><button class="btn" id="siteOv">${ic('grid', 's')}Overview at this site</button></div></div>
    <section class="kpis">${[['Assets', as.length, ''], ['Active alarms', al.length, al.some(a => a.sev === 'crit') ? 'crit' : ''], ['Offline data points', as.reduce((x, a) => x + a.sensors[1] - a.sensors[0], 0), 'off'], ['Worst HI', Math.max(...as.map(a => A$(a.id).hi)).toFixed(2), band(Math.max(...as.map(a => A$(a.id).hi)))]].map(k => `<div class="kpi glass ${k[2]}"><span class="l">${k[0]}</span><span class="v">${k[1]}</span></div>`).join('')}</section>
    <div class="grid g12"><section class="c8 glass panel"><div class="ptitle"><div><h2>Asset inventory</h2><p>Grouped by building or room</p></div></div>
      ${rooms.map(r => `<h3 style="font-size:12.5px;color:var(--ink-3);margin:12px 0 6px">${ic('pin', 's')} ${esc(r)}</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>Asset</th><th>Type</th><th>Health index</th><th>Data</th><th class="num">Alarms</th></tr></thead><tbody>${as.filter(a => a.loc === r).map(a => `<tr class="click" data-a="${slug(a.id)}"><td><b class="mono">${a.id}</b><div class="faint" style="font-size:12px">${esc(a.name)}</div></td><td>${D.TYPES[a.type]}</td><td>${hiCell(A$(a.id).hi, a.data === 'stale')}</td><td>${fresh(a.data, a.data === 'stale' ? '50 min' : '')}${a.sensors[0] < a.sensors[1] && a.data === 'online' ? `<div class="faint" style="font-size:11px">${a.sensors[1] - a.sensors[0]} of ${a.sensors[1]} points offline</div>` : ''}</td><td class="num">${al.filter(x => x.asset === a.id).map(x => sev(x.sev, x.id)).join(' ') || '—'}</td></tr>`).join('')}</tbody></table></div>`).join('')}
    </section><section class="c4 col-gap"><article class="glass panel holo" style="padding:18px"><div class="ptitle" style="margin-bottom:10px"><div><h2>Location</h2><p>${region(s.region).name} grid · ${s.kv}</p></div></div>${holoHTML('lstage', null, 'sm')}</article><article class="glass panel"><div class="ptitle"><div><h2>Recent events</h2></div></div><ul class="timeline">${al.map(a => `<li class="${a.sev === 'crit' ? 'crit' : ''}"><time>${a.trig}</time><a href="#alarm-${a.id.toLowerCase()}"><b>${a.id}</b></a> ${esc(a.name)}</li>`).join('')}<li class="ok"><time>8 Dec 17:20</time>Visual round INS-2185 completed, no defects</li><li class="ok"><time>4 Dec 11:02</time>WO-88301 breaker timing test closed</li></ul></article></section></div>`,
    mount() { mountHolo('lstage', D.SITES.filter(x => inScope(x.id)), me().scope, { focus: s.id, dist: 3.2 }); $$('tr[data-a]').forEach(r => r.onclick = () => go('asset-' + r.dataset.a)); $('#siteOv').onclick = () => { S.scope = { lvl: 'site', id: s.id }; save(); go('overview'); }; }
  };
};

/* ---------- assets ---------- */
SC.assets = () => {
  const f = S.filt && ['ok', 'attn', 'crit'].includes(S.filt) ? S.filt : 'all';
  const list = scopeAssets(me().scope).filter(a => f === 'all' || (f === 'attn' ? ['attn', 'warn'].includes(band(A$(a.id).hi)) : band(A$(a.id).hi) === f) && a.data !== 'stale');
  return {
    crumbs: crumbsFor(me().scope, [['Assets']]),
    html: `<div class="ph"><div><h1>Assets</h1><p>${list.length} assets in ${esc(scopeName(me().scope))}</p></div><div class="acts"><div class="seg">${[['all', 'All'], ['ok', 'Healthy'], ['attn', 'Needs attention'], ['crit', 'Critical']].map(([k, l]) => `<button data-f="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div><select id="ty" class="btn" aria-label="Asset type"><option value="">All types</option>${Object.entries(D.TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div></div>
    <section class="glass panel"><div class="tblwrap"><table class="tbl"><thead><tr><th>Asset</th><th>Type</th><th>Substation</th><th>Calculated HI</th><th>Predicted HI (30 d)</th><th>Data</th><th class="num">Age</th></tr></thead><tbody id="atb">${list.map(a => { const x = A$(a.id); return `<tr class="click" data-a="${slug(a.id)}" data-t="${a.type}"><td><b class="mono">${a.id}</b><div class="faint" style="font-size:12px">${esc(a.name)}</div></td><td>${D.TYPES[a.type]}</td><td>${site(a.site).name}</td><td>${hiCell(x.hi, a.data === 'stale')}</td><td>${x.pred ? `<span class="hibar" style="color:var(--ink-2)">${x.pred.toFixed(2)} ${prov('p')}</span>` : '<span class="faint">Not available</span>'}</td><td>${fresh(a.data, a.data === 'stale' ? '50 min' : '')}</td><td class="num">${a.age} y</td></tr>`; }).join('')}</tbody></table></div></section>`,
    mount() { $$('[data-f]').forEach(b => b.onclick = () => { S.filt = b.dataset.f; save(); render(); }); $$('tr[data-a]').forEach(r => r.onclick = () => go('asset-' + r.dataset.a)); $('#ty').onchange = e => $$('#atb tr').forEach(r => r.style.display = !e.target.value || r.dataset.t === e.target.value ? '' : 'none'); }
  };
};

/* ---------- alarms list ---------- */
SC.alarms = () => {
  const mineIds = new Set(myActions().flatMap(x => x.ids));
  const fam = ['health', 'condition', 'monitoring', 'mine'].includes(S.filt) ? S.filt : (mineIds.size && ['engineer', 'operator'].includes(role()) ? 'mine' : 'all');
  const all = scopeAlarms(me().scope), act = all.filter(a => a.status !== 'Closed');
  const inF = (a, k) => k === 'all' || (k === 'mine' ? mineIds.has(a.id) : a.fam === k);
  const list = act.filter(a => inF(a, fam)).sort((a, b) => SR[b.sev] - SR[a.sev]);
  const canAck = ['operator', 'engineer', 'manager'].includes(role()) && !S.preview;
  return {
    crumbs: crumbsFor(me().scope, [['Alarms and alerts']]),
    html: `<div class="ph"><div><h1>Alarms and alerts</h1><p>${act.length} open in ${esc(scopeName(me().scope))} · health alarms come from the calculated Health Index, condition alarms from measured readings, monitoring alarms from data feeds</p></div></div>
    <section class="glass panel">
      <div class="tabs" role="tablist">${[...(mineIds.size ? [['mine', 'Needs my action']] : []), ['all', 'All open'], ['health', 'Health'], ['condition', 'Condition'], ['monitoring', 'Monitoring']].map(([k, l]) => `<button role="tab" data-f="${k}" class="${fam === k ? 'on' : ''}" aria-selected="${fam === k}">${k === 'mine' ? `<span class="dot" style="background:${COL('crit')};display:inline-block;margin-right:6px"></span>` : ''}${l}<span class="n">${act.filter(a => inF(a, k)).length}</span></button>`).join('')}</div>
      ${canAck ? `<div class="flex" style="margin-bottom:10px"><button class="btn sm" id="bulk" disabled>${ic('check', 's')}Acknowledge selected</button><span class="faint" style="font-size:12px">Select new alarms to acknowledge them together</span></div>` : ''}
      <div class="tblwrap"><table class="tbl"><thead><tr>${canAck ? '<th><span class="sr">Select</span></th>' : ''}<th>Severity</th><th>Alarm</th><th>Asset</th><th>Substation</th><th class="num">Value / threshold</th><th>Triggered</th><th>Status</th><th>Owner</th></tr></thead><tbody>
      ${list.map(a => { const st = S.ack[a.id] && a.status === 'New' ? 'Acknowledged' : a.status; return `<tr class="click" data-id="${a.id.toLowerCase()}">${canAck ? `<td>${st === 'New' ? `<input type="checkbox" data-ck="${a.id}" aria-label="Select ${a.id}">` : ''}</td>` : ''}<td>${sev(a.sev)}</td><td><b>${a.id}</b> ${esc(a.name)}<div class="faint" style="font-size:11.5px">${{ health: 'Health alarm', condition: 'Condition alarm', monitoring: 'Monitoring alarm' }[a.fam]}${a.predicted ? ' · based on prediction' : ''}</div></td><td><span class="mono" style="font-size:12px">${a.asset}</span>${a.comp ? `<div class="faint" style="font-size:11.5px">${D.COMPONENTS.TX_R2_S1_004_RM.find(c => c.id === a.comp)?.name || ''}</div>` : ''}</td><td>${site(asset(a.asset).site).name}</td><td class="num"><b style="color:${COL(a.sev)}">${esc(a.val)}</b><div class="faint" style="font-size:11.5px">${esc(a.th)}</div></td><td>${a.trig}</td><td><span class="tag ${st === 'New' ? 'brand' : ''}">${st}</span>${mineIds.has(a.id) ? ' <span class="tag" style="color:var(--crit);background:var(--crit-bg)">Your action</span>' : ''}${a.id === 'A-1042' && S.inc.esc ? ' <span class="tag" style="color:var(--crit)">Escalated</span>' : ''}</td><td>${a.owner ? esc(person(a.owner).split(' (')[0]) : '<span class="faint">Unassigned</span>'}</td></tr>`; }).join('') || `<tr><td colspan="9"><div class="empty">No open alarms in this family.</div></td></tr>`}
      </tbody></table></div></section>`,
    mount() {
      $$('[data-f]').forEach(b => b.onclick = () => { S.filt = b.dataset.f; save(); render(); });
      $$('tr[data-id]').forEach(r => r.onclick = e => { if (e.target.closest('input')) return; go('alarm-' + r.dataset.id); });
      const bk = $('#bulk');
      if (bk) { $$('[data-ck]').forEach(c => c.onchange = () => { const n = $$('[data-ck]:checked').length; bk.disabled = !n; bk.innerHTML = ic('check', 's') + (n ? `Acknowledge ${n} selected` : 'Acknowledge selected'); }); bk.onclick = () => { $$('[data-ck]:checked').forEach(c => { if (c.dataset.ck === 'A-1042') { S.inc.status = 'Acknowledged'; logInc('Acknowledged (bulk)', 'ok'); } else S.ack[c.dataset.ck] = 1; }); save(); toast('Alarms acknowledged'); render(); }; }
    }
  };
};
