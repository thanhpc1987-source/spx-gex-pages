import {GEX_SLOTS, gexScheduleStatus} from './gex-local-schedule.mjs?v=20261224-gex-vn1';
import {ny, closeMinute} from './rth-structure.mjs';
import {isUsMarketTradingDay} from './market-calendar.mjs';
import {darkPlan,cleanDark,parseDark,DP_WINDOW,DP_AUTO_LIMIT} from './profile-momentum-core.mjs?v=20261231-dp-momentum1';

const STATE_KEY = 'netflow:spx-spy-0dte:v1';
const SAVED_KEY = STATE_KEY + ':saved';
const USAGE_KEY = 'netflow:tradytics:usage:utc:v1';
const COOLDOWN_KEY = STATE_KEY + ':retry-at';
const AUTO_KEY = STATE_KEY + ':paired-auto-slot';
const BUDGET_KEY = STATE_KEY + ':daily-budget';
const AUTO_LIMIT = 42;
const DARK_AUTO_KEY = STATE_KEY + ':dark-auto-session';
const AUTO_TOTAL = AUTO_LIMIT + DP_AUTO_LIMIT;
const RANGES = [0, 1, 2, 5];
const vietnamTime = {timeZone:'Asia/Ho_Chi_Minh', hour:'2-digit', minute:'2-digit', hourCycle:'h23'};
const scheduleTime = new Intl.DateTimeFormat('vi-VN', vietnamTime);
const snapshotTime = new Intl.DateTimeFormat('vi-VN', {...vietnamTime, day:'2-digit', month:'2-digit', second:'2-digit'});
const PROFILES = {
  left:{symbol:'SPX', label:'SPX GEX 0DTE'},
  right:{symbol:'SPY', label:'SPY GEX 0DTE'}
};

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

let profileDb;
function openProfileDb() {
  if (!profileDb) profileDb = new Promise((resolve, reject) => {
    const req = indexedDB.open('netflow-profiles', 1);
    let expired = false;
    const timer = setTimeout(() => { expired = true; reject(Error('IndexedDB timeout')); }, 3000);
    req.onupgradeneeded = () => req.result.createObjectStore('profiles');
    req.onerror = () => { clearTimeout(timer); reject(req.error); };
    req.onblocked = () => { clearTimeout(timer); expired = true; reject(Error('IndexedDB blocked')); };
    req.onsuccess = () => {
      clearTimeout(timer);
      const db = req.result;
      if (expired) { db.close(); return; }
      db.onversionchange = () => { db.close(); profileDb = null; };
      db.onclose = () => { profileDb = null; };
      resolve(db);
    };
  }).catch(error => { profileDb = null; throw error; });
  return profileDb;
}

export async function profileStore(key, value) {
  const db = await openProfileDb();
  const writing = value !== undefined;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('profiles', writing ? 'readwrite' : 'readonly');
    const store = tx.objectStore('profiles');
    const req = writing ? store.put(value, key) : store.get(key);
    const timer = setTimeout(() => {try{tx.abort();}catch{}}, 3000);
    tx.oncomplete = () => { clearTimeout(timer); resolve(writing ? value : req.result); };
    tx.onabort = () => { clearTimeout(timer); reject(tx.error || Error('Storage aborted')); };
  });
}

function unpackProfile(record) {
  if (!record?.entries || typeof record.entries !== 'object') return null;
  const entries = {};
  for (const name of Object.keys(PROFILES)) {
    const profile = record.entries[name];
    if (!profile) continue;
    try { entries[name] = normalize(profile, name, profile.target?.price); } catch {}
  }
  const darkPool=cleanDark(record.darkPool);
  return Object.keys(entries).length||darkPool ? {...record, entries,darkPool} : null;
}

function readLegacy(saved) {
  const key = saved ? 'netflow:local-spx-pair:saved:v1' : 'netflow:local-spx-pair:latest:v1';
  const old = readLocal(key, null);
  try {
    const left = normalize(saved ? old?.right : old?.gex, 'left');
    return {entries:{left}, range:old.range, updatedAt:0};
  } catch { return null; }
}

