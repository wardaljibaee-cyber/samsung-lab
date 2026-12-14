const statLabels = ["🎯 عام (General)", "🔴 نقطة حمراء (Red Dot)", "🔭 عدسة 2X", "🔬 عدسة 4X", "🎯 قناصة (AWM)", "👁️ نظرة حرة"];
let viewState = "brands";
let currentBrand = "";
let currentPhoneData = null;
let savedFavs = JSON.parse(localStorage.getItem("maker_favs") || "[]");
let soundEnabled = localStorage.getItem("maker_sound") !== "false";

const $ = id => document.getElementById(id);

window.addEventListener("load", () => {
    const sBtn = $("soundBtn");
    if (sBtn) sBtn.innerText = soundEnabled ? "🔊 الصوت" : "🔇 صامت";

    setTimeout(() => {
        const sp = $("splash");
        if (sp) {
            sp.style.opacity = "0";
            setTimeout(() => { sp.style.display = "none"; }, 500);
        }
    }, 1500);
});

let audioCtx = null;
function getAudioCtx() {
    if (!audioCtx) {
        try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
        catch(e) { return null; }
    }
    return audioCtx;
}

function playBeep(freq, dur) {
    freq = freq || 520;
    dur = dur || 0.06;
    if (!soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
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

function setCustomBg(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
        showToast("⚠️ الصورة كبيرة!");
        return;
    }
    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            localStorage.setItem("maker_bg", evt.target.result);
            applyBgImage(evt.target.result);
            showToast("🖼️ تم تعيين الخلفية!");
        } catch(err) {
            showToast("⚠️ مساحة التخزين ممتلئة!");
        }
    };
    reader.readAsDataURL(file);
}

function applyBgImage(url) {
    document.body.style.backgroundImage = "linear-gradient(rgba(8,9,13,0.8), rgba(8,9,13,0.92)), url('" + url + "')";
}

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
    if (tab === "sensi" && viewState === "brands") showBrands();
}

function showBrands() {
    viewState = "brands";
    currentBrand = "";
    $("backBtn").style.display = "none";
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";
    $("grid").style.display = "grid";
    $("searchInput").value = "";
    $("grid").innerHTML = Object.keys(db).map(function(b) {
        return '<div class="card" onclick="playBeep(550); showPhones(\'' + b + '\')">' +
            '<div class="card-icon">' + db[b].icon + '</div>' +
            '<div class="card-title">' + b + '</div>' +
            '<div class="card-sub">' + db[b].phones.length + ' هواتف</div>' +
        '</div>';
    }).join("");
}

function showPhones(brand) {
    viewState = "phones";
    currentBrand = brand;
    $("backBtn").style.display = "flex";
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";
    $("grid").style.display = "grid";
    $("searchInput").value = "";
    $("grid").innerHTML = db[brand].phones.map(function(p, i) {
        return '<div class="card" onclick="playBeep(620); openPhone(db[\'' + brand + '\'].phones[' + i + '], \'' + brand + '\')">' +
            '<div class="card-icon">📲</div>' +
            '<div class="card-title">' + p[0] + '</div>' +
            '<div class="card-sub">DPI ' + p[8] + ' • ' + p[9] + '</div>' +
        '</div>';
    }).join("");
}

function openPhone(p, brand) {
    viewState = "sensi";
    currentPhoneData = p.slice();
    $("backBtn").style.display = "flex";
    $("grid").style.display = "none";
    $("smartBox").style.display = "none";
    $("sensiPanel").style.display = "block";
    $("pName").innerText = p[0];
    $("pTag").innerText = brand;
    $("vFire").innerText = p[7];
    $("vDpi").innerText = p[8];
    $("vGfx").innerText = p[9];
    try { localStorage.setItem("maker_last_phone", JSON.stringify({brand: brand, phone: p[0]})); } catch(e) {}
    updateFavStar();
    document.querySelectorAll(".mode-btn").forEach(function(b, idx) { b.classList.toggle("active", idx === 0); });
    drawBars(p);
}

function drawBars(p) {
    $("barsBox").innerHTML = statLabels.map(function(lbl, i) {
        var val = Math.min(200, p[i + 1] || 0);
        var pct = Math.round((val / 200) * 100);
        return '<div class="stat">' +
            '<div class="stat-head"><span>' + lbl + '</span><span class="stat-val">' + val + '</span></div>' +
            '<div class="bar"><div class="fill" data-w="' + pct + '%"></div></div>' +
        '</div>';
    }).join("");
    setTimeout(function() {
        document.querySelectorAll(".fill").forEach(function(f) { f.style.width = f.dataset.w; });
    }, 40);
}

