/* Coffer: the settings and status window of a desktop backup utility. Mock data only; settings are kept in localStorage.
   One list of commands (S4.commands) feeds the menu bar, the palette, the shortcuts and the buttons with data-cmd. */
(function () {
'use strict';

/* mono accent (the owner's default), firm corners and calm motion are on <html>; only light or dark is kept */
S4.theme.restore('coffer-theme', { mode: 'system', seed: 'mono' }, { only: ['mode'] });

var $ = function (id) { return document.getElementById(id); };
var app = document.querySelector('.s4-app');
var STORE = 'coffer-settings';

/* ---------------------------------------------------------------- settings: defaults, saved values, binding */
var DEFAULTS = {
  exclusions: ['*.tmp', '~$*', 'node_modules/', '.DS_Store', 'Thumbs.db'], skipHidden: false, skipSystem: true, maxSize: 4,
  dest: 'local', drive: 'e', driveFolder: 'Coffer\\SAM-DESKTOP', provider: 'b2', bucket: 'sam-desktop-backups', keyId: '0051a2f7c9e4', keySecret: 'K005-short',
  frequency: 'daily', day: '1', time: '22:00', onBattery: false, catchUp: true, keep: '30',
  nFail: true, nDone: false, nFull: true, nStale: true, mailOn: false, mail: 'sam@example.com', quietFrom: '22:00', quietUntil: '07:00',
  bwOn: true, bw: 20
};
var DEFAULT_FOLDERS = [
  { path: 'C:\\Users\\sam\\Documents', files: 12410, gb: 18.2 },
  { path: 'C:\\Users\\sam\\Pictures', files: 8920, gb: 29.6 },
  { path: 'C:\\Users\\sam\\Desktop', files: 574, gb: 0.8 }];

var saved = {};
try { saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { saved = {}; }
var folders = saved.folders || DEFAULT_FOLDERS.map(function (f) { return Object.assign({}, f); });
var encrypted = !!saved.encrypted;
function persist() {
  var out = { folders: folders, encrypted: encrypted };
  keyed().forEach(function (el) { out[el.dataset.key] = read(el); });
  try { localStorage.setItem(STORE, JSON.stringify(out)); } catch (e) {}
}

function keyed() { return Array.prototype.slice.call(document.querySelectorAll('[data-key]')); }
function hm(min) { if (min == null) return ''; var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
function read(el) {
  if (el.classList.contains('s4-tag-input')) return S4.tagInput.values(el);
  if (el.classList.contains('s4-button-group')) return S4.buttonGroup.value(el);
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'radio') { var on = document.querySelector('input[name="' + el.name + '"]:checked'); return on ? on.value : null; }
  var tf = el.closest('.s4-time-field'); if (tf) return hm(S4.timeField.value(tf)) || el.value;
  var nf = el.closest('.s4-number-field'); if (nf) return S4.numberField.value(nf);
  if (el.type === 'range') return +el.value;
  return el.value;
}
var restoring = false;
function write(el, v) {
  restoring = true;
  try {
    if (el.classList.contains('s4-tag-input')) S4.tagInput.set(el, v);
    else if (el.classList.contains('s4-button-group')) S4.buttonGroup.set(el, v);
    else if (el.type === 'checkbox') el.checked = !!v;
    else if (el.type === 'radio') { var r = document.querySelector('input[name="' + el.name + '"][value="' + v + '"]'); if (r) r.checked = true; }
    else if (el.closest('.s4-time-field')) S4.timeField.set(el.closest('.s4-time-field'), v);
    else if (el.closest('.s4-number-field')) S4.numberField.set(el.closest('.s4-number-field'), v);
    else { el.value = v; if (el.type === 'range') el.dispatchEvent(new Event('input', { bubbles: true })); }
  } finally { restoring = false; }
}
function keyEl(k) { return document.querySelector('[data-key="' + k + '"]'); }
function get(k) { var el = keyEl(k); return el ? read(el) : DEFAULTS[k]; }

/* the value each control had before its latest change, for Undo */
var before = {};
function remember() { keyed().forEach(function (el) { before[el.dataset.key] = read(el); }); }

/* ---------------------------------------------------------------- formatting */
var nf = new Intl.NumberFormat('en');
function gb(n) { return (Math.round(n * 10) / 10).toFixed(1) + ' GB'; }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var DAYS = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };
var DRIVES = { e: 'Backup Drive (E:)', f: 'Samsung T7 (F:)', nas: 'harbor-nas' };
var PROVIDERS = { b2: 'Backblaze B2', s3: 'Amazon S3', wasabi: 'Wasabi', r2: 'Cloudflare R2' };
function destName() { return get('dest') === 'cloud' ? PROVIDERS[get('provider')] + ' · ' + get('bucket') : DRIVES[get('drive')]; }

/* ---------------------------------------------------------------- Sources: folders */
var srcList = $('source-list'), srcStates = $('source-states');
function renderFolders() {
  srcList.innerHTML = folders.map(function (f, i) {
    return '<li><div class="s4-list-item" data-index="' + i + '" data-context-menu="folder-menu"><span class="s4-list-leading"><span class="s4-icon" data-icon="folder"></span></span>' +
      '<span class="s4-list-content"><span class="s4-list-headline cf-path">' + esc(f.path).replace(/\\/g, '\\<wbr>') + '</span><span class="s4-list-supporting">' + nf.format(f.files) + ' files · ' + gb(f.gb) + '</span></span>' +
      '<span class="s4-list-trailing"><button class="s4-icon-button" type="button" aria-label="Remove ' + esc(f.path) + '" data-tooltip="Remove Folder" data-remove="' + i + '"><span class="s4-icon" data-icon="delete"></span></button></span></div></li>';
  }).join('');
  S4.states.set(srcStates, folders.length ? 'ready' : 'empty');
  var files = folders.reduce(function (a, f) { return a + f.files; }, 0), size = folders.reduce(function (a, f) { return a + f.gb; }, 0);
  $('src-total').textContent = folders.length ? folders.length + (folders.length === 1 ? ' folder · ' : ' folders · ') + gb(size) + ' · ' + nf.format(files) + ' files' : 'Nothing is backed up until you add a folder.';
  S4.init(srcList);
  S4.commands.refresh();
}
function removeFolder(i) {
  var f = folders[i]; if (!f) return;
  var row = srcList.querySelector('[data-index="' + i + '"]'), hadFocus = row && row.contains(document.activeElement);
  /* the remove button that had focus goes with its row: the pane's Add Folder holds the place while the list redraws (decision 0076) */
  if (row) S4.util.release(row, $('add-folder-btn'));
  folders.splice(i, 1); renderFolders(); persist();
  if (hadFocus) { var again = srcList.querySelector('[data-remove="' + Math.min(i, folders.length - 1) + '"]'); if (again) again.focus(); }
  S4.snackbar({ text: f.path.split('\\').pop() + ' removed from backups', action: 'Undo', onAction: function () { folders.splice(i, 0, f); renderFolders(); persist(); } });
}
srcList.addEventListener('click', function (e) { var b = e.target.closest('[data-remove]'); if (b) removeFolder(+b.dataset.remove); });
/* .s4-form checks the required field on leaving it and on submit, and fires s4-submit only when it passes */
$('add-folder-form').addEventListener('s4-submit', function (e) {
  e.preventDefault();
  var input = $('new-folder'), path = input.value.trim().replace(/[\\/]+$/, ''), field = input.closest('.s4-text-field');
  if (!/^([a-z]:\\|\\\\|\/|~)/i.test(path)) { field.dataset.error = 'Use a full path that starts with a drive, like C:\\Users\\sam\\Music.'; return; }
  if (folders.some(function (f) { return f.path.toLowerCase() === path.toLowerCase(); })) { field.dataset.error = 'That folder is already backed up.'; return; }
  delete field.dataset.error;
  var f = { path: path, files: 1200 + Math.round(Math.random() * 4000), gb: Math.round(Math.random() * 120) / 10 + 0.3 };
  folders.push(f); renderFolders(); persist();
  input.value = ''; S4.expand.close('add-folder', 'added');
  S4.snackbar({ text: path.split(/[\\/]/).pop() + ' added. It’s backed up on the next run.', action: 'Undo', onAction: function () { var k = folders.indexOf(f); if (k >= 0) { folders.splice(k, 1); renderFolders(); persist(); } } });
});
$('new-folder').addEventListener('input', function () { delete this.closest('.s4-text-field').dataset.error; });

/* exclusions: what they skip, said in words; a removed pattern comes back with Undo */
var exField = $('ex-patterns');
function exEffect() {
  var n = S4.tagInput.values(exField).length;
  var files = n * 248 + (get('skipHidden') ? 610 : 0), size = n * 0.62 + (get('skipHidden') ? 0.4 : 0);
  $('ex-effect').textContent = n ? 'These skip about ' + nf.format(files) + ' files (' + gb(size) + ').' : 'No patterns: every file in your folders is backed up.';
}
exField.addEventListener('s4-change', function () { exEffect(); if (!restoring) persist(); });
exField.addEventListener('s4-remove', function (e) {
  var was = S4.tagInput.values(exField), value = e.detail.value;
  setTimeout(function () { S4.snackbar({ text: 'Stopped skipping ' + value, action: 'Undo', onAction: function () { write(exField, was); exEffect(); persist(); } }); }, 0);
});

/* ---------------------------------------------------------------- Destination and the connection test */
function showDest() {
  var d = get('dest');
  document.querySelectorAll('.cf-dest').forEach(function (box) { box.hidden = box.dataset.dest !== d; });
  $('sb-dest').textContent = destName();
  $('sb-dest-icon').dataset.icon = d === 'cloud' ? 'cloud' : 'save'; S4.init($('sb-dest-icon').parentElement);
  $('dest-meter-label').textContent = destName();
  $('run-bar').setAttribute('aria-label', 'Backing Up to ' + destName());
}
var test = $('test'), testing = null;
function testConnection() {
  if (testing) return;
  S4.states.set(test, 'testing'); S4.commands.refresh();
  var cloud = get('dest') === 'cloud', steps = cloud ? ['Signing in to ' + PROVIDERS[get('provider')] + '…', 'Opening the bucket…', 'Writing a test file…'] : ['Reaching the drive…', 'Writing a test file…'], k = 0;
  $('test-step').textContent = steps[0];
  testing = setInterval(function () {
    k++;
    if (k < steps.length) { $('test-step').textContent = steps[k]; return; }
    clearInterval(testing); testing = null;
    var fail = cloud ? get('keySecret').length < 20 : get('drive') === 'nas';
    if (fail) {
      $('test-error').textContent = cloud
        ? PROVIDERS[get('provider')] + ' refused the application key for ' + get('bucket') + '. Check the key and its bucket access, then try again. Your settings are kept.'
        : 'Couldn’t reach harbor-nas. It may be asleep or off the network. Your settings are kept.';
      S4.states.set(test, 'error');
    } else {
      $('test-ok-text').textContent = cloud ? 'Signed in and wrote a 1 MB test file to ' + get('bucket') + ' in 1.2 s.' : 'Wrote and read back a 1 MB test file on ' + DRIVES[get('drive')] + ' in 0.4 s.';
      S4.states.set(test, 'ok');
    }
    S4.commands.refresh();
  }, 700);
}
test.addEventListener('s4-retry', testConnection);
function untested() { if (testing) { clearInterval(testing); testing = null; } S4.states.set(test, 'idle'); S4.commands.refresh(); }

/* ---------------------------------------------------------------- Schedule */
function nextRun() {
  var f = get('frequency'), t = get('time') || '22:00';
  if (f === 'manual') return { short: '—', meta: 'Only when you start one', line: 'Only when you choose Back Up Now.', bar: 'No backups scheduled' };
  if (f === 'hourly') return { short: '11:00', meta: 'Every hour', line: 'Every hour, on the hour. Next run: 11:00.', bar: 'Next run at 11:00' };
  if (f === 'weekly') { var d = DAYS[get('day')]; return { short: t, meta: d + ' · weekly', line: 'Every ' + d + ' at ' + t + '. Next run: ' + d + ' at ' + t + '.', bar: 'Next run ' + d + ' at ' + t }; }
  return { short: t, meta: 'Tonight · daily', line: 'Every day at ' + t + '. Next run: tonight at ' + t + '.', bar: 'Next run tonight at ' + t };
}
function showSchedule() {
  var f = get('frequency'), n = nextRun();
  $('day-field').hidden = f !== 'weekly';
  $('time-field').hidden = f === 'hourly' || f === 'manual';
  $('when-summary').textContent = n.line;
  $('st-next').textContent = n.short; $('st-next-meta').textContent = n.meta;
  $('sb-next').textContent = n.bar;
  var keep = get('keep'), est = { 7: 64, 30: 140, 90: 230, 365: 410, 0: null }[keep];
  $('st-versions').textContent = keep === '0' ? 'Forever' : keep === '365' ? '1 year' : keep + ' days';
  $('keep-help').textContent = keep === '0' ? 'Nothing is removed. The destination fills up over time; Coffer tells you at 90%.' : 'Older versions are removed to free space. About ' + est + ' GB at this setting.';
  if (!idleIsCancel) $('idle-text').textContent = 'Your last backup finished today at ' + lastTime + '. ' + (f === 'manual' ? 'Nothing is scheduled.' : n.line.replace(/^.*Next run: /, 'The next one runs ').replace(/\.$/, '.'));
}
$('freq').addEventListener('s4-change', function (e) {
  if (restoring) return;
  var was = before.frequency, label = e.detail.button ? e.detail.button.textContent.trim() : e.detail.value;
  showSchedule(); persist(); remember();
  S4.snackbar({ text: 'Backups set to ' + label.toLowerCase(), action: 'Undo', onAction: function () { write($('freq'), was); showSchedule(); persist(); remember(); } });
});

/* ---------------------------------------------------------------- Notifications and bandwidth: things that follow a switch */
function follow() {
  $('mail').disabled = !get('mailOn');
  $('bw').disabled = !get('bwOn');
  var bw = get('bw'), mins = Math.round(6.4 * 8192 / bw / 60);
  $('bw-note').textContent = get('bwOn') ? 'At ' + bw + ' Mbps, 6.4 GB takes about ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min' : mins + ' minutes') + '.' : 'No limit: backups use as much of your connection as they can.';
  $('sb-bw').textContent = get('bwOn') ? 'Upload limit ' + bw + ' Mbps' : 'No upload limit';
}
$('bw').addEventListener('input', follow);

/* ---------------------------------------------------------------- every change applies at once, with Undo */
document.querySelector('main').addEventListener('change', function (e) {
  var el = e.target.closest('[data-setting]'); if (!el || restoring) return;
  if (el.type === 'radio') el = keyEl(el.name) || el;
  var k = el.dataset.key || el.name, name = el.dataset.setting || (keyEl(k) || {}).dataset.setting, was = before[k], now = read(el);
  if (k && JSON.stringify(was) === JSON.stringify(now)) return;
  var text = el.type === 'checkbox' ? name + (el.checked ? ' on' : ' off') : name + ' changed';
  if (k === 'dest') text = 'Backing up to ' + (now === 'cloud' ? 'cloud storage' : 'a drive') + ' from the next run';
  afterChange(k);
  S4.snackbar({ text: text, action: 'Undo', onAction: function () { write(keyEl(k), was); afterChange(k); } });
});
function afterChange(k) {
  if (/^(dest|drive|driveFolder|provider|bucket|keyId|keySecret)$/.test(k)) { showDest(); untested(); }
  if (/^(frequency|day|time|keep)$/.test(k)) showSchedule();
  if (/^(skipHidden)$/.test(k)) exEffect();
  follow(); persist(); remember(); S4.commands.refresh();
}
/* typing in a destination field makes the last test stale at once */
['drive-folder', 'bucket', 'key-id', 'key-secret'].forEach(function (id) { $(id).addEventListener('input', untested); });

/* ---------------------------------------------------------------- Encryption: a passphrase that can't be recovered */
var encOn = $('enc-on');
function showEnc() {
  encOn.checked = encrypted;
  $('enc-note').textContent = encrypted ? 'On. Backups are locked with your passphrase before they leave this computer.' : 'Off. Anyone with the drive can read your files.';
  $('sb-enc').textContent = encrypted ? 'Encrypted' : 'Not encrypted';
}
encOn.addEventListener('change', function () {
  if (encOn.checked && !encrypted) { S4.expand.open('enc-setup', { from: encOn.closest('.s4-list-item') }); return; }
  if (!encOn.checked && encrypted) {
    encrypted = false; showEnc(); persist();
    S4.snackbar({ text: 'Encryption off. New backups are not encrypted.', action: 'Undo', onAction: function () { encrypted = true; showEnc(); persist(); } });
    return;
  }
  if (!encOn.checked) S4.expand.close('enc-setup', 'cancel');
});
$('enc-setup').addEventListener('s4-close', function (e) { if (e.detail.value !== 'on') { encOn.checked = encrypted; } });
function fieldOf(id) { return $(id).closest('.s4-text-field'); }
/* a mismatch is a custom validity, so .s4-form shows it on leaving the field and on submit like any other error */
function matchCheck() { $('pass2').setCustomValidity($('pass2').value && $('pass2').value !== $('pass').value ? 'The two passphrases don’t match.' : ''); }
$('pass').addEventListener('input', matchCheck); $('pass2').addEventListener('input', matchCheck);
/* .s4-form checks required, the 12-character minimum and the box on submit; s4-submit comes only when they pass */
$('enc-form').addEventListener('s4-submit', function (e) {
  e.preventDefault();
  if ($('pass2').value !== $('pass').value) { fieldOf('pass2').dataset.error = 'The two passphrases don’t match.'; return; }
  encrypted = true; $('pass').value = $('pass2').value = ''; $('saved').checked = false;
  S4.expand.close('enc-setup', 'on'); showEnc(); persist();
  S4.snackbar('Encryption on. The next backup is encrypted with your passphrase.');
});

/* ---------------------------------------------------------------- Reset all settings (the one question this app asks) */
$('confirm-reset').addEventListener('close', function () {
  if (this.returnValue !== 'reset') return;
  Object.keys(DEFAULTS).forEach(function (k) { var el = keyEl(k); if (el) write(el, DEFAULTS[k]); });
  folders = DEFAULT_FOLDERS.map(function (f) { return Object.assign({}, f); }); encrypted = false;
  try { localStorage.removeItem(STORE); } catch (e) {}
  renderFolders(); showEnc(); showDest(); showSchedule(); exEffect(); follow(); untested(); remember();
  S4.snackbar('Settings reset to Coffer’s defaults');
});

/* ---------------------------------------------------------------- the running backup */
var run = { state: 'running', done: 1294, total: 3920, gbDone: 2.1, gbTotal: 6.4 }, timer = null, lastTime = '09:12', idleIsCancel = false;
var FILES = ['Documents/Taxes/2026/receipts-q4.pdf', 'Documents/Letters/landlord-2026-12.docx', 'Pictures/2026/12/IMG_4410.HEIC', 'Pictures/2026/12/IMG_4411.HEIC', 'Pictures/2026/12/IMG_4417.MOV', 'Desktop/notes.txt', 'Documents/WGU/c214-notes.xlsx'];
function showRun() {
  var st = run.state, p = run.done / run.total;
  S4.states.set($('run'), st === 'idle' ? 'idle' : st);
  if (st !== 'idle') {
    $('run-title').textContent = st === 'paused' ? 'Backup Paused' : 'Backing Up';
    $('run-status').textContent = st === 'paused' ? 'Paused' : 'Running'; $('run-status').dataset.tone = st === 'paused' ? 'warning' : 'info';
    $('run-bar').dataset.value = String(p);
    $('run-files').textContent = nf.format(run.done) + ' of ' + nf.format(run.total) + ' files';
    $('run-bytes').textContent = (run.gbDone).toFixed(1) + ' GB of ' + run.gbTotal.toFixed(1) + ' GB';
    var left = Math.max(1, Math.round((1 - p) * 9));
    $('run-left').textContent = st === 'paused' ? 'Paused. Pick up where it left off with Resume.' : 'About ' + left + ' min left';
    $('pause-label').textContent = st === 'paused' ? 'Resume' : 'Pause';
    $('pause-icon').dataset.icon = st === 'paused' ? 'play' : 'pause'; S4.init($('pause-icon').parentElement);
    /* the status bar segment is a polite live region: say the figure in steps of 10%, not on every tick */
    var said = (st === 'paused' ? 'Paused at ' + Math.round(p * 100) : 'Backing up: ' + Math.floor(p * 10) * 10) + '%';
    if ($('sb-state').textContent !== said) $('sb-state').textContent = said;
    $('sb-dot').dataset.tone = st === 'paused' ? 'warning' : 'info';
  } else {
    $('sb-state').textContent = idleIsCancel ? 'Last backup canceled' : 'Backed up today at ' + lastTime;
    $('sb-dot').dataset.tone = idleIsCancel ? 'warning' : 'success';
  }
  document.title = 'Coffer · ' + (st === 'running' ? Math.round(p * 100) + '% backed up' : st === 'paused' ? 'Paused' : currentTitle());
  S4.commands.refresh();
}
function tick() {
  if (run.state !== 'running') return;
  run.done = Math.min(run.total, run.done + 37 + Math.round(Math.random() * 40));
  run.gbDone = run.gbTotal * run.done / run.total;
  $('run-current').textContent = 'Now: ' + FILES[Math.floor(Math.random() * FILES.length)];
  if (run.done >= run.total) return finish();
  showRun();
}
function startTimer() { clearInterval(timer); timer = setInterval(tick, 900); }
function finish() {
  clearInterval(timer); timer = null;
  var now = new Date(); lastTime = hm(now.getHours() * 60 + now.getMinutes()); idleIsCancel = false;
  S4.util.release($('run'), document.querySelector('main'));
  run.state = 'idle';
  $('idle-title').textContent = 'Up to Date'; $('idle-status').textContent = 'Backed Up'; $('idle-status').dataset.tone = 'success';
  $('st-last').textContent = lastTime; $('st-last-meta').textContent = 'Today · ' + run.gbTotal.toFixed(1) + ' GB · ' + nf.format(run.total) + ' files';
  ACTIVITY.unshift({ icon: 'check', what: 'Backup finished', when: 'Today, ' + lastTime, detail: nf.format(run.total) + ' files, ' + run.gbTotal.toFixed(1) + ' GB to ' + destName(), tone: '' });
  renderActivity(); showSchedule(); showRun();
  S4.snackbar('Backup finished: ' + nf.format(run.total) + ' files to ' + destName());
}
function startBackup() {
  if (!folders.length) { S4.app.go(app, 'sources'); S4.snackbar('Add a folder to back up first'); return; }
  run = { state: 'running', done: 0, total: folders.reduce(function (a, f) { return a + Math.round(f.files / 6); }, 0) || 1, gbDone: 0, gbTotal: Math.round(folders.reduce(function (a, f) { return a + f.gb / 7; }, 0) * 10) / 10 || 0.1 };
  idleIsCancel = false; showRun(); startTimer();
  S4.snackbar('Backup started');
}
function togglePause() {
  if (run.state === 'running') { run.state = 'paused'; clearInterval(timer); showRun(); S4.snackbar({ text: 'Backup paused', action: 'Resume', onAction: togglePause }); }
  else if (run.state === 'paused') { run.state = 'running'; showRun(); startTimer(); }
}
function cancelBackup() {
  if (run.state === 'idle') return;
  var was = Object.assign({}, run);
  clearInterval(timer); timer = null;
  S4.util.release($('run'), document.querySelector('main'));
  run.state = 'idle'; idleIsCancel = true;
  $('idle-title').textContent = 'Backup Canceled'; $('idle-status').textContent = 'Canceled'; $('idle-status').dataset.tone = 'warning';
  $('idle-text').textContent = nf.format(was.done) + ' of ' + nf.format(was.total) + ' files were copied and are kept. The rest go in the next run.';
  ACTIVITY.unshift({ icon: 'warning', what: 'Backup canceled', when: 'Just now', detail: nf.format(was.done) + ' of ' + nf.format(was.total) + ' files copied, kept on ' + destName(), tone: 'warning' });
  renderActivity(); showRun();
  S4.snackbar({ text: 'Backup canceled', action: 'Resume', onAction: function () { ACTIVITY.shift(); renderActivity(); run = was; run.state = 'running'; idleIsCancel = false; showRun(); startTimer(); } });
}
$('cancel-q').addEventListener('s4-close', function (e) { if (e.detail.value === 'cancel') cancelBackup(); });

/* ---------------------------------------------------------------- recent activity */
var ACTIVITY = [
  { icon: 'check', what: 'Backup finished', when: 'Today, 09:12', detail: '3,920 files, 6.4 GB to Backup Drive (E:)', tone: '' },
  { icon: 'warning', what: 'Skipped 2 files in use', when: 'Today, 09:12', detail: 'Outlook.pst and a OneNote cache file. They go in the next run.', tone: 'warning', status: 'Skipped' },
  { icon: 'check', what: 'Backup finished', when: 'Yesterday, 22:00', detail: '1,108 files, 2.3 GB to Backup Drive (E:)', tone: '' },
  { icon: 'error', what: 'Backup failed', when: 'Monday, 22:00', detail: 'Backup Drive (E:) was not connected. Caught up Tuesday at 08:41.', tone: 'error', status: 'Failed' },
  { icon: 'delete', what: 'Removed 38 old versions', when: 'Monday, 22:04', detail: 'Older than 30 days. 4.1 GB freed.', tone: '' }];
var actStates = $('activity'), firstLoad = true;
function renderActivity() {
  $('activity-list').innerHTML = ACTIVITY.slice(0, 6).map(function (a) {
    return '<li><div class="s4-list-item"><span class="s4-list-leading"><span class="s4-icon" data-icon="' + a.icon + '"></span></span><span class="s4-list-content"><span class="s4-list-headline">' + esc(a.what) + '</span><span class="s4-list-supporting">' + esc(a.detail) + '</span></span>' +
      '<span class="s4-list-trailing"><span class="s4-list-supporting">' + esc(a.when) + '</span>' + (a.status ? '<span class="s4-status" data-tone="' + a.tone + '">' + a.status + '</span>' : '') + '</span></div></li>';
  }).join('');
  S4.init($('activity-list'));
  if (S4.states.get(actStates) !== 'loading') S4.states.set(actStates, ACTIVITY.length ? 'ready' : 'empty');
}
function loadActivity() {
  /* the log is read from disk: mocked with a short wait (the first refresh after load fails once, to show the error state) */
  var fail = !firstLoad && !loadActivity.failedOnce; if (fail) loadActivity.failedOnce = true; firstLoad = false;
  S4.states.load(actStates, new Promise(function (ok, no) { setTimeout(function () { if (fail) no(new Error('log locked')); else { renderActivity(); ok(ACTIVITY); } }, 650); })).catch(function () { /* the error part says it; Try Again reloads */ });
}
actStates.addEventListener('s4-retry', loadActivity);

/* ---------------------------------------------------------------- views */
var VIEWS = [['status', 'Status', 'dashboard'], ['sources', 'Sources', 'folder'], ['destination', 'Destination', 'cloud'], ['schedule', 'Schedule', 'schedule'], ['notifications', 'Notifications', 'notifications'], ['advanced', 'Advanced', 'tune']];
var viewNow = (location.hash || '#status').slice(1).split('/')[0] || 'status';
function currentView() { return viewNow; }
function currentTitle() { var v = VIEWS.filter(function (x) { return x[0] === viewNow; })[0]; return v ? v[1] : 'Status'; }
function go(v) { S4.app.go(app, v); }
/* the shell says when the view changes (s4-change { view } on .s4-app; other components' s4-change bubble here too) */
app.addEventListener('s4-change', function (e) {
  if (!e.detail || !e.detail.view) return;
  var v = VIEWS.filter(function (x) { return x[0] === e.detail.view; })[0], title = v ? v[1] : currentTitle();
  viewNow = e.detail.view;
  $('tb-view').textContent = title;
  if (run.state === 'idle') document.title = 'Coffer · ' + title;
  S4.commands.refresh();
});

/* ---------------------------------------------------------------- one list of commands */
var statusOn = true, sidebarOn = true;
S4.commands.add([
  { id: 'backup.now', label: 'Back Up Now', group: 'Backup', icon: 'upload', shortcut: 'mod+shift+b', keywords: 'start run backup', enabled: function () { return run.state === 'idle'; }, run: startBackup },
  { id: 'backup.pause', label: 'Pause or Resume Backup', group: 'Backup', icon: 'pause', shortcut: 'mod+shift+p', enabled: function () { return run.state !== 'idle'; }, run: togglePause },
  { id: 'backup.cancel', label: 'Cancel Backup', group: 'Backup', icon: 'close', enabled: function () { return run.state !== 'idle'; }, run: function () { go('status'); setTimeout(function () { var b = $('cancel-btn'); if (b && !b.hidden) b.click(); }, 0); } },
  { id: 'source.add', label: 'Add Folder…', group: 'Sources', icon: 'add', shortcut: 'mod+o', keywords: 'source folder include', run: function () { go('sources'); setTimeout(function () { var x = $('add-folder'); if (x.hidden) S4.expand.open('add-folder', { from: $('add-folder-btn') }); }, 0); } },
  { id: 'dest.test', label: 'Test Connection', group: 'Destination', icon: 'refresh', shortcut: 'mod+t', keywords: 'destination drive cloud check', enabled: function () { return !testing; }, run: function (ctx) { if (ctx && ctx.source !== $('test-btn')) go('destination'); testConnection(); } },
  { id: 'activity.refresh', label: 'Refresh Activity', group: 'Status', icon: 'refresh', keywords: 'log history', run: function () { go('status'); loadActivity(); } },
  { id: 'view.sidebar', label: 'Show Sidebar', group: 'View', type: 'check', shortcut: 'mod+b', checked: function () { return sidebarOn; }, run: function () { sidebarOn = !sidebarOn; $('rail').querySelector('[data-rail-toggle]').click(); } },
  { id: 'view.status', label: 'Show Status Bar', group: 'View', type: 'check', checked: function () { return statusOn; }, run: function () { statusOn = !statusOn; document.querySelector('.s4-statusbar').hidden = !statusOn; } },
  { id: 'view.dark', label: 'Dark Mode', group: 'View', icon: 'dark-mode', type: 'check', checked: function () { return document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); }, run: function () { S4.theme({ mode: this.checked() ? 'light' : 'dark', save: 'coffer-theme' }); } },
  { id: 'settings.reset', label: 'Reset All Settings…', group: 'Advanced', icon: 'refresh', run: function () { go('advanced'); setTimeout(function () { S4.dialog.open('confirm-reset', { anchor: document.querySelector('[data-dialog="confirm-reset"]') }); }, 0); } },
  { id: 'help.keys', label: 'Keyboard Shortcuts', group: 'Help', icon: 'help', shortcut: 'mod+/', run: function () { S4.palette.open(); } },
  { id: 'help.about', label: 'About Coffer', group: 'Help', icon: 'info', run: function () { S4.snackbar('Coffer 4.1. Icons: Solar icons by 480 Design (CC BY 4.0).'); } }
].concat(VIEWS.map(function (v, i) {
  return { id: 'go.' + v[0], label: v[1], paletteLabel: 'Go to ' + v[1], group: 'Go', icon: v[2], type: 'radio', radio: 'view', shortcut: 'mod+' + (i + 1), checked: function () { return currentView() === v[0]; }, run: function () { go(v[0]); } };
})).concat([
  /* settings by name: the palette is how a person finds one setting (Orion has no settings search, patterns.md) */
  ['Upload Limit', 'advanced', 'bw', 'bandwidth speed throttle mbps'], ['Encrypt Backups', 'advanced', 'enc-on', 'encryption passphrase password security'],
  ['Exclusions', 'sources', 'ex-input', 'exclude skip ignore pattern'], ['Keep Versions For', 'schedule', 'keep', 'retention history old versions'],
  ['Run Missed Backups at Startup', 'schedule', null, 'catch up missed off'], ['Run on Battery', 'schedule', null, 'laptop power battery'], ['Backup Time', 'schedule', null, 'time hour when'], ['Quiet Hours', 'notifications', null, 'do not disturb night'],
  ['Weekly Summary Email', 'notifications', null, 'email report'], ['Largest File Size', 'sources', null, 'big large size limit']
].map(function (s, i) {
  return { id: 'find.' + i, label: s[0], paletteLabel: s[0] + ' (' + s[1].charAt(0).toUpperCase() + s[1].slice(1) + ')', group: 'Settings', icon: 'settings', keywords: s[3], run: function () { go(s[1]); } };
})));

