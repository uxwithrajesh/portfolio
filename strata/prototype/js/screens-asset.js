/* Strata prototype — alarm investigation, asset, component, lifecycle */
const STATUSES = ['New', 'Acknowledged', 'Under investigation', 'Assigned', 'In progress', 'Resolved', 'Closed'];
const FAM = { health: 'Health alarm', condition: 'Condition alarm', monitoring: 'Monitoring alarm' };
const locked = (t, back) => ({ crumbs: [[t]], html: `<section class="glass panel locked"><div>${ic('lock', 'l')}<h2>${t}</h2><p class="muted">It is outside your organisational scope (${esc(scopeName(me().scope))}).</p><a class="btn" href="#${back}">Go back</a></div></section>` });

function synthComps(a) {
  if (D.COMPONENTS[a.id]) return comps(a.id);
  if (a.type !== 'TX') return null;
  const h = a.hi, k = [1.25, .9, .6, a.id.includes('CP_R3_002') ? 1.3 : .7, .4, .8];
  return ['Active part', 'Cooling system', 'OLTC', 'Bushings', 'Protection', 'Accessories'].map((n, i) => ({ id: ['active', 'cooling', 'oltc', 'bushings', 'protection', 'acc'][i], name: n, hi: Math.min(3.95, +(h * k[i]).toFixed(2)), w: [.35, .2, .15, .15, .1, .05][i], note: '', params: [] }));
}
function whyText(cs) {
  const d = cs.filter(c => c.hi >= 1).sort((a, b) => b.hi * b.w - a.hi * a.w);
  if (!d.length) return 'All components are healthy; the score is within the Healthy band.';
  return `Driven mostly by ${d.map(c => `<b>${c.name}</b> (${c.hi.toFixed(2)}, ${BANDNAME[band(c.hi)]})`).join(' and ')}. ${cs.length - d.length} other component${cs.length - d.length === 1 ? ' is' : 's are'} healthy.`;
}