function switchWeapon(mode, btn) {
    playBeep(600);
    if (!currentPhoneData) return;
    document.querySelectorAll(".mode-btn").forEach(function(b) { b.classList.remove("active"); });
    btn.classList.add("active");
    var m = currentPhoneData.slice();
    if (mode === "sg") {
        m[1] = Math.min(200, (m[1] || 0) + 4);
        m[2] = Math.min(200, (m[2] || 0) + 5);
    } else if (mode === "smg") {
        m[1] = Math.max(120, (m[1] || 0) - 6);
        m[2] = Math.max(120, (m[2] || 0) - 5);
    }
    drawBars(m);
}

function goBack() {
    playBeep(400);
    if (viewState === "sensi" && currentBrand) showPhones(currentBrand);
    else showBrands();
}

function handleSearch() {
    var q = $("searchInput").value.trim().toLowerCase();
    $("sensiPanel").style.display = "none";
    $("smartBox").style.display = "none";

    if (!q) { showBrands(); return; }

    $("backBtn").style.display = "flex";
    $("grid").style.display = "grid";
    var html = "", count = 0;

    for (var b in db) {
        db[b].phones.forEach(function(p, i) {
            if (p[0].toLowerCase().indexOf(q) !== -1) {
                count++;
                html += '<div class="card" onclick="playBeep(620); openPhone(db[\'' + b + '\'].phones[' + i + '], \'' + b + '\')">' +
                    '<div class="card-icon">📲</div>' +
                    '<div class="card-title">' + p[0] + '</div>' +
                    '<div class="card-sub">' + b + '</div>' +
                '</div>';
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

function generateSmart() {
    playBeep(700);
    var name = $("searchInput").value.trim() || "جهازي";
    var tier = $("tierSelect").value;
    var off = 0;
    for (var i = 0; i < name.length; i++) off += name.charCodeAt(i);
    off = off % 5;

    var map = {
        low:  { s: [194+off, 187+off, 180+off, 172+off, 90+off, 150+off], fire: "42%", dpi: "480", gfx: "ناعم" },
        mid:  { s: [181+off, 174+off, 167+off, 159+off, 80+off, 135+off], fire: "46%", dpi: "560", gfx: "قياسي" },
        high: { s: [161+off, 154+off, 147+off, 139+off, 68+off, 116+off], fire: "52%", dpi: "افتراضي", gfx: "ماكس" },
        ios:  { s: [156+off, 149+off, 142+off, 134+off, 64+off, 110+off], fire: "53%", dpi: "iOS", gfx: "ماكس" }
    };

    var m = map[tier];
    var phoneData = [name].concat(m.s).concat([m.fire, m.dpi, m.gfx]);
    currentBrand = "";
    openPhone(phoneData, "حساب الماكر الذكي");
}

function generateNicks() {
    var raw = $("nickInput").value.trim() || "الماكر";
    
    var styles = [
        "꧁༒☬" + raw + "☬༒꧂", "꧁༺" + raw + "༻꧂", "꧁☆☬" + raw + "☬☆꧂", "꧁☬" + raw + "☬꧂", "☬" + raw + "☬",
        "〄" + raw + "〄", "↭" + raw + "↭", "☬༒" + raw + "༒☬", "༺" + raw + "༻", "༼" + raw + "༽", 
        "☬" + raw + "☬", "༒" + raw + "༒", "꧁༒" + raw + "༒꧂", "❂" + raw + "❂", "✵" + raw + "✵",
        "🔥" + raw + "🔥", "⚡" + raw + "⚡", "☠" + raw + "☠", "💀" + raw + "💀", "💥" + raw + "💥",
        "🔪" + raw + "🔪", "🗡" + raw + "🗡", "🩸" + raw + "🩸", "☄" + raw + "☄", "🌋" + raw + "🌋",
        "★彡[" + raw + "]彡★", "☆" + raw + "☆", "★" + raw + "★", "♡" + raw + "♡", "❤" + raw + "❤",
        "💖" + raw + "💖", "💔" + raw + "💔", "🌟" + raw + "🌟", "✨" + raw + "✨", "🌠" + raw + "🌠",
        "么" + raw + "亗", "乡" + raw + "乡", "メ" + raw + "メ", "乂" + raw + "乂", "〆" + raw + "〆",
        "『" + raw + "』", "「" + raw + "」", "【" + raw + "】", "〖" + raw + "〗", "〘" + raw + "〙",
        "ツ" + raw + "ツ", "シ" + raw + "シ", "卍" + raw + "卍", "乄" + raw + "乄", "々" + raw + "々",
        "『FF』" + raw + "ツ", "⚡" + raw + "ˣᴰ⚡", "꧁☠︎₭iℒℒℰℛ☠︎꧂ " + raw, "亗" + raw + "亗", "☬" + raw + "☬",
        "꧁" + raw + "꧂", "❣" + raw + "❣", "💕" + raw + "💕", "💘" + raw + "💘", "💝" + raw + "💝", 
        "💟" + raw + "💟", "ღ" + raw + "ღ", "♡" + raw + "♡", "♥" + raw + "♥", "❥" + raw + "❥", 
        "💓" + raw + "💓", "▁" + raw + "▁", "▂" + raw + "▂", "▃" + raw + "▃", "▄" + raw + "▄", 
        "▅" + raw + "▅", "▆" + raw + "▆", "▇" + raw + "▇", "█" + raw + "█", "▓" + raw + "▓", 
        "▒" + raw + "▒", "◢" + raw + "◣", "◤" + raw + "◥", "▲" + raw + "▲", "▼" + raw + "▼", 
        "◆" + raw + "◆", "◇" + raw + "◇", "■" + raw + "■", "□" + raw + "□", "●" + raw + "●", 
        "○" + raw + "○", "➤" + raw + "➤", "➔" + raw + "➔", "➔" + raw + "➔", "↔" + raw + "↔", 
        "↕" + raw + "↕", "⇨" + raw + "⇨", "⇦" + raw + "⇦", "⇧" + raw + "⇧", "⇩" + raw + "⇩", 
        "➢" + raw + "➢", "♫" + raw + "♫", "♪" + raw + "♪", "♬" + raw + "♬", "🎵" + raw + "🎵", 
        "🎶" + raw + "🎶", "✿" + raw + "✿", "❀" + raw + "❀", "✾" + raw + "✾", "❁" + raw + "❁", 
        "❃" + raw + "❃", "🌹" + raw + "🌹", "🌸" + raw + "🌸", "🌺" + raw + "🌺", "🌻" + raw + "🌻", 
        "🍀" + raw + "🍀", "♔" + raw + "♔", "♕" + raw + "♕", "♖" + raw + "♖", "♗" + raw + "♗", 
        "♘" + raw + "♘", "♙" + raw + "♙", "👑" + raw + "👑", "💎" + raw + "💎", "🔱" + raw + "🔱", 
        "🏆" + raw + "🏆"
    ];

    var extraStyles = [];
    var brackets = [
        ["【", "】"], ["〖", "〗"], ["『", "』"], ["「", "」"], ["《", "》"], 
        ["〈", "〉"], ["〔", "〕"], ["〘", "〙"], ["〚", "〛"], ["❪", "❫"]
    ];
    var symbols = ["☬", "亗", "〆", "乂", "々", "メ", "彡", "꧁", "꧂", "༒", "༺", "༻", "★", "☆", "⚡", "🔥", "💧", "🌪", "💀", "☠"];

    for (var i = 0; i < brackets.length; i++) {
        for (var j = 0; j < symbols.length; j++) {
            extraStyles.push(brackets[i][0] + symbols[j] + raw + symbols[j] + brackets[i][1]);
            extraStyles.push(brackets[i][0] + symbols[j] + raw + symbols[(j+1)%symbols.length] + brackets[i][1]);
        }
    }

    var allStyles = styles.concat(extraStyles);

    var html = '<div style="max-height: 400px; overflow-y: auto; padding-left: 5px; padding-right: 5px;">';
    for (var i = 0; i < allStyles.length; i++) {
        if (i > 0 && i % 20 === 0) {
            html += '<div style="text-align:center; margin: 10px 0; color: var(--accent); font-size: 12px;">--- المزيد ---</div>';
        }

        html += '<div class="nick-row" style="margin-bottom: 6px; padding: 8px;">' +
            '<span class="nick-txt" style="font-size: 14px;">' + escapeHtml(allStyles[i]) + '</span>' +
            '<button class="copy-mini" data-idx="' + i + '" style="padding: 4px 10px; font-size: 11px;">نسخ</button>' +
        '</div>';
    }
    html += '</div>';
    
    $("nickResults").innerHTML = html;

    var btns = $("nickResults").querySelectorAll(".copy-mini");
    btns.forEach(function(btn, i) {
        btn.onclick = function() { copyText(allStyles[i]); };
    });
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function(c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

function copyText(txt) {
    playBeep(750);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt)
            .then(function() { showToast("✅ تم النسخ!"); })
            .catch(function() { fallbackCopy(txt); });
    } else {
        fallbackCopy(txt);
    }
}

function fallbackCopy(txt) {
    var ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast("✅ تم النسخ!"); }
    catch(e) { showToast("⚠️ فشل النسخ"); }
    document.body.removeChild(ta);
}

function toggleFav() {
    playBeep(680);
    if (!currentPhoneData) return;
    var idx = -1;
    for (var i = 0; i < savedFavs.length; i++) {
        if (savedFavs[i][0] === currentPhoneData[0]) { idx = i; break; }
    }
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
    var isFav = false;
    for (var i = 0; i < savedFavs.length; i++) {
        if (savedFavs[i][0] === currentPhoneData[0]) { isFav = true; break; }
    }
    $("favBtn").innerText = isFav ? "⭐" : "☆";
}

function renderFavs() {
    if (savedFavs.length === 0) {
        $("favGrid").innerHTML = '<p style="grid-column:span 2; text-align:center; color:var(--muted)">لا توجد هواتف محفوظة بعد.</p>';
        return;
    }
    var html = "";
    for (var i = 0; i < savedFavs.length; i++) {
        var p = savedFavs[i];
        html += '<div class="card" data-fav-idx="' + i + '">' +
            '<div class="card-icon">⭐</div>' +
            '<div class="card-title">' + p[0] + '</div>' +
            '<div class="card-sub">عام: ' + p[1] + ' • DPI: ' + p[8] + '</div>' +
        '</div>';
    }
    $("favGrid").innerHTML = html;

    $("favGrid").querySelectorAll("[data-fav-idx]").forEach(function(card) {
        card.onclick = function() {
            var idx = parseInt(card.dataset.favIdx);
            var navBtns = document.querySelectorAll(".nav-item");
            switchTab("sensi", navBtns[0]);
            openPhone(savedFavs[idx], "مفضلة الماكر");
        };
    });
}

(function() {
    var circle = $("fireCircle");
    if (!circle) return;
    var startY = 0, startTime = 0;

    circle.addEventListener("touchstart", function(e) {
        startY = e.touches[0].clientY;
        startTime = Date.now();
        circle.style.transition = "none";
    }, { passive: true });

    circle.addEventListener("touchmove", function(e) {
        var dy = e.touches[0].clientY - startY;
        if (dy < 0 && dy > -180) circle.style.transform = "translateY(" + dy + "px)";
    }, { passive: true });

    circle.addEventListener("touchend", function(e) {
        var dy = startY - e.changedTouches[0].clientY;
        var dt = Math.max((Date.now() - startTime) / 1000, 0.01);
        circle.style.transition = "0.3s";
        circle.style.transform = "translateY(0)";
        if (dy > 40) {
            playBeep(800, 0.1);
            var speed = Math.round(dy / dt);
            var msg = "";
            if (speed > 850) msg = "🔥 سحبة أسطورية (" + speed + " px/s) - يناسبك زر 43%";
            else if (speed > 450) msg = "✅ سحبة ممتازة (" + speed + " px/s) - يناسبك زر 47%";
            else msg = "⚠️ سحبة بطيئة (" + speed + " px/s) - ارفع الحساسية إلى 195+";
            $("dragResult").innerText = msg;
        }
    });
})();

function toggleCheck(el) {
    playBeep(640);
    el.classList.toggle("done");
    el.lastElementChild.innerText = el.classList.contains("done") ? "✅" : "⬜";
    var count = document.querySelectorAll(".check-item.done").length;
    $("boostStatus").innerText = "الجاهزية: " + (count * 20) + "% " + (count === 5 ? "🚀 جاهز للعب!" : "");
}

function copyAll() {
    playBeep(750);
    if (!currentPhoneData) return;
    var lines = [];
    document.querySelectorAll(".stat-head").forEach(function(e) {
        lines.push(e.innerText.replace("\n", ": "));
    });
    var txt = "🔥 إعدادات الماكر FF PRO لهاتف " + $("pName").innerText + ":\n" +
              lines.join("\n") + "\n" +
              "زر الضرب: " + $("vFire").innerText +
              " | DPI: " + $("vDpi").innerText +
              " | الجرافيك: " + $("vGfx").innerText;
    copyText(txt);
}

function showToast(msg) {
    var t = $("toast");
    t.innerText = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(function() { t.classList.remove("show"); }, 2300);
}

showBrands();