'use strict';
const COPYRIGHT = '© 2026 م: أحمد كريم · حقوق تصميم وتطوير التطبيق محفوظة';
const MUSHAF = 'https://raw.githubusercontent.com/quran-ws/quran-svg/ad3dfc17a2853635e3ed566ebce9f6d3cad8d478/mushafs/hafs/kfqc/svg/';
const API = 'https://www.mp3quran.net/api/v3/';
const CITIES = {'القاهرة':[30.0444,31.2357],'الجيزة':[30.0131,31.2089],'الإسكندرية':[31.2001,29.9187],'المنصورة':[31.0409,31.3785],'طنطا':[30.7865,31.0004],'الزقازيق':[30.5877,31.502],'دمياط':[31.4175,31.8144],'بورسعيد':[31.2653,32.3019],'الإسماعيلية':[30.5965,32.2715],'السويس':[29.9668,32.5498],'الفيوم':[29.3084,30.8428],'بني سويف':[29.0661,31.0994],'المنيا':[28.1099,30.7503],'أسيوط':[27.1809,31.1837],'سوهاج':[26.5591,31.6948],'قنا':[26.1551,32.716],'الأقصر':[25.6872,32.6396],'أسوان':[24.0889,32.8998],'الغردقة':[27.2579,33.8116],'مرسى مطروح':[31.3543,27.2373],'مكة المكرمة':[21.4225,39.8262],'المدينة المنورة':[24.4672,39.6111],'الرياض':[24.7136,46.6753]};
const HERE = 'موقعي الحالي';
const METHODS = {'الهيئة المصرية العامة للمساحة':'Egyptian','أم القرى':'UmmAlQura','رابطة العالم الإسلامي':'MuslimWorldLeague','كراتشي':'Karachi','دبي':'Dubai','الكويت':'Kuwait','قطر':'Qatar','أمريكا الشمالية':'NorthAmerica'};
const PRAYERS = ['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'];
const MONTHS = ['محرم','صفر','ربيع الأول','ربيع الآخر','جمادى الأولى','جمادى الآخرة','رجب','شعبان','رمضان','شوال','ذو القعدة','ذو الحجة'];
const JUZ = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
const PHRASES = ['سبحان الله','الحمد لله','الله أكبر','لا إله إلا الله','أستغفر الله','اللهم صلِّ على محمد'];

const $ = (s) => document.querySelector(s);
const view = $('#view');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const json = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); };
function on(sel, fn) { view.querySelectorAll(sel).forEach((el) => { el.onclick = () => fn(el); }); }

