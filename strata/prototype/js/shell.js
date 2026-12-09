/* Strata prototype — shell: navigation, top bar, search, roles, journey, Ask Strata, router */
const NAV = [
  ['Monitor', [
    { id: 'overview', l: 'Overview', i: 'grid' },
    { id: 'alarms', l: 'Alarms and alerts', i: 'bell', cnt: true },
    { id: 'substations', l: 'Substations', i: 'map' },
    { id: 'assets', l: 'Assets', i: 'box' }]],
  ['Analyse', [
    { id: 'health', l: 'Asset health', i: 'pulse', no: ['technician'] },
    { id: 'infrared', l: 'Infrared monitoring', i: 'thermo', lic: 'ir', no: ['technician', 'manager'] },
    { id: 'twin', l: 'Digital twin', i: 'layers', lic: 'twin', no: ['technician', 'operator', 'manager'] }]],
  ['Act', [
    { id: 'tasks', l: 'My tasks', i: 'clip', only: ['technician'] },
    { id: 'maintenance', l: 'Maintenance', i: 'wrench', no: ['technician'] },
    { id: 'inspector', l: 'Digital inspector', i: 'eye', lic: 'insp', no: ['operator', 'regional'] },
    { id: 'lifecycle', l: 'Lifecycle', i: 'history' }]],
  ['Report', [
    { id: 'reports', l: 'Reports and analytics', i: 'bars', no: ['technician', 'operator'] }]],
  ['Configure', [
    { id: 'admin', l: 'Administration', i: 'users', only: ['admin'] }]]
];
const navOk = n => (!n.only || n.only.includes(role())) && !(n.no || []).includes(role());

function journey() {
  const i = S.inc;
  const steps = [
    ['New', 'ravi', 'Ravi acknowledges A-1042', 'alarm-a-1042'],
    ['Acknowledged', 'meera', 'Meera starts the investigation', 'alarm-a-1042'],
    ['Under investigation', 'meera', 'Meera proposes a work order', 'alarm-a-1042'],
    ['Proposed', 'arjun', 'Arjun assigns the work', 'maintenance'],
    ['Assigned', 'kiran', 'Kiran starts the task', 'tasks'],
    ['In progress', 'kiran', 'Kiran completes and submits', 'tasks'],
    ['Submitted', 'meera', 'Meera verifies the fix', 'alarm-a-1042'],
    ['Resolved', 'meera', 'Meera closes with root cause', 'alarm-a-1042'],
    ['Closed', 'anita', 'Anita reviews the outcome', 'overview']
  ];
  let k = i.status;
  if (k === 'Under investigation' && i.wo) k = 'Proposed';
  if (k === 'In progress' && i.submitted) k = 'Submitted';
  const n = steps.findIndex(s => s[0] === k);
  return { n: n + 1, of: steps.length, who: steps[n][1], txt: steps[n][2], to: steps[n][3] };
}
function goJourney() {
  const j = journey();
  if (S.preview) S.preview = null;
  if (S.user !== j.who) { S.user = j.who; S.scope = null; toast(`Switched to ${D.PEOPLE[j.who].name}, ${D.PEOPLE[j.who].title}`); }
  save(); go(j.to);
}

