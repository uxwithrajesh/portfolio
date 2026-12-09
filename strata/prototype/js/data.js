/* Strata prototype — sample data (all values are illustrative, see assumptions A1–A12) */
window.D = (() => {
const ORG = { id: 'ORG', name: 'Northgrid Power' };
const REGIONS = [
  { id: 'R1', name: 'Western Hub', code: 'R_R1_RMON' },
  { id: 'R2', name: 'Southern Corridor', code: 'R_R2_RMON' },
  { id: 'R3', name: 'Central Intertie', code: 'CP_R3_RMON' }
];
const SUBS = [
  { id: 'SR1A', region: 'R1', name: 'Western Plains' },
  { id: 'SR2A', region: 'R2', name: 'Coastal Belt' },
  { id: 'SR2B', region: 'R2', name: 'Delta' },
  { id: 'SR3A', region: 'R3', name: 'Interconnect' }
];
const SITES = [
  { id: 'S_R1_S1_RMON', sub: 'SR1A', region: 'R1', name: 'Westfield', kv: '400/220 kV', x: 120, y: 120 },
  { id: 'S_R1_S2_RMON', sub: 'SR1A', region: 'R1', name: 'Ridgeway', kv: '220/33 kV', x: 190, y: 215 },
  { id: 'S_R2_S1_RMON', sub: 'SR2A', region: 'R2', name: 'Harbour Point', kv: '400/220/33 kV', x: 440, y: 300 },
  { id: 'S_R2_S2_RMON', sub: 'SR2A', region: 'R2', name: 'Saltmarsh', kv: '220/33 kV', x: 520, y: 235 },
  { id: 'S_R2_S3_RMON', sub: 'SR2B', region: 'R2', name: 'Delta Junction', kv: '132/33 kV', x: 345, y: 335 },
  { id: 'CP_R3_S1_RMON', sub: 'SR3A', region: 'R3', name: 'Central Intertie', kv: '400 kV', x: 340, y: 150 }
];
const TYPES = { TX: 'Transformer', CBL: 'Power cable', SWG: 'Switchgear', CB: 'Circuit breaker', BAT: 'Battery bank', UPS: 'UPS system' };
// hi: calculated Health Index 0–4, lower is better. pred: predicted HI in 30 days. data: freshness of the asset's feed
const A = (id, site, hi, pred, o = {}) => ({ id, site, type: id.split('_')[0], hi, pred, data: 'online', sensors: [12, 12], age: 12, loc: 'Yard', ...o });
const ASSETS = [
  A('TX_R2_S1_004_RM', 'S_R2_S1_RMON', 1.42, 1.86, { name: '315 MVA step-down transformer', age: 38.4, sensors: [48, 55], rul: 11.2, loc: 'Bay 4, yard', rating: '315 MVA, 400/220/33 kV', cooling: 'ONAN / ONAF1 / ONAF2', oem: 'OEM-A', serial: 'TR-400-98842-X', commissioned: 'Jul 1988', oil: '68,500 L', warranty: 'Expired 2003; service contract to Mar 2028', focus: true }),
  A('CBL_R2_S1_002_RM', 'S_R2_S1_RMON', 1.10, 1.15, { name: '220 kV XLPE cable circuit 2', age: 14, sensors: [6, 8], loc: 'Cable trench C' }),
  A('UPS_R2_S1_001_RM', 'S_R2_S1_RMON', 0.62, null, { name: 'Control building UPS, 120 kVA', age: 6, data: 'stale', sensors: [0, 4], loc: 'Control building, room 2', last: '13:56' }),
  A('CB_R2_S1_007_RM', 'S_R2_S1_RMON', 0.48, 0.5, { name: '400 kV SF6 breaker, bay 7', age: 9 }),
  A('TX_R2_S2_004_RM', 'S_R2_S2_RMON', 2.80, 2.95, { name: '160 MVA transformer', age: 31, sensors: [40, 42], rul: 6.5 }),
  A('SWG_R2_S2_003_RM', 'S_R2_S2_RMON', 0.55, 0.57, { name: '33 kV GIS switchboard', age: 11 }),
  A('TX_R2_S2_001_RM', 'S_R2_S2_RMON', 1.86, 2.08, { name: '100 MVA transformer', age: 27, sensors: [38, 40], rul: 9.1 }),
  A('BAT_R2_S2_001_RM', 'S_R2_S2_RMON', 0.40, 0.42, { name: '110 V station battery', age: 4, loc: 'Battery room A' }),
  A('BAT_R2_S3_001_RM', 'S_R2_S3_RMON', 1.60, 1.78, { name: '220 V station battery, 104 cells', age: 7, loc: 'Battery building B' }),
  A('TX_R2_S3_002_RM', 'S_R2_S3_RMON', 0.70, 0.72, { name: '63 MVA transformer', age: 18 }),
  A('CB_R2_S3_004_RM', 'S_R2_S3_RMON', 0.52, 0.53, { name: '132 kV breaker, bay 4', age: 15 }),
  A('CBL_R2_S3_001_RM', 'S_R2_S3_RMON', 0.66, 0.68, { name: '33 kV feeder cable', age: 20 }),
  A('TX_R1_S1_001_RM', 'S_R1_S1_RMON', 0.82, 0.84, { name: '315 MVA autotransformer', age: 38.4, rul: 11.2 }),
  A('TX_R1_S1_002_RM', 'S_R1_S1_RMON', 3.20, 3.35, { name: '240 MVA transformer', age: 41, rul: 2.4 }),
  A('TX_R1_S1_003_RM', 'S_R1_S1_RMON', 2.20, 2.31, { name: '240 MVA transformer', age: 36, rul: 5.2 }),
  A('SWG_R1_S1_001_RM', 'S_R1_S1_RMON', 0.61, 0.62, { name: '33 kV switchboard', age: 13 }),
  A('SWG_R1_S2_001_RM', 'S_R1_S2_RMON', 1.30, 1.42, { name: '33 kV switchboard A', age: 22 }),
  A('TX_R1_S2_001_RM', 'S_R1_S2_RMON', 0.90, 0.91, { name: '90 MVA transformer', age: 19 }),
  A('CB_R1_S2_002_RM', 'S_R1_S2_RMON', 0.45, 0.46, { name: '220 kV breaker, bay 2', age: 8 }),
  A('UPS_R1_S2_001_RM', 'S_R1_S2_RMON', 0.38, 0.4, { name: 'Control UPS, 80 kVA', age: 3, loc: 'Control room' }),
  A('TX_CP_R3_001_RM', 'CP_R3_S1_RMON', 0.50, 0.52, { name: '500 MVA interbus transformer', age: 12 }),
  A('TX_CP_R3_002_RM', 'CP_R3_S1_RMON', 3.40, 3.52, { name: '500 MVA interbus transformer', age: 33, rul: 1.8 }),
  A('CBL_CP_R3_001_RM', 'CP_R3_S1_RMON', 0.58, 0.6, { name: '400 kV cable link', age: 10 }),
  A('CB_CP_R3_002_RM', 'CP_R3_S1_RMON', 0.44, 0.45, { name: '400 kV breaker, bay 2', age: 7 })
];
// Components of the focus transformer (Level 2) with weights and parameters (Level 3)
const COMPONENTS = {
  TX_R2_S1_004_RM: [
    { id: 'active', name: 'Active part', hi: 1.48, w: .35, note: 'Core, windings, insulation, oil', params: [
      { n: 'Top oil temperature', v: '71.8', u: '°C', th: '70.0', st: 'crit', p: 'm', f: 'online', age: '12 s', src: 'PT100 TO-1' },
      { n: 'HV winding hot-spot', v: '78.4', u: '°C', th: '98.0', st: 'ok', p: 'c', f: 'online', age: '12 s', src: 'Thermal model (method to confirm)' },
      { n: 'Hydrogen (H₂)', v: '42', u: 'ppm', th: '100', st: 'ok', p: 'm', f: 'online', age: '18 min', src: 'Online DGA monitor' },
      { n: 'Acetylene (C₂H₂)', v: '1.2', u: 'ppm', th: '2', st: 'attn', p: 'm', f: 'online', age: '18 min', src: 'Online DGA monitor' },
      { n: 'Moisture in oil', v: '12', u: 'ppm', th: '20', st: 'ok', p: 'm', f: 'online', age: '18 min', src: 'Online DGA monitor' },
      { n: 'Paper degree of polymerisation', v: '612', u: 'DP', th: '> 200', st: 'attn', p: 'm', f: 'lab', age: '86 days', src: 'Lab test, 14 Sep 2026' }
    ] },
    { id: 'cooling', name: 'Cooling system', hi: 2.90, w: .20, note: 'Fan banks, pumps, radiators', params: [
      { n: 'Fan bank 1', v: 'Running', u: '', th: '', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Cooling controller' },
      { n: 'Fan bank 2 stage-up delay', v: '184', u: 's', th: '30', st: 'crit', p: 'm', f: 'online', age: '5 s', src: 'Cooling controller' },
      { n: 'Fan bank 3 (auxiliary)', v: 'Armed', u: '', th: '', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Cooling controller' },
      { n: 'Oil pump 1 flow', v: '2.1', u: 'L/s', th: '1.8', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Flow meter FM-1' },
      { n: 'Cooling efficiency', v: '86', u: '%', th: '90', st: 'warn', p: 'c', f: 'online', age: '1 min', src: 'Calculated from ΔT and load' }
    ] },
    { id: 'oltc', name: 'OLTC', hi: 0.83, w: .15, note: 'On-load tap changer', params: [
      { n: 'Tap position', v: '7', u: '', th: '1–17', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Tap position transducer' },
      { n: 'Operations since service', v: '14,825', u: 'ops', th: '50,000', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Operation counter' },
      { n: 'Drive motor current', v: '2.4', u: 'A', th: '3.5', st: 'ok', p: 'm', f: 'delayed', age: '6 min', src: 'Motor drive unit' }
    ] },
    { id: 'bushings', name: 'Bushings', hi: 0.71, w: .15, note: 'HV and LV bushings', params: [
      { n: 'HV-R tan δ', v: '0.31', u: '%', th: '0.5', st: 'ok', p: 'm', f: 'online', age: '2 min', src: 'Bushing monitor' },
      { n: 'HV-Y tan δ', v: '0.29', u: '%', th: '0.5', st: 'ok', p: 'm', f: 'online', age: '2 min', src: 'Bushing monitor' },
      { n: 'HV-B tan δ', v: '0.30', u: '%', th: '0.5', st: 'ok', p: 'm', f: 'online', age: '2 min', src: 'Bushing monitor' },
      { n: 'Capacitance change (max)', v: '+0.42', u: '%', th: '5', st: 'ok', p: 'c', f: 'online', age: '2 min', src: 'vs commissioning reference' }
    ] },
    { id: 'protection', name: 'Protection', hi: 0.42, w: .10, note: 'Relays and supervision', params: [
      { n: 'Buchholz relay', v: 'Healthy', u: '', th: '', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Protection IED' },
      { n: 'Pressure relief valve', v: 'Not operated', u: '', th: '', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Protection IED' },
      { n: 'Trip circuit supervision', v: 'OK', u: '', th: '', st: 'ok', p: 'm', f: 'online', age: '5 s', src: 'Protection IED' }
    ] },
    { id: 'acc', name: 'Accessories', hi: 0.90, w: .05, note: 'Conservator, breather, sensors', params: [
      { n: 'Conservator bladder', v: 'Intact', u: '', th: '', st: 'ok', p: 'm', f: 'lab', age: '86 days', src: 'Inspection INS-2131' },
      { n: 'Breather silica gel', v: '60', u: '% spent', th: '75', st: 'attn', p: 'm', f: 'lab', age: '9 days', src: 'Inspection INS-2201' },
      { n: 'Partial discharge UHF-01', v: '12', u: 'pC', th: '100', st: 'ok', p: 'm', f: 'online', age: '30 s', src: 'UHF PD sensor' },
      { n: 'Partial discharge UHF-02', v: '—', u: 'pC', th: '100', st: 'off', p: 'm', f: 'offline', age: '6 h', src: 'UHF PD sensor, last 08:41' }
    ] }
  ]
};
// Alarms. family: health | condition | monitoring.  sev: crit | warn | attn
const ALARMS = [
  { id: 'A-1042', fam: 'condition', sev: 'crit', asset: 'TX_R2_S1_004_RM', comp: 'cooling', name: 'Top oil temperature high', tag: 'Top_Oil_Temp', th: '70.0 °C', val: '71.8 °C', trig: '14:32:08', upd: '14:46:20', status: 'New', owner: null, live: true },
  { id: 'A-1041', fam: 'health', sev: 'warn', asset: 'TX_R2_S2_004_RM', comp: null, name: 'Health Index alarm', tag: 'Health_Index', th: '2.0', val: '2.8', trig: '09:12:40', upd: '14:00:00', status: 'Under investigation', owner: 'meera' },
  { id: 'A-1036', fam: 'health', sev: 'attn', asset: 'TX_R2_S2_001_RM', comp: 'active', name: 'Predicted HI crossing', tag: 'Health_Index_Pred', th: '2.0', val: '2.08 in 30 d', trig: 'Yesterday 22:10', upd: '06:00:00', status: 'New', owner: null, predicted: true },
  { id: 'A-1043', fam: 'condition', sev: 'warn', asset: 'BAT_R2_S3_001_RM', comp: null, name: 'Cell float voltage low (cell 14)', tag: 'Cell_V_14', th: '2.18 V min', val: '2.12 V', trig: '11:05:12', upd: '14:45:02', status: 'Acknowledged', owner: 'ravi' },
  { id: 'A-1044', fam: 'monitoring', sev: 'warn', asset: 'CBL_R2_S1_002_RM', comp: null, name: 'PD sensor UHF-03 offline', tag: 'Comms_Status', th: 'Report every 60 s', val: 'No data for 6 h 05 min', trig: '08:41:00', upd: '14:46:00', status: 'Assigned', owner: 'dave' },
  { id: 'A-1045', fam: 'monitoring', sev: 'attn', asset: 'UPS_R2_S1_001_RM', comp: null, name: 'UPS data stale', tag: 'Data_Age', th: '5 min', val: '50 min since last reading', trig: '14:01:00', upd: '14:46:00', status: 'New', owner: null },
  { id: 'A-1039', fam: 'health', sev: 'crit', asset: 'TX_R1_S1_002_RM', comp: 'active', name: 'Health Index alarm', tag: 'Health_Index', th: '3.0', val: '3.2', trig: '2 Dec 10:20', upd: '14:00:00', status: 'Assigned', owner: 'oem' },
  { id: 'A-1037', fam: 'condition', sev: 'warn', asset: 'TX_R1_S1_003_RM', comp: 'active', name: 'Moisture in oil high', tag: 'H2O_ppm', th: '20 ppm', val: '24 ppm', trig: '7 Dec 16:42', upd: '14:30:00', status: 'Assigned', owner: 'leela' },
  { id: 'A-1038', fam: 'condition', sev: 'attn', asset: 'SWG_R1_S2_001_RM', comp: null, name: 'IR hotspot, panel 4 busbar joint', tag: 'IR_dT', th: 'ΔT 15 K', val: 'ΔT 18.4 K', trig: '6 Dec 09:15', upd: '6 Dec 09:15', status: 'In progress', owner: 'dave' },
  { id: 'A-1040', fam: 'health', sev: 'crit', asset: 'TX_CP_R3_002_RM', comp: 'bushings', name: 'Health Index alarm', tag: 'Health_Index', th: '3.0', val: '3.4', trig: '8 Dec 03:55', upd: '14:00:00', status: 'Acknowledged', owner: 'ravi3' }
];
const PEOPLE = {
  ravi: { name: 'Ravi Shankar', role: 'operator', title: 'Shift Operator', scope: { lvl: 'region', id: 'R2' }, col: '#2346c8', ini: 'RS', land: 'overview' },
  meera: { name: 'Meera Patel', role: 'engineer', title: 'Maintenance Engineer', scope: { lvl: 'region', id: 'R2' }, col: '#0f9b6e', ini: 'MP', land: 'alarms' },
  arjun: { name: 'Arjun Mehta', role: 'manager', title: 'Maintenance Manager', scope: { lvl: 'region', id: 'R2' }, col: '#ea6c0c', ini: 'AM', land: 'maintenance' },
  kiran: { name: 'Kiran Rao', role: 'technician', title: 'Field Technician', scope: { lvl: 'site', id: 'S_R2_S1_RMON' }, col: '#7c3aed', ini: 'KR', land: 'tasks' },
  anita: { name: 'Anita Desai', role: 'regional', title: 'Regional Manager', scope: { lvl: 'region', id: 'R2' }, col: '#d9264a', ini: 'AD', land: 'overview' },
  sam: { name: 'Sam Fernandes', role: 'admin', title: 'System Administrator', scope: { lvl: 'company', id: 'ORG' }, col: '#13203d', ini: 'SF', land: 'overview' }
};
const OTHERS = { dave: 'Dave Kumar (Technician)', leela: 'Leela Menon (Technician)', oem: 'OEM service team', ravi3: 'Priya Nair (Shift Operator, Central)' };
const TECHS = [
  { id: 'kiran', name: 'Kiran Rao', skills: 'HV transformers, cooling', where: 'Harbour Point (on site)', load: 1, avail: 'Available now', ok: true },
  { id: 'dave', name: 'Dave Kumar', skills: 'Protection, cables', where: 'Delta Junction', load: 3, avail: 'Busy until 17:30', ok: false },
  { id: 'leela', name: 'Leela Menon', skills: 'Batteries, oil sampling', where: 'Off shift', load: 1, avail: 'Tomorrow 07:00', ok: false }
];
const WORK = [
  { id: 'WO-88390', t: 'DGA 6-month oil sample and lab assay', asset: 'TX_R2_S2_004_RM', st: 'Approved', pri: 'High', due: 'Due in 2 days', who: null, from: 'A-1041' },
  { id: 'WO-88410', t: 'Replace battery cell 14 and retest string', asset: 'BAT_R2_S3_001_RM', st: 'Proposed', pri: 'Medium', due: 'Due in 5 days', who: null, from: 'A-1043' },
  { id: 'WO-88405', t: 'Replace PD sensor UHF-03 power supply', asset: 'CBL_R2_S1_002_RM', st: 'Assigned', pri: 'High', due: 'Overdue by 1 day', who: 'dave', over: true, from: 'A-1044' },
  { id: 'WO-88388', t: 'Breather silica gel replacement', asset: 'TX_R2_S1_004_RM', st: 'Assigned', pri: 'Low', due: 'Due in 9 days', who: 'kiran' },
  { id: 'WO-88372', t: 'UPS battery autonomy test', asset: 'UPS_R2_S1_001_RM', st: 'In progress', pri: 'Medium', due: 'Due today', who: 'kiran' },
  { id: 'WO-88301', t: 'Breaker timing and contact resistance test', asset: 'CB_R2_S3_004_RM', st: 'Done', pri: 'Medium', due: 'Closed 4 Dec', who: 'dave' },
  { id: 'WO-88290', t: 'Main tank flange gasket replacement', asset: 'TX_R2_S2_001_RM', st: 'Done', pri: 'High', due: 'Closed 28 Nov', who: 'leela' },
  { id: 'WO-88350', t: 'Switchgear thermal re-scan after retorque', asset: 'SWG_R1_S2_001_RM', st: 'In progress', pri: 'Medium', due: 'Due tomorrow', who: 'dave', from: 'A-1038' },
  { id: 'WO-88102', t: 'OLTC 15,000-operation inspection', asset: 'TX_R1_S1_001_RM', st: 'Assigned', pri: 'Medium', due: 'At 15,000 ops', who: 'oem' }
];
const INSPECTIONS = [
  { id: 'INS-2199', t: 'Battery room inspection', site: 'S_R2_S3_RMON', asset: 'BAT_R2_S3_001_RM', st: 'attention', when: 'Completed 8 Dec', who: 'Leela Menon', done: 12, of: 12, defects: 2 },
  { id: 'INS-2204', t: 'Quarterly transformer inspection', site: 'S_R2_S2_RMON', asset: 'TX_R2_S2_004_RM', st: 'ongoing', when: 'Started 09:40 today', who: 'Kiran Rao', done: 9, of: 14, defects: 1 },
  { id: 'INS-2207', t: 'Monthly visual round', site: 'S_R2_S1_RMON', asset: 'TX_R2_S1_004_RM', st: 'scheduled', when: 'Scheduled 12 Dec, 08:00', who: 'Kiran Rao', done: 0, of: 16, defects: 0 },
  { id: 'INS-2210', t: 'Cable termination check', site: 'S_R2_S1_RMON', asset: 'CBL_R2_S1_002_RM', st: 'scheduled', when: 'Scheduled 15 Dec, 10:00', who: 'Dave Kumar', done: 0, of: 8, defects: 0 },
  { id: 'INS-2190', t: 'Switchgear IR survey', site: 'S_R1_S2_RMON', asset: 'SWG_R1_S2_001_RM', st: 'completed', when: 'Completed 6 Dec', who: 'Dave Kumar', done: 10, of: 10, defects: 1 },
  { id: 'INS-2185', t: 'Monthly visual round', site: 'S_R2_S2_RMON', asset: 'TX_R2_S2_001_RM', st: 'completed', when: 'Completed 2 Dec', who: 'Kiran Rao', done: 16, of: 16, defects: 0 }
];
const INS_CHECKS = [
  { c: 'Active part', items: [['Oil level in conservator gauge', 'pass'], ['Oil leaks at main tank flanges', 'pass'], ['Unusual noise or vibration', 'pass']] },
  { c: 'Cooling system', items: [['Fan bank 1 to 3 rotate freely', 'defect', 'Fan 2-3 bearing noise at start-up; recorded video'], ['Radiator fins clean', 'pass'], ['Pump flow indicators', 'pass']] },
  { c: 'OLTC', items: [['Drive cabinet heater on', 'pass'], ['Operation counter reading', 'pass', '14,780 ops recorded']] },
  { c: 'Bushings', items: [['Porcelain clean, no cracks', 'pass'], ['Oil level sight glass', 'pass']] },
  { c: 'Accessories', items: [['Breather silica gel colour', 'open'], ['Earthing connections tight', 'open'], ['Marshalling box sealed', 'open']] }
];
const LIFECYCLE = [
  { n: 'Asset registration', d: 'Mar 1988', items: ['Asset record TX_R2_S1_004_RM created', 'Nameplate data and drawings filed', 'Design life set to 45 years'] },
  { n: 'Installation', d: 'May 1988', items: ['Placed on plinth, bay 4', 'Oil filling under vacuum, 68,500 L', 'Installation sign-off by site engineer'] },
  { n: 'Commissioning', d: 'Jul 1988', items: ['Factory acceptance test results attached', 'Site acceptance test: no-load losses 142 kW', 'Energised 18 Jul 1988'] },
  { n: 'Continuous monitoring', d: '2017 – now', items: ['Online DGA monitor retrofitted, 2017', 'Bushing monitor added, 2019', '55 data points configured; 48 online now'] },
  { n: 'Health assessment', d: 'Ongoing', items: ['HI recalculated every hour', 'Last lab DGA and furan, 14 Sep 2026', 'Calculated HI trend: 0.91 → 1.42 in 12 months'] },
  { n: 'Issue identification', d: '9 Dec 2026', items: ['A-1042 top oil 71.8 °C over 70.0 °C threshold', 'Cooling fan bank 2 stage-up delay 184 s', 'Earlier: A-0988 moisture rise, closed Mar 2025'] },
  { n: 'Maintenance planning', d: 'Pending', items: ['Work order for fan bank 2 to be proposed', 'WO-88388 breather silica gel, assigned'] },
  { n: 'Maintenance execution', d: 'Pending', items: ['Past: WO-88421 bushing refurbishment, 2021', 'Past: WO-87210 oil degassing and drying, 2018', 'Past: WO-81044 OLTC vacuum retrofit, 2014'] },
  { n: 'Performance verification', d: 'Pending', items: ['Compare top-oil and HI before and after work'] },
  { n: 'End-of-life assessment', d: 'Planned 2036', items: ['Remaining useful life 11.2 years (calculated, method to confirm)', 'Replacement study to start 2033'] }
];
return { ORG, REGIONS, SUBS, SITES, TYPES, ASSETS, COMPONENTS, ALARMS, PEOPLE, OTHERS, TECHS, WORK, INSPECTIONS, INS_CHECKS, LIFECYCLE };
})();