/* ---------- prayer times, date and qibla ---------- */
const city = () => { const c = store.get('city', 'القاهرة'); return (c === HERE && store.get('here')) || CITIES[c] ? c : 'القاهرة'; };
const coords = () => (city() === HERE ? store.get('here') : CITIES[city()]);
function timesFor(date) {
  const params = adhan.CalculationMethod[METHODS[store.get('method', Object.keys(METHODS)[0])] || 'Egyptian']();
  if (store.get('hanafi', false)) params.madhab = adhan.Madhab.Hanafi;
  const [lat, lng] = coords();
  const t = new adhan.PrayerTimes(new adhan.Coordinates(lat, lng), date, params);
  return [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d, i) => new Date(d.getTime() + store.get('offset' + i, 0) * 60000));
}
function nextPrayer(now = new Date()) {
  for (let day = 0; day < 2; day++) {
    const t = timesFor(new Date(now.getFullYear(), now.getMonth(), now.getDate() + day));
    for (let i = 0; i < t.length; i++) if (i !== 1 && t[i] > now) return { i, time: t[i] };
  }
  return { i: 0, time: now };
}
const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'ص' : 'م'}`;
const remaining = (d) => { const m = Math.max(0, Math.floor((d - new Date()) / 60000)); return `متبقي ${Math.floor(m / 60)} ساعة و ${m % 60} دقيقة`; };
function hijri(date) {
  const div = (a, b) => Math.floor(a / b);
  const days = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  let l = days + 2440588 - 1948440 + 10632;
  const n = div(l - 1, 10631); l = l - 10631 * n + 354;
  const j = div(10985 - l, 5316) * div(50 * l, 17719) + div(l, 5670) * div(43 * l, 15238);
  l = l - div(30 - j, 15) * div(17719 * j, 50) - div(j, 16) * div(15238 * j, 43) + 29;
  const m = div(24 * l, 709);
  return { y: 30 * n + j - 30, m, d: l - div(709 * m, 24) };
}
const shifted = (date) => hijri(new Date(date.getFullYear(), date.getMonth(), date.getDate() + store.get('shift', 0)));
function qiblaBearing(lat, lng) {
  const rad = Math.PI / 180, k = 21.4225 * rad, delta = (39.8262 - lng) * rad;
  return (Math.atan2(Math.sin(delta), Math.cos(lat * rad) * Math.tan(k) - Math.sin(lat * rad) * Math.cos(delta)) / rad + 360) % 360;
}

/* ---------- banner, khatma plan and word matching ---------- */
function banner(text) {
  let b = $('#banner');
  if (!b) { b = document.createElement('div'); b.id = 'banner'; document.body.append(b); }
  b.textContent = text; b.hidden = false;
  clearTimeout(banner.t); banner.t = setTimeout(() => { b.hidden = true; }, 20000);
  b.onclick = () => { b.hidden = true; };
}
const day0 = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const khatma = {
  get on() { return !!store.get('kStart'); },
  get days() { return store.get('kDays', 30); },
  get page() { return store.get('kPage', 0); },
  get done() { return this.page >= 604; },
  get day() { return Math.min(this.days, Math.max(1, Math.round((day0() - day0(new Date(store.get('kStart')))) / 86400000) + 1)); },
  get target() { return Math.min(604, Math.max(1, Math.ceil(604 * this.day / this.days))); },
  begin(days) { store.set('kDays', days); store.set('kPage', 0); store.set('kStart', day0().toISOString()); },
  reached(p) { if (this.on && p > this.page && p <= this.page + 2) store.set('kPage', p); },
  stop(completed) { if (completed) store.set('kDone', store.get('kDone', 0) + 1); store.remove?.('kStart'); try { localStorage.removeItem('kStart'); localStorage.removeItem('kPage'); } catch {} },
};
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g;
function normWord(w) {
  w = w.replace(MARKS, '');
  for (const [a, b] of Object.entries({ 'ٱ': 'ا', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ی': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي' })) w = w.split(a).join(b);
  return w.split('ء').join('').trim();
}
function editDistance(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) r[j] = Math.min(Math.min(r[j - 1], p[j]) + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = r;
  }
  return p[b.length];
}
function similar(a, b) {
  if (a === b) return true;
  const longest = Math.max(a.length, b.length);
  if (longest < 5 || Math.abs(a.length - b.length) > 1) return false;
  return editDistance(a, b) <= (longest >= 9 ? 2 : 1);
}
/* 'c' correct, 'w' wrong, 'p' not recited yet. Words skipped before the last recited one are wrong. */
function judge(expected, spoken) {
  const n = expected.length, m = spoken.length;
  const l = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) l[i][j] = similar(expected[i], spoken[j]) ? l[i + 1][j + 1] + 1 : Math.max(l[i + 1][j], l[i][j + 1]);
  const hit = Array(n).fill(false);
  let last = -1, i = 0, j = 0;
  while (i < n && j < m) {
    if (similar(expected[i], spoken[j])) { hit[i] = true; last = i; i++; j++; }
    else if (l[i + 1][j] >= l[i][j + 1]) i++; else j++;
  }
  return expected.map((_, k) => (k > last ? 'p' : hit[k] ? 'c' : 'w'));
}
let quranData;
const loadQuran = async () => (quranData ||= await json('data/quran.json'));
let voiceStop = null;

/* ---------- pages ---------- */
const pages = {};

pages.home = async () => {
  const p = nextPrayer(), h = shifted(new Date());
  const tiles = [['menu_book','المصحف','mushaf'],['headphones','التلاوات','audio'],['access_time','المواقيت','prayer'],['flag','ختمتي','khatma'],['mic','تسميع صوتي','voice'],['bookmark_border','التسميع','tasmee'],['download','التنزيلات','downloads'],['wb_twilight','الأذكار','adhkar'],['format_quote','الأحاديث','hadith'],['touch_app','المسبحة','tasbih'],['explore','القبلة','qibla'],['calendar_month','التقويم','calendar'],['settings','الإعدادات','settings']];
  view.innerHTML = `<div class="greet"><b>السلام عليكم</b><small>نسأل الله أن يجعل يومك مباركًا</small></div>
    <div class="hero"><div class="gold">الصلاة القادمة</div><strong>${PRAYERS[p.i]}</strong><div class="cd" id="cd" dir="ltr"></div><small>${clock(p.time)} · ${h.d} ${MONTHS[h.m - 1]} ${h.y} هـ · ${esc(city())} · الشروق ${clock(timesFor(new Date())[1])}</small><br><button class="btn gold-btn" data-go="prayer">مواقيت أكثر</button></div>
    <div class="strip">${timesFor(new Date()).map((t, i) => (i === 1 ? '' : `<div class="${i === p.i ? 'next' : ''}"><b>${PRAYERS[i]}</b><br>${clock(t).replace(/ [صم]$/, '')}</div>`)).join('')}</div>
    ${store.get('lastPage') ? `<div class="cont"><button class="btn dark" data-go="mushaf/${store.get('lastPage')}">تابع</button><span><small>متابعتك للقرآن</small><br><b>صفحة ${store.get('lastPage')}</b></span></div>` : ''}
    <div class="grid">${tiles.map(([i, l, r]) => `<button class="card" data-go="${r}"><span class="ic">${icon(i)}</span>${l}</button>`).join('')}</div>
    <div id="daily"></div><p class="foot">${COPYRIGHT}</p>`;
  const tick = () => { const e = $('#cd'); if (!e) return; const ms = Math.max(0, p.time - new Date()), z = (n) => String(n).padStart(2, '0'); e.textContent = `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)}`; };
  tick(); clearInterval(pages.home.t); pages.home.t = setInterval(tick, 1000);
  on('[data-go]', (el) => {
    if (el.dataset.go !== 'tasmee') { location.hash = el.dataset.go; return; }
    tasmee = true;
    location.hash = 'mushaf/' + store.get('lastPage', 1);
  });
  const all = await json('data/nawawi.json');
  const daily = $('#daily');
  if (daily) daily.innerHTML = `<div class="card"><b class="gold">حديث اليوم</b><p class="am">${esc(all[Math.floor(Date.now() / 86400000) % all.length].text)}</p></div>`;
};

pages.mushaf = async (arg) => {
  if (arg) return mushafPage(Number(arg));
  const surahs = await json('data/surahs.json');
  const last = store.get('lastPage'), marks = store.get('marks', []);
  const row = (label, page) => `<button class="card list row" data-page="${page}"><span>${label}</span><small>صفحة ${page}</small></button>`;
  view.innerHTML = ('caches' in window ? '<p style="text-align:center;margin-bottom:10px"><button class="btn" id="all"></button></p>' : '')
    + (last ? `<p style="text-align:center;margin-bottom:10px"><button class="btn" data-page="${last}">متابعة القراءة · صفحة ${last}</button></p>` : '')
    + marks.map((p) => row('علامة', p)).join('')
    + `<select id="juz"><option value="">انتقل إلى جزء…</option>${JUZ.map((p, i) => `<option value="${p}">الجزء ${i + 1}</option>`).join('')}</select>`
    + surahs.map(([n, name, page]) => row(`${n}. سورة ${name}`, page)).join('');
  on('[data-page]', (el) => { location.hash = 'mushaf/' + el.dataset.page; });
  $('#juz').onchange = (e) => { if (e.target.value) location.hash = 'mushaf/' + e.target.value; };
  if ($('#all')) {
    $('#all').onclick = saveAllPages;
    if (!savingPages) pagesDone = await savedPages();
    showPages();
  }
};

/* Pages are fetched as text: the host serves SVG as plain text, which <img> refuses. */
const pageLink = (n) => MUSHAF + String(n).padStart(3, '0') + '.svg';
/* Saved pages are compressed when the browser can, about a quarter of the size. */
const canZip = 'CompressionStream' in window;
async function pageText(n) {
  const url = pageLink(n);
  const cache = 'caches' in window ? await caches.open('mushaf') : null;
  const saved = cache && await cache.match(url);
  if (saved) return saved.headers.get('x-zip') ? new Response(saved.body.pipeThrough(new DecompressionStream('gzip'))).text() : saved.text();
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status);
  const text = await response.text();
  if (cache) {
    const body = canZip ? await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : text;
    await cache.put(url, new Response(body, { headers: canZip ? { 'x-zip': '1' } : {} }));
  }
  return text;
}
const pageBlob = async (n) => new Blob([await pageText(n)], { type: 'image/svg+xml' });

let savingPages = false, pagesDone = 0;
const savedPages = async () => ('caches' in window ? (await (await caches.open('mushaf')).keys()).length : 0);
function showPages() {
  const b = $('#all'); if (!b) return;
  b.textContent = savingPages ? `إيقاف · ${pagesDone} من 604` : pagesDone >= 604 ? 'المصحف كله محفوظ ✓' : `تنزيل المصحف للقراءة بدون نت (${pagesDone} من 604)`;
}
async function saveAllPages() {
  if (savingPages) { savingPages = false; return; }
  savingPages = true;
  navigator.storage?.persist?.();
  try {
    pagesDone = 0;
    for (let n = 1; n <= 604 && savingPages; n++) { await pageText(n); pagesDone = n; showPages(); }
  } catch { alert('توقف التنزيل. تحقق من الإنترنت والمساحة ثم أعد المحاولة.'); }
  savingPages = false;
  pagesDone = await savedPages();
  showPages();
}
/* Draws the page dark-on-white and hands it to the share sheet (save to Photos) or downloads it. */
async function savePageImage(n) {
  const W = 1380, H = Math.round(W * 550 / 345);
  const svg = (await pageText(n)).replace('<svg ', `<svg width="${W}" height="${H}" `);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const file = new File([blob], `quran-page-${String(n).padStart(3, '0')}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
  } finally { URL.revokeObjectURL(url); }
}
let pageUrl;
let tasmee = false;
async function mushafPage(n) {
  n = Math.min(604, Math.max(1, n || 1));
  store.set('lastPage', n);
  khatma.reached(n);
  const marked = () => store.get('marks', []).includes(n);
  let revealed = 0;
  view.innerHTML = `<div class="row"><button id="prev">${icon('chevron_right')} السابقة</button><button id="mark">${icon(marked() ? 'bookmark' : 'bookmark_border')} ${n}</button><button id="next">التالية ${icon('chevron_left')}</button></div><p style="text-align:center;margin:8px"><button class="btn" id="tasmee">${tasmee ? 'إنهاء التسميع' : 'التسميع'}</button> <button class="btn" id="img">حفظ كصورة</button></p>
    <div class="row" id="tools"${tasmee ? '' : ' hidden'}><button id="hide">أخفِ سطر</button><button class="btn" id="show">اكشف سطر</button><button id="showAll">اكشف الكل</button></div>
    <div class="page" id="page"><p class="foot">جارٍ التحميل…</p></div>`;
  const go = (p) => { if (p >= 1 && p <= 604) location.replace('#mushaf/' + p); };
  $('#prev').onclick = () => go(n - 1);
  $('#next').onclick = () => go(n + 1);
  $('#mark').onclick = () => { const m = store.get('marks', []); store.set('marks', marked() ? m.filter((x) => x !== n) : [...m, n]); mushafPage(n); };
  const box = $('#page');
  /* Every page has 15 equal lines, so the cover moves down one fifteenth at a time. */
  const reveal = (k) => {
    revealed = Math.max(0, Math.min(15, k));
    const cover = box.querySelector('.cover');
    if (cover) { cover.style.top = `${(revealed / 15) * 100}%`; cover.hidden = revealed === 15; }
    $('#showAll').textContent = revealed === 15 ? 'غطِّ الكل' : 'اكشف الكل';
  };
  $('#show').onclick = () => reveal(revealed + 1);
  $('#hide').onclick = () => reveal(revealed - 1);
  $('#showAll').onclick = () => reveal(revealed === 15 ? 0 : 15);
  $('#tasmee').onclick = () => { tasmee = !tasmee; mushafPage(n); };
  $('#img').onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await savePageImage(n); } catch (err) { if (err?.name !== 'AbortError') banner('تعذّر حفظ الصورة.'); }
    b.disabled = false;
  };
  let x = null;
  box.ontouchstart = (e) => { x = e.touches.length === 1 ? e.touches[0].clientX : null; };
  box.ontouchend = (e) => { if (x === null) return; const dx = e.changedTouches[0].clientX - x; if (Math.abs(dx) > 70) go(n + (dx > 0 ? 1 : -1)); };
  try {
    const blob = await pageBlob(n);
    if (!box.isConnected) return;
    if (pageUrl) URL.revokeObjectURL(pageUrl);
    pageUrl = URL.createObjectURL(blob);
    box.innerHTML = `<img src="${pageUrl}" alt="صفحة ${n} من المصحف">` + (tasmee ? '<button class="cover">سمّع، ثم المس لتكشف السطر</button>' : '');
    if (tasmee) { box.querySelector('.cover').onclick = () => reveal(revealed + 1); reveal(revealed); }
  } catch { box.innerHTML = '<p class="foot">هذه الصفحة تحتاج إلى الإنترنت في أول مرة.</p>'; }
}