const PRIMARY = ['overview', 'alarms', 'assets', 'substations', 'maintenance', 'tasks', 'lifecycle'];
function shell(page) {
  const u = me(), act = activeAlarms(me().scope), crit = act.filter(a => a.sev === 'crit' && a.status === 'New').length;
  const cur = (location.hash.slice(1) || u.land).split('-')[0];
  const map = { alarm: 'alarms', asset: 'assets', site: 'substations', wo: 'maintenance', ins: 'inspector' };
  const curN = map[cur] || cur;
  const all = NAV.flatMap(g => g[1]).filter(navOk);
  const prim = all.filter(n => PRIMARY.includes(n.id));
  const moreOn = !PRIMARY.includes(curN) && curN !== 'overview';
  const j = journey();
  const lbl = n => n.id === 'alarms' ? `Alarms <span class="n">(${act.length})</span>` : n.id === 'assets' ? `Assets <span class="n">(${scopeAssets(me().scope).length})</span>` : n.l;
  return `${S.preview ? `<div class="preview-bar" style="margin:12px 24px 0">${ic('eye')} Previewing as ${esc(u.name)}, ${u.title} · ${esc(scopeName(u.scope))}. Actions are disabled.<button id="endprev">End preview</button></div>` : ''}
  <div class="app"><div class="main">
    <header class="hud-top">
      <button class="circ burger" id="burger" aria-label="Open menu" aria-expanded="false">${ic('menu')}</button>
      <a class="hud-brand" href="#overview" aria-label="Strata home">${logo()}<div class="bt"><b>Strata</b><small>Asset intelligence</small></div></a>
      <nav class="hud-nav glass" aria-label="Main">${prim.map(n => `<a href="#${n.id}" class="${curN === n.id ? 'on' : ''}" ${curN === n.id ? 'aria-current="page"' : ''}>${n.id === 'overview' ? '<span class="live"></span>' : ''}${lbl(n)}</a>`).join('')}<button id="moreBtn" class="${moreOn ? 'on' : ''}" aria-haspopup="true" style="${moreOn ? 'background:#0f172a;color:#fff' : ''}">${moreOn ? esc((all.find(n => n.id === curN) || { l: 'Modules' }).l) : 'Modules'} ${ic('down', 's')}</button></nav>
      <div class="hud-right">
        <span class="beat glass" title="Data feed heartbeat"><span class="dot"></span><span class="txt">1s Heartbeat</span> <span class="sep">|</span> <span class="ms" id="ms">18ms</span></span>
        <button class="circ" id="srchBtn" aria-label="Search (Ctrl K)">${ic('search')}</button>
        ${(() => { const n = myActions().filter(x => x.sev !== 'info').length; return `<button class="circ" id="inboxBtn" aria-label="${n} items need your action" title="Needs your action">${ic('bell')}${n ? `<span class="badge">${n}</span>` : ''}</button>`; })()}
        <button class="whopill" id="whoBtn" aria-haspopup="true"><span class="av" style="background:${u.col}">${u.ini}</span><span><b>${esc(u.name)}</b><small>${u.title}</small></span></button>
      </div>
    </header>
    ${page.crumbs && curN !== 'overview' ? `<nav class="crumbs" aria-label="Breadcrumb">${page.crumbs.map((c, i) => i === page.crumbs.length - 1 ? `<b>${esc(c[0])}</b>` : `<a href="#${c[1]}">${esc(c[0])}</a>${ic('chev', 's')}`).join('')}</nav>` : ''}
    ${page.html}
  </div></div>
  <div class="dock" role="toolbar" aria-label="Quick actions">
    <span class="cap"><i></i>Data live</span>
    ${S.preview ? '' : `<button class="jr" id="jgo" title="Guided incident journey">Journey ${j.n}/${j.of} · <b>${esc(j.txt)}</b> ${ic('chev', 's')}</button>`}
    ${role() === 'operator' ? `<button id="handover">${ic('handover', 's')}Shift handover</button>` : ''}
    <button class="grad" id="askBtn">${ic('spark', 's')}Ask Strata</button>
  </div>`;
}
const logo = () => `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7ee6dc"/><stop offset=".5" stop-color="#a99bff"/><stop offset="1" stop-color="#ff9ec4"/></linearGradient></defs><rect x="3" y="5" width="26" height="5" rx="2.5" fill="url(#lg)"/><rect x="6" y="13.5" width="20" height="5" rx="2.5" fill="url(#lg)" opacity=".8"/><rect x="9" y="22" width="14" height="5" rx="2.5" fill="url(#lg)" opacity=".6"/></svg>`;