/* ---------- alarm investigation ---------- */
SC.alarm = arg => {
  const id = arg.toUpperCase(), raw = D.ALARMS.find(x => x.id === id);
  if (!raw) return locked('Alarm not found', 'alarms');
  const a = liveAlarm(raw), as = A$(a.asset), st0 = site(as.site);
  if (!inScope(as.site)) return locked('This alarm is not available', 'alarms');
  const focus = id === 'A-1042', I = S.inc, r = role(), pv = !!S.preview;
  const status = focus ? I.status : (S.ack[id] && a.status === 'New' ? 'Acknowledged' : a.status);
  const si = STATUSES.indexOf(status);
  const cs = synthComps(as), comp = cs && a.comp ? cs.find(c => c.id === a.comp) : null;
  let acts = '', wait = '';
  if (focus) {
    if (r === 'operator') { if (status === 'New') acts = `<button class="btn pri" id="ack">${ic('check', 's')}Acknowledge</button><button class="btn" id="esc">${ic('out', 's')}Escalate to engineer</button>`; else if (!I.esc && status === 'Acknowledged') acts = `<button class="btn" id="esc">${ic('out', 's')}Escalate to engineer</button>`; else wait = 'Acknowledged. The maintenance engineer owns the next step.'; }
    if (r === 'engineer') { if (['New', 'Acknowledged'].includes(status)) acts = `<button class="btn pri" id="inv">${ic('search', 's')}Start investigation</button>`; else if (status === 'Under investigation' && !I.wo) acts = `<button class="btn pri" id="pwo">${ic('wrench', 's')}Propose work order</button><button class="btn" id="sup">${ic('clock', 's')}Suppress 30 min</button>`; else if (status === 'In progress' && I.submitted) acts = `<button class="btn pri" id="ver">${ic('checkc', 's')}Verify outcome</button>`; else if (status === 'Resolved') acts = `<button class="btn pri" id="cls">${ic('check', 's')}Close with root cause</button>`; else if (status === 'Closed') wait = 'Closed. History written to the asset lifecycle.'; else wait = I.wo && status === 'Under investigation' ? 'Work order WO-88421 proposed. Waiting for the maintenance manager to assign it.' : 'Work is with the field technician. You will be asked to verify when it is submitted.'; }
    if (r === 'manager') { if (status === 'Under investigation' && I.wo) acts = `<button class="btn pri" id="asg">${ic('users', 's')}Assign technician</button>`; else if (status === 'Resolved') acts = `<button class="btn pri" id="cls">${ic('check', 's')}Close with root cause</button>`; else if (status === 'New') acts = `<button class="btn pri" id="ack">${ic('check', 's')}Acknowledge</button>`; else wait = status === 'Closed' ? 'Closed.' : 'No action needed from you at this step.'; }
    if (r === 'technician') { if (['Assigned', 'In progress'].includes(status)) acts = `<a class="btn pri" href="#tasks">${ic('clip', 's')}Open my task</a>`; else wait = 'This alarm has no task assigned to you yet.'; }
    if (['regional', 'admin'].includes(r)) wait = 'You can view this alarm. Operators, engineers and managers act on it.';
  } else {
    if (['operator', 'engineer', 'manager'].includes(r) && status === 'New') acts = `<button class="btn pri" id="ack2">${ic('check', 's')}Acknowledge</button>`;
    wait = 'In this prototype the full end-to-end journey runs on alarm A-1042.';
  }
  if (pv && acts) { acts = acts.replace(/<button class="btn/g, '<button disabled class="btn'); }
  const fixed = ['Resolved', 'Closed'].includes(status) && focus;
  const contrib = cs ? cs.map(c => ({ ...c, part: c.hi * c.w })) : [];
  const tot = contrib.reduce((s, c) => s + c.part, 0);
  return {
    crumbs: crumbsFor({ lvl: 'site', id: st0.id }, [[as.id, 'asset-' + slug(as.id)], [a.id]]),
    html: `<section class="glass panel ${status !== 'Closed' ? 'tint-' + a.sev : 'tint-ok'}">
      <div class="flex wrap" style="align-items:flex-start;gap:16px">
        <div style="flex:1 1 420px">
          <div class="flex wrap" style="gap:6px">${status === 'Closed' ? sev('ok', 'Closed') : sev(a.sev)}<span class="tag">${FAM[a.fam]}</span><span class="tag mono">${a.id}</span><span class="tag mono">${a.tag}</span>${focus && I.esc ? '<span class="tag" style="color:var(--crit)">Escalated</span>' : ''}${a.predicted ? prov('p') : ''}</div>
          <h1 style="margin:10px 0 6px;font-size:26px;letter-spacing:-.02em;line-height:1.15">${esc(a.name)}: ${esc(a.val)} against ${esc(a.th)}</h1>
          <div class="muted"><a href="#asset-${slug(as.id)}" class="mono"><b>${as.id}</b></a> · ${D.TYPES[as.type]}${comp ? ` · component <a href="#" id="compLink"><b>${comp.name}</b></a>` : ''} · <a href="#site-${slug(st0.id)}">${st0.name}</a> · ${region(st0.region).name} region</div>
          <div class="faint" style="font-size:12.5px;margin-top:4px">Triggered ${a.trig} · last updated ${focus ? (S.inc.log.length > 1 ? S.inc.log[0].t : '14:46:20') : a.upd} · owner ${a.owner ? esc(person(a.owner)) : 'unassigned'}</div>
        </div>
        <div class="flex wrap" style="gap:8px;justify-content:flex-end">${acts}</div>
      </div>
      <div class="stepper mt" aria-label="Status">${STATUSES.map((s, i) => `<div class="step ${i < si ? 'done' : i === si ? 'now' : ''}"><i></i>${s}</div>`).join('')}</div>
      ${wait ? `<div class="note info mt">${ic('clock', 's')}<span>${wait}</span></div>` : ''}
    </section>
    <div class="grid g12">
      <section class="c8 glass panel"><div class="ptitle"><div><h2>${focus ? 'Top oil temperature, today' : a.fam === 'health' ? 'Health Index, last 12 months' : 'Reading history, last 24 hours'}</h2><p>${focus ? 'Measured top oil, calculated winding hot-spot and the configured threshold' : 'Configured threshold shown as a dashed line'}</p></div><div class="r">${focus ? fresh(fixed ? 'online' : 'online', '12 s') : a.fam === 'monitoring' ? fresh('offline', '6 h') : fresh('online', '1 min')}</div></div>
        <div class="fig tall" id="trend"></div>
        ${focus ? legend([['Top oil, measured (°C)', COL('brand'), 'm'], ['Winding hot-spot, calculated (°C)', COL('ai'), 'c'], ...(!fixed ? [['Top oil, predicted if fan bank 2 stays out', COL('warn'), 'p']] : []), ['Threshold 70.0 °C', COL('crit'), 'p']]) : legend([['Measured', COL('brand'), 'm'], ['Threshold', COL('crit'), 'p']])}
        ${focus ? `<div class="fig short mt" id="load"></div>${legend([['Transformer load, measured (MW)', COL('ink2'), 'm']])}` : ''}
      </section>
      <section class="c4 col-gap">
        <article class="glass panel"><div class="ptitle"><div><h2>Evidence</h2></div></div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
            <div class="kpi"><span class="l">Actual ${prov(a.fam === 'health' ? 'c' : 'm')}</span><span class="v" style="color:${COL(status === 'Closed' || fixed ? 'ok' : a.sev)};font-size:24px">${esc(a.val)}</span></div>
            <div class="kpi"><span class="l">Threshold</span><span class="v" style="font-size:24px">${esc(a.th)}</span></div>
          </div>
          ${focus ? `<div class="kv mt" style="grid-template-columns:1fr 1fr">${[['Source', 'PT100 TO-1'], ['Rule', '3 readings over limit'], ['Exceeded for', fixed ? 'Cleared 16:58' : '14 min'], ['Rise rate', fixed ? '−2.7 °C/h' : '+0.42 °C/min']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
          ${a.fam === 'monitoring' ? `<div class="note off mt">${ic('unlink', 's')}<span>Last good reading shown in grey. Values from this source are not used in the Health Index until it reports again.</span></div>` : ''}
        </article>
        ${cs ? `<article class="glass panel"><div class="ptitle"><div><h2>Health Index impact</h2><p>How components add up to the asset score</p></div></div>
          <div class="flex" style="align-items:baseline"><span style="font-size:30px;font-weight:800">${as.hi.toFixed(2)}</span>${sev(band(as.hi), BANDNAME[band(as.hi)])}${prov('c')}</div>
          <div class="contrib mt">${contrib.map(c => `<span title="${c.name}: ${c.part.toFixed(2)}" style="flex:${c.part};background:${COL(band(c.hi))}"></span>`).join('')}</div>
          <div class="list mt">${contrib.slice().sort((x, y) => y.part - x.part).slice(0, 3).map(c => `<button class="row" data-comp="${c.id}" style="padding:8px 10px"><div><div class="t" style="font-size:13px">${c.name}</div><div class="s">adds ${c.part.toFixed(2)} (${Math.round(c.part / tot * 100)}%) · weight ${Math.round(c.w * 100)}%</div></div><span style="margin-left:auto">${sev(band(c.hi), c.hi.toFixed(2))}</span></button>`).join('')}</div>
          <div class="faint" style="font-size:11.5px;margin-top:8px">Weights are sample values pending confirmation (A5).</div></article>` : ''}
      </section>
      ${focus ? `<section class="c8 glass panel"><div class="ptitle"><div><h2>Diagnosis</h2><p>What the data says, and what Strata suggests</p></div><div class="r"><button class="btn sm" id="askMore">${ic('spark', 's')}Ask a follow-up</button></div></div>
        <div class="note ai">${ic('spark')}<div>${aiAnswer('What caused alarm A-1042?')}</div></div>
        <h3 style="font-size:14px;margin:18px 0 8px">Recommended next actions ${prov('r')}</h3>
        <div class="list">${[['Confirm the reading against the second top-oil sensor TO-2', 'Shift operator', 'Now'], ['Inspect fan bank 2 contactor, stage-up relay and auxiliary supply', 'Field technician', 'Within 4 h'], ['If top oil passes 75 °C, call grid dispatch to discuss load transfer (Strata does not control load)', 'Shift operator', 'If triggered'], ['Repeat online DGA review 24 h after the fix', 'Maintenance engineer', 'Tomorrow']].map((x, i) => `<div class="row"><span class="rk" style="background:var(--brand)">${i + 1}</span><div><div class="t">${x[0]}</div><div class="s">${x[1]} · ${x[2]}</div></div></div>`).join('')}</div>
        <div class="faint" style="font-size:11.5px;margin-top:8px">Steps follow operating procedure TX-OT-03 (sample). Recommendations never run automatically.</div>
      </section>
      <section class="c4 col-gap">
        <article class="glass panel"><div class="ptitle"><div><h2>Assignment</h2></div></div>
          <div class="kv" style="grid-template-columns:1fr 1fr">${[['Owner', a.owner ? person(a.owner).split(' (')[0] : 'Unassigned'], ['Response', status === 'New' ? 'Open 14 min · target 15' : 'Acknowledged in 6 min'], ['Work order', I.wo ? 'WO-88421' : 'None yet'], ['Technician', ['Assigned', 'In progress', 'Resolved', 'Closed'].includes(status) ? 'Kiran Rao' : '—'], ['Due', I.wo ? 'Today 18:00' : '—'], ['Escalated', I.esc ? 'Yes, to Meera Patel' : 'No']].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div></article>
        <article class="glass panel"><div class="ptitle"><div><h2>Related</h2></div></div>
          <div class="list">${['A-1044', 'A-1045'].map(x => { const y = liveAlarm(D.ALARMS.find(z => z.id === x)); return `<a class="row" href="#alarm-${x.toLowerCase()}">${sev(y.sev, x)}<div><div class="t" style="font-size:12.5px">${esc(y.name)}</div><div class="s">Same substation</div></div></a>`; }).join('')}<div class="row"><span class="tag">A-0921</span><div><div class="t" style="font-size:12.5px">Top oil 70.4 °C, Jul 2025</div><div class="s">Closed · fan contactor replaced</div></div></div></div></article>
      </section>` : ''}
      <section class="c12 glass panel"><div class="ptitle"><div><h2>Activity history</h2><p>Every status change, note and action, newest first</p></div></div>
        <ul class="timeline">${(focus ? I.log : [{ t: a.upd, who: 'Strata', what: 'Reading updated' }, { t: a.trig, who: 'Strata', what: `Alarm raised: ${a.val} against ${a.th}`, k: 'crit' }]).map(l => `<li class="${l.k || ''}"><time>${l.t} · ${esc(l.who)}</time>${esc(l.what)}</li>`).join('')}</ul></section>
    </div>`,
    mount() {
      const el = $('#trend');
      if (focus) {
        const { m, load } = topOilSeries(fixed);
        const pred = fixed ? [] : [[14.75, 71.8], [15.5, 73.1], [16.5, 74.6], [17.5, 75.3], [18, 75.4]];
        lineChart(el, { label: 'Top oil temperature', yMin: 40, yMax: 90, xMin: 0, xMax: 18, unit: '°C', u: ' °C', nowX: 14.75, fmtX: hh, xLabels: [[0, '00:00'], [3, '03:00'], [6, '06:00'], [9, '09:00'], [12, '12:00'], [15, '15:00'], [18, '18:00']], thresholds: [{ v: 70, l: 'Threshold 70.0 °C' }], series: [{ name: 'Top oil', pts: m, kind: 'm', color: COL('brand'), fill: true }, { name: 'Hot-spot (calc.)', pts: m.filter((_, i) => i % 2 === 0).map(p => [p[0], +(p[1] + 6.6).toFixed(1)]), kind: 'c', color: COL('ai') }, ...(pred.length ? [{ name: 'Predicted', pts: pred, kind: 'p', color: COL('warn'), band: pred.map(p => [p[0], p[1] - (p[0] - 14.75) * .6, p[1] + (p[0] - 14.75) * .6]) }] : [])] });
        lineChart($('#load'), { label: 'Load', yMin: 0, yMax: 300, xMin: 0, xMax: 18, unit: 'MW', u: ' MW', yTicks: 3, fmtX: hh, xLabels: [[0, '00:00'], [6, '06:00'], [12, '12:00'], [18, '18:00']], series: [{ name: 'Load', pts: load, kind: 'm', color: COL('ink2') }] });
      } else if (a.fam === 'health') {
        const v = parseFloat(a.val), pts = Array.from({ length: 13 }, (_, i) => [i, +(v - (12 - i) * v * .025 + Math.sin(i) * .03).toFixed(2)]);
        lineChart(el, { label: 'Health index', yMin: 0, yMax: 4, dp: 1, xMin: 0, xMax: 13, unit: 'HI', xLabels: [[0, 'Dec 25'], [3, 'Mar'], [6, 'Jun'], [9, 'Sep'], [12, 'Dec 26']], thresholds: [{ v: parseFloat(a.th), l: 'Alarm at ' + a.th }], series: [{ name: 'HI', pts, kind: 'c', color: COL('brand') }, { name: 'Predicted', pts: [[12, pts[12][1]], [13, a.predicted ? 2.08 : +(v + .05).toFixed(2)]], kind: 'p', color: COL('warn') }] });
      } else {
        const v = parseFloat(a.val) || 10, t = parseFloat(a.th) || v * .9;
        const pts = Array.from({ length: 25 }, (_, i) => [i, a.fam === 'monitoring' && i > 8 ? null : +(t * .85 + (i / 24) * (v - t * .85) + Math.sin(i) * t * .01).toFixed(2)]);
        lineChart(el, { label: 'Reading', yMin: Math.floor(Math.min(t, v) * .8), yMax: Math.ceil(Math.max(t, v) * 1.1), dp: 1, xMin: 0, xMax: 24, xLabels: [[0, '00:00'], [6, '06:00'], [12, '12:00'], [18, '18:00'], [24, 'Now']], thresholds: a.fam === 'monitoring' ? [] : [{ v: t, l: 'Threshold ' + a.th }], gaps: a.fam === 'monitoring' ? [[8.5, 24]] : [], series: [{ name: a.tag, pts, kind: 'm', color: COL('brand') }] });
      }
      const B = (s, f) => $(s) && ($(s).onclick = f);
      B('#ack', () => modalNote('Acknowledge A-1042', 'Acknowledging tells everyone you have seen this alarm. It does not clear it.', 'Note (optional)', 'Checked TO-2 reads 71.5 °C, consistent.', 'Acknowledge', n => { I.status = 'Acknowledged'; logInc('Acknowledged' + (n ? ': ' + n : ''), 'ok'); toast('A-1042 acknowledged'); }));
      B('#ack2', () => { S.ack[id] = 1; save(); toast(id + ' acknowledged'); render(); });
      B('#esc', () => modalNote('Escalate A-1042', 'Sends an urgent notification to the on-call maintenance engineer.', 'Reason', 'Top oil still rising; fan bank 2 slow to stage.', 'Escalate to Meera Patel', n => { I.esc = true; if (I.status === 'New') I.status = 'Acknowledged'; logInc('Escalated to Meera Patel (on-call engineer): ' + n, 'crit'); toast('Escalated to Meera Patel'); }));
      B('#inv', () => { if (I.status === 'New') logInc('Acknowledged', 'ok'); I.status = 'Under investigation'; logInc('Investigation started'); save(); toast('Investigation started'); render(); });
      B('#sup', () => modalNote('Suppress notifications for 30 minutes', 'The alarm stays open and visible. Notifications pause until 15:16 and resume at once if top oil passes 72.5 °C.', 'Reason (required)', 'Fan bank 3 armed manually on site; monitoring trend.', 'Suppress 30 min', n => { logInc('Notifications suppressed 30 min: ' + n); toast('Notifications paused until 15:16'); }));
      B('#pwo', proposeWO);
      B('#asg', assignWO);
      B('#ver', () => openModal(dh('Verify outcome', 'Compare readings before and after the work') + `<div class="tblwrap"><table class="tbl"><thead><tr><th>Check</th><th class="num">Before</th><th class="num">After</th><th></th></tr></thead><tbody>${[['Top oil temperature', '71.8 °C', '63.2 °C'], ['Fan bank 2 stage-up delay', '184 s', '12 s'], ['Cooling efficiency', '86%', '95%'], ['Cooling component HI', '2.90', '0.95']].map(r => `<tr><td>${r[0]}</td><td class="num" style="color:var(--crit)">${r[1]}</td><td class="num" style="color:var(--ok);font-weight:800">${r[2]}</td><td>${prov('m')}</td></tr>`).join('')}</tbody></table></div><div class="note info mt">${ic('clip', 's')}<span>Technician findings: ${esc(I.findings || 'Fan bank 2 contactor coil failed; replaced.')}</span></div><div class="flex mt"><button class="btn pri" id="vok">Confirm resolved</button><button class="btn" data-close>Not yet</button></div>`, w => $('#vok', w).onclick = () => { I.status = 'Resolved'; logInc('Verified: top oil back to 63.2 °C, fan delay 12 s. Marked resolved.', 'ok'); closeOverlay(); save(); toast('Marked resolved'); render(); }));
      B('#cls', () => openModal(dh('Close A-1042', 'Closing needs a root cause so the history is useful later') + `<div class="field"><label for="rc">Root cause</label><select id="rc"><option>Cooling equipment failure: fan contactor</option><option>Sensor fault</option><option>Overload</option><option>Other</option></select></div><div class="field"><label for="oc">Outcome</label><textarea id="oc">Fan bank 2 contactor replaced. Stage-up delay back to 12 s. Top oil normal under peak load.</textarea></div><div class="flex"><button class="btn pri" id="cok">Close alarm</button><button class="btn" data-close>Cancel</button></div>`, w => $('#cok', w).onclick = () => { I.root = $('#rc', w).value; I.status = 'Closed'; logInc('Closed. Root cause: ' + I.root + '. ' + $('#oc', w).value, 'ok'); closeOverlay(); save(); toast('A-1042 closed. Asset lifecycle and maintenance history updated.'); render(); }));
      B('#askMore', () => askPanel());
      $('#compLink') && ($('#compLink').onclick = e => { e.preventDefault(); compDrawer(as.id, a.comp); });
      $$('[data-comp]').forEach(b => b.onclick = () => compDrawer(as.id, b.dataset.comp));
    }
  };
};
function modalNote(t, sub, lbl, val, btn, fn) {
  openModal(dh(t, sub) + `<div class="field"><label for="mn">${lbl}</label><textarea id="mn">${esc(val)}</textarea></div><div class="flex"><button class="btn pri" id="mok">${btn}</button><button class="btn" data-close>Cancel</button></div>`, w => $('#mok', w).onclick = () => { const v = $('#mn', w).value.trim(); if (/required/.test(lbl) && !v) { $('#mn', w).focus(); return; } closeOverlay(); fn(v); save(); render(); });
}
function proposeWO() {
  openModal(dh('Propose work order', 'Pre-filled from the recommendation. Edit before you submit.') + `<div class="field"><label for="wt">Title</label><input id="wt" value="Fan bank 2 stage-up fault: inspect contactor and relay"></div><div class="grid" style="grid-template-columns:1fr 1fr;gap:10px"><div class="field"><label for="wp">Priority</label><select id="wp"><option>High</option><option>Medium</option><option>Low</option></select></div><div class="field"><label for="wd">Due</label><input id="wd" value="Today 18:00"></div></div><div class="field"><label for="ws">Steps for the technician</label><textarea id="ws">1. Isolate fan bank 2 control supply\n2. Test contactor coil and stage-up relay\n3. Replace faulty part\n4. Run stage-up test at 70 °C set point\n5. Photograph and record readings</textarea></div><div class="field"><label>Asset</label><div class="mono">TX_R2_S1_004_RM · Cooling system</div></div><div class="flex"><button class="btn pri" id="wok">Submit for approval</button><button class="btn" data-close>Cancel</button></div>`, w => $('#wok', w).onclick = () => { S.inc.wo = true; logInc('Work order WO-88421 proposed: ' + $('#wt', w).value); closeOverlay(); save(); toast('WO-88421 sent to Arjun Mehta for assignment'); render(); });
}
function assignWO() {
  openModal(dh('Assign WO-88421', 'Fan bank 2 stage-up fault · High priority · due today 18:00') + `<div class="list">${D.TECHS.map(t => `<label class="row" style="cursor:pointer"><input type="radio" name="tech" value="${t.id}" ${t.ok ? 'checked' : ''} style="width:20px;height:20px"><div><div class="t">${t.name}</div><div class="s">${t.skills} · ${t.where}</div></div><div style="margin-left:auto;text-align:right"><span class="tag" style="${t.ok ? 'color:var(--ok)' : ''}">${t.avail}</span><div class="s">${t.load} open task${t.load > 1 ? 's' : ''}</div></div></label>`).join('')}</div><div class="note info mt">${ic('spark', 's')}<span>Kiran Rao matches the required skill (cooling) and is already on site.</span></div><div class="flex mt"><button class="btn pri" id="aok">Approve and assign</button><button class="btn" data-close>Cancel</button></div>`, w => $('#aok', w).onclick = () => { const t = $('input[name=tech]:checked', w).value; S.inc.status = 'Assigned'; logInc(`Work order approved and assigned to ${D.TECHS.find(x => x.id === t).name}, due today 18:00`); closeOverlay(); save(); toast('Assigned to ' + D.TECHS.find(x => x.id === t).name); render(); });
}

/* ---------- component drawer ---------- */
function compDrawer(aid, cid) {
  const a = A$(aid), cs = synthComps(a), c = cs.find(x => x.id === cid); if (!c) return;
  const al = activeAlarms(me().scope).filter(x => x.asset === aid && x.comp === cid);
  openDrawer(dh(c.name, `<span class="mono">${aid}</span> · component health`) +
    `<div class="flex" style="align-items:baseline;gap:12px"><span style="font-size:40px;font-weight:800;letter-spacing:-.03em">${c.hi.toFixed(2)}</span>${sev(band(c.hi), BANDNAME[band(c.hi)])}${prov('c')}</div>
    <div class="hiscale mt"><span class="mk" style="left:${c.hi / 4 * 100}%"></span></div><div class="hiticks"><span>0 Healthy</span><span>1</span><span>2</span><span>3</span><span>4 Critical</span></div>
    <p class="muted" style="font-size:13px">${esc(c.note)} · weight ${Math.round(c.w * 100)}% of the asset score, adds ${(c.hi * c.w).toFixed(2)} to HI ${a.hi.toFixed(2)}</p>
    ${al.length ? `<h4 style="margin:14px 0 6px">Active alarms</h4>${al.map(x => `<a class="row" href="#alarm-${x.id.toLowerCase()}">${sev(x.sev, x.id)}<span class="t">${esc(x.name)}</span></a>`).join('')}` : ''}
    <h4 style="margin:16px 0 6px">Diagnostic parameters</h4>
    ${c.params.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Parameter</th><th class="num">Value</th><th class="num">Limit</th><th>Source</th></tr></thead><tbody>${c.params.map(p => `<tr><td><b>${p.n}</b><div style="margin-top:3px" class="flex wrap">${sev(p.st, p.st === 'off' ? 'No data' : SEVNAME[p.st])}${prov(p.p)}</div></td><td class="num ${p.f === 'offline' ? 'is-stale' : ''}" style="font-weight:800;${p.st !== 'ok' && p.st !== 'off' ? 'color:' + COL(p.st) : ''}">${p.v} <span class="faint" style="font-weight:600">${p.u}</span></td><td class="num faint">${p.th}</td><td style="font-size:12px">${fresh(p.f, p.age)}<div class="faint">${esc(p.src)}</div></td></tr>`).join('')}</tbody></table></div>` : `<div class="note off">${ic('unlink', 's')}<span>Parameter-level data is not configured for this asset in the sample data set.</span></div>`}
    <div class="flex wrap mt"><a class="btn" href="#asset-${slug(aid)}" data-close>Open asset</a>${cid === 'cooling' || cid === 'active' ? `<a class="btn" href="#infrared">${ic('thermo', 's')}Thermal view</a><a class="btn" href="#twin">${ic('layers', 's')}Compare with model</a>` : ''}</div>`,
    w => $$('a[href]', w).forEach(x => x.addEventListener('click', () => setTimeout(closeOverlay, 10))));
}

/* ---------- asset ---------- */
SC.asset = arg => {
  const raw = bySlug(arg); if (!raw) return locked('Asset not found', 'assets');
  if (!inScope(raw.site)) return locked('This asset is not available', 'assets');
  const a = A$(raw.id), st0 = site(a.site), cs = synthComps(a), al = activeAlarms(me().scope).filter(x => x.asset === a.id);
  if (S.atA !== raw.id) { S.atA = raw.id; S.atab = 'health'; }
  const tab = S.atab || 'health';
  const stale = a.data === 'stale';
  const prev = +(a.hi - (a.focus && !['Resolved', 'Closed'].includes(S.inc.status) ? .31 : .05)).toFixed(2);
  const T = { health: 'Health', trends: 'Trends', specs: 'Specifications and sensors', maint: 'Maintenance', life: 'Lifecycle' };
  const wos = D.WORK.filter(w => w.asset === a.id).concat(a.focus && S.inc.wo ? [{ id: 'WO-88421', t: 'Fan bank 2 stage-up fault', st: { 'Under investigation': 'Proposed', Assigned: 'Assigned', 'In progress': 'In progress', Resolved: 'Done', Closed: 'Done' }[S.inc.status] || 'Proposed', due: 'Today 18:00', who: 'kiran', pri: 'High' }] : []);
  let body = '';
  if (tab === 'health') body = `<div class="grid g12">
    <section class="c5 glass panel"><div class="ptitle"><div><h2>Level 1 · Overall health</h2><p>Health Index 0 to 4, lower is better</p></div></div>
      ${stale ? `<div class="note off">${ic('unlink')}<div><b>No current data.</b> Last reading at ${a.last}, 50 min ago. The score below is the last calculated value and is not live.</div></div>` : ''}
      <div class="flex" style="align-items:flex-end;gap:14px;margin-top:6px"><span class="big ${stale ? 'is-stale' : ''}" style="font-size:52px;font-weight:800;letter-spacing:-.04em;line-height:1">${a.hi.toFixed(2)}</span><div>${sev(stale ? 'off' : band(a.hi), stale ? 'Stale' : BANDNAME[band(a.hi)])}<div class="mt" style="margin-top:6px">${prov('c')}</div></div></div>
      <div class="hiscale" style="margin-top:20px"><span class="mk" style="left:${a.hi / 4 * 100}%" title="Calculated ${a.hi}"></span>${a.pred ? `<span class="mk p" style="left:${a.pred / 4 * 100}%" title="Predicted ${a.pred}"></span>` : ''}</div><div class="hiticks"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span></div>
      <div class="kv mt" style="grid-template-columns:repeat(3,1fr)"><div><span>30 days ago</span><b>${prev.toFixed(2)}</b></div><div><span>Predicted in 30 days ${prov('p')}</span><b>${a.pred ? a.pred.toFixed(2) + ' ± 0.22' : 'Not available'}</b></div><div><span>Change</span><b style="color:${a.hi > prev ? 'var(--warn)' : 'var(--ok)'}">${a.hi > prev ? '+' : ''}${(a.hi - prev).toFixed(2)}</b></div></div>
      <div class="note info mt">${ic('spark', 's')}<div><b>Why this score.</b> ${cs ? whyText(cs) : 'Score based on condition tests and age.'}</div></div>
      <div class="kv mt" style="grid-template-columns:1fr 1fr"><div><span>Data availability</span><b>${a.sensors[0]} of ${a.sensors[1]} points live</b></div><div><span>Remaining useful life ${prov('c')}</span><b>${a.rul ? a.rul + ' years' : '—'}</b></div></div>
    </section>
    <section class="c7 glass panel"><div class="ptitle"><div><h2>Health history and prediction</h2><p>Last 12 months, next 30 days</p></div></div><div class="fig tall" id="hih"></div>${legend([['Calculated HI', COL('brand'), 'm'], ['Predicted HI with range', COL('warn'), 'p'], ['Alarm thresholds', COL('crit'), 'p']])}</section>
    ${cs ? `<section class="c12 glass panel"><div class="ptitle"><div><h2>Level 2 · Component health</h2><p>Select a component to see its diagnostic parameters (level 3)</p></div></div>
      <div class="contrib" style="margin-bottom:14px">${cs.map(c => `<span title="${c.name}" style="flex:${c.hi * c.w};background:${COL(band(c.hi))}"></span>`).join('')}</div>
      <div class="comp">${cs.map(c => `<button class="ctile ${band(c.hi)}" data-comp="${c.id}"><span class="n">${c.name}</span><span class="v" style="color:${['ok'].includes(band(c.hi)) ? 'inherit' : COL(band(c.hi))}">${c.hi.toFixed(2)}</span>${sev(band(c.hi), BANDNAME[band(c.hi)])}<span class="w">Weight ${Math.round(c.w * 100)}% · adds ${(c.hi * c.w).toFixed(2)}</span></button>`).join('')}</div></section>
    ${cs[0].params.length ? `<section class="c12 glass panel"><div class="ptitle"><div><h2>Level 3 · Parameters outside the healthy range</h2><p>These readings are pulling the score up</p></div></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Component</th><th>Parameter</th><th class="num">Value</th><th class="num">Limit</th><th>Type</th><th>Data</th></tr></thead><tbody>${cs.flatMap(c => c.params.filter(p => p.st !== 'ok').map(p => `<tr class="click" data-comp="${c.id}"><td>${c.name}</td><td><b>${p.n}</b></td><td class="num ${p.f === 'offline' ? 'is-stale' : ''}" style="font-weight:800;color:${p.st === 'off' ? '' : COL(p.st)}">${p.v} ${p.u}</td><td class="num faint">${p.th}</td><td>${prov(p.p)}</td><td>${fresh(p.f, p.age)}</td></tr>`)).join('')}</tbody></table></div></section>` : ''}` : ''}
  </div>`;
  if (tab === 'trends') body = `<div class="grid g12"><section class="c12 glass panel"><div class="ptitle"><div><h2>Top oil temperature and load, today</h2></div><div class="r">${fresh('online', '12 s')}</div></div><div class="fig tall" id="t1"></div>${legend([['Top oil, measured (°C)', COL('brand'), 'm'], ['Threshold 70 °C', COL('crit'), 'p']])}</section><section class="c6 glass panel"><div class="ptitle"><div><h2>Dissolved gases, 12 months</h2><p>Online DGA monitor, ppm</p></div></div><div class="fig" id="t2"></div>${legend([['Hydrogen H₂', COL('brand'), 'm'], ['Acetylene C₂H₂ ×10', COL('warn'), 'm']])}</section><section class="c6 glass panel"><div class="ptitle"><div><h2>Partial discharge, 7 days</h2><p>UHF-01 live, UHF-02 offline since 08:41</p></div></div><div class="fig" id="t3"></div>${legend([['UHF-01 (pC)', COL('brand'), 'm'], ['UHF-02 (pC)', COL('ai'), 'm']])}</section></div>`;
  if (tab === 'specs') body = `<div class="grid g12"><section class="c7 glass panel"><div class="ptitle"><div><h2>Asset information</h2></div></div><div class="kv">${[['Type', D.TYPES[a.type]], ['Rating', a.rating || '—'], ['Cooling', a.cooling || '—'], ['Manufacturer', a.oem || 'Sample OEM'], ['Serial', a.serial || '—'], ['Commissioned', a.commissioned || (2026 - Math.round(a.age))], ['Age', a.age + ' years'], ['Oil volume', a.oil || '—'], ['Location', a.loc], ['Warranty', a.warranty || 'Expired'], ['Design life', '45 years'], ['Criticality', a.focus ? 'Tier 1 (sample)' : 'Tier 2']].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></section>
    <section class="c5 glass panel"><div class="ptitle"><div><h2>Sensors and data feeds</h2><p>${a.sensors[0]} of ${a.sensors[1]} points live</p></div></div><div class="list">${[['PT100 TO-1 top oil', 'online', '12 s'], ['PT100 TO-2 top oil', 'online', '12 s'], ['Online DGA monitor', 'online', '18 min'], ['Bushing monitor', 'online', '2 min'], ['OLTC motor drive', 'delayed', '6 min'], ['UHF PD sensor UHF-01', 'online', '30 s'], ['UHF PD sensor UHF-02', 'offline', '6 h'], ['Cooling controller', 'online', '5 s']].map(([n, f, g]) => `<div class="row" style="padding:9px 12px"><span class="t" style="font-size:13px">${n}</span><span style="margin-left:auto">${fresh(f, g)}</span></div>`).join('')}</div></section></div>`;
  if (tab === 'maint') body = `<section class="glass panel"><div class="ptitle"><div><h2>Work orders</h2></div>${['engineer', 'manager'].includes(role()) && !S.preview ? `<div class="r"><button class="btn sm pri" id="newwo">${ic('plus', 's')}New work order</button></div>` : ''}</div><div class="tblwrap"><table class="tbl"><thead><tr><th>Work order</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th></tr></thead><tbody>${wos.map(w => `<tr><td><b>${w.id}</b> ${esc(w.t)}</td><td><span class="tag">${w.st}</span></td><td>${w.pri}</td><td>${person(w.who)}</td><td>${w.due}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty">No open work orders</div></td></tr>'}${a.focus ? [['WO-88421', 'Bushing refurbishment', '2021', 'R. Vance'], ['WO-87210', 'Oil degassing and drying', '2018', 'Field team'], ['WO-81044', 'OLTC vacuum retrofit', '2014', 'OEM service team']].map(r => `<tr><td><b>${r[0]}</b> ${r[1]}</td><td><span class="tag" style="color:var(--ok)">Closed</span></td><td>—</td><td>${r[3]}</td><td>${r[2]}</td></tr>`).join('') : ''}</tbody></table></div></section>`;
  if (tab === 'life') body = `<section class="glass panel"><div class="ptitle"><div><h2>Lifecycle at a glance</h2><p>${a.age} years in service</p></div><div class="r"><a class="btn pri" href="#lifecycle-${slug(a.id)}">${ic('history', 's')}Open full history</a></div></div>${lcStrip(a, -1, true)}</section>`;
  return {
    crumbs: crumbsFor({ lvl: 'site', id: st0.id }, [[a.id]]),
    html: `<section class="glass panel"><div class="flex wrap" style="gap:18px;align-items:flex-start">
      <div style="width:120px;height:96px;border-radius:16px;background:linear-gradient(150deg,var(--brand-2),var(--glass-2));display:grid;place-items:center;flex:none">${assetGlyph(a.type)}</div>
      <div style="flex:1 1 360px"><div class="flex wrap" style="gap:6px">${stale ? sev('off', 'Stale data') : sev(band(a.hi), 'HI ' + a.hi.toFixed(2) + ' · ' + BANDNAME[band(a.hi)])}${al.map(x => `<a href="#alarm-${x.id.toLowerCase()}">${sev(x.sev, x.id)}</a>`).join('')}</div>
        <h1 class="mono" style="margin:8px 0 2px;font-size:24px;letter-spacing:-.02em;font-family:var(--mono)">${a.id}</h1><div class="muted">${esc(a.name)} · <a href="#site-${slug(st0.id)}">${st0.name}</a> · ${esc(a.loc)}</div><div class="faint" style="font-size:12.5px;margin-top:2px">${a.age} years in service${a.rul ? ` · remaining useful life ${a.rul} years (calculated)` : ''} · ${fresh(a.data, stale ? '50 min' : '')}</div></div>
      <div class="flex wrap" style="gap:8px"><a class="btn" href="#lifecycle-${slug(a.id)}">${ic('history', 's')}Lifecycle</a>${a.type === 'TX' ? `<a class="btn" href="#twin">${ic('layers', 's')}Digital twin</a><a class="btn" href="#infrared">${ic('thermo', 's')}Thermal</a>` : ''}</div></div></section>
    <div class="tabs glass" style="padding:4px 10px 0;margin:0;border-radius:16px">${Object.entries(T).map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${body}`,
    mount() {
      $$('[data-tab]').forEach(b => b.onclick = () => { S.atab = b.dataset.tab; save(); render(); });
      $$('[data-comp]').forEach(b => b.onclick = () => compDrawer(a.id, b.dataset.comp));
      $('#newwo') && ($('#newwo').onclick = () => a.focus && S.inc.status === 'Under investigation' && !S.inc.wo ? proposeWO() : toast('Work order form opens here (sample)', 'ai'));
      if ($('#hih')) { const pts = Array.from({ length: 13 }, (_, i) => [i, +(prev - .25 + i * (a.hi - prev + .25) / 12 + Math.sin(i * 1.7) * .03).toFixed(2)]); pts[12][1] = a.hi; lineChart($('#hih'), { label: 'HI history', yMin: 0, yMax: 4, dp: 0, xMin: 0, xMax: 13, unit: 'HI', xLabels: [[0, 'Dec 25'], [3, 'Mar'], [6, 'Jun'], [9, 'Sep'], [12, 'Today'], [13, '+30 d']], nowX: 12, thresholds: [{ v: 2, l: 'Health alarm 2.0' }, { v: 3, l: 'Critical 3.0' }], series: [{ name: 'Calculated', pts, kind: 'm', color: COL('brand'), fill: true }, ...(a.pred ? [{ name: 'Predicted', pts: [[12, a.hi], [13, a.pred]], kind: 'p', color: COL('warn'), band: [[12, a.hi, a.hi], [13, a.pred - .22, a.pred + .22]] }] : [])] }); }
      if ($('#t1')) { const { m } = topOilSeries(['Resolved', 'Closed'].includes(S.inc.status)); lineChart($('#t1'), { label: 'Top oil', yMin: 40, yMax: 90, xMin: 0, xMax: 18, unit: '°C', u: ' °C', fmtX: hh, xLabels: [[0, '00:00'], [6, '06:00'], [12, '12:00'], [18, '18:00']], thresholds: [{ v: 70, l: '70 °C' }], series: [{ name: 'Top oil', pts: m, kind: 'm', color: COL('brand'), fill: true }] }); lineChart($('#t2'), { label: 'DGA', yMin: 0, yMax: 60, xMin: 0, xMax: 12, unit: 'ppm', xLabels: [[0, 'Dec 25'], [6, 'Jun'], [12, 'Dec 26']], series: [{ name: 'H₂', pts: Array.from({ length: 13 }, (_, i) => [i, 30 + i + Math.round(Math.sin(i) * 2)]), kind: 'm', color: COL('brand') }, { name: 'C₂H₂ ×10', pts: Array.from({ length: 13 }, (_, i) => [i, 8 + i * .3]), kind: 'm', color: COL('warn') }] }); lineChart($('#t3'), { label: 'PD', yMin: 0, yMax: 40, xMin: 0, xMax: 7, unit: 'pC', xLabels: [[0, '3 Dec'], [3.5, '6 Dec'], [7, 'Today']], gaps: [[6.6, 7]], series: [{ name: 'UHF-01', pts: Array.from({ length: 29 }, (_, i) => [i / 4, 10 + Math.round(Math.sin(i) * 3)]), kind: 'm', color: COL('brand') }, { name: 'UHF-02', pts: Array.from({ length: 29 }, (_, i) => [i / 4, i / 4 > 6.6 ? null : 14 + Math.round(Math.cos(i) * 3)]), kind: 'm', color: COL('ai') }] }); }
    }
  };
};
const assetGlyph = t => ({ TX: `<svg width="76" height="62" viewBox="0 0 76 62"><rect x="6" y="20" width="44" height="34" rx="6" fill="${COL('brand')}" opacity=".85"/>${[0, 1, 2, 3].map(i => `<rect x="${54 + i * 5}" y="24" width="3" height="26" rx="1.5" fill="${COL('brand')}" opacity=".5"/>`).join('')}${[16, 28, 40].map(x => `<rect x="${x - 3}" y="4" width="6" height="17" rx="3" fill="${COL('ai')}" opacity=".7"/>`).join('')}</svg>`, BAT: ic('battery', 'l'), UPS: ic('zap', 'l'), CBL: ic('pulse', 'l'), SWG: ic('grid', 'l'), CB: ic('zap', 'l') }[t]);

/* ---------- lifecycle ---------- */
function lcState() {
  const st = S.inc.status, I = S.inc;
  if (st === 'Closed') return { cur: 3, done: [0, 1, 2, 4, 5, 6, 7, 8] };
  const cur = ['New', 'Acknowledged'].includes(st) || (st === 'Under investigation' && !I.wo) ? 5 : st === 'Under investigation' || st === 'Assigned' ? 6 : st === 'In progress' && !I.submitted ? 7 : 8;
  return { cur, done: [0, 1, 2].concat(Array.from({ length: cur - 3 }, (_, i) => i + 3)) };
}
function lcStrip(a, sel, compact) {
  const f = a.focus, L = lcState();
  return `<div class="lc" role="tablist" aria-label="Lifecycle stages">${D.LIFECYCLE.map((s, i) => { const done = f ? L.done.includes(i) && i !== L.cur : i < 4, now = f ? i === L.cur : i === 3; return `<button role="tab" class="lcs ${done ? 'done' : ''} ${now ? 'now' : ''} ${sel === i ? 'sel' : ''}" data-st="${i}" aria-selected="${sel === i}"><span class="n">${done ? '✓' : i + 1}</span>${s.n}<span class="faint" style="font-weight:600;font-size:11px">${now ? 'Current · ' : ''}${lcDate(i, f)}</span></button>`; }).join('')}</div>`;
}
function lcDate(i, f) { if (!f) return D.LIFECYCLE[i].d; const st = S.inc.status; if (i === 6 && S.inc.wo) return '9 Dec 2026'; if (i === 7 && ['In progress', 'Resolved', 'Closed'].includes(st)) return '9 Dec 2026'; if (i === 8 && ['Resolved', 'Closed'].includes(st)) return '9 Dec 2026'; return D.LIFECYCLE[i].d; }
SC.lifecycle = arg => {
  const raw = arg ? bySlug(arg) : null;
  if (!raw) { const list = scopeAssets(me().scope); return { crumbs: crumbsFor(me().scope, [['Asset lifecycle']]), html: `<div class="ph"><div><h1>Asset lifecycle</h1><p>Choose an asset to open its full history</p></div></div><section class="glass panel"><div class="list">${list.map(a => `<a class="row" href="#lifecycle-${slug(a.id)}">${ic('history')}<div><div class="t mono">${a.id}</div><div class="s">${esc(a.name)} · ${a.age} years</div></div><span style="margin-left:auto">${sev(band(A$(a.id).hi), A$(a.id).hi.toFixed(2))}</span></a>`).join('')}</div></section>` }; }
  if (!inScope(raw.site)) return locked('This asset is not available', 'lifecycle');
  const a = A$(raw.id), L = lcState();
  if (S.lcA !== raw.id) { S.lcA = raw.id; S.lcsel = null; }
  const sel = S.lcsel ?? (a.focus ? L.cur : 3);
  const st = D.LIFECYCLE[sel];
  const extra = a.focus ? (sel === 5 ? S.inc.log.slice().reverse().map(l => `${l.t} · ${l.who}: ${l.what}`) : sel === 6 && S.inc.wo ? ['WO-88421 fan bank 2 stage-up fault, proposed by Meera Patel'] : sel === 7 && ['In progress', 'Resolved', 'Closed'].includes(S.inc.status) ? ['WO-88421 executed by Kiran Rao: ' + (S.inc.findings || 'in progress')] : sel === 8 && ['Resolved', 'Closed'].includes(S.inc.status) ? ['Top oil 71.8 → 63.2 °C, fan delay 184 → 12 s, HI 1.42 → 1.03'] : []) : [];
  return {
    crumbs: crumbsFor({ lvl: 'site', id: a.site }, [[a.id, 'asset-' + slug(a.id)], ['Lifecycle']]),
    html: `<div class="ph"><div><a href="#asset-${slug(a.id)}" class="btn sm ghost" style="padding-left:0">${ic('back', 's')}Back to ${a.id}</a><h1>Lifecycle history</h1><p class="mono">${a.id} · ${esc(a.name)} · ${a.age} of 45 design years</p></div><div class="acts"><button class="btn" id="exp">${ic('dl', 's')}Export history</button></div></div>
    <section class="glass panel"><div class="ptitle"><div><h2>Stages</h2><p>Select a stage to see its activities and records</p></div></div>${lcStrip(a, sel)}</section>
    <div class="grid g12"><section class="c7 glass panel"><div class="ptitle"><div><h2>${sel + 1}. ${st.n}</h2><p>${lcDate(sel, a.focus)}</p></div><div class="r"><button class="btn sm" id="pv" ${sel === 0 ? 'disabled' : ''}>${ic('back', 's')}Previous</button><button class="btn sm" id="nx" ${sel === 9 ? 'disabled' : ''}>Next ${ic('chev', 's')}</button></div></div>
      <ul class="timeline">${[...extra, ...st.items].map(x => `<li class="${extra.includes(x) ? '' : 'ok'}">${esc(x)}</li>`).join('')}</ul></section>
    <section class="c5 glass panel"><div class="ptitle"><div><h2>Health over the asset's life</h2><p>Calculated HI, yearly</p></div></div><div class="fig" id="lh"></div>${legend([['Calculated HI', COL('brand'), 'm']])}
      <div class="kv mt" style="grid-template-columns:1fr 1fr"><div><span>Warranty</span><b>${esc(a.warranty || 'Expired')}</b></div><div><span>Ageing</span><b>${a.age} of 45 years</b></div></div></section></div>`,
    mount() {
      $$('[data-st]').forEach(b => b.onclick = () => { S.lcsel = +b.dataset.st; save(); render(); });
      $('#pv').onclick = () => { S.lcsel = Math.max(0, sel - 1); save(); render(); }; $('#nx').onclick = () => { S.lcsel = Math.min(9, sel + 1); save(); render(); };
      $('#exp').onclick = () => toast('History export prepared (sample)', 'ai');
      lineChart($('#lh'), { label: 'Lifetime HI', yMin: 0, yMax: 4, xMin: 1988, xMax: 2027, unit: 'HI', xLabels: [[1990, '1990'], [2000, '2000'], [2010, '2010'], [2020, '2020'], [2026, 'Now']], series: [{ name: 'HI', pts: [[1988, .1], [1995, .25], [2000, .4], [2005, .55], [2010, .7], [2014, .95], [2015, .7], [2018, .85], [2021, .8], [2024, .95], [2026, a.hi]], kind: 'm', color: COL('brand'), fill: true }] });
    }
  };
};
