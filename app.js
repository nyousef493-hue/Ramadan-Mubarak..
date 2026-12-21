// 1) مواقيت افتراضية لحد ما الـ API يرد
let rawPrayerTimes = [
  { name: "الفجر", time: "05:12" },
  { name: "الشروق", time: "06:42" },
  { name: "الظهر", time: "11:56" },
  { name: "العصر", time: "14:46" },
  { name: "المغرب", time: "17:09" },
  { name: "العشاء", time: "18:32" },
];
let prayerTimes = [...rawPrayerTimes];
let hijriDateText = "";

// أصوات المؤذن المتاحة
const adhanVoices = [
  { name: "أذان مكة المكرمة", url: "https://media.sd.ma/assabile/adhan_makkah.mp3" },
  { name: "أذان المدينة المنورة", url: "https://media.sd.ma/assabile/adhan_madinah.mp3" },
  { name: "أذان مصري هادئ", url: "https://www.islamcan.com/audio/adhan/azan1.mp3" },
];

// إعدادات محفوظة
let prayerOffsetMinutes = Number(localStorage.getItem("prayerOffsetMinutes")) || 0;
let calcMethod = Number(localStorage.getItem("calcMethod")) || 5;
let adhanEnabled = localStorage.getItem("adhanEnabled") !== "false";
let preAlertEnabled = localStorage.getItem("preAlertEnabled") !== "false";
let notificationsEnabled = localStorage.getItem("notificationsEnabled") === "true";
let adhanAudioUrl = localStorage.getItem("adhanAudioUrl") || adhanVoices[0].url;
let lastCoords = { lat: 30.7865, lon: 31.0004, cityLabel: "طنطا، مصر" };
let lastNotifiedPrayer = "";
let lastPreAlertKey = "";
let activePrayerBanner = "";

// متابعة صيام رمضان
let fastedDays = Number(localStorage.getItem("fastedDays")) || 0;

// البوصلة والقبلة
let qiblaBearing = 136;
let currentHeading = 0;
let compassStatus = "في انتظار تفعيل مستشعر الاتجاه...";
let compassListenerAttached = false;

// مشغل صوت المؤذن
const adhanPlayer = new Audio();
adhanPlayer.preload = "none";

// كل السور + كاش الآيات والتفسير
let surahs = [];
const surahTextCache = {};
const surahTafsirCache = {};
let showTafsir = false;

// القراء
const reciters = [
  { name: "محمود خليل الحصري", baseUrl: "https://server13.mp3quran.net/husr/" },
  { name: "مشاري العفاسي", baseUrl: "https://server8.mp3quran.net/afs/" },
  { name: "عبد الباسط عبد الصمد", baseUrl: "https://server7.mp3quran.net/basit/" },
  { name: "محمد صديق المنشاوي", baseUrl: "https://server10.mp3quran.net/minsh/" },
  { name: "عبد الرحمن السديس", baseUrl: "https://server11.mp3quran.net/sds/" },
  { name: "ماهر المعيقلي", baseUrl: "https://server12.mp3quran.net/maher/" },
  { name: "ياسر الدوسري", baseUrl: "https://server11.mp3quran.net/yasser/" },
  { name: "فارس عباد", baseUrl: "https://server8.mp3quran.net/frs_a/" },
];

// الأذكار الجاهزة للقراءة
const adhkarByPeriod = {
  morning: [
    {
      id: "m1",
      title: "سيد الاستغفار",
      text: "اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي فاغفر لي فإنه لا يغفر الذنوب إلا أنت.",
      target: 1,
    },
    {
      id: "m2",
      title: "ذكر الصباح",
      text: "أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.",
      target: 1,
    },
    {
      id: "m3",
      title: "الرضا بالله",
      text: "رضيت بالله رباً، وبالإسلام ديناً، وبمحمد ﷺ نبياً.",
      target: 3,
    },
    {
      id: "m4",
      title: "التسبيح صباحاً",
      text: "سبحان الله وبحمده عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته.",
      target: 3,
    },
    {
      id: "m5",
      title: "دعاء العافية",
      text: "اللهم إني أسألك العافية في الدنيا والآخرة.",
      target: 1,
    },
  ],
  evening: [
    {
      id: "e1",
      title: "ذكر المساء",
      text: "أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير.",
      target: 1,
    },
    {
      id: "e2",
      title: "التعوذ بكلمات الله",
      text: "أعوذ بكلمات الله التامات من شر ما خلق.",
      target: 3,
    },
    {
      id: "e3",
      title: "الاستغفار مساءً",
      text: "أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه.",
      target: 3,
    },
    {
      id: "e4",
      title: "التسبيح مساءً",
      text: "سبحان الله وبحمده، سبحان الله العظيم.",
      target: 3,
    },
    {
      id: "e5",
      title: "دعاء السكينة",
      text: "باسمك اللهم أموت وأحيا.",
      target: 1,
    },
  ],
  general: [
    { id: "g1", title: "الاستغفار", text: "أستغفر الله وأتوب إليه.", target: 10 },
    { id: "g2", title: "الصلاة على النبي ﷺ", text: "اللهم صلِّ وسلم وبارك على نبينا محمد وعلى آله وصحبه أجمعين.", target: 10 },
    { id: "g3", title: "الحوقلة", text: "لا حول ولا قوة إلا بالله العلي العظيم.", target: 3 },
  ],
};