function bindShell() {
  $('#jgo') && ($('#jgo').onclick = goJourney);
  $('#endprev') && ($('#endprev').onclick = () => { S.preview = null; S.scope = null; save(); go('admin'); });
  $('#whoBtn').onclick = e => { e.stopPropagation(); userMenu(); };
  $('#askBtn').onclick = () => askPanel();
  $('#handover') && ($('#handover').onclick = handover);
  $('#srchBtn').onclick = openSearch;
  $('#burger').onclick = navDrawer;
  $('#inboxBtn').onclick = inboxDrawer;
  $('#moreBtn').onclick = e => { e.stopPropagation(); moreMenu(); };
  const msEl = $('#ms'); if (msEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) { clearInterval(window._msT); window._msT = setInterval(() => { if (!msEl.isConnected) return clearInterval(window._msT); msEl.textContent = (14 + Math.round(Math.random() * 9)) + 'ms'; }, 1000); }
}
function navDrawer() {
  const cur = (location.hash.slice(1) || me().land).split('-')[0];
  closeOverlay(); const w = document.createElement('div'); w.className = 'scrim navscrim';
  w.innerHTML = `<aside class="navdrawer" role="dialog" aria-modal="true" aria-label="Menu"><div class="flex" style="justify-content:space-between;margin-bottom:12px"><a class="hud-brand" href="#overview" style="height:52px">${logo()}<div class="bt"><b>Strata</b><small>Asset intelligence</small></div></a><button class="circ" data-close aria-label="Close menu">${ic('x')}</button></div>` +
    NAV.map(([g, items]) => { const v = items.filter(navOk); return v.length ? `<div class="g">${g}</div>` + v.map(n => `<a href="#${n.id}" class="${cur === n.id ? 'on' : ''}">${ic(n.i)}${n.l}${n.lic && !S.lic[n.lic] ? ic('lock', 's') : ''}</a>`).join('') : ''; }).join('') + `<div class="g">Reference</div><a href="#system">${ic('swatch')}Design system</a>` + `</aside>`;
  w.onclick = e => { if (e.target === w) closeOverlay(); };
  document.body.appendChild(w); $$('[data-close]', w).forEach(b => b.onclick = closeOverlay); $$('a', w).forEach(a => a.addEventListener('click', () => setTimeout(closeOverlay, 10)));
  $('a.on, a', $('.navdrawer'))?.focus();
}
function moreMenu() {
  if ($('.more')) return $('.more').remove();
  const m = document.createElement('div'); m.className = 'more glass';
  m.innerHTML = NAV.map(([g, items]) => { const v = items.filter(n => navOk(n) && !PRIMARY.includes(n.id)); return v.length ? `<div class="g">${g}</div>` + v.map(n => `<a href="#${n.id}" class="${n.lic && !S.lic[n.lic] ? 'lock' : ''}">${ic(n.i)}${n.l}${n.lic && !S.lic[n.lic] ? ic('lock', 's') : ''}</a>`).join('') : ''; }).join('') + `<div class="g">Reference</div><a href="#system">${ic('swatch')}Design system</a>`;
  $('.hud-nav').parentElement.style.position = 'sticky';
  $('.hud-top').appendChild(m);
  m.style.left = ($('.hud-nav').offsetLeft) + 'px';
  $$('a', m).forEach(a => a.onclick = () => m.remove());
}
function openSearch() {
  if ($('.cmdk')) return;
  const w = document.createElement('div'); w.className = 'cmdk';
  w.innerHTML = `<div class="box glass"><div class="search" role="search">${ic('search', 's')}<input id="q" placeholder="Search assets, substations, components, alarms, tags" aria-label="Search" autocomplete="off"><kbd>Esc</kbd></div></div>`;
  w.onclick = e => { if (e.target === w) w.remove(); };
  document.body.appendChild(w);
  const q = $('#q', w); q.focus();
  q.oninput = () => searchResults(q.value);
  q.onfocus = () => q.value && searchResults(q.value);
  q.onkeydown = e => { if (e.key === 'Escape') return w.remove(); const r = $$('.sres a'); if (!r.length) return; let i = r.findIndex(x => x.classList.contains('hl')); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); r[i]?.classList.remove('hl'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + r.length) % r.length; r[i].classList.add('hl'); } if (e.key === 'Enter') { (r[i] || r[0]).click(); } };
}
document.addEventListener('click', e => { if (!e.target.closest('.menu') && !e.target.closest('#whoBtn')) $('.menu')?.remove(); if (!e.target.closest('.search')) $('.sres')?.remove(); if (!e.target.closest('.more') && !e.target.closest('#moreBtn')) $('.more')?.remove(); });