async function loadProfile(key) {
  const fallback = unpackProfile(readLocal(key, null));
  let stored;
  try { stored = unpackProfile(await profileStore(key)); } catch {}
  const timestamp = record => Number(record?.updatedAt) || Date.parse(record?.savedAt) || 0;
  const best = !stored || timestamp(fallback) > timestamp(stored) ? fallback : stored;
  return best ?? readLegacy(key === SAVED_KEY);
}

async function saveProfile(key, record) {
  try {
    await profileStore(key, record);
    try { localStorage.removeItem(key); } catch {}
  } catch {
    localStorage.setItem(key, JSON.stringify(record));
  }
}

function packProfile(entries, range, held, darkPool=null) {
  return {
    version:1, range, held, updatedAt:Date.now(),darkPool:cleanDark(darkPool),
    entries:Object.fromEntries(Object.entries(entries).map(([name, profile]) => {
      const {symbol, greek, dte, unit, spot, snapshotAt, target, rows} = profile;
      return [name, {symbol, greek, dte, unit, spot, snapshotAt, target,
        rows:rows.map(({strike, net, call, put}) => [strike, net, call, put])}];
    }))
  };
}

let usageMemory, retryAt = 0;
function readUsage() {
  const day = new Date().toISOString().slice(0, 10);
  const saved = readLocal(USAGE_KEY, null);
  if (saved?.day === day && (saved.attempts ?? 0) >= (usageMemory?.day === day ? usageMemory.attempts : 0)) return saved;
  return usageMemory?.day === day ? usageMemory : {day, attempts:0, accountUsed:null, accountLimit:null};
}
function recordUsage(response) {
  const u = {...readUsage()};
  u.attempts = (Number(u.attempts) || 0) + 1;
  const limit = response?.headers.get('X-RateLimit-Limit-Day');
  const remaining = response?.headers.get('X-RateLimit-Remaining-Day');
  if (limit != null && remaining != null && Number.isFinite(Number(limit)) && Number.isFinite(Number(remaining))) {
    u.accountLimit = Number(limit);
    u.accountUsed = Math.max(0, u.accountLimit - Number(remaining));
  }
  usageMemory = u;
  writeLocal(USAGE_KEY, u);
}
function cooldown() {
  return Math.max(retryAt, Number(readLocal(COOLDOWN_KEY, 0)) || 0);
}
function stamp(value) {
  const time = new Date(value);
  return Number.isFinite(+time) ? time.toLocaleString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'}) : 'chưa có';
}
function rateLimitMessage() {
  return 'Tradytics HTTP 429 · thử lại sau ' + stamp(cooldown()) + ' giờ Việt Nam.';
}
async function request(path, params, key, label, onResponse, charge) {
  if (Date.now() < cooldown()) throw Error(rateLimitMessage());
  const u=readUsage(),cap=charge?AUTO_TOTAL:50;
  if((u.attempts??0)>=cap||(u.accountLimit>0&&u.accountUsed>=Math.min(cap,u.accountLimit)))throw Error('Đã chạm giới hạn API '+cap+' lượt/ngày.');
  charge?.();
  const url = new URL('/api/public/v1/' + path, 'https://tradytics.com');
  url.search = new URLSearchParams({...params, apiKey:key});
  let response;
  try {
    response = await fetch(url, {cache:'no-store', credentials:'omit',
      referrerPolicy:'no-referrer', signal:AbortSignal.timeout(25000)});
  } catch {
    recordUsage(null);
    onResponse?.(null);
    throw Error('Không kết nối được Tradytics (' + label + ').');
  }
  recordUsage(response);
  onResponse?.(response);
  if (response.status === 429) {
    const header = response.headers.get('Retry-After');
    const seconds = Number(header);
    retryAt = header && seconds > 0 ? Date.now() + seconds * 1000
      : Math.max(Date.now() + 60000, Date.parse(header) || 0);
    writeLocal(COOLDOWN_KEY, retryAt);
    throw Error(rateLimitMessage());
  }
  if (!response.ok) throw Error('Tradytics ' + label + ' HTTP ' + response.status + '.');
  try { return await response.json(); }
  catch { throw Error('Tradytics chưa trả về JSON hợp lệ.'); }
}

