// Dashboard logic for EMG Clinical Monitoring Platform
// Data below is simulated for academic demonstration.

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let currentRole = 'Doctor';
let isOffline = false;
let queueCount = 0;
let contracted = false;
let phase = 0;

// ---------------- simulated patient data ----------------
const patients = [
  { id: 'P-101', name: 'Ramesh Kumar', age: 58, gender: 'M', problem: 'Post-stroke rehabilitation', ward: 'Neuro Rehab, Bed 4',
    hr: 82, spo2: 97, bp: '128/84', temp: 36.8, rr: 16, status: 'monitor',
    emg: { rms: 64, peak: 210, freq: 78, act: 46 },
    note: 'EMG activation improved from 38% to 46% in the last 3 sessions.' },
  { id: 'P-102', name: 'Anita Sharma', age: 34, gender: 'F', problem: 'ACL injury recovery (sports)', ward: 'Physiotherapy, Bed 2',
    hr: 71, spo2: 99, bp: '118/76', temp: 36.6, rr: 14, status: 'stable',
    emg: { rms: 112, peak: 340, freq: 92, act: 78 },
    note: 'EMG activation is near the healthy range and consistent across sessions.' },
  { id: 'P-103', name: 'Mohd. Faizan', age: 67, gender: 'M', problem: 'Parkinson disease - motor monitoring', ward: 'Neuro Ward, Bed 7',
    hr: 88, spo2: 95, bp: '142/90', temp: 37.1, rr: 19, status: 'review',
    emg: { rms: 41, peak: 150, freq: 64, act: 29 },
    note: 'Resting tremor bursts are visible in the EMG trace. Activation is lower than the previous session.' },
  { id: 'P-104', name: 'Kavya Nair', age: 26, gender: 'F', problem: 'Repetitive strain injury (wrist)', ward: 'Outpatient Physio',
    hr: 68, spo2: 98, bp: '112/72', temp: 36.5, rr: 13, status: 'stable',
    emg: { rms: 88, peak: 265, freq: 85, act: 63 },
    note: 'Forearm EMG fatigue pattern has reduced compared to the first recording.' }
];
let current = patients[0];

// ---------------- login check ----------------
async function init() {
  const { data } = await sb.auth.getSession();
  if (data.session) {
    currentUser = data.session.user;
    currentRole = (currentUser.user_metadata && currentUser.user_metadata.role) || 'Doctor';
    const name = (currentUser.user_metadata && currentUser.user_metadata.full_name) || currentUser.email;
    document.getElementById('userInfo').textContent = name + ' (' + currentRole + ')';
  } else if (localStorage.getItem('demo_mode') === '1') {
    currentRole = localStorage.getItem('demo_role') || 'Doctor';
    document.getElementById('userInfo').textContent = 'Demo User (' + currentRole + ')';
  } else {
    window.location.href = 'login.html';
    return;
  }
  document.getElementById('roleNote').textContent = currentRole === 'Researcher'
    ? 'Researcher view: patient names are hidden for privacy. Only IDs are shown.'
    : 'Click on a patient to see details.';
  showPatients();
  selectPatient(0);
  drawEMG();
}

async function logout() {
  await sb.auth.signOut();
  localStorage.removeItem('demo_mode');
  window.location.href = 'login.html';
}

// ---------------- patient list ----------------
function patientName(p) {
  return currentRole === 'Researcher' ? 'Patient ' + p.id : p.name;
}
function statusTag(s) {
  if (s === 'stable') return '<span class="status status-stable">Stable</span>';
  if (s === 'monitor') return '<span class="status status-monitor">Monitor</span>';
  return '<span class="status status-review">Needs Review</span>';
}
function showPatients() {
  let html = '';
  patients.forEach((p, i) => {
    html += '<div class="patient-card' + (p === current ? ' selected' : '') + '" onclick="selectPatient(' + i + ')">'
      + '<div class="pname">' + patientName(p) + '</div>'
      + '<div class="pmeta">' + p.age + ' yrs, ' + p.gender + '<br>' + p.problem + '<br>' + p.ward + '</div>'
      + statusTag(p.status) + '</div>';
  });
  document.getElementById('patientList').innerHTML = html;
}

