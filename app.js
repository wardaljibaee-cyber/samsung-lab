/* =========================================================
   الماكر FF PRO - app.js (الإصدار المُصلح)
   ========================================================= */

const statLabels = ["🎯 عام (General)", "🔴 نقطة حمراء (Red Dot)", "🔭 عدسة 2X", "🔬 عدسة 4X", "🎯 قناصة (AWM)", "👁️ نظرة حرة"];
let viewState = "brands";
let currentBrand = "";
let currentPhoneData = null;
let savedFavs = JSON.parse(localStorage.getItem("maker_favs") || "[]");
let soundEnabled = localStorage.getItem("maker_sound") !== "false";

const $ = id => document.getElementById(id);

/* ===================== شاشة الترحيب ===================== */
window.addEventListener("load", () => {
    // استرجاع حالة الصوت
    $("soundBtn").innerText = soundEnabled ? "🔊 الصوت" : "🔇 صامت";

    // استرجاع آخر هاتف
    const lastPhone = localStorage.getItem("maker_last_phone");
    if (lastPhone) {
        try { currentBrand = JSON.parse(lastPhone).brand || ""; } catch(e) {}
    }

    setTimeout(() => {
        const sp = $("splash");
        if (sp) {
            sp.style.opacity = "0";
            setTimeout(() => sp.style.display = "none", 500);
        }
    }, 1500);
});

/* ===================== مؤثرات صوتية ===================== */
let audioCtx = null;
function getAudioCtx() {
    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        } catch(e) { return null; }
    }
    return audioCtx;
}

function playBeep(freq = 520, dur = 0.06) {
    if (!soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
    } catch(e) {}
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem("maker_sound", soundEnabled ? "true" : "false");
    $("soundBtn").innerText = soundEnabled ? "🔊 الصوت" : "🔇 صامت";
    if (soundEnabled) playBeep(700, 0.08);
}

/* ===================== الخلفية المخصصة ===================== */
(function initBg() {
    const savedBg = localStorage.getItem("maker_bg");
    if (savedBg) applyBgImage(savedBg);
})();

function setCustomBg(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
        showToast("⚠️ الصورة كبيرة! اختر صورة أقل من 2 ميجا");
        return;
    }
    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            localStorage.setItem("maker_bg", evt.target.result);
            applyBgImage(evt.target.result);
            showToast("🖼️ تم تعيين الخلفية الجديدة!");
        } catch(err) {
            showToast("⚠️ مساحة التخزين ممتلئة!");
        }
    };
    reader.readAsDataURL(file);
}

function applyBgImage(url) {
    document.body.style.backgroundImage = `linear-gradient(rgba(8, 9, 13, 0.8), rgba(8, 9, 13, 0.92)), url('${url}')`;
}

/* ===================== التنقل بين الأقسام ===================== */
function switchTab(tab, btn) {
    playBeep(480);
    document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    const target = $("sec-" + tab);
    if (target) target.classList.add("active");
    if (btn) btn.classList.add("active");
    if (tab === "fav") renderFavs();
    if (tab === "names" && !$("nickInput").value) {
        $("nickInput").value = "الماكر";
        generateNicks();
    }
    if (tab === "sensi") {
        // إعادة عرض الشاشة الحالية عند الرجوع لتاب الحساسية
        if (viewState === "brands") showBrands();
    }
}

/* ===================== عرض البراندات ===================== */
function showBrands() {
    viewState = "brands";
    currentBrand = "";
    $("backBtn").style.display = "none";
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";
    $("grid").style.display = "grid";
    $("searchInput").value = "";
    $("grid").innerHTML = Object.keys(db).map(b => `
        <div class="card" onclick="playBeep(550); showPhones('${b}')">
            <div class="card-icon">${db[b].icon}</div>
            <div class="card-title">${b}</div>
            <div class="card-sub">${db[b].phones.length} هواتف</div>
        </div>
    `).join("");
}