function positive(value) {
  return Number.isFinite(value) && value > 0;
}

function normalize(profile, name, reference) {
  const symbol = PROFILES[name].symbol;
  if (profile?.symbol !== symbol || profile.greek !== 'gamma' || profile.dte !== 0 ||
      (profile.unit && profile.unit !== 'usd_per_1pct_move') || !Array.isArray(profile.rows)) {
    throw Error('Dữ liệu không đúng ' + PROFILES[name].label + '.');
  }
  const time = Date.parse(profile.snapshotAt);
  if (!Number.isFinite(time)) throw Error('Nguồn chưa có thời gian GEX hợp lệ.');
  const byStrike = new Map();
  for (const item of profile.rows) {
    const [strike, net, call = 0, put = 0] = Array.isArray(item)
      ? item : [item?.strike, item?.net, item?.call, item?.put];
    if (positive(strike) && Number.isFinite(net)) {
      byStrike.set(strike, {strike, net, call:Number.isFinite(call) ? call : 0, put:Number.isFinite(put) ? put : 0});
    }
  }
  if (!byStrike.size) throw Error('Tradytics chưa có GEX theo strike cho ' + symbol + '.');
  const rows = [...byStrike.values()].sort((a,b) => a.strike - b.strike);
  const scale = symbol === 'SPX' ? 10 : 1;
  const spot = positive(profile.spot) ? profile.spot : null;
  const spotEstimate = positive(reference) ? reference : rows[Math.floor(rows.length / 2)].strike / scale;
  const center = spot ? spot / scale : spotEstimate;
  return {symbol, greek:'gamma', dte:0, unit:'usd_per_1pct_move', spot, snapshotAt:new Date(time).toISOString(),
    target:{price:center}, sourceSpot:center * scale, sourceScale:scale, mappedSpot:center,
    rows:rows.map(row => ({...row, mapped:row.strike / scale})), sourceSpotFallback:!spot};
}

async function fetchGex(name, key, reference, onResponse, charge) {
  const {symbol, label} = PROFILES[name];
  const body = await request('options/exposure/0dte', {symbol, view:'strikes'}, key, label, onResponse, charge);
  const data = body?.data ?? body;
  const time = data?.time ?? data?.timestamp ?? data?.asOf;
  const snapshotAt = typeof time === 'number' ? new Date(time < 1e12 ? time * 1000 : time).toJSON() : time;
  if (data?.next_cursor || body?.next_cursor || data?.rows?.next_cursor || (data?.view && data.view !== 'strikes')) {
    throw Error('Nguồn chưa có phổ ' + label + ' đầy đủ.');
  }
  let rows = data?.rows?.rows ?? data?.rows ?? data?.strikes;
  // A tabular transport may return arrays with explicit column order. Never
  // interpret expiry/call as net gamma in that format.
  const columns=data?.rows?.columns??data?.columns;
  if(Array.isArray(columns)&&Array.isArray(rows)&&rows.some(Array.isArray)){
    if(!columns.includes('strike')||!columns.includes('net'))throw Error('Thiếu cột strike/net của '+symbol);
    rows=rows.map(row=>Array.isArray(row)?Object.fromEntries(columns.map((key,index)=>[key,row[index]])):row);
  }
  return normalize({symbol:data?.symbol, greek:data?.greek ?? 'gamma', dte:data?.dte ?? 0,
    unit:data?.unit, spot:data?.spot, snapshotAt, rows}, name, reference);
}

const CREDENTIAL_KEY = STATE_KEY + ':encrypted-key';

async function rememberApiKey(value) {
  const key = await crypto.subtle.generateKey({name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(value));
  await profileStore(CREDENTIAL_KEY, {key, iv, ciphertext});
}

async function readApiKey() {
  const record = await profileStore(CREDENTIAL_KEY);
  if (!record?.key) return '';
  const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv:record.iv}, record.key, record.ciphertext);
  return new TextDecoder().decode(bytes);
}

