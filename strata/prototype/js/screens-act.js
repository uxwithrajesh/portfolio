/* Strata prototype — Act / Analyse / Configure screens */
const WOCOLS = ['Proposed', 'Approved', 'Assigned', 'In progress', 'Verification', 'Done'];
function allWork() {
  const I = S.inc, ws = D.WORK.map(w => ({ ...w, ...(S.wost?.[w.id] || {}) }));
  if (I.wo) ws.unshift({ id: 'WO-88421', t: 'Fan bank 2 stage-up fault: inspect contactor and relay', asset: 'TX_R2_S1_004_RM', pri: 'High', due: 'Due today 18:00', from: 'A-1042', inc: true, who: ['Assigned', 'In progress', 'Resolved', 'Closed'].includes(I.status) ? 'kiran' : null, st: I.status === 'Under investigation' ? 'Proposed' : I.status === 'Assigned' ? 'Assigned' : I.status === 'In progress' ? (I.submitted ? 'Verification' : 'In progress') : 'Done' });
  return ws.filter(w => inScope(asset(w.asset).site));
}
SC.wo = () => SC.maintenance();
SC.maintenance = () => {
  const ws = allWork(), open = ws.filter(w => w.st !== 'Done');
  const isMgr = role() === 'manager' && !S.preview;
  return {
    crumbs: crumbsFor(me().scope, [['Maintenance']]),
    html: `<div class="ph"><div><h1>Maintenance</h1><p>${open.length} open work orders in ${esc(scopeName(me().scope))}${isMgr ? ' · drag-free: select a card to approve or assign' : ''}</p></div><div class="acts"><div class="seg"><button class="on">Board</button><button id="calv">Calendar</button></div></div></div>
    ${role() === 'manager' ? (() => { const xs = myActions(); return xs.length ? `<section class="glass panel ${xs.some(x => x.sev === 'crit') ? 'tint-crit' : ''}"><div class="flex" style="justify-content:space-between"><div class="flex" style="gap:8px"><span class="dot live" style="background:${COL('crit')}"></span><h2 class="eyebrow">Needs your action · ${xs.length}</h2></div></div><div class="grid mt" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px">${xs.map(x => actRow(x)).join('')}</div></section>` : ''; })() : ''}
    <section class="kpis">${[['Open work orders', open.length, ''], ['Overdue', open.filter(w => w.over).length, 'crit'], ['Waiting for assignment', open.filter(w => ['Proposed', 'Approved'].includes(w.st)).length, 'warn'], ['PM compliance, 30 days', '94.8%', 'ok']].map(k => `<div class="kpi glass ${k[2]}"><span class="l">${k[0]}</span><span class="v">${k[1]}</span></div>`).join('')}</section>
    <div class="grid g12"><section class="c12 glass panel" style="overflow:hidden"><div class="ptitle"><div><h2>Work board</h2><p>From proposal to verified completion</p></div></div>
      <div class="kan" style="grid-template-columns:repeat(6,minmax(200px,1fr))">${WOCOLS.map(c => { const cs = ws.filter(w => w.st === c); return `<div class="col"><h3>${c}<span class="tag" style="margin-left:auto">${cs.length}</span></h3>${cs.map(w => `<button class="card ${w.over ? 'over' : ''}" data-wo="${w.id}" ${w.inc && c === 'Proposed' ? 'style="border-color:var(--ai);background:linear-gradient(150deg,var(--glass-2),var(--ai-bg))"' : ''}><div class="flex" style="justify-content:space-between"><b style="font-size:12px">${w.id}</b><span class="tag" style="${w.pri === 'High' ? 'color:var(--crit)' : ''}">${w.pri}</span></div><div style="font-weight:700;font-size:13px;line-height:1.3">${esc(w.t)}</div><div class="mono faint" style="font-size:11px">${w.asset}</div><div class="flex" style="justify-content:space-between;font-size:11.5px"><span style="${w.over ? 'color:var(--crit);font-weight:800' : ''}" class="${w.over ? '' : 'faint'}">${w.due}</span><span class="faint">${w.who ? person(w.who).split(' (')[0] : 'Unassigned'}</span></div>${w.from ? `<span class="faint" style="font-size:11px">From alarm ${w.from}</span>` : ''}</button>`).join('') || '<div class="faint" style="font-size:12px;padding:8px">Nothing here</div>'}</div>`; }).join('')}</div></section>
    <section class="c8 glass panel"><div class="ptitle"><div><h2>Technicians</h2><p>Availability now</p></div></div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px">${D.TECHS.map(t => `<div class="row" style="padding:9px 11px"><span class="av" style="background:${t.ok ? COL('ok') : COL('off')};width:30px;height:30px;font-size:11px">${t.name.split(' ').map(x => x[0]).join('')}</span><div><div class="t" style="font-size:13px">${t.name}</div><div class="s">${t.skills}</div><div class="s" style="color:${t.ok ? 'var(--ok)' : 'var(--ink-3)'};font-weight:700">${t.avail}</div></div><span class="tag" style="margin-left:auto">${t.load + (t.id === 'kiran' && ['Assigned', 'In progress'].includes(S.inc.status) ? 1 : 0)} open</span></div>`).join('')}</div></section>
    <section class="c4 glass panel"><div class="ptitle"><div><h2>Overdue</h2></div></div>${open.filter(w => w.over).map(w => `<div class="note crit">${ic('clock', 's')}<div><b>${w.id}</b> ${esc(w.t)}<div class="s muted">${person(w.who)} · ${w.due}</div></div></div>`).join('') || '<div class="empty">None</div>'}</section></div>`,
    mount() {
      bindActs();
      $('#calv').onclick = () => toast('Calendar view groups the same work orders by due date', 'ai');
      $$('[data-wo]').forEach(b => b.onclick = () => woDrawer(allWork().find(w => w.id === b.dataset.wo)));
    }
  };
};
function woDrawer(w) {
  const isMgr = role() === 'manager' && !S.preview;
  openDrawer(dh(`${w.id}`, esc(w.t)) + `<div class="flex wrap" style="gap:6px"><span class="tag">${w.st}</span><span class="tag" style="${w.pri === 'High' ? 'color:var(--crit)' : ''}">${w.pri} priority</span>${w.over ? sev('crit', 'Overdue') : ''}</div>
    <div class="kv mt" style="grid-template-columns:1fr 1fr">${[['Asset', `<a class="mono" href="#asset-${slug(w.asset)}">${w.asset}</a>`], ['Substation', site(asset(w.asset).site).name], ['Assignee', w.who ? person(w.who) : 'Unassigned'], ['Due', w.due], ['Source', w.from ? `<a href="#alarm-${w.from.toLowerCase()}">Alarm ${w.from}</a>` : 'Planned maintenance'], ['Requested by', w.inc ? 'Meera Patel' : 'Maintenance plan']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    ${w.inc ? `<h4 style="margin:16px 0 6px">Steps</h4><ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.8"><li>Isolate fan bank 2 control supply</li><li>Test contactor coil and stage-up relay</li><li>Replace faulty part</li><li>Run stage-up test at 70 °C set point</li><li>Photograph and record readings</li></ol>` : ''}
    <div class="flex wrap mt">${isMgr && ['Proposed', 'Approved'].includes(w.st) ? `<button class="btn pri" id="wasg">${ic('users', 's')}Approve and assign</button>` : ''}${w.from ? `<a class="btn" href="#alarm-${w.from.toLowerCase()}">Open alarm</a>` : ''}</div>`,
    x => { $$('a', x).forEach(a => a.addEventListener('click', () => setTimeout(closeOverlay, 10))); $('#wasg', x) && ($('#wasg', x).onclick = () => { if (w.inc) assignWO(); else { closeOverlay(); openModal(dh('Assign ' + w.id, esc(w.t)) + `<div class="field"><label for="tt">Technician</label><select id="tt">${D.TECHS.map(t => `<option value="${t.id}">${t.name} · ${t.avail}</option>`).join('')}</select></div><div class="flex"><button class="btn pri" id="gok">Assign</button><button class="btn" data-close>Cancel</button></div>`, m => $('#gok', m).onclick = () => { S.wost = S.wost || {}; S.wost[w.id] = { st: 'Assigned', who: $('#tt', m).value }; save(); closeOverlay(); toast(w.id + ' assigned'); render(); }); } }); });
}

/* ---------- technician tasks ---------- */
SC.tasks = () => {
  const I = S.inc, mine = allWork().filter(w => w.who === 'kiran' && w.st !== 'Done');
  const sel = mine.find(w => w.id === S.tsel) || mine[0];
  const t = sel ? (S.tasks[sel.id] = S.tasks[sel.id] || { steps: [], files: [] }) : null;
  const steps = sel?.inc ? ['Isolate fan bank 2 control supply under permit', 'Test contactor coil and stage-up relay', 'Replace faulty part', 'Run stage-up test at 70 °C set point', 'Photograph and record readings'] : ['Confirm asset and permit', 'Carry out the work', 'Record readings', 'Clean up and remove isolation'];
  const started = sel?.inc ? I.status === 'In progress' : sel?.st === 'In progress';
  const pv = S.preview;
  return {
    crumbs: [[site('S_R2_S1_RMON').name, 'site-s-r2-s1-rmon'], ['My tasks']],
    html: `<div class="ph"><div><h1>My tasks</h1><p>${mine.length} open · Harbour Point substation · works offline, syncs when signal returns</p></div></div>
    <div class="grid g12"><section class="c4 glass panel"><div class="ptitle"><div><h2>Today</h2></div></div><div class="list">${mine.map(w => `<button class="row" data-t="${w.id}" style="${sel && w.id === sel.id ? 'border-color:var(--brand);background:linear-gradient(150deg,var(--glass-2),var(--brand-2))' : ''};min-height:64px"><div><div class="flex" style="gap:6px"><b style="font-size:12px">${w.id}</b><span class="tag" style="${w.pri === 'High' ? 'color:var(--crit)' : ''}">${w.pri}</span></div><div class="t">${esc(w.t)}</div><div class="s">${w.due} · ${w.st}</div></div></button>`).join('') || '<div class="empty">No tasks assigned</div>'}
      <a class="row" href="#ins-ins-2207" style="min-height:64px"><div><b style="font-size:12px">INS-2207</b><div class="t">Monthly visual round</div><div class="s">Scheduled 12 Dec, 08:00</div></div></a></div></section>
    ${sel ? `<section class="c8 glass panel"><div class="flex wrap" style="gap:6px">${sel.inc ? sev('crit', 'From critical alarm A-1042') : ''}<span class="tag">${sel.inc ? (I.submitted ? 'Submitted for verification' : I.status) : sel.st}</span></div>
      <h2 style="font-size:22px;margin:8px 0 2px;letter-spacing:-.01em">${esc(sel.t)}</h2><div class="muted"><a class="mono" href="#asset-${slug(sel.asset)}">${sel.asset}</a> · ${sel.due}</div>
      <div class="grid mt" style="grid-template-columns:1fr 1fr;gap:10px"><div class="note info">${ic('pin')}<div><b>Location</b><div class="s">Harbour Point, ${esc(asset(sel.asset).loc)}. Enter by gate 2.</div></div></div><div class="note warn">${ic('shield')}<div><b>Safety</b><div class="s">Work under the site permit-to-work. Strata does not isolate equipment.</div></div></div></div>
      <h3 style="font-size:14px;margin:18px 0 8px">Checklist</h3>${steps.map((s, i) => `<label class="chk"><input type="checkbox" data-s="${i}" ${t.steps.includes(i) ? 'checked' : ''} ${!started || pv ? 'disabled' : ''}><span style="font-weight:600">${s}</span></label>`).join('')}
      ${sel.inc ? `<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div class="field"><label for="r1">Fan bank 2 stage-up delay after fix (s)</label><input id="r1" inputmode="decimal" value="${t.r1 || ''}" placeholder="e.g. 12" ${!started ? 'disabled' : ''}></div><div class="field"><label for="r2">Top oil after test (°C)</label><input id="r2" inputmode="decimal" value="${t.r2 || ''}" placeholder="e.g. 63.2" ${!started ? 'disabled' : ''}></div></div>` : ''}
      <div class="field"><label for="fd">Findings</label><textarea id="fd" ${!started ? 'disabled' : ''} placeholder="What did you find and do?">${esc(t.fd || '')}</textarea></div>
      <div class="field"><label>Evidence</label><label class="btn" style="width:max-content;${!started ? 'opacity:.5;pointer-events:none' : ''}">${ic('camera', 's')}Add photos or files<input type="file" id="ev" multiple accept="image/*,.pdf" class="sr"></label><div class="flex wrap mt" id="evl">${t.files.map(f => `<span class="tag">${ic('file', 's')}${esc(f)}</span>`).join('')}</div></div>
      <div class="flex wrap mt">${!started ? `<button class="btn pri" id="tstart" style="height:46px" ${pv ? 'disabled' : ''}>${ic('wrench', 's')}Start task</button>` : sel.inc && I.submitted ? `<div class="note info">${ic('clock', 's')}<span>Submitted. Meera Patel will verify the outcome.</span></div>` : `<button class="btn pri" id="tsub" style="height:46px" ${pv ? 'disabled' : ''}>${ic('upload', 's')}Submit for verification</button><span class="faint" id="tmsg" style="font-size:12px"></span>`}</div>
    </section>` : '<section class="c8 glass panel"><div class="empty">Select a task</div></section>'}</div>`,
    mount() {
      $$('[data-t]').forEach(b => b.onclick = () => { S.tsel = b.dataset.t; save(); render(); });
      if (!sel) return;
      const keep = () => { t.fd = $('#fd').value; if ($('#r1')) { t.r1 = $('#r1').value; t.r2 = $('#r2').value; } save(); };
      $$('[data-s]').forEach(c => c.onchange = () => { const i = +c.dataset.s; t.steps = c.checked ? [...new Set([...t.steps, i])] : t.steps.filter(x => x !== i); keep(); });
      ['#fd', '#r1', '#r2'].forEach(s => $(s) && ($(s).oninput = keep));
      $('#ev') && ($('#ev').onchange = e => { t.files.push(...[...e.target.files].map(f => f.name)); keep(); $('#evl').innerHTML = t.files.map(f => `<span class="tag">${ic('file', 's')}${esc(f)}</span>`).join(''); toast(`${e.target.files.length} file(s) attached`); });
      $('#tstart') && ($('#tstart').onclick = () => { if (sel.inc) { S.inc.status = 'In progress'; logInc('Kiran Rao started work on site'); } else { S.wost = S.wost || {}; S.wost[sel.id] = { st: 'In progress' }; } save(); toast('Task started'); render(); });
      $('#tsub') && ($('#tsub').onclick = () => { keep(); if (t.steps.length < steps.length) { $('#tmsg').textContent = `Complete all ${steps.length} checklist steps first (${t.steps.length} done).`; $('#tmsg').style.color = 'var(--crit)'; return; } if (!t.fd) { $('#fd').focus(); $('#tmsg').textContent = 'Add your findings.'; return; } if (sel.inc) { S.inc.submitted = true; S.inc.findings = t.fd; logInc(`Work submitted by Kiran Rao: ${t.fd}${t.r1 ? ` Stage-up delay ${t.r1} s, top oil ${t.r2} °C.` : ''} ${t.files.length} evidence file(s).`, 'ok'); } else { S.wost = S.wost || {}; S.wost[sel.id] = { st: 'Verification' }; } save(); toast('Submitted for verification'); render(); });
    }
  };
};

/* ---------- digital inspector ---------- */
const INSST = { scheduled: ['Scheduled', 'brand'], ongoing: ['Ongoing', 'warn'], completed: ['Completed', 'ok'], attention: ['Needs attention', 'crit'] };
SC.inspector = () => {
  const f = S.insf || 'all', list = D.INSPECTIONS.filter(i => inScope(i.site));
  return {
    crumbs: crumbsFor(me().scope, [['Digital inspector']]),
    html: `<div class="ph"><div><h1>Digital inspector</h1><p>Structured inspections with evidence, by component</p></div>${['engineer', 'manager'].includes(role()) && !S.preview ? `<div class="acts"><button class="btn pri" id="newins">${ic('plus', 's')}Schedule inspection</button></div>` : ''}</div>
    <div class="note info">${ic('spark', 's')}<span>Checklist templates and steps shown here are assumptions to confirm with the product owner (A9).</span></div>
    <section class="glass panel"><div class="tabs">${[['all', 'All'], ...Object.entries(INSST).map(([k, v]) => [k, v[0]])].map(([k, l]) => `<button data-f="${k}" class="${f === k ? 'on' : ''}">${l}<span class="n">${list.filter(i => k === 'all' || i.st === k).length}</span></button>`).join('')}</div>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${list.filter(i => f === 'all' || i.st === f).map(i => `<a class="card" href="#ins-${i.id.toLowerCase()}" style="padding:16px"><div class="flex" style="justify-content:space-between"><b>${i.id}</b><span class="sev ${INSST[i.st][1] === 'brand' ? 'off' : INSST[i.st][1]}" style="${INSST[i.st][1] === 'brand' ? 'color:var(--brand);background:var(--brand-2)' : ''}">${INSST[i.st][0]}</span></div><div style="font-weight:800;font-size:15px">${i.t}</div><div class="mono faint" style="font-size:11.5px">${i.asset} · ${site(i.site).name}</div><div class="dist" style="height:8px;margin:6px 0"><span style="flex:${i.done};background:${COL('ok')}"></span><span style="flex:${i.of - i.done || .001};background:var(--off-bg)"></span></div><div class="flex" style="justify-content:space-between;font-size:12px"><span>${i.done} of ${i.of} checks</span><span style="${i.defects ? 'color:var(--crit);font-weight:800' : ''}" class="${i.defects ? '' : 'faint'}">${i.defects} defect${i.defects === 1 ? '' : 's'}</span></div><div class="faint" style="font-size:12px">${i.when} · ${i.who}</div></a>`).join('')}</div></section>`,
    mount() { $$('[data-f]').forEach(b => b.onclick = () => { S.insf = b.dataset.f; save(); render(); }); $('#newins') && ($('#newins').onclick = () => toast('Scheduling form opens here (sample)', 'ai')); }
  };
};
SC.ins = arg => {
  const i = D.INSPECTIONS.find(x => x.id.toLowerCase() === arg); if (!i || !inScope(i.site)) return locked('Inspection not available', 'inspector');
  S.insr = S.insr || {}; const R = S.insr[i.id] = S.insr[i.id] || {};
  const can = ['technician', 'engineer'].includes(role()) && !S.preview && i.st !== 'completed';
  return {
    crumbs: crumbsFor({ lvl: 'site', id: i.site }, [['Digital inspector', 'inspector'], [i.id]]),
    html: `<div class="ph"><div><a href="#inspector" class="btn sm ghost" style="padding-left:0">${ic('back', 's')}Back to inspections</a><h1>${i.t}</h1><p>${i.id} · <a class="mono" href="#asset-${slug(i.asset)}">${i.asset}</a> · ${i.when} · ${i.who}</p></div></div>
    <div class="grid g12"><section class="c8 col-gap">${D.INS_CHECKS.map((g, gi) => `<article class="glass panel"><div class="ptitle"><div><h2>${g.c}</h2></div></div>${g.items.map((it, ii) => { const k = gi + '.' + ii, v = R[k] || it[1]; return `<div class="chk" style="align-items:center;flex-wrap:wrap"><div style="flex:1 1 240px"><b>${it[0]}</b>${it[2] ? `<div class="s muted" style="font-size:12.5px">${esc(it[2])}</div>` : ''}${v === 'defect' ? `<div class="flex mt" style="gap:6px;margin-top:6px"><span class="tag">${ic('camera', 's')}IMG_2204_${gi}${ii}.jpg</span>${can || role() === 'engineer' ? `<button class="btn sm" data-wo="${esc(it[0])}">${ic('wrench', 's')}Create work order</button>` : ''}</div>` : ''}</div><div class="seg" role="radiogroup" aria-label="${esc(it[0])}">${[['pass', 'Pass'], ['defect', 'Defect'], ['na', 'N/A']].map(([kk, l]) => `<button data-k="${k}" data-v="${kk}" class="${v === kk ? 'on' : ''}" ${can ? '' : 'disabled'} style="${v === kk && kk === 'defect' ? 'background:var(--crit);color:#fff' : ''}">${l}</button>`).join('')}</div></div>`; }).join('')}</article>`).join('')}</section>
    <section class="c4 col-gap"><article class="glass panel"><div class="ptitle"><div><h2>Summary</h2></div></div>${(() => { const all = D.INS_CHECKS.flatMap((g, gi) => g.items.map((it, ii) => R[gi + '.' + ii] || it[1])); return `<div class="kv" style="grid-template-columns:1fr 1fr"><div><span>Checked</span><b>${all.filter(x => x !== 'open').length} of ${all.length}</b></div><div><span>Defects</span><b style="color:var(--crit)">${all.filter(x => x === 'defect').length}</b></div></div>`; })()}
      <div class="field mt"><label for="in">Inspector notes</label><textarea id="in" ${can ? '' : 'disabled'}>${esc(R.note || 'Fan 2-3 bearing noise at start-up; recommend bearing check at next outage.')}</textarea></div>${can ? `<button class="btn pri" id="insdone">Complete inspection</button>` : ''}</article>
      <article class="glass panel"><div class="ptitle"><div><h2>Previous inspections</h2></div></div><ul class="timeline"><li class="ok"><time>12 Sep 2026</time>Quarterly inspection, no defects</li><li class="crit"><time>14 Jun 2026</time>Oil seep at flange; WO-88290 raised</li></ul></article></section></div>`,
    mount() {
      $$('[data-k]').forEach(b => b.onclick = () => { R[b.dataset.k] = b.dataset.v; save(); render(); });
      $('#in') && ($('#in').oninput = e => { R.note = e.target.value; save(); });
      $('#insdone') && ($('#insdone').onclick = () => { toast(i.id + ' completed and added to the asset history'); go('inspector'); });
      $$('[data-wo]').forEach(b => b.onclick = () => toast('Work order drafted from defect: ' + b.dataset.wo, 'ai'));
    }
  };
};

/* ---------- infrared ---------- */
SC.infrared = () => {
  const opts = ['TX_R2_S1_004_RM', 'SWG_R1_S2_001_RM'].filter(x => inScope(asset(x).site));
  if (!opts.length) return { crumbs: [['Infrared monitoring']], html: `<section class="glass panel"><div class="empty">No thermal cameras in your scope.</div></section>` };
  const aid = opts.includes(S.ira) ? S.ira : opts[0], tx = aid.startsWith('TX'), fixed = tx && ['Resolved', 'Closed'].includes(S.inc.status);
  const ref = 32.6;
  const spots = tx ? [['SP1', 'Cooling · fan bank 2 radiator top', fixed ? 52.4 : 68.9, 'cooling', [60, 38]], ['SP2', 'Main tank top', fixed ? 58.1 : 64.3, 'active', [36, 30]], ['SP3', 'HV bushing B', 41.2, 'bushings', [44, 14]], ['SP4', 'OLTC compartment', 39.8, 'oltc', [22, 44]]] : [['SP1', 'Panel 4 busbar joint, phase B', 51.0, null, [52, 40]], ['SP2', 'Panel 4 busbar joint, phase A', 34.1, null, [40, 40]], ['SP3', 'Panel 5 cable box', 33.0, null, [70, 52]]];
  const dTsev = dt => dt >= 30 ? 'warn' : dt >= 15 ? 'attn' : 'ok';
  return {
    crumbs: crumbsFor(me().scope, [['Infrared monitoring']]),
    html: `<div class="ph"><div><h1>Infrared monitoring</h1><p>Fixed thermal camera ${tx ? 'IR-04' : 'IR-11'} · image ${tx ? '14:40' : '6 Dec 09:15'} · reference ambient ${ref} °C</p></div><div class="acts"><select class="btn" id="ira" aria-label="Asset">${opts.map(o => `<option ${o === aid ? 'selected' : ''}>${o}</option>`).join('')}</select></div></div>
    <div class="grid g12"><section class="c7 glass panel"><div class="ptitle"><div><h2>Thermal image</h2><p>Spots compared with ambient reference</p></div><div class="r">${tx ? fresh('online', '6 min') : fresh('stale', '3 days')}</div></div>
      <div class="thermo">${thermogram(spots, tx)}</div><div class="faint" style="font-size:11.5px;margin-top:8px">Colour scale 20 to 80 °C. Thermal image is an illustration in this prototype.</div></section>
    <section class="c5 col-gap"><article class="glass panel"><div class="ptitle"><div><h2>Spot readings</h2><p>Rule (sample, to confirm): ΔT ≥ 15 K attention, ≥ 30 K warning</p></div></div>
      <div class="tblwrap"><table class="tbl"><thead><tr><th>Spot</th><th class="num">Temp</th><th class="num">ΔT</th><th>Trend</th></tr></thead><tbody>${spots.map(s => { const dt = s[2] - ref; return `<tr class="${s[3] ? 'click' : ''}" data-c="${s[3] || ''}"><td><b>${s[0]}</b> ${s[1]}</td><td class="num"><b>${s[2].toFixed(1)} °C</b></td><td class="num">${sev(dTsev(dt), '+' + dt.toFixed(1) + ' K')}</td><td>${s[0] === 'SP1' && !fixed ? '<span style="color:var(--warn);font-weight:800">Rising</span>' : '<span class="faint">Stable</span>'}</td></tr>`; }).join('')}</tbody></table></div>
      ${tx && !fixed ? `<div class="note warn mt">${ic('flame', 's')}<div><b>SP1 is 36.3 K above ambient and rising 1.1 K per day.</b> It matches the cooling fault behind alarm <a href="#alarm-a-1042">A-1042</a>.</div></div>` : ''}</article>
      <article class="glass panel"><div class="ptitle"><div><h2>SP1 trend, 30 days</h2></div></div><div class="fig short" id="irt"></div>${legend([['SP1 measured (°C)', COL('brand'), 'm'], ['Warning ΔT 30 K', COL('crit'), 'p']])}</article></section></div>`,
    mount() {
      $('#ira').onchange = e => { S.ira = e.target.value; save(); render(); };
      $$('tr[data-c]').forEach(r => r.dataset.c && (r.onclick = () => compDrawer(aid, r.dataset.c)));
      const base = tx ? 36 : 40, last = spots[0][2];
      lineChart($('#irt'), { label: 'SP1 trend', yMin: 30, yMax: 80, xMin: 0, xMax: 30, unit: '°C', u: ' °C', yTicks: 2, xLabels: [[0, '10 Nov'], [15, '25 Nov'], [30, 'Today']], thresholds: [{ v: ref + 30, l: '62.6 °C' }], series: [{ name: 'SP1', pts: Array.from({ length: 31 }, (_, i) => [i, +(base + (last - base) * (i / 30) ** 2 + Math.sin(i) * .8).toFixed(1)]), kind: 'm', color: COL('brand') }] });
    }
  };
};
function thermogram(spots, tx) {
  const hot = (x, y, r, t) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#h${t})"/>`;
  return `<svg viewBox="0 0 100 64" role="img" aria-label="Thermal image with labelled spots"><defs>${[1, 2, 3].map(t => `<radialGradient id="h${t}"><stop offset="0" stop-color="${['#fff6c2', '#ffd23f', '#ff8a3d'][t - 1]}"/><stop offset=".35" stop-color="${['#ff6a2a', '#ff6a2a', '#e8336b'][t - 1]}"/><stop offset=".75" stop-color="#a4237e" stop-opacity=".6"/><stop offset="1" stop-color="#3a0f6b" stop-opacity="0"/></radialGradient>`).join('')}<linearGradient id="bgth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0b4a"/><stop offset="1" stop-color="#2d0f5e"/></linearGradient><linearGradient id="sc" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1b0b4a"/><stop offset=".35" stop-color="#a4237e"/><stop offset=".6" stop-color="#ff6a2a"/><stop offset=".85" stop-color="#ffd23f"/><stop offset="1" stop-color="#fff6c2"/></linearGradient></defs>
  <rect width="100" height="64" fill="url(#bgth)"/>
  ${tx ? `<rect x="14" y="22" width="40" height="32" rx="2" fill="#5a1a7a"/><rect x="56" y="24" width="14" height="28" fill="#4a1670"/>${[40, 46, 52].map(x => `<rect x="${x - 1.5}" y="6" width="3" height="17" rx="1.5" fill="#4a1670"/>`).join('')}${hot(60, 38, 12, 1)}${hot(36, 30, 14, 2)}${hot(44, 14, 5, 3)}${hot(22, 44, 5, 3)}` : `${[20, 36, 52, 68].map(x => `<rect x="${x}" y="14" width="14" height="44" rx="1" fill="#4a1670"/>`).join('')}${hot(52, 40, 9, 1)}${hot(40, 40, 4, 3)}${hot(70, 52, 3, 3)}`}
  ${spots.map(s => `<g><circle cx="${s[4][0]}" cy="${s[4][1]}" r="2.2" fill="none" stroke="#fff" stroke-width=".5"/><path d="M${s[4][0] - 3.5} ${s[4][1]}h2M${s[4][0] + 1.5} ${s[4][1]}h2M${s[4][0]} ${s[4][1] - 3.5}v2M${s[4][0]} ${s[4][1] + 1.5}v2" stroke="#fff" stroke-width=".5"/><rect x="${s[4][0] + 3}" y="${s[4][1] - 6.5}" width="17" height="5" rx="1" fill="rgba(0,0,0,.55)"/><text x="${s[4][0] + 4}" y="${s[4][1] - 3}" font-size="3" fill="#fff" font-weight="700">${s[0]} ${s[2].toFixed(1)}°</text></g>`).join('')}
  <rect x="94" y="6" width="3" height="52" fill="url(#sc)"/><text x="93" y="8" font-size="2.6" fill="#fff" text-anchor="end">80°</text><text x="93" y="58" font-size="2.6" fill="#fff" text-anchor="end">20°</text></svg>`;
}

/* ---------- digital twin ---------- */
SC.twin = () => {
  const ok = inScope('S_R2_S1_RMON'), aid = 'TX_R2_S1_004_RM';
  if (!ok) return { crumbs: [['Digital twin']], html: `<section class="glass panel"><div class="empty">No modelled assets in your scope.</div></section>` };
  const ld = S.twl || 88, fan = S.twf || (['Resolved', 'Closed'].includes(S.inc.status) ? 'on' : 'off');
  const peak = +(48 + ld * .26 + (fan === 'off' ? 4.6 : 0)).toFixed(1);
  const fixed = ['Resolved', 'Closed'].includes(S.inc.status);
  return {
    crumbs: crumbsFor({ lvl: 'site', id: 'S_R2_S1_RMON' }, [[aid, 'asset-' + slug(aid)], ['Digital twin']]),
    html: `<div class="ph"><div><h1>Digital twin</h1><p class="mono">${aid} · thermal and loss model compared with live measurements</p></div></div>
    <section class="kpis">${[['Load', '245 MW', '88% of rating', 'm'], ['Top oil', fixed ? '63.2 °C' : '71.8 °C', 'measured', 'm'], ['Expected top oil', fixed ? '62.9 °C' : '66.4 °C', 'model at current load', 'c'], ['Deviation', fixed ? '+0.3 K' : '+5.4 K', fixed ? 'within tolerance ±3 K' : 'outside tolerance ±3 K', 'c']].map((k, i) => `<div class="kpi glass ${i === 3 && !fixed ? 'warn' : ''}"><span class="l">${k[0]} ${prov(k[3])}</span><span class="v">${k[1]}</span><span class="d">${k[2]}</span></div>`).join('')}</section>
    <div class="grid g12"><section class="c8 glass panel"><div class="ptitle"><div><h2>Measured vs model, today</h2><p>Line style tells you what each value is</p></div></div><div class="fig tall" id="tw"></div>${legend([['Measured top oil', COL('brand'), 'm'], ['Model expectation (calculated)', COL('ai'), 'c'], ['Scenario prediction', COL('warn'), 'p'], ['Threshold 70 °C', COL('crit'), 'p']])}</section>
    <section class="c4 glass panel"><div class="ptitle"><div><h2>Scenario</h2><p>What happens over the evening peak?</p></div></div>
      <div class="field"><label for="ld">Evening load: <b id="ldv">${ld}%</b> of rating</label><input type="range" id="ld" min="60" max="110" value="${ld}"></div>
      <div class="field"><label for="fan">Cooling</label><select id="fan"><option value="on" ${fan === 'on' ? 'selected' : ''}>Fan bank 2 working</option><option value="off" ${fan === 'off' ? 'selected' : ''}>Fan bank 2 stays out</option></select></div>
      <div class="kpi ${peak >= 70 ? 'crit' : 'ok'}"><span class="l">Predicted peak top oil ${prov('p')}</span><span class="v">${peak} °C</span><span class="d">around 18:30 · ${peak >= 70 ? 'above' : 'below'} the 70 °C threshold</span></div>
      <div class="note ai mt">${ic('spark', 's')}<span>Scenario results are model predictions with about ±2 K uncertainty, not readings. Scenario support is an assumption to confirm (A10).</span></div></section></div>`,
    mount() {
      $('#ld').oninput = e => { $('#ldv').textContent = e.target.value + '%'; };
      $('#ld').onchange = e => { S.twl = +e.target.value; save(); render(); };
      $('#fan').onchange = e => { S.twf = e.target.value; save(); render(); };
      const { m } = topOilSeries(fixed);
      const model = m.filter((_, i) => i % 2 === 0).map(p => [p[0], +(p[1] - (p[0] > 10 ? Math.min(5.4, (p[0] - 10) * 1.2) : .4)).toFixed(1)]);
      const lastX = m[m.length - 1][0], lastY = m[m.length - 1][1];
      const pr = [[lastX, lastY], [lastX + 1.5, +(lastY + (peak - lastY) * .5).toFixed(1)], [19, peak], [21, +(peak - 3).toFixed(1)], [22, +(peak - 6).toFixed(1)]];
      lineChart($('#tw'), { label: 'Twin', yMin: 40, yMax: 90, xMin: 0, xMax: 22, unit: '°C', u: ' °C', nowX: lastX, fmtX: hh, xLabels: [[0, '00:00'], [6, '06:00'], [12, '12:00'], [18, '18:00'], [22, '22:00']], thresholds: [{ v: 70, l: '70 °C' }], series: [{ name: 'Measured', pts: m, kind: 'm', color: COL('brand') }, { name: 'Model', pts: model, kind: 'c', color: COL('ai') }, { name: 'Scenario', pts: pr, kind: 'p', color: COL('warn'), band: pr.map(p => [p[0], p[1] - 2, p[1] + 2]) }] });
    }
  };
};

/* ---------- asset health (fleet) ---------- */
SC.health = () => {
  const as = scopeAssets(me().scope).slice().sort((a, b) => A$(b.id).hi - A$(a.id).hi);
  return {
    crumbs: crumbsFor(me().scope, [['Asset health']]),
    html: `<div class="ph"><div><h1>Asset health</h1><p>Calculated and predicted Health Index, ageing and partial discharge across ${as.length} assets</p></div></div>
    <div class="grid g12"><section class="c5 glass panel"><div class="ptitle"><div><h2>Health vs age</h2><p>Each dot is an asset. Older and higher means replacement planning.</p></div></div><div class="fig tall" id="sc"></div>${sample()}</section>
    <section class="c7 glass panel"><div class="ptitle"><div><h2>Deteriorating fastest</h2><p>Predicted change over 30 days ${prov('p')}</p></div></div><div class="list">${as.filter(a => a.pred).sort((a, b) => (b.pred - A$(b.id).hi) - (a.pred - A$(a.id).hi)).slice(0, 5).map(a => `<a class="row" href="#asset-${slug(a.id)}"><div><div class="t mono" style="font-size:12.5px">${a.id}</div><div class="s">${esc(a.name)} · ${a.age} years</div></div><div style="margin-left:auto;display:flex;gap:8px;align-items:center">${sev(band(A$(a.id).hi), A$(a.id).hi.toFixed(2))}<span class="faint">→</span><span class="sev" style="border:1px dashed ${COL(band(a.pred))};color:${COL(band(a.pred))}">${a.pred.toFixed(2)}</span></div></a>`).join('')}</div></section>
    <section class="c12 glass panel"><div class="ptitle"><div><h2>All assets</h2></div></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Asset</th><th>Calculated HI</th><th>Predicted (30 d)</th><th class="num">Change</th><th class="num">Age</th><th class="num">Remaining life</th><th>Partial discharge</th></tr></thead><tbody>${as.map(a => { const x = A$(a.id); return `<tr class="click" data-a="${slug(a.id)}"><td><b class="mono">${a.id}</b><div class="faint" style="font-size:12px">${D.TYPES[a.type]} · ${site(a.site).name}</div></td><td>${hiCell(x.hi, a.data === 'stale')}</td><td>${x.pred ? x.pred.toFixed(2) : '—'}</td><td class="num" style="color:${x.pred && x.pred - x.hi >= .1 ? 'var(--warn)' : 'var(--ink-3)'};font-weight:700">${x.pred ? '+' + (x.pred - x.hi).toFixed(2) : '—'}</td><td class="num">${a.age} y</td><td class="num">${a.rul ? a.rul + ' y' : '—'}</td><td>${a.id === 'TX_R2_S1_004_RM' ? sev('ok', '12 pC') + ' ' + sev('off', '1 sensor offline') : a.type === 'TX' || a.type === 'CBL' ? (a.id === 'CBL_R2_S1_002_RM' ? sev('off', 'Sensor offline') : sev('ok', '< 20 pC')) : '<span class="faint">Not monitored</span>'}</td></tr>`; }).join('')}</tbody></table></div></section></div>`,
    mount() {
      $$('tr[data-a]').forEach(r => r.onclick = () => go('asset-' + r.dataset.a));
      const el = $('#sc'); el.innerHTML = '<svg></svg>';
      const draw = () => { const W = el.clientWidth, H = el.clientHeight, pl = 40, pb = 28, X = v => pl + v / 45 * (W - pl - 12), Y = v => 10 + (1 - v / 4) * (H - 10 - pb); let g = ''; [0, 1, 2, 3, 4].forEach(v => g += `<line x1="${pl}" x2="${W - 12}" y1="${Y(v)}" y2="${Y(v)}" stroke="${COL('line')}" opacity=".6"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="10.5" fill="${COL('ink3')}">${v}</text>`); [0, 10, 20, 30, 40].forEach(v => g += `<text x="${X(v)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="${COL('ink3')}">${v} y</text>`); g += `<text x="4" y="12" font-size="10.5" font-weight="700" fill="${COL('ink3')}">HI</text>`; as.forEach(a => { const x = A$(a.id); g += `<circle cx="${X(a.age)}" cy="${Y(x.hi)}" r="6" fill="${COL(band(x.hi))}" stroke="#fff" stroke-width="1.5"><title>${a.id}: HI ${x.hi}, ${a.age} years</title></circle>`; }); el.firstChild.innerHTML = g; };
      new ResizeObserver(draw).observe(el); draw();
    }
  };
};

/* ---------- reports ---------- */
SC.reports = () => ({
  crumbs: crumbsFor(me().scope, [['Reports and analytics']]),
  html: `<div class="ph"><div><h1>Reports and analytics</h1><p>Scheduled and on-demand reports for ${esc(scopeName(me().scope))}</p></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${[['Monthly regional health', 'HI distribution, movers, critical assets', 'Monthly, 1st'], ['Alarm response', 'Time to acknowledge and repair by site and shift', 'Weekly, Monday'], ['Maintenance compliance', 'Planned vs completed, overdue, backlog', 'Monthly, 1st'], ['Asset ageing and replacement', 'Age, remaining life, replacement candidates', 'Quarterly'], ['Monitoring availability', 'Offline and stale data points by feed', 'Weekly, Monday'], ['Incident history', 'Closed alarms with root cause and outcome', 'On demand']].map(r => `<article class="glass panel"><div style="width:40px;height:40px;border-radius:12px;background:var(--brand-2);display:grid;place-items:center;color:var(--brand);margin-bottom:10px">${ic('file')}</div><h2 style="font-size:16px;margin:0">${r[0]}</h2><p class="muted" style="margin:4px 0 10px;font-size:13px">${r[1]}</p><div class="faint" style="font-size:12px;margin-bottom:12px">${ic('clock', 's')} ${r[2]}</div><button class="btn sm" data-r="${r[0]}">Generate now</button></article>`).join('')}</div>`,
  mount() { $$('[data-r]').forEach(b => b.onclick = () => toast(`${b.dataset.r} report generated (sample)`)); }
});

/* ---------- administration ---------- */
SC.admin = () => {
  const tab = S.adt || 'users';
  const users = Object.entries(D.PEOPLE).map(([k, p]) => ({ k, ...p })).concat([{ k: 'x1', name: 'Priya Nair', title: 'Shift Operator', scope: { lvl: 'region', id: 'R3' }, col: '#8a93a8', ini: 'PN' }, { k: 'x2', name: 'Dave Kumar', title: 'Field Technician', scope: { lvl: 'site', id: 'S_R2_S3_RMON' }, col: '#8a93a8', ini: 'DK' }, { k: 'x3', name: 'Leela Menon', title: 'Field Technician', scope: { lvl: 'region', id: 'R2' }, col: '#8a93a8', ini: 'LM' }]);
  const M = [['View dashboards in scope', 'Y', 'Y', 'Y', 'Own site', 'Y', 'Y'], ['Acknowledge alarm', 'Y', 'Y', 'Y', '', '', ''], ['Escalate alarm', 'Y', 'Y', '', '', '', ''], ['Suppress alarm, time-boxed', '', 'Y', 'Y', '', '', ''], ['Investigate, propose work', '', 'Y', '', '', '', ''], ['Approve and assign work', '', '', 'Y', '', 'View', ''], ['Execute task, upload evidence', '', '', '', 'Y', '', ''], ['Verify outcome', '', 'Y', '', '', '', ''], ['Close alarm with root cause', '', 'Y', 'Y', '', '', ''], ['Manage users and roles', '', '', '', '', '', 'Y'], ['Preview as another role', '', '', '', '', '', 'Y']];
  return {
    crumbs: [[D.ORG.name, 'overview'], ['Administration']],
    html: `<div class="ph"><div><h1>Administration</h1><p>Users, roles, organisational scope and licensed modules</p></div></div>
    <section class="glass panel"><div class="tabs">${[['users', 'Users'], ['roles', 'Roles and permissions'], ['modules', 'Modules'], ['preview', 'Preview as role']].map(([k, l]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${tab === 'users' && !S.reqDone ? `<div class="note warn" style="margin-bottom:12px;align-items:center">${ic('users')}<div style="flex:1"><b>Access request from Leela Menon</b><div class="s muted">Field Technician · wants Digital inspector for Southern Corridor region</div></div><button class="btn sm pri" data-req="ok">Approve</button><button class="btn sm" data-req="no">Decline</button></div>` : ''}
    ${tab === 'users' ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>User</th><th>Role</th><th>Scope</th><th>Status</th><th></th></tr></thead><tbody>${users.map(u => `<tr><td><div class="flex"><span class="av" style="background:${u.col};width:30px;height:30px;font-size:11px">${u.ini}</span><b>${u.name}</b></div></td><td>${u.title}</td><td>${esc(scopeName(u.scope))}</td><td>${sev('ok', 'Active')}</td><td><button class="btn sm" data-edit="${u.name}" data-role="${u.title}">Edit</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    ${tab === 'roles' ? `<p class="muted" style="margin-top:0">Proposed authorities. Validate with the client before build (A4).</p><div class="tblwrap"><table class="tbl"><thead><tr><th>Capability</th>${['Operator', 'Engineer', 'Manager', 'Technician', 'Regional mgr', 'Admin'].map(r => `<th style="text-align:center">${r}</th>`).join('')}</tr></thead><tbody>${M.map(r => `<tr><td><b>${r[0]}</b></td>${r.slice(1).map(c => `<td style="text-align:center">${c === 'Y' ? `<span style="color:var(--ok)">${ic('check', 's')}</span><span class="sr">Yes</span>` : c ? `<span class="tag">${c}</span>` : '<span class="faint">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
    ${tab === 'modules' ? `<div class="list">${[['ir', 'Infrared monitoring', 'Thermal camera analysis'], ['twin', 'Digital twin', 'Model vs measured performance'], ['insp', 'Digital inspector', 'Structured inspections with evidence']].map(([k, n, d]) => `<label class="row" style="cursor:pointer"><input type="checkbox" data-lic="${k}" ${S.lic[k] ? 'checked' : ''} style="width:20px;height:20px"><div><div class="t">${n}</div><div class="s">${d}</div></div><span class="tag" style="margin-left:auto">${S.lic[k] ? 'Licensed' : 'Not licensed'}</span></label>`).join('')}</div><p class="faint" style="font-size:12px">Unlicensed modules stay in the menu with a lock and a short value statement, so users understand what is available.</p>` : ''}
    ${tab === 'preview' ? `<p class="muted" style="margin-top:0">See Strata exactly as another role sees it, with their scope and actions. Your admin actions are disabled while previewing.</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${Object.entries(D.PEOPLE).filter(([k]) => k !== 'sam').map(([k, p]) => `<button class="persona" data-pv="${k}"><span class="av" style="background:${p.col}">${p.ini}</span><span><b>${p.title}</b><br><span class="faint" style="font-size:12px">${p.name} · ${esc(scopeName(p.scope))}</span></span>${ic('eye')}</button>`).join('')}</div>` : ''}
    </section>`,
    mount() {
      $$('[data-t]').forEach(b => b.onclick = () => { S.adt = b.dataset.t; save(); render(); });
      $$('[data-req]').forEach(b => b.onclick = () => { S.reqDone = true; save(); toast(b.dataset.req === 'ok' ? 'Access granted to Leela Menon' : 'Request declined'); render(); });
      $$('[data-lic]').forEach(c => c.onchange = () => { S.lic[c.dataset.lic] = c.checked; save(); render(); toast('Module licence updated'); });
      $$('[data-pv]').forEach(b => b.onclick = () => { S.preview = b.dataset.pv; S.scope = null; save(); go(D.PEOPLE[S.preview].land); });
      $$('[data-edit]').forEach(b => b.onclick = () => openDrawer(dh('Edit ' + b.dataset.edit) + `<div class="field"><label for="er">Role</label><select id="er">${['Shift Operator', 'Maintenance Engineer', 'Maintenance Manager', 'Field Technician', 'Regional Manager', 'System Administrator'].map(r => `<option ${r === b.dataset.role ? 'selected' : ''}>${r}</option>`).join('')}</select></div><div class="field"><label for="es">Scope</label><select id="es"><option>${D.ORG.name} (company)</option>${D.REGIONS.map(r => `<option>${r.name} region</option>`)}${D.SITES.map(s => `<option>${s.name} substation</option>`)}</select></div><div class="note info">${ic('shield', 's')}<span>Scope limits every screen, search result, export and AI answer for this user.</span></div><div class="flex mt"><button class="btn pri" id="esv">Save</button><button class="btn" data-close>Cancel</button></div>`, w => $('#esv', w).onclick = () => { closeOverlay(); toast('User updated (sample)'); }));
    }
  };
};

/* ---------- design system ---------- */
SC.system = () => ({
  crumbs: [['Design system']],
  html: `<div class="ph"><div><h1>Strata design system</h1><p>Aurora glass · tokens, status language and core components used across the prototype</p></div></div>
  <div class="grid g12">
    <section class="c12 glass panel"><div class="ptitle"><div><h2>Colour</h2><p>Switch the theme from the user menu to see the dark tokens</p></div></div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px">${[['Brand', '--brand'], ['Ink', '--ink'], ['Muted ink', '--ink-2'], ['Critical', '--crit'], ['Warning', '--warn'], ['Attention', '--attn-fill'], ['Healthy', '--ok'], ['Offline', '--off'], ['AI', '--ai'], ['Glass panel', '--glass-2']].map(([n, v]) => `<div><div class="swatch" style="background:var(${v})"></div><b style="font-size:12.5px">${n}</b><div class="mono faint" style="font-size:11px">${v} ${getComputedStyle(document.documentElement).getPropertyValue(v).trim()}</div></div>`).join('')}</div>
      <div class="swatch mt" style="height:70px;background:radial-gradient(60% 120% at 0 0,var(--g1),transparent),radial-gradient(60% 120% at 50% 50%,var(--g2),transparent),radial-gradient(60% 120% at 100% 100%,var(--g3),transparent)"></div><div class="faint" style="font-size:12px;margin-top:4px">Aurora ground: page background only, never behind data</div></section>
    <section class="c6 glass panel"><div class="ptitle"><div><h2>Severity</h2><p>Always colour, icon and word together</p></div></div><div class="flex wrap">${['crit', 'warn', 'attn', 'ok', 'off'].map(k => sev(k)).join('')}</div>
      <h3 style="font-size:13px;margin:16px 0 8px">Health Index scale (0 to 4, lower is better)</h3><div class="hiscale"><span class="mk" style="left:35.5%"></span><span class="mk p" style="left:46.5%"></span></div><div class="hiticks"><span>0 Healthy</span><span>1 Attention</span><span>2 Warning</span><span>3 Critical</span><span>4</span></div>
      <p class="faint" style="font-size:12px">Solid marker: calculated. Dashed marker: predicted.</p></section>
    <section class="c6 glass panel"><div class="ptitle"><div><h2>Provenance and freshness</h2><p>Every value says what it is and how old it is</p></div></div><div class="flex wrap">${['m', 'c', 'p', 'ai', 'r'].map(prov).join('')}</div><div class="flex wrap mt">${['online', 'delayed', 'stale', 'offline', 'lab'].map(f => fresh(f, f === 'online' ? '12 s' : f === 'delayed' ? '6 min' : f === 'lab' ? '86 days' : '50 min')).join('')}</div>${legend([['Measured', COL('brand'), 'm'], ['Calculated', COL('ai'), 'c'], ['Predicted', COL('warn'), 'p'], ['Threshold', COL('crit'), 'p']])}</section>
    <section class="c6 glass panel"><div class="ptitle"><div><h2>Type</h2><p>Manrope, JetBrains Mono for tags and IDs</p></div></div><div style="font-size:26px;font-weight:800;letter-spacing:-.02em">Page title 26</div><div style="font-size:17px;font-weight:800">Section title 17</div><div>Body 14 · tabular figures 1,234.56</div><div class="faint" style="font-size:12px;font-weight:700">Label 12</div><div class="mono" style="margin-top:6px">TX_R2_S1_004_RM</div></section>
    <section class="c6 glass panel"><div class="ptitle"><div><h2>Buttons and controls</h2></div></div><div class="flex wrap"><button class="btn pri">Primary</button><button class="btn">Secondary</button><button class="btn dark">Strong</button><button class="btn ghost">Ghost</button><button class="btn" disabled>Disabled</button></div><div class="flex wrap mt"><div class="seg"><button class="on">Today</button><button>7 days</button><button>30 days</button></div><span class="tag">Tag</span><span class="tag brand">Brand tag</span></div></section>
    <section class="c4 glass panel"><div class="ptitle"><div><h2>KPI tile</h2></div></div><div class="kpi crit"><span class="l">${ic('bell', 's')}Active alarms</span><span class="v">10</span><span class="d">3 critical · +3 in last 7 days</span></div></section>
    <section class="c8 glass panel"><div class="ptitle"><div><h2>Status stepper</h2></div></div><div class="stepper">${STATUSES.map((s, i) => `<div class="step ${i < 2 ? 'done' : i === 2 ? 'now' : ''}"><i></i>${s}</div>`).join('')}</div></section>
    <section class="c12 glass panel"><div class="ptitle"><div><h2>Layout and spacing</h2></div></div><div class="kv">${[['Grid', '12 columns, 16 px gap'], ['Panel radius', '22 px'], ['Control radius', '12 px'], ['Panel padding', '20 px'], ['Touch target', '44 px minimum on technician screens'], ['Glass', 'White 66%, blur 18 px, 1 px edge']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div></section>
  </div>`
});