/* ===================== عرض هواتف براند ===================== */
function showPhones(brand) {
    viewState = "phones";
    currentBrand = brand;
    $("backBtn").style.display = "flex";
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";
    $("grid").style.display = "grid";
    $("searchInput").value = "";
    $("grid").innerHTML = db[brand].phones.map((p, i) => `
        <div class="card" onclick="playBeep(620); openPhone(db['${brand}'].phones[${i}], '${brand}')">
            <div class="card-icon">📲</div>
            <div class="card-title">${p[0]}</div>
            <div class="card-sub">DPI ${p[8]} • ${p[9]}</div>
        </div>
    `).join("");
}

/* ===================== فتح بيانات هاتف ===================== */
function openPhone(p, brand) {
    viewState = "sensi";
    currentPhoneData = [...p];
    $("backBtn").style.display = "flex";
    $("grid").style.display = "none";
    $("smartBox").style.display = "none";
    $("sensiPanel").style.display = "block";
    $("pName").innerText = p[0];
    $("pTag").innerText = brand;
    $("vFire").innerText = p[7];
    $("vDpi").innerText = p[8];
    $("vGfx").innerText = p[9];

    // حفظ آخر هاتف
    try {
        localStorage.setItem("maker_last_phone", JSON.stringify({ brand, phone: p[0] }));
    } catch(e) {}

    updateFavStar();
    document.querySelectorAll(".mode-btn").forEach((b, idx) => b.classList.toggle("active", idx === 0));
    drawBars(p);
}

/* ===================== رسم البارات ===================== */
function drawBars(p) {
    $("barsBox").innerHTML = statLabels.map((lbl, i) => {
        let val = Math.min(200, p[i + 1] || 0);
        let pct = Math.round((val / 200) * 100);
        return `<div class="stat">
            <div class="stat-head"><span>${lbl}</span><span class="stat-val">${val}</span></div>
            <div class="bar"><div class="fill" data-w="${pct}%"></div></div>
        </div>`;
    }).join("");
    setTimeout(() => {
        document.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w);
    }, 40);
}

/* ===================== تبديل وضع السلاح ===================== */
function switchWeapon(mode, btn) {
    playBeep(600);
    if (!currentPhoneData) return;
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    let m = [...currentPhoneData];
    if (mode === "sg") {
        m[1] = Math.min(200, (m[1] || 0) + 4);
        m[2] = Math.min(200, (m[2] || 0) + 5);
    } else if (mode === "smg") {
        m[1] = Math.max(120, (m[1] || 0) - 6);
        m[2] = Math.max(120, (m[2] || 0) - 5);
    }
    drawBars(m);
}

/* ===================== زر الرجوع ===================== */
function goBack() {
    playBeep(400);
    if (viewState === "sensi" && currentBrand) {
        showPhones(currentBrand);
    } else {
        showBrands();
    }
}

/* ===================== البحث ===================== */
function handleSearch() {
    let q = $("searchInput").value.trim().toLowerCase();
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";

    if (!q) {
        showBrands();
        return;
    }

    $("backBtn").style.display = "flex";
    $("grid").style.display = "grid";
    let html = "", count = 0;

    for (let b in db) {
        db[b].phones.forEach((p, i) => {
            if (p[0].toLowerCase().includes(q)) {
                count++;
                html += `<div class="card" onclick="playBeep(620); openPhone(db['${b}'].phones[${i}], '${b}')">
                    <div class="card-icon">📲</div>
                    <div class="card-title">${p[0]}</div>
                    <div class="card-sub">${b}</div>
                </div>`;
            }
        });
    }

    $("grid").innerHTML = html;
    if (count === 0 && q.length >= 2) {
        $("smartBox").style.display = "block";
        $("customName").innerText = $("searchInput").value;
    }
    viewState = "search";
}