let catalog;
async function loadCatalog() {
  if (catalog) return catalog;
  let saved = store.get('catalog');
  if (!saved) {
    const [r, s] = await Promise.all([json(API + 'reciters?language=ar'), json(API + 'suwar?language=ar')]);
    saved = {
      reciters: r.reciters.flatMap((x) => x.moshaf.map((m) => ({ id: `${x.id}-${m.id}`, name: x.name, moshaf: m.name, server: m.server, surahs: m.surah_list.split(',').map(Number).filter(Boolean) }))),
      names: Object.fromEntries(s.suwar.map((x) => [x.id, x.name.trim()])),
    };
    store.set('catalog', saved);
  }
  return (catalog = saved);
}
const audio = $('#audio');
let queue, audioUrl;
const track = (r, s) => r.server.replace(/\/?$/, '/') + String(s).padStart(3, '0') + '.mp3';
async function play(reciter, surah, list = reciter.surahs) {
  queue = { reciter, surah, list };
  const url = track(reciter, surah);
  const saved = 'caches' in window && await (await caches.open('audio')).match(url);
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = saved ? URL.createObjectURL(await saved.blob()) : null;
  audio.src = audioUrl || url;
  $('#now').textContent = `سورة ${catalog.names[surah] || surah} · ${reciter.name}`;
  $('#player').hidden = false;
  audio.play().catch(() => {});
}
audio.onended = () => {
  if (!queue) return;
  const next = queue.list[queue.list.indexOf(queue.surah) + 1];
  if (next) play(queue.reciter, next, queue.list);
};