function searchResults(v) {
  $('.cmdk .sres')?.remove(); v = v.trim().toLowerCase(); if (!v) return;
  const sc = me().scope;
  const as = D.ASSETS.filter(a => inScope(a.site, sc) && (a.id.toLowerCase().includes(v) || (a.name || '').toLowerCase().includes(v) || D.TYPES[a.type].toLowerCase().includes(v))).slice(0, 6);
  const ss = D.SITES.filter(s => inScope(s.id, sc) && (s.name.toLowerCase().includes(v) || s.id.toLowerCase().includes(v)));
  const al = activeAlarms(sc).filter(a => a.id.toLowerCase().includes(v) || a.name.toLowerCase().includes(v) || a.tag.toLowerCase().includes(v) || a.asset.toLowerCase().includes(v)).slice(0, 5);
  const cp = /cool|fan|oltc|bush|active|protect/.test(v) && inScope('S_R2_S1_RMON', sc) ? D.COMPONENTS.TX_R2_S1_004_RM.filter(c => c.name.toLowerCase().includes(v.slice(0, 4))) : [];
  const outside = D.ASSETS.filter(a => !inScope(a.site, sc) && a.id.toLowerCase().includes(v)).length;
  const box = document.createElement('div'); box.className = 'sres glass';
  box.innerHTML = (ss.length ? '<div class="grp">Substations</div>' + ss.map(s => `<a href="#site-${slug(s.id)}">${ic('map', 's')}<span><b>${s.name}</b> <span class="mono faint">${s.id}</span></span></a>`).join('') : '') +
    (as.length ? '<div class="grp">Assets</div>' + as.map(a => `<a href="#asset-${slug(a.id)}">${ic('box', 's')}<span><b class="mono">${a.id}</b><br><span class="faint" style="font-size:12px">${D.TYPES[a.type]} · ${site(a.site).name}</span></span><span style="margin-left:auto">${sev(band(A$(a.id).hi), A$(a.id).hi.toFixed(2))}</span></a>`).join('') : '') +
    (cp.length ? '<div class="grp">Components</div>' + cp.map(c => `<a href="#asset-tx-r2-s1-004-rm" data-comp="${c.id}">${ic('layers', 's')}<span><b>${c.name}</b> · <span class="mono faint">TX_R2_S1_004_RM</span></span></a>`).join('') : '') +
    (al.length ? '<div class="grp">Active alarms</div>' + al.map(a => `<a href="#alarm-${a.id.toLowerCase()}">${ic(SEVICON[a.sev], 's')}<span><b>${a.id}</b> ${esc(a.name)}<br><span class="faint mono" style="font-size:11.5px">${a.asset}</span></span></a>`).join('') : '') +
    (!as.length && !ss.length && !al.length && !cp.length ? `<div class="empty">No matches in ${esc(scopeName(sc))}.</div>` : '') +
    (outside ? `<div class="grp">${outside} more outside your scope (${esc(scopeName(sc))}) are hidden</div>` : '');
  $$('a[data-comp]', box).forEach(a => a.onclick = () => { setTimeout(() => compDrawer('TX_R2_S1_004_RM', a.dataset.comp), 60); });
  $('.cmdk .search').after(box); $$('a', box).forEach(a => a.addEventListener('click', () => $('.cmdk')?.remove()));
}

function userMenu() {
  if ($('.menu')) { $('.menu').remove(); return; }
  const m = document.createElement('div'); m.className = 'menu glass';
  m.innerHTML = `<div class="ttl">Switch persona (prototype)</div>` + Object.entries(D.PEOPLE).map(([k, p]) => `<button data-u="${k}" class="${S.user === k && !S.preview ? 'on' : ''}"><span class="av" style="background:${p.col};width:28px;height:28px;font-size:11px">${p.ini}</span><span><b style="font-size:13px">${p.name}</b><br><span class="faint" style="font-size:11.5px">${p.title} · ${esc(scopeName(p.scope))}</span></span></button>`).join('') +
    `<hr><button id="thm">${ic(S.theme === 'dark' ? 'sun' : 'moon')}${S.theme === 'dark' ? 'Light theme' : 'Control-room dark theme'}</button><button id="rst">${ic('history')}Reset demo data</button><button id="lgo">${ic('logout')}Sign out</button>`;
  $('.hud-top').appendChild(m); m.style.right = '0';
  $$('[data-u]', m).forEach(b => b.onclick = () => { S.user = b.dataset.u; S.preview = null; S.scope = null; save(); m.remove(); go(D.PEOPLE[S.user].land); toast(`Now viewing as ${D.PEOPLE[S.user].name}, ${D.PEOPLE[S.user].title}`); });
  $('#thm', m).onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); render(); };
  $('#rst', m).onclick = () => { const t = S.theme, u = S.user; S = fresh0(); S.theme = t; S.user = u; save(); render(); toast('Demo data reset'); };
  $('#lgo', m).onclick = () => { S.user = null; S.preview = null; S.scope = null; save(); go('login'); };
}
const applyTheme = () => document.documentElement.dataset.theme = S.theme;