/* ===================== الحاسبة الذكية ===================== */
function generateSmart() {
    playBeep(700);
    let name = $("searchInput").value.trim() || "جهازي";
    let tier = $("tierSelect").value;
    let off = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;

    // الترتيب الصحيح: [الاسم, عام, نقطة حمراء, 2X, 4X, AWM, نظرة حرة, زر الضرب, DPI, الجرافيك]
    const map = {
        low:  { s: [194+off, 187+off, 180+off, 172+off, 90+off, 150+off], fire: "42%", dpi: "480", gfx: "ناعم" },
        mid:  { s: [181+off, 174+off, 167+off, 159+off, 80+off, 135+off], fire: "46%", dpi: "560", gfx: "قياسي" },
        high: { s: [161+off, 154+off, 147+off, 139+off, 68+off, 116+off], fire: "52%", dpi: "افتراضي", gfx: "ماكس" },
        ios:  { s: [156+off, 149+off, 142+off, 134+off, 64+off, 110+off], fire: "53%", dpi: "iOS", gfx: "ماكس" }
    };

    const m = map[tier];
    const phoneData = [name, ...m.s, m.fire, m.dpi, m.gfx];
    currentBrand = "";
    openPhone(phoneData, "حساب الماكر الذكي");
}

/* ===================== مولد الأسماء المزخرفة ===================== */
function generateNicks() {
    let raw = $("nickInput").value.trim() || "الماكر";
    const styles = [
        `꧁༒☬${raw}☬༒꧂`,
        `么${raw}亗`,
        `乡${raw}乡`,
        `『FF』${raw}ツ`,
        `★彡[${raw}]彡★`,
        `⚡${raw}ˣᴰ⚡`,
        `꧁☠︎₭iℒℒℰℛ☠︎꧂ ${raw}`,
        `メ${raw}メ`
    ];
    $("nickResults").innerHTML = styles.map((s, i) => `
        <div class="nick-row">
            <span class="nick-txt">${escapeHtml(s)}</span>
            <button class="copy-mini" data-idx="${i}">نسخ</button>
        </div>
    `).join("");

    // ربط الأزرار بطريقة آمنة (بدون inline strings)
    $("nickResults").querySelectorAll(".copy-mini").forEach((btn, i) => {
        btn.onclick = () => copyText(styles[i]);
    });
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function copyText(txt) {
    playBeep(750);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast("✅ تم نسخ الاسم المزخرف!")).catch(() => fallbackCopy(txt));
    } else {
        fallbackCopy(txt);
    }
}

function fallbackCopy(txt) {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast("✅ تم النسخ!"); }
    catch(e) { showToast("⚠️ فشل النسخ"); }
    document.body.removeChild(ta);
}