S4.commands.menu('coffer', [
  { label: 'File', items: ['backup.now', '-', 'source.add', '-', 'settings.reset'] },
  { label: 'Backup', items: ['backup.now', 'backup.pause', 'backup.cancel', '-', 'dest.test', 'activity.refresh'] },
  { label: 'View', items: ['view.sidebar', 'view.status', '-', { heading: 'Go To' }].concat(VIEWS.map(function (v) { return 'go.' + v[0]; })).concat(['-', 'view.dark']) },
  { label: 'Help', items: ['help.keys', 'help.about'] }]);
S4.commands.add([{ id: 'folder.remove', label: 'Remove Folder', icon: 'delete', palette: false, run: function (ctx) { var row = ctx && ctx.target && ctx.target.closest && ctx.target.closest('[data-index]'); if (row) removeFolder(+row.dataset.index); } }]);
S4.commands.menu('folder-menu', ['folder.remove']);
/* the phone's More menu: what the sidebar and the menu bar hold on a wide window */
S4.commands.menu('phone-more', ['backup.now', 'backup.pause', '-', 'go.notifications', 'go.advanced', '-', 'dest.test', 'view.dark']);
$('phone-more').dataset.align = 'end';

/* ---------------------------------------------------------------- start */
/* Orion wires its components on DOMContentLoaded (core's boot), after this script has run: a tag input, time field or
   button group has no value to read before that. So the saved values go in, and the page is drawn, once boot is done. */
function start() {
  Object.keys(saved).forEach(function (k) { var el = keyEl(k); if (el && k in DEFAULTS) write(el, saved[k]); });
  renderFolders(); showEnc(); showDest(); showSchedule(); exEffect(); follow(); remember();
  showRun(); startTimer(); loadActivity();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start); });
else setTimeout(start);
})();
