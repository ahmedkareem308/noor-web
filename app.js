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

/* ---------- pages ---------- */
const pages = {};

pages.home = async () => {
  const p = nextPrayer(), h = shifted(new Date());
  const tiles = [['menu_book','المصحف','mushaf'],['headphones','التلاوات','audio'],['access_time','المواقيت','prayer'],['bookmark_border','التسميع','tasmee'],['download','التنزيلات','downloads'],['wb_twilight','الأذكار','adhkar'],['format_quote','الأحاديث','hadith'],['touch_app','المسبحة','tasbih'],['explore','القبلة','qibla'],['calendar_month','التقويم','calendar'],['settings','الإعدادات','settings']];
  view.innerHTML = `<div class="hero">${h.d} ${MONTHS[h.m - 1]} ${h.y} هـ · ${esc(city())}<div class="gold">الصلاة القادمة</div><b>${PRAYERS[p.i]}</b>${clock(p.time)}<div>${remaining(p.time)}</div></div>
    <div class="grid">${tiles.map(([i, l, r]) => `<button class="card" data-go="${r}">${icon(i)}${l}</button>`).join('')}</div>
    <div id="daily"></div><p class="foot">${COPYRIGHT}</p>`;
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
let pageUrl;
let tasmee = false;
async function mushafPage(n) {
  n = Math.min(604, Math.max(1, n || 1));
  store.set('lastPage', n);
  const marked = () => store.get('marks', []).includes(n);
  let revealed = 0;
  view.innerHTML = `<div class="row"><button id="prev">${icon('chevron_right')} السابقة</button><button id="mark">${icon(marked() ? 'bookmark' : 'bookmark_border')} ${n}</button><button id="next">التالية ${icon('chevron_left')}</button></div><p style="text-align:center;margin:8px"><button class="btn" id="tasmee">${tasmee ? 'إنهاء التسميع' : 'التسميع'}</button></p>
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
    + saved.map((s) => `<div class="card row"><button class="list" data-play="${i},${s}">${s}. سورة ${esc(data.names[s] || s)}</button><button data-del="${i},${s}" aria-label="حذف">${icon('delete')}</button></div>`).join('')).join('') || empty;
  const pick = (value) => { const [i, s] = value.split(',').map(Number); return { ...mine[i], s }; };
  on('[data-play]', (el) => { const { r, saved, s } = pick(el.dataset.play); play(r, s, saved); });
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
    <div class="card"><button class="btn" id="arm">${armed ? 'إيقاف الأذان' : 'تفعيل الأذان'}</button><p><small>في نسخة الويب يُسمع الأذان فقط والتطبيق مفتوح على الشاشة.</small></p></div>`;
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
let armed = false, rang = 0, upcoming;
function unlockAdhan() {
  const a = $('#adhan');
  a.src = 'adhan.ogg';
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
    $('#adhan').play().catch(() => alert(`حان الآن موعد أذان ${PRAYERS[upcoming.i]}`));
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
    <div class="card"><b>المصادر</b><p>المصحف: مجمع الملك فهد (quran-ws)<br>التلاوات: mp3quran.net<br>الأذكار: Seen-Arabic (MIT)<br>الأحاديث: الأربعون النووية، fawazahmed0/hadith-api<br>المواقيت: مكتبة adhan من Batoul Apps</p></div>
    <div class="card">للتثبيت على الآيفون: من Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</div>`;
  $('#wipe').onclick = async () => { if (confirm('حذف الملفات المحفوظة؟') && 'caches' in window) { await caches.delete('mushaf'); await caches.delete('audio'); alert('تم الحذف.'); } };
};

/* ---------- navigation ---------- */
const TITLES = { home: 'مصحف ومؤذن بدون انترنت', mushaf: 'المصحف', audio: 'التلاوات', prayer: 'المواقيت', adhkar: 'الأذكار', hadith: 'الأربعون النووية', tasbih: 'المسبحة', qibla: 'القبلة', calendar: 'التقويم الهجري', settings: 'الإعدادات', downloads: 'التنزيلات' };
const TABS = [['home','home','الرئيسية'],['menu_book','mushaf','المصحف'],['headphones','audio','التلاوات'],['access_time','prayer','المواقيت']];
function route() {
  const [name, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
  const page = pages[name] ? name : 'home';
  stopCompass();
  if (page !== 'mushaf' || !arg) tasmee = false;
  view.innerHTML = '';
  view.scrollTop = 0;
  $('#title').textContent = TITLES[page];
  $('#back').innerHTML = page === 'home' ? '' : icon('arrow_forward');
  $('#nav').innerHTML = TABS.map(([i, r, l]) => `<button class="${r === page ? 'on' : ''}" onclick="location.hash='${r}'"><span>${icon(i)}</span>${l}</button>`).join('');
  pages[page](arg);
}
$('#back').onclick = () => history.back();
function theme(dark) { document.documentElement.classList.toggle('dark', dark); $('#theme').innerHTML = icon(dark ? 'light_mode' : 'dark_mode'); }
$('#theme').onclick = () => { store.set('dark', !store.get('dark', false)); theme(store.get('dark')); };
theme(store.get('dark', false));
addEventListener('hashchange', route);
setInterval(() => { if (['', '#home'].includes(location.hash)) route(); }, 60000);
route();
autoLocate();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
