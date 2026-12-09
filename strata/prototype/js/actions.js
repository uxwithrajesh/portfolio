/* Strata — role-aware "needs your action" queue. One source for the header inbox, overview panel and alarm tab. */
function myActions() {
  const I = S.inc, r = role(), out = [], sc = me().scope;
  const st = I.status, A = (id) => liveAlarm(D.ALARMS.find(x => x.id === id));
  const add = (sev, t, s, cta, href, due, ids = []) => out.push({ sev, t, s, cta, href, due, ids });
  const inR2 = inScope('S_R2_S1_RMON');
  if (r === 'operator') {
    activeAlarms(sc).filter(a => a.status === 'New' && !S.ack[a.id]).sort((a, b) => SR[b.sev] - SR[a.sev]).forEach(a => add(a.sev, `Acknowledge ${a.id}`, `${a.name} · ${a.asset}`, 'Review', 'alarm-' + a.id.toLowerCase(), a.sev === 'crit' ? 'Now' : 'This shift', [a.id]));
    if (inR2 && st === 'Acknowledged' && !I.esc) add('warn', 'Escalate A-1042 if it keeps rising', 'Top oil still above 70.0 °C', 'Open', 'alarm-a-1042', 'If needed', ['A-1042']);
    add('info', 'Shift handover at 22:00', `${activeAlarms(sc).length} open alarms will be pre-filled`, 'Prepare', '#handover', 'Tonight');
  }
  if (r === 'engineer' && inR2) {
    if (['New', 'Acknowledged'].includes(st)) add('crit', 'Start investigating A-1042', 'Top oil 71.8 °C · cooling fan bank 2', 'Investigate', 'alarm-a-1042', 'Now', ['A-1042']);
    if (st === 'Under investigation' && !I.wo) add('crit', 'Propose a work order for A-1042', 'Diagnosis ready: fan bank 2 stage-up fault', 'Propose', 'alarm-a-1042', 'Now', ['A-1042']);
    if (st === 'In progress' && I.submitted) add('warn', 'Verify WO-88421 outcome', 'Kiran Rao submitted findings and evidence', 'Verify', 'alarm-a-1042', 'Today', ['A-1042']);
    if (st === 'Resolved') add('warn', 'Close A-1042 with root cause', 'Verified: top oil back to 63.2 °C', 'Close', 'alarm-a-1042', 'Today', ['A-1042']);
    add('warn', 'Continue investigation A-1041', 'Health Index 2.8 on TX_R2_S2_004_RM · owned by you', 'Open', 'alarm-a-1041', 'This week', ['A-1041']);
    add('attn', 'Review predicted HI crossing A-1036', 'TX_R2_S2_001_RM may reach 2.08 in 30 days', 'Review', 'alarm-a-1036', 'This week', ['A-1036']);
  }
  if (r === 'manager') {
    if (inR2 && st === 'Under investigation' && I.wo) add('crit', 'Assign WO-88421 (from critical A-1042)', 'Fan bank 2 fault · due today 18:00 · 1 technician free', 'Assign', 'maintenance', 'Now', ['A-1042']);
    allWork().filter(w => ['Proposed', 'Approved'].includes(w.st) && !w.inc).forEach(w => add('warn', `${w.st === 'Proposed' ? 'Approve' : 'Assign'} ${w.id}`, `${w.t} · ${w.due}`, w.st === 'Proposed' ? 'Approve' : 'Assign', 'maintenance', w.due));
    allWork().filter(w => w.over).forEach(w => add('crit', `Chase overdue ${w.id}`, `${w.t} · ${person(w.who)}`, 'Open', 'maintenance', w.due));
    if (inR2 && st === 'Resolved') add('warn', 'Close A-1042 with root cause', 'Engineer verified the fix', 'Close', 'alarm-a-1042', 'Today', ['A-1042']);
  }
  if (r === 'technician') {
    allWork().filter(w => w.who === 'kiran' && w.st !== 'Done').forEach(w => { const started = w.inc ? st === 'In progress' : w.st === 'In progress'; if (w.inc && I.submitted) return; add(w.inc ? 'crit' : w.pri === 'Medium' ? 'warn' : 'attn', `${started ? 'Complete and submit' : 'Start'} ${w.id}`, `${w.t} · ${w.due}`, started ? 'Continue' : 'Start', 'tasks', w.due); });
    add('info', 'Monthly visual round INS-2207', 'Harbour Point · 16 checks', 'View', 'ins-ins-2207', '12 Dec');
  }
  if (r === 'regional') {
    activeAlarms(sc).filter(a => a.sev === 'crit').forEach(a => add('crit', `Critical unresolved: ${a.id}`, `${a.name} · ${site(asset(a.asset).site).name} · ${a.status}`, 'View', 'alarm-' + a.id.toLowerCase(), 'Watch', [a.id]));
    allWork().filter(w => w.over).forEach(w => add('warn', `Delayed maintenance ${w.id}`, `${w.t} · ${w.due}`, 'View', 'maintenance', w.due));
    add('info', 'Weekly regional health report ready', 'MTTR 6.4 h · 9 alarms closed', 'Open', 'reports', 'Monday');
  }
  if (r === 'admin') {
    if (!S.reqDone) add('warn', 'Access request: Leela Menon', 'Wants Digital inspector for Southern Corridor', 'Review', 'admin', 'Pending 1 day');
    add('attn', 'Confirm role permissions with the client', 'Matrix is a proposal (assumption A4)', 'Open', 'admin', 'Before build');
    add('info', 'Company-wide: 3 critical alarms open', 'Western, Central and Southern regions', 'View', 'alarms', 'Watch');
  }
  return out;
}
const ACTICON = { crit: 'oct', warn: 'tri', attn: 'dotc', info: 'clock', ok: 'checkc' };
const actRow = (x, compact) => compact === 'tight' ? `<a class="act tight" href="${x.href.startsWith('#') ? '#' : '#' + x.href}" ${x.href === '#handover' ? 'data-handover' : ''}><span class="aico ${x.sev}">${ic(ACTICON[x.sev], 's')}</span><div style="min-width:0;flex:1"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.s.split(' · ')[0])} · <b>${esc(x.due)}</b></div></div>${ic('chev', 's')}</a>` : `<a class="act" href=""${x.href.startsWith('#') ? '#' : '#' + x.href}" ${x.href === '#handover' ? 'data-handover' : ''}><span class="aico ${x.sev}">${ic(ACTICON[x.sev], 's')}</span><div style="min-width:0;flex:1"><div class="t">${esc(x.t)}</div>${compact ? '' : `<div class="s">${esc(x.s)}</div>`}</div><div class="r"><span class="btn sm ${x.sev === 'crit' ? 'pri' : ''}">${x.cta}</span>${compact ? '' : `<time>${esc(x.due)}</time>`}</div></a>`;
function inboxDrawer() {
  const xs = myActions();
  openDrawer(dh('Needs your action', `${me().name} · ${me().title} · ${esc(scopeName(me().scope))}`) + (xs.length ? `<div class="list">${xs.map(x => actRow(x)).join('')}</div>` : `<div class="empty">${ic('checkc', 'l')}<p>You're all caught up.</p></div>`) + `<hr class="sep"><a class="btn" href="#alarms" data-close>All alarms in scope</a>`, w => { $$('a', w).forEach(a => a.addEventListener('click', () => setTimeout(closeOverlay, 10))); $$('[data-handover]', w).forEach(a => a.onclick = e => { e.preventDefault(); handover(); }); });
}
function bindActs(root = document) { $$('[data-handover]', root).forEach(a => a.onclick = e => { e.preventDefault(); handover(); }); }