pages.audio = async (arg) => {
  let data;
  try { data = await loadCatalog(); } catch { view.innerHTML = '<p class="foot">تعذّر تحميل قائمة القراء. تحتاج إلى الإنترنت في أول مرة.</p>'; return; }
  const reciter = data.reciters.find((r) => r.id === arg);
  if (reciter) {
    view.innerHTML = `<div class="card"><b>${esc(reciter.name)}</b><div>${esc(reciter.moshaf)}</div><button class="btn" id="allSurahs">تنزيل كل السور</button></div>` + reciter.surahs.map((s) => `<div class="card row"><button class="list" data-play="${s}">${s}. سورة ${esc(data.names[s] || s)}</button><button data-save="${s}" aria-label="حفظ للاستماع بدون إنترنت">${icon('download')}</button></div>`).join('');
    on('[data-play]', (el) => play(reciter, Number(el.dataset.play)));
    $('#allSurahs').onclick = async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        const cache = await caches.open('audio');
        navigator.storage?.persist?.();
        let done = 0;
        for (const s of reciter.surahs) {
          if (!button.isConnected) return; // leaving the page stops the download
          if (!await cache.match(track(reciter, s))) await cache.add(track(reciter, s));
          const one = view.querySelector(`[data-save="${s}"]`);
          if (one) one.innerHTML = icon('check');
          button.textContent = `${++done} من ${reciter.surahs.length}`;
        }
        button.textContent = 'كل السور محفوظة ✓';
      } catch { button.disabled = false; button.textContent = 'تنزيل كل السور'; alert('توقف التنزيل. تحقق من الإنترنت والمساحة.'); }
    };
    on('[data-save]', async (el) => {
      el.disabled = true; el.textContent = '…';
      try { await (await caches.open('audio')).add(track(reciter, el.dataset.save)); el.innerHTML = icon('check'); }
      catch { el.disabled = false; el.innerHTML = icon('download'); alert('تعذّر حفظ السورة على هذا الجهاز.'); }
    });
    const cache = 'caches' in window && await caches.open('audio');
    if (cache) for (const el of view.querySelectorAll('[data-save]')) if (await cache.match(track(reciter, el.dataset.save))) el.innerHTML = icon('check');
    return;
  }
  view.innerHTML = '<p style="text-align:center;margin-bottom:8px"><button class="btn" onclick="location.hash=\'downloads\'">التنزيلات</button></p><input type="search" id="q" placeholder="ابحث عن قارئ"><div id="list"></div><p class="foot">المصدر: mp3quran.net</p>';
  const draw = (q) => {
    $('#list').innerHTML = data.reciters.filter((r) => r.name.includes(q)).map((r) => `<button class="card list" data-r="${r.id}">${esc(r.name)}<br><small>${esc(r.moshaf)} · ${r.surahs.length} سورة</small></button>`).join('');
    on('[data-r]', (el) => { location.hash = 'audio/' + el.dataset.r; });
  };
  $('#q').oninput = (e) => draw(e.target.value.trim());
  draw('');
};