let adhkarPeriod = "morning";
const adhkarProgress = JSON.parse(localStorage.getItem("adhkarProgress") || "{}");
let copiedDhikrId = "";

const savedSurahNum = Number(localStorage.getItem("lastSurahNumber")) || 1;
let tasbihCount = Number(localStorage.getItem("tasbihCount")) || 0;

let currentTab = "home";
let selectedSurah = { number: savedSurahNum, name: "الفاتحة", revelationType: "Meccan", numberOfAyahs: 7 };
let selectedReciter = reciters[0];
let surahSearchQuery = "";
let hifzPlaying = false;
let hifzRepeatCount = Number(localStorage.getItem("hifzRepeatCount")) || 1;

const viewContainer = document.getElementById("viewContainer");
const liveClockEl = document.getElementById("liveClock");
const gregorianDateEl = document.getElementById("gregorianDate");
const hijriDateEl = document.getElementById("hijriDate");
const locationTextEl = document.getElementById("locationText");

function padSurah(num) {
  return String(num).padStart(3, "0");
}

function addMinutesToHHMM(hhmm, offsetMin) {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h * 60 + m + offsetMin) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function applyPrayerOffset() {
  prayerTimes = rawPrayerTimes.map((p) => ({
    ...p,
    time: addMinutesToHHMM(p.time, prayerOffsetMinutes),
  }));
}

function shareText(title, text) {
  if (navigator.share) {
    navigator.share({ title, text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      alert("تم النسخ للمشاركة ✓");
    });
  }
}

// حساب اتجاه القبلة من الإحداثيات نحو الكعبة (21.4225, 39.8262)
function computeQiblaBearing(lat, lon) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const kaabaLat = toRad(21.4225);
  const dLon = toRad(39.8262 - lon);
  const y = Math.sin(dLon) * Math.cos(kaabaLat);
  const x =
    Math.cos(toRad(lat)) * Math.sin(kaabaLat) -
    Math.sin(toRad(lat)) * Math.cos(kaabaLat) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function handleDeviceOrientation(event) {
  let heading = null;
  if (typeof event.webkitCompassHeading === "number") heading = event.webkitCompassHeading;
  else if (typeof event.alpha === "number") heading = (360 - event.alpha) % 360;

  if (heading !== null && !Number.isNaN(heading)) {
    currentHeading = Math.round(heading);
    compassStatus = "مستشعر الاتجاه نشط";
    updateCompassUI();
  }
}

function updateCompassUI() {
  const dial = document.getElementById("compassDial");
  const headingEl = document.getElementById("compassHeading");
  const statusEl = document.getElementById("compassStatus");
  if (dial) dial.style.transform = `rotate(${(qiblaBearing - currentHeading + 360) % 360}deg)`;
  if (headingEl) headingEl.textContent = `${currentHeading}°`;
  if (statusEl) statusEl.textContent = compassStatus;
}

async function enableCompassSensor() {
  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== "granted") {
        compassStatus = "تم رفض إذن مستشعر الاتجاه";
        updateCompassUI();
        return;
      }
    } catch (_) {
      compassStatus = "تعذّر طلب إذن المستشعر";
      updateCompassUI();
      return;
    }
  }
  if (!compassListenerAttached) {
    window.addEventListener("deviceorientationabsolute", handleDeviceOrientation, true);
    window.addEventListener("deviceorientation", handleDeviceOrientation, true);
    compassListenerAttached = true;
  }
  compassStatus = "جاري قراءة اتجاه الموبايل...";
  updateCompassUI();
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) return;
  const perm = await Notification.requestPermission();
  notificationsEnabled = perm === "granted";
  localStorage.setItem("notificationsEnabled", String(notificationsEnabled));
  if (currentTab === "home") renderHome();
}

function pushSystemNotification(title, body, tag) {
  if (notificationsEnabled && "Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(title, { body, tag });
    } catch (_) {}
  }
}