function handover() {
  const act = activeAlarms(me().scope);
  openDrawer(dh('Shift handover', 'Night shift starts 22:00 · Southern region') +
    `<div class="note info">${ic('handover')}<div>Strata pre-fills open items. Add your notes, then hand over to the incoming operator.</div></div>
    <h4 style="margin:16px 0 8px">Open alarms (${act.length})</h4><div class="list">${act.map(a => `<div class="row">${sev(a.sev)}<div><div class="t">${a.id} · ${esc(a.name)}</div><div class="s mono">${a.asset}</div></div><span class="tag" style="margin-left:auto">${a.status}</span></div>`).join('')}</div>
    <div class="field mt"><label for="hn">Notes for next shift</label><textarea id="hn">Watch TX_R2_S1_004_RM top oil during evening peak. Fan bank 2 slow to stage.</textarea></div>
    <div class="field"><label for="hto">Hand over to</label><select id="hto"><option>Priya Nair (night shift)</option><option>Suresh Iyer (night shift)</option></select></div>
    <div class="flex"><button class="btn pri" id="hok" ${S.preview ? 'disabled' : ''}>Hand over shift</button><button class="btn" data-close>Cancel</button></div>`, w => { $('#hok', w).onclick = () => { closeOverlay(); toast('Handover recorded and sent to Priya Nair'); }; });
}

/* ---------- Ask Strata (AI) ---------- */
const AI_Q = ['Which substations have critical alarms?', 'Which transformers show deteriorating health?', 'What caused alarm A-1042?', 'What maintenance is overdue?', 'Is TX_R2_S1_004_RM operating within expected condition?'];
function aiAnswer(q) {
  const t = q.toLowerCase(), sc = me().scope, act = activeAlarms(sc);
  const src = s => `<div class="faint" style="font-size:11.5px;margin-top:8px">Sources: ${s}. Scope: ${esc(scopeName(sc))}.</div>`;
  if (/critical/.test(t) && /substation|site/.test(t)) {
    const c = act.filter(a => a.sev === 'crit');
    return `${prov('c')}<p>${c.length ? `${new Set(c.map(a => asset(a.asset).site)).size} substation(s) in your scope have critical alarms:` : 'No substations in your scope have critical alarms.'}</p>${c.map(a => `<p><a href="#site-${slug(asset(a.asset).site)}"><b>${site(asset(a.asset).site).name}</b></a> · <a href="#alarm-${a.id.toLowerCase()}">${a.id}</a> ${esc(a.name)} (${a.val} vs ${a.th}) · ${a.status}</p>`).join('')}${src('alarm register')}`;
  }
  if (/deteriorat|worse|declin/.test(t)) {
    const d = scopeAssets(sc).filter(a => a.type === 'TX' && a.pred && a.pred - A$(a.id).hi >= .1).sort((a, b) => (b.pred - A$(b.id).hi) - (a.pred - A$(a.id).hi));
    return `${prov('c')} ${prov('p')}<p>${d.length} transformer(s) are predicted to worsen by 0.1 HI or more in 30 days:</p>${d.map(a => `<p><a href="#asset-${slug(a.id)}" class="mono">${a.id}</a>: calculated ${A$(a.id).hi.toFixed(2)} → predicted ${a.pred.toFixed(2)}</p>`).join('')}<p class="faint">Predicted values are model outputs, not readings.</p>${src('HI calculation, 30-day HI prediction')}`;
  }
  if (/1042|caus|why/.test(t)) {
    if (!inScope('S_R2_S1_RMON', sc)) return `<p>A-1042 is outside your scope, so I can't show it.</p>`;
    return `${prov('ai')}<p><b>Most likely cause:</b> cooling fan bank 2 did not stage up when top oil reached 70.0 °C. It took 184 s instead of the 30 s set point, so heat built up during the afternoon load rise (load 245 MW at 14:30).</p><p><b>Supporting evidence</b> ${prov('m')}: fan bank 2 stage-up delay 184 s; top-oil rise of 0.42 °C/min after 14:28; DGA gases stable (H₂ 42 ppm), which argues against an internal fault.</p><p><b>Not supported by data:</b> PD sensor UHF-02 is offline, so partial discharge cannot be ruled out from online data.</p><p>${prov('r')} Inspect fan bank 2 contactor and stage-up relay; check auxiliary supply.</p><p class="faint">Confidence: medium. This is an interpretation, not a diagnosis; an engineer must confirm.</p>${src('cooling controller, PT100 TO-1, online DGA, load SCADA feed')}`;
  }
  if (/overdue|late|maintenance/.test(t)) {
    const o = D.WORK.filter(w => w.over && inScope(asset(w.asset).site, sc));
    return `${prov('c')}<p>${o.length} work order(s) overdue in your scope:</p>${o.map(w => `<p><b>${w.id}</b> ${esc(w.t)} · <span class="mono">${w.asset}</span> · ${w.due} · ${person(w.who)}</p>`).join('')}${src('maintenance register')}`;
  }
  if (/within|expected|normal|tx_r2_s1_004/.test(t)) {
    const a = focusAsset();
    return `${prov('c')} ${prov('ai')}<p>${S.inc.status === 'Closed' || S.inc.status === 'Resolved' ? `Yes. After the fan bank 2 repair, top oil is 63.2 °C, within the 70.0 °C threshold, and HI improved to ${a.hi.toFixed(2)}.` : `Not fully. Top oil is 71.8 °C against a 70.0 °C threshold, and the cooling component is in Warning (HI 2.90). The overall HI is ${a.hi.toFixed(2)} (Attention). Other components are within expected ranges.`}</p><p class="faint">Expected condition is taken from the digital twin thermal model at current load.</p>${src('HI calculation, digital twin, sensor feeds')}`;
  }
  return `<p>I can answer questions about assets, alarms, health and maintenance within ${esc(scopeName(sc))}. Try one of the suggestions.</p>`;
}
function askPanel(q) {
  let p = $('.ai-panel');
  if (!p) {
    p = document.createElement('div'); p.className = 'ai-panel glass';
    p.innerHTML = `<div class="dh" style="margin-bottom:10px"><div><h3 style="font-size:16px">${ic('spark')} Ask Strata</h3><div class="faint" style="font-size:12px">Answers use only data in ${esc(scopeName(me().scope))} and show their sources. Strata never takes actions on its own.</div></div><button class="ibtn x" aria-label="Close" id="aiX">${ic('x')}</button></div><div class="ai-log"></div><div class="ai-sug">${AI_Q.map(x => `<button>${x}</button>`).join('')}</div><form class="ai-in"><input placeholder="Ask about assets, alarms, maintenance…" aria-label="Question"><button class="btn pri">${ic('send', 's')}</button></form>`;
    document.body.appendChild(p);
    $('#aiX', p).onclick = () => p.remove();
    $$('.ai-sug button', p).forEach(b => b.onclick = () => ask(b.textContent));
    $('form', p).onsubmit = e => { e.preventDefault(); const i = $('input', p); if (i.value.trim()) ask(i.value.trim()); i.value = ''; };
  }
  $('input', p).focus();
  if (q) ask(q);
  function ask(x) { const log = $('.ai-log', p); log.insertAdjacentHTML('beforeend', `<div class="ai-q">${esc(x)}</div><div class="ai-a">${aiAnswer(x)}</div>`); log.scrollTop = log.scrollHeight; $$('a', log).forEach(a => a.onclick = () => p.remove()); }
}