pages.khatma = () => {
  const k = khatma;
  if (!k.on) {
    let days = 30;
    view.innerHTML = `<div class="card">ابدأ ختمة جديدة. اختر في كم يوم تريد أن تختم:<p>${[7, 10, 15, 30, 60].map((d) => `<button class="btn${d === days ? '' : ' alt'}" data-d="${d}">${d} يوم</button>`).join(' ')}</p><p id="perday"></p><button class="btn" id="begin">ابدأ الختمة</button></div>${store.get('kDone', 0) ? `<p class="foot">ختمات أتممتها: ${store.get('kDone')}</p>` : ''}`;
    const show = () => { $('#perday').textContent = `الورد اليومي: ${Math.ceil(604 / days)} صفحة تقريبًا`; view.querySelectorAll('[data-d]').forEach((b) => b.classList.toggle('alt', Number(b.dataset.d) !== days)); };
    on('[data-d]', (el) => { days = Number(el.dataset.d); show(); });
    show();
    $('#begin').onclick = () => { k.begin(days); pages.khatma(); };
    return;
  }
  if (k.done) {
    view.innerHTML = '<div class="card"><b>أتممت الختمة. تقبّل الله منك.</b></div><p style="text-align:center"><button class="btn" id="again">ابدأ ختمة جديدة</button></p>';
    $('#again').onclick = () => { k.stop(true); pages.khatma(); };
    return;
  }
  const left = Math.max(0, k.target - k.page);
  view.innerHTML = `<div class="card">اليوم ${k.day} من ${k.days}<progress max="604" value="${k.page}" style="width:100%"></progress>قرأت ${k.page} من 604 صفحة<hr>هدف اليوم: الوصول إلى صفحة ${k.target}<br>${left ? `المتبقي اليوم: ${left} صفحة` : 'أتممت ورد اليوم'}</div>
    <p style="text-align:center"><button class="btn" data-go="${k.page + 1}">اقرأ من صفحة ${k.page + 1}</button> <button class="btn alt" id="mark">سجّلت ورد اليوم</button> <button class="btn alt" id="stop">إنهاء الختمة</button></p>
    <p class="foot">يتقدّم التقدّم تلقائيًا كلما قرأت صفحات المصحف بالترتيب.</p>`;
  on('[data-go]', (el) => { location.hash = 'mushaf/' + el.dataset.go; });
  $('#mark').onclick = () => { store.set('kPage', Math.max(k.page, k.target)); pages.khatma(); };
  $('#stop').onclick = () => { if (confirm('إنهاء هذه الختمة؟')) { k.stop(false); pages.khatma(); } };
};

pages.voice = async () => {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let q;
  try { q = await loadQuran(); } catch { view.innerHTML = '<p class="foot">تعذّر فتح نص القرآن.</p>'; return; }
  view.innerHTML = `<div class="card">اختر الموضع الذي ستسمّعه ثم اقرأ من حفظك. الكلمات تظهر وأنت تقرأ.</div>
    <select id="vs">${q.names.map((n, i) => `<option value="${i}">${i + 1}. سورة ${esc(n)}</option>`).join('')}</select>
    <select id="vf"></select><select id="vc">${[1, 2, 3, 5, 7, 10].map((c) => `<option value="${c}"${c === 3 ? ' selected' : ''}>${c} آيات</option>`).join('')}</select>
    <p style="text-align:center"><button class="btn" id="vgo">${icon('mic')} ابدأ التسميع</button></p>
    ${Rec ? '' : '<p class="foot">هذا المتصفح لا يدعم التعرّف على الصوت. جرّب Chrome على الأندرويد.</p>'}
    <p class="foot">التعرّف على الصوت العربي مساعد وليس حكمًا: قد يخطئ في فهم كلمة قلتها صحيحة، فراجع المصحف عند الشك. يحتاج إلى الإنترنت، ولا يصحّح التجويد. على Safari قد لا يعمل أو يكون ضعيف الدقة.</p>`;
  const fill = () => { $('#vf').innerHTML = q.ayahs[$('#vs').value].map((_, i) => `<option value="${i}">من آية ${i + 1}</option>`).join(''); };
  $('#vs').onchange = fill; fill();
  $('#vgo').onclick = () => {
    if (!Rec) return banner('هذا المتصفح لا يدعم التعرّف على الصوت.');
    const from = Number($('#vf').value), count = Number($('#vc').value);
    const text = q.ayahs[$('#vs').value].slice(from, from + count).join(' ');
    const shown = [], expected = [];
    for (const w of text.split(/\s+/)) { const n = normWord(w); if (n) { shown.push(w); expected.push(n); } }
    voiceSession(Rec, shown, expected);
  };
};

function voiceSession(Rec, shown, expected) {
  let base = '', current = '', listening = true, ended = false, peek = false, rec, note = '';
  const spoken = () => `${base} ${current}`.split(/\s+/).map(normWord).filter(Boolean);
  const draw = () => {
    const j = judge(expected, spoken());
    const c = (s) => j.filter((x) => x === s).length;
    view.innerHTML = `<div class="words">${shown.map((w, i) => j[i] === 'c' ? `<span class="w ok">${esc(w)}</span>` : j[i] === 'w' ? `<span class="w bad">${esc(w)}</span>` : (peek || ended) ? `<span class="w ${ended ? 'miss' : ''}">${esc(w)}</span>` : `<span class="w hide">${'•'.repeat(Math.min(6, Math.max(2, expected[i].length)))}</span>`).join(' ')}</div>
      <p class="foot" id="vnote">${note}</p><p style="text-align:center">صحيح ${c('c')} · أخطاء ${c('w')} · متبقي ${c('p')}</p>
      <p style="text-align:center">${ended ? '' : `<button class="btn" id="vstop">${listening ? 'انتهيت' : 'تابع'}</button> `}<button class="btn alt" id="vpeek">${peek ? 'أخفِ' : 'أظهر النص'}</button> <button class="btn alt" id="vnew">من جديد</button></p>`;
    $('#vpeek').onclick = () => { peek = !peek; draw(); };
    $('#vnew').onclick = () => { stop(); pages.voice(); };
    if ($('#vstop')) $('#vstop').onclick = () => { if (listening) { stop(); ended = true; draw(); } else { listening = true; start(); draw(); } };
  };
  const start = () => {
    rec = new Rec(); rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => { current = [...e.results].map((r) => r[0].transcript).join(' '); draw(); };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { listening = false; note = 'لم يتم السماح باستخدام الميكروفون.'; draw(); } };
    rec.onend = () => { base = `${base} ${current}`.trim(); current = ''; if (listening) { try { start(); } catch {} } };
    try { rec.start(); } catch { note = 'تعذّر تشغيل الميكروفون.'; }
  };
  const stop = () => { listening = false; voiceStop = null; try { rec?.stop(); } catch {} };
  voiceStop = stop;
  draw(); start();
}