function sendPrayerNotification(prayerName) {
  const message = `حان الآن وقت صلاة ${prayerName}`;
  activePrayerBanner = message;
  pushSystemNotification("ضياء المسلم", message, `prayer-${prayerName}`);
  if (adhanEnabled && adhanAudioUrl) {
    adhanPlayer.src = adhanAudioUrl;
    adhanPlayer.currentTime = 0;
    adhanPlayer.play().catch(() => {});
  }
  if (currentTab === "home") renderHome();
}

function sendPrePrayerAlert(prayerName) {
  const message = `باقي 10 دقائق على صلاة ${prayerName}`;
  activePrayerBanner = message;
  pushSystemNotification("تنبيه قبل الصلاة", message, `pre-${prayerName}`);
  if (currentTab === "home") renderHome();
}

function stopAdhan() {
  adhanPlayer.pause();
  adhanPlayer.currentTime = 0;
  activePrayerBanner = "";
  if (currentTab === "home") renderHome();
}

async function fetchAllSurahs() {
  try {
    const res = await fetch("https://api.alquran.cloud/v1/surah");
    const data = await res.json();
    if (Array.isArray(data?.data) && data.data.length) {
      surahs = data.data;
      selectedSurah = surahs.find((s) => s.number === savedSurahNum) || surahs[0];
      if (currentTab === "mushaf" || currentTab === "audio") switchTab(currentTab);
    }
  } catch (err) {
    console.warn("تعذّر تحميل قائمة السور من API.", err);
  }
}

async function fetchSurahAyahs(surahNumber) {
  if (surahTextCache[surahNumber]) return surahTextCache[surahNumber];
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`);
    const data = await res.json();
    const ayahs = data?.data?.ayahs || [];
    const formatted = ayahs.map((a) => `${a.text} ﴿${a.numberInSurah}﴾`).join(" ");
    surahTextCache[surahNumber] = formatted;
    return formatted;
  } catch (_) {
    return "تعذّر تحميل آيات السورة الآن، تأكد من الاتصال بالإنترنت.";
  }
}

async function fetchSurahTafsir(surahNumber) {
  if (surahTafsirCache[surahNumber]) return surahTafsirCache[surahNumber];
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`);
    const data = await res.json();
    const ayahs = data?.data?.ayahs || [];
    const formatted = ayahs.map((a) => `(${a.numberInSurah}) ${a.text}`).join("<br/><br/>");
    surahTafsirCache[surahNumber] = formatted;
    return formatted;
  } catch (_) {
    return "تعذّر تحميل التفسير الميسّر الآن.";
  }
}

async function fetchPrayerTimes(lat, lon, cityLabel) {
  try {
    if (lat && lon) {
      lastCoords = { lat, lon, cityLabel };
      qiblaBearing = Math.round(computeQiblaBearing(lat, lon));
    }
    const url = lat && lon
      ? `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${calcMethod}`
      : `https://api.aladhan.com/v1/timingsByCity?city=Tanta&country=Egypt&method=${calcMethod}`;

    const res = await fetch(url);
    const data = await res.json();
    if (data?.data?.timings) {
      const t = data.data.timings;
      rawPrayerTimes = [
        { name: "الفجر", time: t.Fajr.slice(0, 5) },
        { name: "الشروق", time: t.Sunrise.slice(0, 5) },
        { name: "الظهر", time: t.Dhuhr.slice(0, 5) },
        { name: "العصر", time: t.Asr.slice(0, 5) },
        { name: "المغرب", time: t.Maghrib.slice(0, 5) },
        { name: "العشاء", time: t.Isha.slice(0, 5) },
      ];
      applyPrayerOffset();

      // التاريخ الهجري
      const h = data.data.date?.hijri;
      if (h) {
        hijriDateText = `${h.day} ${h.month?.ar || ""} ${h.year} هـ`;
        if (hijriDateEl) hijriDateEl.textContent = hijriDateText;
      }

      if (cityLabel) locationTextEl.textContent = cityLabel;
      if (currentTab === "home") renderHome();
    }
  } catch (err) {
    console.warn("تعذّر تحديث مواقيت الصلاة تلقائياً.", err);
  }
}

function initLocationAndPrayers() {
  qiblaBearing = Math.round(computeQiblaBearing(lastCoords.lat, lastCoords.lon));
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchPrayerTimes(pos.coords.latitude, pos.coords.longitude, "موقعك الحالي"),
      () => fetchPrayerTimes(null, null, "طنطا، مصر")
    );
  } else {
    fetchPrayerTimes(null, null, "طنطا، مصر");
  }
}