/* ---------- router ---------- */
const SC = {};
function render() {
  applyTheme();
  const h = location.hash.slice(1);
  if (!S.user || h === 'login') { document.body.innerHTML = SC.login(); document.body.appendChild(TB); SC.loginMount(); return; }
  const key = h || me().land;
  const [base] = key.split('-');
  const arg = key.slice(base.length + 1);
  const fn = SC[base] || SC.overview;
  const nav = NAV.flatMap(g => g[1]).find(n => n.id === base);
  let page;
  if (nav && !navOk(nav)) page = { crumbs: [[scopeName(me().scope), 'overview'], [nav.l]], html: `<section class="glass panel locked"><div>${ic('lock', 'l')}<h2>${nav.l} is not part of your role</h2><p class="muted">${me().title}s don't use this module. Ask your administrator if you need access.</p><a class="btn" href="#${me().land}">Back to your start page</a></div></section>` };
  else if (nav && nav.lic && !S.lic[nav.lic]) page = { crumbs: [[scopeName(me().scope), 'overview'], [nav.l]], html: `<section class="glass panel locked"><div>${ic('lock', 'l')}<h2>${nav.l} is not licensed</h2><p class="muted" style="max-width:460px">${{ twin: 'Digital Twin compares measured behaviour with modelled expectations so you can spot abnormal performance before it becomes an alarm.', ir: 'Infrared Monitoring finds and trends thermal hotspots by component.', insp: 'Digital Inspector runs structured inspections with photo evidence.' }[nav.lic]}</p><p class="faint">Your organisation can enable it in Administration › Modules.</p></div></section>` };
  else page = fn(arg);
  document.body.innerHTML = shell(page);
  document.body.appendChild(TB);
  bindShell();
  page.mount && page.mount();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