pages.downloads = async () => {
  const empty = '<p class="foot">لا توجد تنزيلات بعد. افتح التلاوات واختر القارئ ثم اضغط علامة التنزيل.</p>';
  if (!('caches' in window)) { view.innerHTML = empty; return; }
  const cache = await caches.open('audio');
  const urls = new Set((await cache.keys()).map((r) => r.url));
  if (!urls.size) { view.innerHTML = empty; return; }
  let data;
  try { data = await loadCatalog(); } catch { view.innerHTML = empty; return; }
  const mine = data.reciters.map((r) => ({ r, saved: r.surahs.filter((s) => urls.has(track(r, s))) })).filter((x) => x.saved.length);
  view.innerHTML = mine.map(({ r, saved }, i) => `<div class="card"><b>${esc(r.name)}</b><div>${esc(r.moshaf)}</div></div>`
    + saved.map((s) => `<div class="card row"><button class="list" data-play="${i},${s}">${s}. سورة ${esc(data.names[s] || s)}</button><button data-file="${i},${s}" aria-label="حفظ في ملفات الهاتف">${icon('download')}</button><button data-del="${i},${s}" aria-label="حذف">${icon('delete')}</button></div>`).join('')).join('') || empty;
  const pick = (value) => { const [i, s] = value.split(',').map(Number); return { ...mine[i], s }; };
  on('[data-play]', (el) => { const { r, saved, s } = pick(el.dataset.play); play(r, s, saved); });
  on('[data-file]', async (el) => {
    const { r, s } = pick(el.dataset.file);
    const saved = await cache.match(track(r, s));
    if (!saved) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await saved.blob());
    a.download = `${String(s).padStart(3, '0')} ${data.names[s] || s} - ${r.name}.mp3`;
    document.body.append(a); a.click(); a.remove();
  });
  on('[data-del]', async (el) => { const { r, s } = pick(el.dataset.del); await cache.delete(track(r, s)); pages.downloads(); });
};