function parseTimeToDate(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

function getNextPrayer(now) {
  for (const p of prayerTimes) {
    const target = parseTimeToDate(p.time);
    if (target > now) return { ...p, target };
  }
  const tomorrowFajr = parseTimeToDate(prayerTimes[0].time);
  tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
  return { ...prayerTimes[0], target: tomorrowFajr };
}

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function checkPrayerEntrance(now) {
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const matched = prayerTimes.find((p) => p.time === hhmm && p.name !== "الشروق");
  if (matched) {
    const key = `${now.toDateString()}-${matched.name}`;
    if (lastNotifiedPrayer !== key) {
      lastNotifiedPrayer = key;
      sendPrayerNotification(matched.name);
    }
  }
  if (preAlertEnabled) {
    const tenMinLater = new Date(now.getTime() + 10 * 60 * 1000);
    const futureHhmm = `${String(tenMinLater.getHours()).padStart(2, "0")}:${String(tenMinLater.getMinutes()).padStart(2, "0")}`;
    const upcoming = prayerTimes.find((p) => p.time === futureHhmm && p.name !== "الشروق");
    if (upcoming) {
      const preKey = `${now.toDateString()}-pre-${upcoming.name}`;
      if (lastPreAlertKey !== preKey) {
        lastPreAlertKey = preKey;
        sendPrePrayerAlert(upcoming.name);
      }
    }
  }
}

function updateClockAndDates() {
  const now = new Date();
  liveClockEl.textContent = now.toLocaleTimeString("ar-EG", { hour12: false });
  gregorianDateEl.textContent = now.toLocaleDateString("ar-EG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  checkPrayerEntrance(now);

  const cd = document.getElementById("prayerCountdown");
  if (cd) {
    const next = getNextPrayer(now);
    cd.textContent = formatDuration(next.target - now);
    const label = document.getElementById("nextPrayerLabel");
    if (label) label.textContent = `${next.name} بعد`;
  }
}

function renderHome() {
  const now = new Date();
  const next = getNextPrayer(now);
  const isFriday = now.getDay() === 5;

  viewContainer.innerHTML = `
    ${
      activePrayerBanner
        ? `
      <section class="notice-card" style="border-right-color:#22c55e;">
        <div>
          <strong>${activePrayerBanner}</strong>
          <small>${adhanEnabled ? "المؤذن يعمل الآن" : "تنبيه الصلاة مفعّل"}</small>
        </div>
        <button class="pill-btn" onclick="stopAdhan()">إيقاف</button>
      </section>
    `
        : ""
    }

    <section class="hero-card">
      <div class="next-prayer-label" id="nextPrayerLabel">${next.name} بعد</div>
      <div class="countdown" id="prayerCountdown">${formatDuration(next.target - now)}</div>
      <div class="prayer-grid">
        ${prayerTimes
          .map(
            (p) => `
          <div class="prayer-slot ${p.name === next.name ? "active" : ""}">
            <span>${p.name}</span>
            <strong>${p.time}</strong>
          </div>
        `
          )
          .join("")}
      </div>
      <div style="color:var(--muted); font-size:0.78rem; margin-top:8px;">
        معايرة: ${prayerOffsetMinutes >= 0 ? "+" : ""}${prayerOffsetMinutes} د • تنبيه 10 د: ${preAlertEnabled ? "مفعّل" : "موقوف"}
      </div>
    </section>

    <section class="notice-card">
      <div>
        <strong>${isFriday ? "يوم الجمعة" : "تنبيه اليوم"}</strong>
        <small>${isFriday ? "ساعة الجمعة — اقرأ سورة الكهف" : "أذكار الصباح والمساء وردك اليومي"}</small>
      </div>
      <button class="pill-btn" onclick="openSurah(18)">اقرأ الكهف</button>
    </section>

    <div class="section-title">الأقسام</div>
    <section class="sections-grid">
      <button class="tile" onclick="switchTab('mushaf')">المصحف</button>
      <button class="tile" onclick="switchTab('audio')">الصوتيات</button>
      <button class="tile" onclick="switchTab('adhkar')">الأذكار</button>
      <button class="tile" onclick="renderQibla()">القبلة</button>
      <button class="tile" onclick="renderRamadan()">رمضان</button>
      <button class="tile" onclick="renderTasbih()">المسبحة</button>
    </section>
  `;
}

function renderQibla() {
  const rotation = (qiblaBearing - currentHeading + 360) % 360;
  viewContainer.innerHTML = `
    <div class="section-title">بوصلة القبلة</div>
    <section class="hero-card">
      <div class="compass-wrap">
        <div class="compass-dial" id="compassDial" style="transform: rotate(${rotation}deg);">
          <span class="compass-label n">القبلة</span>
          <span class="compass-label s">ج</span>
          <span class="compass-label e">ش</span>
          <span class="compass-label w">غ</span>
          <div class="qibla-pointer"></div>
          <div class="kaaba-center" aria-label="الكعبة الشريفة">
            <div class="kaaba-band"></div>
            <span style="font-size:0.72rem; font-weight:800; color:var(--gold);">الكعبة</span>
          </div>
        </div>
        <div style="font-size:0.95rem; font-weight:700; color:var(--gold);">
          زاوية القبلة: ${qiblaBearing}° • اتجاه الجهاز: <span id="compassHeading">${currentHeading}°</span>
        </div>
        <div id="compassStatus" style="color:var(--muted); font-size:0.82rem;">${compassStatus}</div>
        <button class="pill-btn" onclick="enableCompassSensor()">تفعيل مستشعر الاتجاه</button>
      </div>
    </section>
  `;
}

function openTimingModal() {
  viewContainer.innerHTML = `
    <div class="section-title">ضبط الوقت والمؤذن</div>
    <section class="hero-card" style="text-align:right;">
      <div style="margin-bottom:8px; font-weight:700; color:var(--gold);">
        فرق الدقائق: ${prayerOffsetMinutes >= 0 ? "+" : ""}${prayerOffsetMinutes} دقيقة
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
        <button class="pill-btn" onclick="changeOffset(-5)">-5 د</button>
        <button class="pill-btn" onclick="changeOffset(-1)">-1 د</button>
        <button class="pill-btn secondary" onclick="setOffset(0)">تصفير</button>
        <button class="pill-btn" onclick="changeOffset(1)">+1 د</button>
        <button class="pill-btn" onclick="changeOffset(5)">+5 د</button>
      </div>

      <label style="display:block; color:var(--muted); font-size:0.85rem; margin-bottom:6px;">صوت المؤذن</label>
      <select class="input-field" style="margin-bottom:12px;" onchange="changeAdhanVoice(this.value)">
        ${adhanVoices
          .map((v) => `<option value="${v.url}" ${adhanAudioUrl === v.url ? "selected" : ""}>${v.name}</option>`)
          .join("")}
      </select>

      <label style="display:block; color:var(--muted); font-size:0.85rem; margin-bottom:6px;">طريقة الحساب</label>
      <select class="input-field" style="margin-bottom:12px;" onchange="changeMethod(this.value)">
        <option value="5" ${calcMethod === 5 ? "selected" : ""}>الهيئة المصرية العامة للمساحة (5)</option>
        <option value="4" ${calcMethod === 4 ? "selected" : ""}>أم القرى (4)</option>
        <option value="2" ${calcMethod === 2 ? "selected" : ""}>ISNA (2)</option>
        <option value="3" ${calcMethod === 3 ? "selected" : ""}>رابطة العالم الإسلامي (3)</option>
      </select>

      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="pill-btn" onclick="toggleAdhan()">المؤذن: ${adhanEnabled ? "مفعّل ✓" : "موقوف"}</button>
        <button class="pill-btn secondary" onclick="togglePreAlert()">قبل 10 د: ${preAlertEnabled ? "مفعّل ✓" : "موقوف"}</button>
        <button class="pill-btn secondary" onclick="requestNotificationPermission()">${notificationsEnabled ? "الإشعارات مفعّلة ✓" : "تفعيل الإشعارات"}</button>
        <button class="pill-btn secondary" onclick="sendPrayerNotification('المغرب')">تجربة الأذان</button>
      </div>
    </section>
    <button class="pill-btn" onclick="switchTab('home')">رجوع للرئيسية</button>
  `;
}

function changeAdhanVoice(url) {
  adhanAudioUrl = url;
  localStorage.setItem("adhanAudioUrl", url);
}

function toggleAdhan() {
  adhanEnabled = !adhanEnabled;
  localStorage.setItem("adhanEnabled", String(adhanEnabled));
  if (!adhanEnabled) adhanPlayer.pause();
  openTimingModal();
}

function togglePreAlert() {
  preAlertEnabled = !preAlertEnabled;
  localStorage.setItem("preAlertEnabled", String(preAlertEnabled));
  openTimingModal();
}

function changeOffset(delta) {
  setOffset(Math.max(-30, Math.min(30, prayerOffsetMinutes + delta)));
}

function setOffset(val) {
  prayerOffsetMinutes = val;
  localStorage.setItem("prayerOffsetMinutes", String(prayerOffsetMinutes));
  applyPrayerOffset();
  openTimingModal();
}

function changeMethod(val) {
  calcMethod = Number(val);
  localStorage.setItem("calcMethod", String(calcMethod));
  fetchPrayerTimes(lastCoords.lat, lastCoords.lon, lastCoords.cityLabel);
}

async function renderMushaf() {
  const listToShow = surahs.filter((s) => {
    if (!surahSearchQuery.trim()) return true;
    const q = surahSearchQuery.trim();
    return String(s.number).includes(q) || (s.name && s.name.includes(q));
  });

  viewContainer.innerHTML = `
    <div class="section-title">المصحف الشريف (${surahs.length || 114} سورة)</div>
    <input class="input-field" type="text" placeholder="ابحث باسم السورة أو رقمها..." value="${surahSearchQuery}" oninput="filterSurahs(this.value)" />
    <div style="display:flex; gap:8px;">
      <button class="pill-btn ${showTafsir ? "secondary" : ""}" onclick="setTafsirMode(false)">الآيات</button>
      <button class="pill-btn ${showTafsir ? "" : "secondary"}" onclick="setTafsirMode(true)">التفسير الميسّر</button>
      <button class="pill-btn secondary" onclick="shareText('سورة ${selectedSurah.name}', 'أقرأ الآن سورة ${selectedSurah.name} من تطبيق ضياء المسلم')">مشاركة</button>
    </div>
    <div class="reader-box" id="surahReaderBox">
      <div style="color: var(--gold); font-size: 0.95rem; margin-bottom: 6px;">سورة ${selectedSurah.name}</div>
      جاري التحميل...
    </div>
    ${listToShow
      .map(
        (s) => `
      <div class="list-card">
        <div>
          <strong>${s.number}. ${s.name}</strong>
          <div style="color: var(--muted); font-size: 0.8rem;">${s.revelationType === "Meccan" ? "مكية" : "مدنية"} - ${s.numberOfAyahs} آية</div>
        </div>
        <button class="pill-btn" onclick="openSurah(${s.number})">فتح</button>
      </div>
    `
      )
      .join("")}
  `;

  const content = showTafsir
    ? await fetchSurahTafsir(selectedSurah.number)
    : await fetchSurahAyahs(selectedSurah.number);
  const box = document.getElementById("surahReaderBox");
  if (box) {
    box.innerHTML = `
      <div style="color: var(--gold); font-size: 0.95rem; margin-bottom: 6px;">
        سورة ${selectedSurah.name} ${showTafsir ? "— التفسير الميسّر" : ""}
      </div>
      <div style="font-size:${showTafsir ? "0.95rem" : "1.18rem"};">${content}</div>
    `;
  }
}

function setTafsirMode(val) {
  showTafsir = val;
  renderMushaf();
}

function filterSurahs(val) {
  surahSearchQuery = val;
  renderMushaf();
}

function openSurah(num) {
  selectedSurah = surahs.find((s) => s.number === num) || { ...selectedSurah, number: num };
  localStorage.setItem("lastSurahNumber", String(selectedSurah.number));
  switchTab("mushaf");
}

function renderAudio() {
  const audioUrl = `${selectedReciter.baseUrl}${padSurah(selectedSurah.number)}.mp3`;
  const listSource = surahs.length ? surahs : [selectedSurah];

  viewContainer.innerHTML = `
    <div class="section-title">إذاعة القرآن الكريم (بث مباشر)</div>
    <div class="hero-card" style="text-align:right;">
      <div style="color:var(--gold); font-weight:700; margin-bottom:6px;">إذاعة القرآن الكريم — القاهرة</div>
      <audio controls style="width:100%;" src="https://stream.radiojar.com/8s5u5tpdtwzuv">متصفحك لا يدعم تشغيل البث.</audio>
    </div>

    <div class="section-title">الصوتيات — مشغل التلاوة</div>
    <div class="hero-card" style="text-align:right;">
      <div style="color:var(--gold); font-weight:700; margin-bottom:4px;">${selectedReciter.name}</div>
      <div style="color:var(--muted); font-size:0.85rem; margin-bottom:10px;">سورة ${selectedSurah.name} (حفص عن عاصم)</div>
      <audio controls style="width:100%;" src="${audioUrl}">متصفحك لا يدعم تشغيل الصوت.</audio>
    </div>

    <div class="section-title">اختر القارئ (${reciters.length})</div>
    ${reciters
      .map(
        (r, i) => `
      <div class="list-card" style="cursor:pointer;" onclick="selectReciter(${i})">
        <strong>${r.name}</strong>
        <span style="color: var(--gold); font-size: 0.85rem;">${r.name === selectedReciter.name ? "مختار ✓" : "اختيار"}</span>
      </div>
    `
      )
      .join("")}

    <div class="section-title">اختر السورة</div>
    ${listSource
      .map(
        (s) => `
      <div class="list-card" style="cursor:pointer;" onclick="selectAudioSurah(${s.number})">
        <strong>${s.number}. ${s.name}</strong>
        <span style="color: var(--gold); font-size: 0.85rem;">${s.number === selectedSurah.number ? "شغالة ✓" : "تشغيل"}</span>
      </div>
    `
      )
      .join("")}
  `;
}

function selectReciter(index) {
  selectedReciter = reciters[index] || reciters[0];
  renderAudio();
}

function selectAudioSurah(num) {
  selectedSurah = surahs.find((s) => s.number === num) || selectedSurah;
  localStorage.setItem("lastSurahNumber", String(selectedSurah.number));
  renderAudio();
}

function renderAdhkar() {
  const items = adhkarByPeriod[adhkarPeriod] || adhkarByPeriod.morning;
  viewContainer.innerHTML = `
    <div class="section-title">الأذكار — جاهزة للقراءة</div>
    <div style="display:flex; gap:8px;">
      <button class="pill-btn ${adhkarPeriod === "morning" ? "" : "secondary"}" onclick="setAdhkarPeriod('morning')">الصباح</button>
      <button class="pill-btn ${adhkarPeriod === "evening" ? "" : "secondary"}" onclick="setAdhkarPeriod('evening')">المساء</button>
      <button class="pill-btn ${adhkarPeriod === "general" ? "" : "secondary"}" onclick="setAdhkarPeriod('general')">عامة</button>
    </div>
    ${items
      .map((item) => {
        const done = adhkarProgress[item.id] || 0;
        const finished = done >= item.target;
        const isCopied = copiedDhikrId === item.id;
        return `
          <div class="reader-box" style="font-size:1rem; line-height:1.9;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px;">
              <strong style="color:var(--gold); font-size:0.95rem;">${item.title}</strong>
              <span style="color:var(--muted); font-size:0.82rem;">${done} / ${item.target}</span>
            </div>
            <div style="margin-bottom:12px;">${item.text}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="pill-btn" style="${finished ? "background:#2d6a4f;color:#fff;" : ""}" onclick="countDhikr('${item.id}', ${item.target})">
                ${finished ? "مكتمل (إعادة)" : "+1 تسبيح"}
              </button>
              <button class="pill-btn secondary" onclick="copyDhikr('${item.id}')">${isCopied ? "تم النسخ ✓" : "نسخ"}</button>
              <button class="pill-btn secondary" onclick="shareDhikr('${item.id}')">مشاركة</button>
            </div>
          </div>
        `;
      })
      .join("")}
  `;
}

function setAdhkarPeriod(period) {
  adhkarPeriod = period;
  copiedDhikrId = "";
  renderAdhkar();
}

function countDhikr(id, target) {
  const current = adhkarProgress[id] || 0;
  adhkarProgress[id] = current >= target ? 0 : current + 1;
  localStorage.setItem("adhkarProgress", JSON.stringify(adhkarProgress));
  renderAdhkar();
}

function copyDhikr(id) {
  const all = [...adhkarByPeriod.morning, ...adhkarByPeriod.evening, ...adhkarByPeriod.general];
  const found = all.find((x) => x.id === id);
  if (!found || !navigator.clipboard) return;
  navigator.clipboard.writeText(found.text).then(() => {
    copiedDhikrId = id;
    renderAdhkar();
  });
}

function shareDhikr(id) {
  const all = [...adhkarByPeriod.morning, ...adhkarByPeriod.evening, ...adhkarByPeriod.general];
  const found = all.find((x) => x.id === id);
  if (found) shareText(found.title, found.text);
}

function renderTasbih() {
  viewContainer.innerHTML = `
    <div class="section-title">المسبحة الإلكترونية</div>
    <section class="hero-card">
      <div class="next-prayer-label">عداد التسبيح</div>
      <div class="countdown" id="tasbihCount">${tasbihCount}</div>
      <div class="tasbih-body">
        <button class="tasbih-center-btn" onclick="incrementTasbih()">سبّح</button>
      </div>
      <button class="pill-btn secondary" onclick="resetTasbih()">إعادة ضبط</button>
    </section>
  `;
}

function incrementTasbih() {
  tasbihCount += 1;
  localStorage.setItem("tasbihCount", String(tasbihCount));
  const el = document.getElementById("tasbihCount");
  if (el) el.textContent = tasbihCount;
}

function resetTasbih() {
  tasbihCount = 0;
  localStorage.setItem("tasbihCount", "0");
  const el = document.getElementById("tasbihCount");
  if (el) el.textContent = tasbihCount;
}

async function renderHifz() {
  const ayahsText = await fetchSurahAyahs(selectedSurah.number);
  viewContainer.innerHTML = `
    <div class="section-title">جلسة التحفيظ</div>
    <div class="reader-box" style="max-height:260px; overflow:auto;">
      سورة ${selectedSurah.name}:<br />
      ${ayahsText}
    </div>
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
      <button class="pill-btn" onclick="toggleHifz()">${hifzPlaying ? "إيقاف الجلسة" : "ابدأ جلسة الحفظ"}</button>
      <button class="pill-btn secondary" onclick="cycleHifzRepeat()">تكرار: ${hifzRepeatCount}x</button>
    </div>
  `;
}

function cycleHifzRepeat() {
  hifzRepeatCount = hifzRepeatCount >= 5 ? 1 : hifzRepeatCount + 1;
  localStorage.setItem("hifzRepeatCount", String(hifzRepeatCount));
  renderHifz();
}

function toggleHifz() {
  hifzPlaying = !hifzPlaying;
  renderHifz();
}

function renderRamadan() {
  const targetRamadan = new Date("2027-02-08T00:00:00");
  const diffDays = Math.max(0, Math.ceil((targetRamadan - new Date()) / (1000 * 60 * 60 * 24)));
  const fajr = prayerTimes.find((p) => p.name === "الفجر")?.time || "05:12";
  const maghrib = prayerTimes.find((p) => p.name === "المغرب")?.time || "17:09";

  viewContainer.innerHTML = `
    <div class="section-title">رمضان والإمساكية</div>
    <section class="hero-card">
      <div class="next-prayer-label">المتبقي على رمضان</div>
      <div class="countdown">${diffDays} يوم</div>
      <div style="color: var(--muted); font-size: 0.85rem;">السحور/الفجر: ${fajr} • الإفطار/المغرب: ${maghrib}</div>
    </section>

    <section class="hero-card">
      <div class="next-prayer-label">متابعة الصيام</div>
      <div class="countdown">${fastedDays} / 30</div>
      <div style="display:flex; gap:8px; justify-content:center;">
        <button class="pill-btn" onclick="changeFastedDays(1)">صُمت يوم +1</button>
        <button class="pill-btn secondary" onclick="changeFastedDays(-1)">-1</button>
        <button class="pill-btn secondary" onclick="resetFastedDays()">تصفير</button>
      </div>
    </section>
  `;
}

function changeFastedDays(delta) {
  fastedDays = Math.max(0, Math.min(30, fastedDays + delta));
  localStorage.setItem("fastedDays", String(fastedDays));
  renderRamadan();
}

function resetFastedDays() {
  fastedDays = 0;
  localStorage.setItem("fastedDays", "0");
  renderRamadan();
}

function renderZakat() {
  viewContainer.innerHTML = `
    <div class="section-title">حاسبة الزكاة</div>
    <section class="hero-card" style="text-align:right;">
      <label style="display:block; color:var(--muted); font-size:0.85rem; margin-bottom:6px;">إجمالي المال المدّخر (بالجنيه المصري)</label>
      <input id="zakatAmount" class="input-field" type="number" min="0" placeholder="مثلاً: 100000" />
      <button class="pill-btn" style="margin-top:10px;" onclick="calculateZakat()">احسب الزكاة (2.5%)</button>
      <div id="zakatResult" style="margin-top:12px; font-weight:700; color:var(--gold);"></div>
    </section>
  `;
}

function calculateZakat() {
  const val = Number(document.getElementById("zakatAmount")?.value || 0);
  const el = document.getElementById("zakatResult");
  if (!el) return;
  if (val <= 0) {
    el.textContent = "اكتب مبلغ صحيح أولاً.";
    return;
  }
  const zakat = (val * 0.025).toFixed(2);
  el.textContent = `مقدار الزكاة المستحقة (2.5%): ${zakat} ج.م`;
}

function renderMore() {
  viewContainer.innerHTML = `
    <div class="section-title">المزيد</div>
    <div class="list-card" onclick="renderQibla()" style="cursor:pointer;"><strong>بوصلة القبلة</strong><span>›</span></div>
    <div class="list-card" onclick="openTimingModal()" style="cursor:pointer;"><strong>ضبط الوقت والمؤذن</strong><span>›</span></div>
    <div class="list-card" onclick="renderTasbih()" style="cursor:pointer;"><strong>المسبحة الإلكترونية</strong><span>›</span></div>
    <div class="list-card" onclick="renderHifz()" style="cursor:pointer;"><strong>التحفيظ</strong><span>›</span></div>
    <div class="list-card" onclick="renderRamadan()" style="cursor:pointer;"><strong>رمضان والإمساكية</strong><span>›</span></div>
    <div class="list-card" onclick="renderZakat()" style="cursor:pointer;"><strong>حاسبة الزكاة</strong><span>›</span></div>
  `;
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  if (tab === "home") renderHome();
  else if (tab === "mushaf") renderMushaf();
  else if (tab === "audio") renderAudio();
  else if (tab === "adhkar") renderAdhkar();
  else renderMore();
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

updateClockAndDates();
setInterval(updateClockAndDates, 1000);
fetchAllSurahs();
initLocationAndPrayers();
switchTab("home");
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

          