export async function mountGex0dteCompare(field, {enableProfiles = () => {}, savedSetup = null, restoreVisibility = true, onFreshness = () => {}} = {}) {
  const section = document.createElement('section');
  section.className = 'gex-0dte-compare';
  section.innerHTML = '<h3>Hai phổ GEX 0DTE + Dark Pool</h3>' +
    '<label>Phạm vi<select class="profile-range"><option value="1">±1%</option><option value="2">±2%</option><option value="5">±5%</option><option value="0">Toàn bộ</option></select></label>' +
    '<small class="profile-left-status" role="status"></small><small class="profile-status" role="status"></small><small class="profile-dark-status" role="status"></small>' +
    '<button type="button" class="profile-save" disabled>Lưu các phổ đang hiển thị</button><button type="button" class="profile-restore" disabled>Khôi phục phổ đã lưu</button>' +
    '<button type="button" class="profile-import" disabled>Nạp phổ từ tệp JSON</button><input type="file" class="profile-files" accept=".json,application/json" multiple hidden>' +
    '<small class="profile-storage" role="status">Đang đọc dữ liệu trên thiết bị…</small>' +
    '<label>Khóa API Tradytics<input class="manual-api-key" type="password" autocomplete="off" placeholder="Dán khóa API"></label>' +
    '<label class="gex-switch"><input class="profile-remember" type="checkbox" checked>Lưu khóa mã hóa trên thiết bị này</label>' +
    '<small class="profile-key-status" role="status"></small>' +
    '<label>Phổ cần gọi<select class="manual-api-scope"><option value="pair">Cả hai phổ</option><option value="left">SPX GEX 0DTE</option><option value="right">SPY GEX 0DTE</option></select></label>' +
    '<button type="button" class="manual-api-call" disabled>Gọi GEX ngay</button><button type="button" class="dark-api-call" disabled>Nạp Dark Pool 5 phiên (1 API)</button><small class="manual-api-status" role="status"></small>' +
    '<small class="profile-usage"></small><small class="profile-account-usage"></small><small class="profile-schedule"></small>' +
    '<small>Trục SPYUSDT dùng strike SPX chia 10 và giữ nguyên strike SPY.</small>';
  const style = document.createElement('style');
  style.textContent = '.gex-0dte-compare{padding:10px;border:1px solid #496178;border-radius:7px;background:#101a27;white-space:normal}.gex-0dte-compare h3{font-size:14px;margin:0 0 8px}.gex-0dte-compare small{display:block;margin:6px 0}.gex-0dte-compare select,.gex-0dte-compare button{width:100%;min-height:36px;margin:4px 0}#gex-settings .gex-0dte-compare [data-late]{color:#ffb45b;font-weight:700}.gex-0dte-compare .profile-usage,.gex-0dte-compare .profile-account-usage{font-size:13px!important;color:#9be9ff!important;font-weight:700}';
  section.append(style);
  field.prepend(section);

  const find = selector => section.querySelector(selector);
  const rangeSelect = find('.profile-range');
  const saveButton = find('.profile-save'), restoreButton = find('.profile-restore');
  const importButton = find('.profile-import'), fileInput = find('.profile-files');
  const storageStatus = find('.profile-storage'), keyStatus = find('.profile-key-status');
  const leftStatus = find('.profile-left-status'), rightStatus = find('.profile-status'),darkStatus=find('.profile-dark-status'),darkButton=find('.dark-api-call');
  const usage = find('.profile-usage'), accountUsage = find('.profile-account-usage'), schedule = find('.profile-schedule');
  const callButton = find('.manual-api-call'), callStatus = find('.manual-api-status');
  const keyInput = find('.manual-api-key'), scopeInput = find('.manual-api-scope'), remember = find('.profile-remember');

  let savedCredential = '', credentialBusy = false;
  function showKey() {
    keyStatus.textContent = savedCredential ? 'Đã lưu khóa mã hóa. Có thể gọi ngay hoặc chạy theo lịch.' : 'Chưa có khóa đã lưu.';
    keyInput.placeholder = savedCredential ? 'Để trống để dùng khóa đã lưu' : 'Dán khóa API';
  }
  const keyReady = readApiKey().then(key => { savedCredential = key; showKey(); }).catch(() => {
    keyStatus.textContent = 'Chưa đọc được kho mã hóa trên trình duyệt này.';
  });

  const [live, backup] = await Promise.all([loadProfile(STATE_KEY), loadProfile(SAVED_KEY)]);
  const initial = live ?? backup;
  let entries = initial?.entries ?? {},darkPool=initial?.darkPool??null;
  let range = initial?.held ? initial.range : readLocal(STATE_KEY + ':range', initial?.range);
  if (!RANGES.includes(range)) range = 5;
  let held = Boolean(initial?.held), revision = 0, busy = false;
  let lastSlot = '',lastDarkSlot='', localBudget = {day:'', count:0};
  let writes = Promise.resolve();
  if (RANGES.includes(savedSetup?.range)) range = savedSetup.range;
  if (typeof savedSetup?.remember === 'boolean') remember.checked = savedSetup.remember;
  if (['pair', 'left', 'right'].includes(savedSetup?.scope)) scopeInput.value = savedSetup.scope;
  rangeSelect.value = String(range);

  function showUsage() {
    const u = readUsage();
    const local = 'Thiết bị hôm nay: ' + (u.attempts ?? 0) + ' lượt gọi API (kể cả lượt lỗi)';
    const account = u.accountUsed == null ? 'Tài khoản: chưa đọc được tổng từ Tradytics.'
      : 'Tài khoản hôm nay: ' + u.accountUsed + '/' + u.accountLimit + ' lượt đã dùng (phản hồi gần nhất).';
    if (usage.textContent !== local) usage.textContent = local;
    if (accountUsage.textContent !== account) accountUsage.textContent = account;
  }
  let lastFreshness = '';
  function showFreshness(expected = gexScheduleStatus(Date.now()).expected) {
    const freshness = {};
    for (const [name, node] of [['left', leftStatus], ['right', rightStatus]]) {
      const entry = entries[name];
      const timestamp = Date.parse(entry?.snapshotAt);
      const late = expected !== null && (!Number.isFinite(timestamp) || timestamp < expected);
      const text = (name === 'left' ? 'Trái · ' : 'Phải · ') + PROFILES[name].label + ' · ' +
        (entry ? 'Cập nhật ' + stamp(timestamp) + ' giờ VN' : 'chưa có dữ liệu') +
        (late ? ' · Trễ mốc ' + scheduleTime.format(expected) + ' VN' : '') +
        (entry?.sourceSpotFallback ? ' · giá tham chiếu ước tính' : '') +
        (held ? ' · đang giữ bản khôi phục' : '');
      node.toggleAttribute('data-late', late);
      if (node.textContent !== text) node.textContent = text;
      freshness[name] = {late, label:entry ? snapshotTime.format(timestamp) + ' VN' : ''};
    }
    const signature = JSON.stringify(freshness);
    if (signature !== lastFreshness) {
      lastFreshness = signature;
      onFreshness(freshness);
    }
  }
  function syncControls() {
    saveButton.disabled = busy || (!Object.keys(entries).length&&!darkPool);
    restoreButton.disabled = importButton.disabled = callButton.disabled = darkButton.disabled = busy;
  }
  function show() {
    showFreshness();
    const expected=darkPlan().source,late=darkPool&&darkPool.date!==expected;
    darkStatus.textContent=darkPool?'Dark Pool SPY 5 phiên · đến '+darkPool.date+' · nạp '+stamp(darkPool.fetchedAt)+(late?' · CŨ':''):'Dark Pool SPY 5 phiên · chờ nguồn '+expected;
    darkStatus.toggleAttribute('data-late',Boolean(late));
    syncControls();
    globalThis.dispatchEvent(new CustomEvent('netflow:gex-0dte-pair', {detail:{
      pair:{spx0dte:entries.left, spy0dte:entries.right}, rangePct:range,darkPool,held
    }}));
  }
  function setRange(value) {
    range = value;
    rangeSelect.value = String(value);
    writeLocal(STATE_KEY + ':range', value);
  }
  function showSaved(record, label) {
    const names = [...Object.keys(record.entries).map(name => PROFILES[name].label),...(record.darkPool?['Dark Pool']:[])].join(', ');
    storageStatus.textContent = label + ' ' + names + (record.updatedAt ? ' · ' + stamp(record.updatedAt) : ' · bản lưu cũ');
  }
  function persistLive() {
    const record = packProfile(entries, range, held,darkPool);
    writes = writes.then(() => saveProfile(STATE_KEY, record)).catch(() => {
      storageStatus.textContent = 'Dữ liệu đang hiển thị nhưng thiết bị chưa lưu được.';
    });
    return writes;
  }
  function mergeProfile(name, profile) {
    const previous = entries[name];
    if (previous && Date.parse(profile.snapshotAt) <= Date.parse(previous.snapshotAt)) return false;
    entries = {...entries, [name]:profile};
    return true;
  }
  function reference(name) {
    return name === 'right' ? entries.left?.target.price ?? entries.right?.target.price
      : entries.right?.target.price ?? entries.left?.target.price;
  }

  rangeSelect.addEventListener('change', () => {
    setRange(Number(rangeSelect.value));
    show();
    if (held) void persistLive();
  });
  saveButton.addEventListener('click', async () => {
    if (busy || (!Object.keys(entries).length&&!darkPool)) return;
    busy = true;
    syncControls();
    try {
      const record = packProfile(entries, range, false,darkPool);
      await saveProfile(SAVED_KEY, record);
      showSaved(record, 'Đã lưu');
    } catch {
      storageStatus.textContent = 'Không lưu được phổ. Trình duyệt có thể đang chặn bộ nhớ hoặc đã hết dung lượng.';
    } finally { busy = false; syncControls(); }
  });
  restoreButton.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    revision++;
    syncControls();
    try {
      const saved = await loadProfile(SAVED_KEY);
      if (!saved) { storageStatus.textContent = 'Chưa thấy bản phổ đã lưu trên trình duyệt này.'; return; }
      entries = saved.entries;darkPool=saved.darkPool??null;
      held = true;
      setRange(RANGES.includes(saved.range) ? saved.range : range);
      enableProfiles({left:Boolean(entries.left), right:Boolean(entries.right)});
      show();
      showSaved(saved, 'Đã khôi phục');
      await persistLive();
    } finally { busy = false; syncControls(); }
  });
  importButton.addEventListener('click', () => { if (!busy) fileInput.click(); });
  fileInput.addEventListener('change', async () => {
    if (busy) return;
    busy = true;
    revision++;
    syncControls();
    let loaded = 0, skipped = 0;
    const shown = {};
    try {
      for (const file of fileInput.files) {
        try {
          const raw = JSON.parse(await file.text());
          const name = raw.symbol === 'SPX' ? 'left' : 'right';
          if (mergeProfile(name, normalize(raw, name, reference(name)))) { loaded++; shown[name] = true; }
          else skipped++;
        } catch { skipped++; }
      }
      if (loaded) { held = false; enableProfiles(shown); show(); }
      storageStatus.textContent = 'Đã nạp ' + loaded + ' tệp. Bỏ qua ' + skipped + ' tệp cũ hoặc sai loại.';
      if (loaded) await persistLive();
    } finally { fileInput.value = ''; busy = false; syncControls(); }
  });
  remember.addEventListener('change', async () => {
    if (remember.checked || credentialBusy) return;
    credentialBusy = true;
    remember.disabled = true;
    try {
      await keyReady;
      await profileStore(CREDENTIAL_KEY, null);
      savedCredential = '';
      showKey();
    } catch {
      remember.checked = true;
      keyStatus.textContent = 'Chưa xóa được khóa đã lưu.';
    } finally { credentialBusy = false; remember.disabled = false; }
  });
  function dailyBudget(time) {
    const {day} = ny(time);
    const disk = readLocal(BUDGET_KEY, {});
    const count = Math.max(disk.day === day ? Number(disk.count) || 0 : 0, localBudget.day === day ? localBudget.count : 0);
    return {day, count};
  }
  function chargeScheduledRequest() {
    const budget = dailyBudget(Date.now());
    if (budget.count >= AUTO_LIMIT) throw Error('Thiết bị đã dùng đủ 42 lượt tự động trong phiên.');
    localBudget = {...budget, count:budget.count + 1};
    writeLocal(BUDGET_KEY, localBudget);
  }
  function exclusive(task) {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request(STATE_KEY + ':batch', {ifAvailable:true}, lock => lock ? task() : false) : task();
  }
  function dueSlot(now) {
    const {day, minute} = ny(now);
    if (!isUsMarketTradingDay(day) || minute >= closeMinute(day) || minute >= GEX_SLOTS.at(-1) + 20) return '';
    const slot = GEX_SLOTS.filter(item => item <= minute).at(-1);
    return slot ? day + '/' + slot : '';
  }

  async function runApi(names, slot = '') {
    if (busy || credentialBusy) return;
    const manual = !slot,onlyDark=names.length===1&&names[0]==='dark',autoDark=onlyDark&&!manual;
    if (Date.now() < cooldown()) {
      if (manual) callStatus.textContent = rateLimitMessage();
      return;
    }
    busy = true;
    revision++;
    syncControls();
    const typed = manual ? keyInput.value.trim() : '';
    let accepted = false;
    try {
      const ran = await exclusive(async () => {
        await keyReady;
        const key = typed || savedCredential;
        if (!key) {
          if (manual) throw Error('Dán khóa API Tradytics để gọi GEX.');
          return true;
        }
        if (!manual) {
          if(held||document.hidden||Date.now()<cooldown())return true;
          if(autoDark){
            const plan=darkPlan();
            if(!plan.auto||slot!=='dark:'+plan.day||darkPool?.date===plan.source||(lastDarkSlot===slot||readLocal(DARK_AUTO_KEY,'')===slot))return true;
            lastDarkSlot=slot;writeLocal(DARK_AUTO_KEY,slot);
          }else{
            if(dueSlot(Date.now())!==slot||lastSlot===slot||readLocal(AUTO_KEY,'')===slot||dailyBudget(Date.now()).count>=AUTO_LIMIT)return true;
            lastSlot=slot;writeLocal(AUTO_KEY,slot);
          }
        }
        callStatus.textContent = (manual ? 'Đang gọi ' : 'Đang gọi theo lịch ') +
          (onlyDark?'Dark Pool 5 phiên…':names.length === 2 ? 'hai phổ GEX…' : PROFILES[names[0]].label + '…');
        const results = [], shown = {};
        if(onlyDark){
          const plan=darkPlan();
          const raw=await request('darkpool/levels',{symbol:'SPY',date:plan.source,window:DP_WINDOW,limit:200},key,'Dark Pool',response=>{accepted ||= Boolean(response?.ok);showUsage();},autoDark?()=>{}:undefined);
          darkPool=parseDark(raw,plan.source,Date.now());
          if(manual)held=false;
          show();await persistLive();callStatus.textContent='Đã nạp Dark Pool SPY 5 phiên · đến '+darkPool.date+' · 1 lượt API.';return true;
        }
        for (const name of names) {
          let result;
          try {
            const profile = await fetchGex(name, key, reference(name), response => {
              accepted ||= Boolean(response?.ok);
              showUsage();
            }, manual ? undefined : chargeScheduledRequest);
            result = mergeProfile(name, profile) ? 'đã nạp bản mới' : 'đang giữ bản mới nhất';
            shown[name] = true;
          } catch (error) {
            result = (error?.message ?? 'chưa tải được') + ' · giữ phổ hiện có';
          }
          results.push(PROFILES[name].label + ' · ' + result);
        }
        if (Object.keys(shown).length) {
          if (manual) { held = false; enableProfiles(shown); }
          show();
          await persistLive();
        }
        callStatus.textContent = results.join(' | ');
        return true;
      });
      if (!ran && manual) callStatus.textContent = 'Tab khác đang gọi API. Hãy chờ lượt đó hoàn tất.';
    } catch (error) {
      callStatus.textContent = (error?.message ?? 'Không gọi được GEX.') + ' Giữ phổ hiện có.';
    } finally {
      if (manual && accepted && typed && remember.checked && typed !== savedCredential) {
        credentialBusy = true;
        remember.disabled = true;
        try {
          await rememberApiKey(typed);
          savedCredential = typed;
          showKey();
          if (keyInput.value.trim() === typed) keyInput.value = '';
        } catch {
          keyStatus.textContent = 'Chưa lưu được khóa mã hóa. Bạn vẫn có thể dùng khóa đã dán trong tab này.';
        } finally { credentialBusy = false; remember.disabled = false; }
      }
      busy = false;
      syncControls();
      showUsage();
    }
  }
  darkButton.addEventListener('click',()=>void runApi(['dark']));
  callButton.addEventListener('click', () => {
    const selected = scopeInput.value;
    void runApi(selected === 'pair' ? ['left','right'] : [selected]);
  });

  async function loadPublicFiles() {
    if (held || (entries.left && entries.right)) return;
    const ticket = revision;
    const dataDir = new URL('./data/', import.meta.url);
    try {
      const response = await fetch(new URL('gex-local-manifest.json', dataDir),
        {cache:'no-store', signal:AbortSignal.timeout(8000)});
      if (!response.ok) return;
      const files = (await response.json()).files ?? {};
      const candidates = [['left', files.spx0dte ?? files.gex], ['right', files.spy0dte ?? files.right]];
      for (const [name,file] of candidates) {
        if (typeof file !== 'string' || !/^[-\w]+\.json$/.test(file)) continue;
        try {
          const result = await fetch(new URL(file, dataDir), {cache:'no-store', signal:AbortSignal.timeout(8000)});
          if (!result.ok) continue;
          const profile = normalize(await result.json(), name, reference(name));
          if (revision !== ticket || busy || held) return;
          if (mergeProfile(name, profile)) { show(); await persistLive(); }
        } catch {}
      }
    } catch {}
  }
  function tick() {
    showUsage();
    const now = Date.now();
    const budget = dailyBudget(now);
    const planned = gexScheduleStatus(now);
    showFreshness(planned.expected);
    const hours = planned.count ? 'Lịch chung ' + scheduleTime.format(planned.first) + '–' +
      scheduleTime.format(planned.last) + ' giờ VN · ' + planned.count + ' mốc' : 'Hôm nay thị trường Mỹ nghỉ';
    const text = hours + ' · ' + budget.count + '/' + AUTO_LIMIT +
      ' lượt GEX tự động · Dark Pool tối đa 1 · tổng '+AUTO_TOTAL+'/50 lượt/ngày. Cần mở tab và lưu khóa.' +
      (held ? ' Đang tạm dừng lịch để giữ bản khôi phục.' : '');
    if (schedule.textContent !== text) schedule.textContent = text;
    if (document.hidden || held || busy || credentialBusy || !savedCredential || Date.now() < cooldown()) return;
    const slot = dueSlot(now);
    if (slot && lastSlot !== slot && readLocal(AUTO_KEY, '') !== slot && budget.count < AUTO_LIMIT) {
      void runApi(['left','right'], slot);return;
    }
    const dpPlan=darkPlan(now),darkSlot='dark:'+dpPlan.day;
    if(dpPlan.auto&&darkPool?.date!==dpPlan.source&&lastDarkSlot!==darkSlot&&readLocal(DARK_AUTO_KEY,'')!==darkSlot)void runApi(['dark'],darkSlot);
  }
  if (restoreVisibility && held) enableProfiles({left:Boolean(entries.left), right:Boolean(entries.right)});
  if (backup) showSaved(backup, 'Có bản phổ đã lưu');
  else storageStatus.textContent = initial ? 'Đã mở phổ gần nhất trên thiết bị.' : 'Chưa có bản phổ đã lưu.';
  show();
  tick();
  void loadPublicFiles();
  setInterval(tick, 5000);
  document.addEventListener('visibilitychange', tick);
  for (const event of ['pageshow','focus','online']) globalThis.addEventListener(event, tick);
  return {captureSetup: () => ({range:Number(rangeSelect.value), scope:scopeInput.value, remember:remember.checked})};
}