pages.prayer = () => {
  const t = timesFor(new Date()), p = nextPrayer(), c = city();
  const cityList = [...(store.get('here') ? [HERE] : []), ...Object.keys(CITIES)];
  const options = (list, sel) => list.map((x) => `<option${x === sel ? ' selected' : ''}>${x}</option>`).join('');
  view.innerHTML = `<div class="card">الصلاة القادمة: ${PRAYERS[p.i]}<br>${remaining(p.time)}</div>
    <p style="text-align:center;margin-bottom:8px"><button class="btn" id="locate">تحديد موقعي تلقائيًا</button></p>
    ${c === HERE ? '<p class="foot">يتحدّث موقعك تلقائيًا عند فتح التطبيق. اختيار مدينة يدويًا يوقف التحديث.</p>' : ''}
    <select id="city">${options(cityList, c)}</select><select id="method">${options(Object.keys(METHODS), store.get('method', Object.keys(METHODS)[0]))}</select>
    <label class="row card"><span>العصر على المذهب الحنفي</span><input type="checkbox" id="hanafi"${store.get('hanafi', false) ? ' checked' : ''}></label>
    ${t.map((time, i) => `<div class="card row"><span>${PRAYERS[i]}<br><small>${clock(time)}</small></span><span><button data-off="${i},1" aria-label="تأخير دقيقة">＋</button> <small>${store.get('offset' + i, 0)}</small> <button data-off="${i},-1" aria-label="تقديم دقيقة">－</button></span></div>`).join('')}
    <div class="card"><select id="sound">${Object.entries(SOUNDS()).map(([k, v]) => `<option value="${k}"${(store.get('sound', 'adhan') === k || (k === ADHANS[0].file && store.get('sound', 'adhan') === 'adhan')) ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select><button class="btn" id="test">جرّب الصوت</button> <button class="btn" id="arm">${armed ? 'إيقاف الأذان' : 'تفعيل الأذان'}</button><p><small>في نسخة الويب يُسمع الأذان فقط والتطبيق مفتوح على الشاشة.</small></p></div>`;
  $('#city').onchange = (e) => { store.set('city', e.target.value); pages.prayer(); };
  $('#method').onchange = (e) => { store.set('method', e.target.value); pages.prayer(); };
  $('#hanafi').onchange = (e) => { store.set('hanafi', e.target.checked); pages.prayer(); };
  on('[data-off]', (el) => { const [i, d] = el.dataset.off.split(',').map(Number); store.set('offset' + i, store.get('offset' + i, 0) + d); pages.prayer(); });
  $('#locate').onclick = () => {
    if (!navigator.geolocation) return alert('المتصفح لا يدعم تحديد الموقع.');
    navigator.geolocation.getCurrentPosition(
      (pos) => { store.set('here', [pos.coords.latitude, pos.coords.longitude]); store.set('city', HERE); pages.prayer(); },
      () => alert('تعذّر تحديد الموقع. اسمح للمتصفح بالوصول إليه أو اختر المدينة.'),
      { timeout: 30000 });
  };
  $('#sound').onchange = (e) => { store.set('sound', e.target.value); if (armed) unlockAdhan(); };
  $('#test').onclick = () => { unlockAdhan(); ring('هذا تنبيه تجريبي'); };
  $('#arm').onclick = () => { armed = !armed; if (armed) unlockAdhan(); else $('#adhan').pause(); pages.prayer(); };
};

/* Refreshes the position when the app is opened. Asks once; a city picked by hand is left alone. */
let locating = false;
function autoLocate() {
  const first = !store.get('city') && !store.get('asked');
  if (locating || !navigator.geolocation || (!first && city() !== HERE)) return;
  locating = true;
  store.set('asked', true);
  navigator.geolocation.getCurrentPosition((pos) => {
    locating = false;
    if (store.get('city') && city() !== HERE) return;
    const next = [pos.coords.latitude, pos.coords.longitude], old = store.get('here');
    if (city() === HERE && old && Math.abs(old[0] - next[0]) < 0.01 && Math.abs(old[1] - next[1]) < 0.01) return;
    store.set('here', next);
    store.set('city', HERE);
    upcoming = nextPrayer();
    if (['', '#home', '#prayer', '#qibla'].includes(location.hash)) route();
  }, () => { locating = false; }, { timeout: 30000 });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoLocate(); });

/* iOS only lets audio start from a tap, so the player is unlocked when the adhan is enabled. */
let armed = false, rang = 0, upcoming, audioCtx;
let ADHANS = [{ file: 'adhan.ogg', label: 'الأذان' }];
const SOUNDS = () => ({ ...Object.fromEntries(ADHANS.map((a) => [a.file, a.label])), beep: 'نغمة قصيرة', silent: 'تنبيه مكتوب فقط' });
const adhanFile = () => { const s = store.get('sound', 'adhan'); return /\.(ogg|mp3)$/.test(s) ? s : ADHANS[0].file; };
json('data/adhans.json').then((l) => { if (l.length) ADHANS = l; }).catch(() => {});
function ring(text) {
  banner(text);
  const sound = store.get('sound', 'adhan');
  if (sound === 'adhan' || /\.(ogg|mp3)$/.test(sound)) $('#adhan').play().catch(() => {});
  else if (sound === 'beep' && audioCtx) [0, 0.4, 0.8].forEach((t) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.connect(g); g.connect(audioCtx.destination); o.frequency.value = 880; g.gain.value = 0.3;
    o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.25);
  });
}
function unlockAdhan() {
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch {}
  const a = $('#adhan');
  a.src = adhanFile();
  a.muted = true;
  a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; });
  upcoming = nextPrayer();
}
setInterval(() => {
  if (!armed) return;
  upcoming ||= nextPrayer();
  const late = Date.now() - upcoming.time;
  if (late < 0) return;
  if (late < 120000 && rang !== upcoming.time.getTime()) {
    rang = upcoming.time.getTime();
    ring(`حان الآن موعد أذان ${PRAYERS[upcoming.i]}`);
  }
  upcoming = nextPrayer();
}, 1000);

let compass;
function stopCompass() { if (compass) { removeEventListener('deviceorientationabsolute', compass); removeEventListener('deviceorientation', compass); compass = null; } }
pages.qibla = () => {
  const q = qiblaBearing(...coords());
  view.innerHTML = `<div class="card">اتجاه القبلة: ${Math.round(q)}° من الشمال · ${esc(city())}</div><p style="text-align:center"><button class="btn" id="start">تشغيل البوصلة</button></p><svg viewBox="0 0 24 24" class="needle" id="needle">${ICONS.navigation}</svg><p class="foot" id="hint">ضع الهاتف مستويًا بعيدًا عن المعادن. البوصلة مغناطيسية وقد تختلف بضع درجات.</p>`;
  $('#start').onclick = async () => {
    try {
      if (window.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error();
    } catch { $('#hint').textContent = 'لم يتم السماح باستخدام البوصلة.'; return; }
    stopCompass();
    compass = (e) => {
      const heading = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null);
      const needle = $('#needle');
      if (heading === null || !needle) return;
      const turn = ((q - heading + 540) % 360) - 180;
      needle.style.transform = `rotate(${turn}deg)`;
      needle.style.color = Math.abs(turn) < 5 ? 'var(--gold)' : 'var(--pri)';
    };
    addEventListener('deviceorientationabsolute', compass);
    addEventListener('deviceorientation', compass);
  };
};

pages.adhkar = async (arg) => {
  const session = Number(arg) || (new Date().getHours() < 12 ? 1 : 2);
  const items = (await json('data/adhkar.json')).filter((x) => x.type === 0 || x.type === session);
  const key = (x) => `dhikr.${new Date().toDateString()}.${session}.${x.order}`;
  view.innerHTML = `<div class="row card"><button class="${session === 1 ? 'btn' : ''}" data-s="1">أذكار الصباح</button><button class="${session === 2 ? 'btn' : ''}" data-s="2">أذكار المساء</button></div>`
    + items.map((x, i) => { const n = store.get(key(x), 0); return `<div class="card"><p class="am" style="font-size:22px">${esc(x.content)}</p><p>${esc(x.fadl)}</p><details><summary>المصدر</summary>${esc(x.source)}</details><button class="btn" data-i="${i}"${n >= x.count ? ' disabled' : ''}>${n >= x.count ? 'تم ✓' : `<bdi>${n} / ${x.count}</bdi>`}</button></div>`; }).join('');
  on('[data-s]', (el) => { location.replace('#adhkar/' + el.dataset.s); });
  on('[data-i]', (el) => {
    const x = items[el.dataset.i], n = store.get(key(x), 0) + 1;
    store.set(key(x), n);
    el.disabled = n >= x.count;
    el.innerHTML = n >= x.count ? 'تم ✓' : `<bdi>${n} / ${x.count}</bdi>`;
  });
};

pages.hadith = async () => {
  const all = await json('data/nawawi.json');
  view.innerHTML = all.map((h) => `<details class="card"><summary>الحديث ${h.number}</summary><p class="am" style="font-size:21px">${esc(h.text)}</p></details>`).join('');
};

pages.tasbih = () => {
  const phrases = [...PHRASES, ...store.get('custom', [])];
  const i = Math.min(store.get('phrase', 0), phrases.length - 1);
  const key = 'count.' + phrases[i];
  view.innerHTML = `<select id="phrase">${phrases.map((p, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select>
    <button class="counter" id="count">${store.get(key, 0)}</button>
    <p style="text-align:center"><button class="btn" id="reset">تصفير</button> <button class="btn" id="add">ذكر خاص</button></p>`;
  $('#phrase').onchange = (e) => { store.set('phrase', Number(e.target.value)); pages.tasbih(); };
  $('#count').onclick = (e) => { const n = store.get(key, 0) + 1; store.set(key, n); e.currentTarget.textContent = n; navigator.vibrate?.(n % 33 === 0 ? 200 : 20); };
  $('#reset').onclick = () => { if (confirm('تصفير العداد؟')) { store.set(key, 0); pages.tasbih(); } };
  $('#add').onclick = () => { const text = prompt('اكتب الذكر')?.trim(); if (text && !phrases.includes(text)) { store.set('custom', [...store.get('custom', []), text]); store.set('phrase', phrases.length); pages.tasbih(); } };
};

pages.calendar = () => {
  const now = new Date(), today = shifted(now);
  const occasion = (h) => (h.m === 10 && h.d === 1 ? 'عيد الفطر' : h.m === 12 && h.d === 10 ? 'عيد الأضحى' : h.m === 12 && h.d === 9 ? 'يوم عرفة' : h.m === 12 && h.d >= 11 && h.d <= 13 ? 'أيام التشريق' : h.m === 9 ? 'رمضان' : h.m === 1 && h.d === 10 ? 'عاشوراء' : h.d >= 13 && h.d <= 15 ? 'الأيام البيض' : '');
  let rows = '';
  for (let k = -31; k <= 31; k++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), h = shifted(date);
    if (h.m === today.m && h.y === today.y) rows += `<div class="card row"${k === 0 ? ' style="border:2px solid var(--gold)"' : ''}><b>${h.d}</b><span>${occasion(h)}</span><small>${date.toLocaleDateString('en-GB')}</small></div>`;
  }
  view.innerHTML = `<div class="card">${today.d} ${MONTHS[today.m - 1]} ${today.y} هـ<div class="row" style="justify-content:center"><button data-d="-1">－</button>تعديل: ${store.get('shift', 0)}<button data-d="1">＋</button></div></div>${rows}`;
  on('[data-d]', (el) => { store.set('shift', Math.max(-2, Math.min(2, store.get('shift', 0) + Number(el.dataset.d)))); pages.calendar(); });
};

pages.settings = () => {
  view.innerHTML = `<div class="card"><button class="btn" id="wipe">حذف المصحف والتلاوات المحفوظة</button></div>
    <div class="card"><b>م: أحمد كريم</b><p>${COPYRIGHT}</p></div>
    <div class="card"><b>المصادر</b><p>المصحف: مجمع الملك فهد (quran-ws)<br>نص القرآن: quran-json (CC-BY-4.0) ومطابَق مع نسخة ثانية<br>التلاوات: mp3quran.net<br>الأذكار: Seen-Arabic (MIT)<br>الأحاديث: الأربعون النووية، fawazahmed0/hadith-api<br>المواقيت: مكتبة adhan من Batoul Apps</p></div>
    <div class="card">للتثبيت على الآيفون: من Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</div>`;
  $('#wipe').onclick = async () => { if (confirm('حذف الملفات المحفوظة؟') && 'caches' in window) { await caches.delete('mushaf'); await caches.delete('audio'); alert('تم الحذف.'); } };
};

/* ---------- navigation ---------- */
const TITLES = { home: 'مصحف ومؤذن بدون انترنت', mushaf: 'المصحف', audio: 'التلاوات', prayer: 'المواقيت', adhkar: 'الأذكار', hadith: 'الأربعون النووية', tasbih: 'المسبحة', qibla: 'القبلة', calendar: 'التقويم الهجري', settings: 'الإعدادات', downloads: 'التنزيلات', khatma: 'ختمتي', voice: 'تسميع صوتي' };
const TABS = [['home','home','الرئيسية'],['menu_book','mushaf','المصحف'],['headphones','audio','التلاوات'],['access_time','prayer','المواقيت']];
function route() {
  const [name, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
  const page = pages[name] ? name : 'home';
  stopCompass();
  voiceStop?.();
  if (page !== 'mushaf' || !arg) tasmee = false;
  view.innerHTML = '';
  view.scrollTop = 0;
  $('#title').textContent = TITLES[page];
  $('#back').innerHTML = page === 'home' ? '' : icon('arrow_forward');
  $('#nav').innerHTML = TABS.map(([i, r, l]) => `<button class="${r === page ? 'on' : ''}" onclick="location.hash='${r}'">${icon(i)}<small>${l}</small></button>`).join('');
  pages[page](arg);
}
$('#back').onclick = () => history.back();
function theme(dark) { document.documentElement.classList.toggle('dark', dark); $('#theme').innerHTML = icon(dark ? 'light_mode' : 'dark_mode'); }
$('#theme').onclick = () => { store.set('dark', !store.get('dark', true)); theme(store.get('dark')); };
theme(store.get('dark', true));
addEventListener('hashchange', route);
setInterval(() => { if (['', '#home'].includes(location.hash)) route(); }, 60000);
route();
autoLocate();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