/* ===================== المفضلة ===================== */
function toggleFav() {
    playBeep(680);
    if (!currentPhoneData) return;
    const idx = savedFavs.findIndex(item => item[0] === currentPhoneData[0]);
    if (idx > -1) {
        savedFavs.splice(idx, 1);
        showToast("تمت الإزالة من
/* ===================== المفضلة (تكملة) ===================== */
function toggleFav() {
    playBeep(680);
    if (!currentPhoneData) return;
    const idx = savedFavs.findIndex(item => item[0] === currentPhoneData[0]);
    if (idx > -1) {
        savedFavs.splice(idx, 1);
        showToast("تمت الإزالة من المفضلة");
    } else {
        savedFavs.push(currentPhoneData);
        showToast("⭐ تم الحفظ في المفضلة!");
    }
    try { localStorage.setItem("maker_favs", JSON.stringify(savedFavs)); } catch(e) {}
    updateFavStar();
}

function updateFavStar() {
    if (!currentPhoneData) return;
    $("favBtn").innerText = savedFavs.some(item => item[0] === currentPhoneData[0]) ? "⭐" : "☆";
}

function renderFavs() {
    if (savedFavs.length === 0) {
        $("favGrid").innerHTML = `<p style="grid-column:span 2; text-align:center; color:var(--muted)">لا توجد هواتف محفوظة بعد.</p>`;
        return;
    }
    $("favGrid").innerHTML = savedFavs.map((p, i) => `
        <div class="card" data-fav-idx="${i}">
            <div class="card-icon">⭐</div>
            <div class="card-title">${p[0]}</div>
            <div class="card-sub">عام: ${p[1]} • DPI: ${p[8]}</div>
        </div>
    `).join("");

    // ربط آمن بدون inline strings
    $("favGrid").querySelectorAll("[data-fav-idx]").forEach(card => {
        card.onclick = () => {
            const i = parseInt(card.dataset.favIdx);
            const navBtns = document.querySelectorAll(".nav-item");
            switchTab("sensi", navBtns[0]);
            openPhone(savedFavs[i], "مفضلة الماكر");
        };
    });
}

/* ===================== مختبر السحبة ===================== */
(function initDragTest() {
    const circle = $("fireCircle");
    if (!circle) return;
    let startY = 0, startTime = 0;

    circle.addEventListener("touchstart", e => {
        startY = e.touches[0].clientY;
        startTime = Date.now();
        circle.style.transition = "none";
    }, { passive: true });

    circle.addEventListener("touchmove", e => {
        let dy = e.touches[0].clientY - startY;
        if (dy < 0 && dy > -180) circle.style.transform = `translateY(${dy}px)`;
    }, { passive: true });

    circle.addEventListener("touchend", e => {
        let dy = startY - e.changedTouches[0].clientY;
        let dt = Math.max((Date.now() - startTime) / 1000, 0.01);
        circle.style.transition = "0.3s";
        circle.style.transform = "translateY(0)";
        if (dy > 40) {
            playBeep(800, 0.1);
            let speed = Math.round(dy / dt);
            $("dragResult").innerText =
                speed > 850 ? `🔥 سحبة أسطورية (${speed} px/s) - يناسبك زر 43%` :
                speed > 450 ? `✅ سحبة ممتازة (${speed} px/s) - يناسبك زر 47%` :
                              `⚠️ سحبة بطيئة (${speed} px/s) - ارفع الحساسية إلى 195+`;
        }
    });
})();

/* ===================== مسرع الأداء ===================== */
function toggleCheck(el) {
    playBeep(640);
    el.classList.toggle("done");
    el.lastElementChild.innerText = el.classList.contains("done") ? "✅" : "⬜";
    let count = document.querySelectorAll(".check-item.done").length;
    $("boostStatus").innerText = `الجاهزية: ${count * 20}% ${count === 5 ? "🚀 جاهز للعب!" : ""}`;
}

/* ===================== نسخ كل الإعدادات ===================== */
function copyAll() {
    playBeep(750);
    if (!currentPhoneData) return;
    let lines = [...document.querySelectorAll(".stat-head")].map(e => e.innerText.replace("\n", ": "));
    let txt = `🔥 إعدادات الماكر FF PRO لهاتف ${$("pName").innerText}:\n${lines.join("\n")}\nزر الضرب: ${$("vFire").innerText} | DPI: ${$("vDpi").innerText} | الجرافيك: ${$("vGfx").innerText}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => showToast("✅ تم نسخ إعدادات الماكر!")).catch(() => fallbackCopy(txt));
    } else {
        fallbackCopy(txt);
    }
}

/* ===================== مشاركة الإعدادات ===================== */
function shareSettings() {
    playBeep(750);
    if (!currentPhoneData) return;
    let lines = [...document.querySelectorAll(".stat-head")].map(e => e.innerText.replace("\n", ": "));
    let txt = `🔥 إعدادات الماكر FF PRO لهاتف ${$("pName").innerText}:\n${lines.join("\n")}\nزر الضرب: ${$("vFire").innerText} | DPI: ${$("vDpi").innerText} | الجرافيك: ${$("vGfx").innerText}`;

    if (navigator.share) {
        navigator.share({ title: "إعدادات الماكر FF PRO", text: txt })
            .catch(() => {});
    } else {
        copyText(txt);
        showToast("📋 تم نسخ الإعدادات (المشاركة غير مدعومة)");
    }
}

/* ===================== Toast ===================== */
function showToast(msg) {
    let t = $("toast");
    t.innerText = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2300);
}

/* ===================== تشغيل أولي ===================== */
showBrands();

/* ===================== تسجيل Service Worker (PWA) ===================== */
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
    });
}