// ---------------- vitals ----------------
function color(kind, v) {
  if (kind === 'hr') return (v >= 60 && v <= 100) ? 'ok' : 'warn';
  if (kind === 'spo2') return v >= 95 ? 'ok' : (v >= 92 ? 'warn' : 'bad');
  if (kind === 'temp') return (v >= 36.1 && v <= 37.2) ? 'ok' : 'warn';
  if (kind === 'rr') return (v >= 12 && v <= 20) ? 'ok' : 'warn';
  return 'ok';
}
function selectPatient(i) {
  current = patients[i];
  contracted = false;
  showPatients();
  const p = current;
  document.getElementById('patientTitle').textContent = 'Patient Details - ' + patientName(p) + ' (' + p.id + ')';
  document.getElementById('vitalsRow').innerHTML =
    '<div class="vital-box"><div class="vnum ' + color('hr', p.hr) + '">' + p.hr + '</div><div class="vlabel">Heart Rate (bpm)</div></div>'
    + '<div class="vital-box"><div class="vnum ' + color('spo2', p.spo2) + '">' + p.spo2 + '%</div><div class="vlabel">SpO2</div></div>'
    + '<div class="vital-box"><div class="vnum ok">' + p.bp + '</div><div class="vlabel">BP (mmHg)</div></div>'
    + '<div class="vital-box"><div class="vnum ' + color('temp', p.temp) + '">' + p.temp + '</div><div class="vlabel">Temp (deg C)</div></div>'
    + '<div class="vital-box"><div class="vnum ' + color('rr', p.rr) + '">' + p.rr + '</div><div class="vlabel">Resp. Rate (/min)</div></div>';
  updateEMGValues();
  makeSummary();
}

// ---------------- EMG graph ----------------
function updateEMGValues() {
  const e = current.emg;
  const m = contracted ? 2.2 : 1;
  document.getElementById('rmsVal').textContent = Math.round(e.rms * m);
  document.getElementById('peakVal').textContent = Math.round(e.peak * m);
  document.getElementById('freqVal').textContent = Math.round(e.freq * (contracted ? 1.08 : 1));
  document.getElementById('actVal').textContent = Math.min(99, Math.round(e.act * (contracted ? 1.7 : 1)));
}
function doContract() { contracted = true; updateEMGValues(); makeSummary(); }
function doRest() { contracted = false; updateEMGValues(); makeSummary(); }

function drawEMG() {
  const c = document.getElementById('emgCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);
  // light grid
  ctx.strokeStyle = '#e3e8ee'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 43) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // signal
  ctx.strokeStyle = '#1565c0'; ctx.lineWidth = 1.6; ctx.beginPath();
  const base = current.emg.rms / 3;
  const amp = contracted ? 2.4 : 0.7;
  for (let x = 0; x < W; x++) {
    const burst = Math.sin((x + phase) / 55) > 0.55 ? 2.0 : 1.0;
    const y = H / 2 + (Math.random() - 0.5) * base * amp * burst + Math.sin((x + phase) / 9) * 3;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  phase += 6;
  requestAnimationFrame(() => setTimeout(drawEMG, 60));
}

// ---------------- AI summary (rule based) ----------------
function makeSummary() {
  const p = current;
  const e = p.emg;
  const m = contracted ? 2.2 : 1;
  let lines = [];
  lines.push('Heart rate is ' + p.hr + ' bpm and SpO2 is ' + p.spo2 + '%. Both are '
    + (color('hr', p.hr) === 'ok' && color('spo2', p.spo2) === 'ok' ? 'in the normal range.' : 'slightly outside the normal range, so monitoring is advised.'));
  lines.push('EMG activation is ' + Math.min(99, Math.round(e.act * (contracted ? 1.7 : 1))) + '% with RMS amplitude of '
    + Math.round(e.rms * m) + ' uV' + (contracted ? ' during contraction.' : ' at rest.'));
  lines.push(p.note);
  if (p.status === 'review') lines.push('This patient is marked as Needs Review. The doctor may check the EMG trace and vitals together.');
  if (p.status === 'monitor') lines.push('This patient is under regular monitoring. No urgent pattern is seen in the data.');
  if (p.status === 'stable') lines.push('Readings are stable.');
  let html = '<p><b>' + patientName(p) + '</b> - ' + p.problem + '</p><ul>';
  lines.forEach(l => { html += '<li>' + l + '</li>'; });
  html += '</ul>';
  document.getElementById('aiText').innerHTML = html;
}

// ---------------- offline mode ----------------
function toggleOffline() {
  isOffline = !isOffline;
  const badge = document.getElementById('connBadge');
  const bar = document.getElementById('offlineBar');
  if (isOffline) {
    badge.textContent = 'Offline'; badge.className = 'badge-offline';
    bar.style.display = 'block';
    queueCount += 2;
    document.getElementById('queueInfo').textContent = queueCount + ' entries are waiting to sync.';
  } else {
    badge.textContent = 'Online'; badge.className = 'badge-online';
    bar.style.display = 'none';
    if (queueCount > 0) alert(queueCount + ' entries synced successfully.');
    queueCount = 0;
  }
}

init();
