const ASSET_BASE = "../";

async function loadSiteData() {
  try {
    const r = await fetch(ASSET_BASE + "data/phones.json", { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch {}
  if (window.HUAWEI_PHONES) return window.HUAWEI_PHONES;
  throw new Error("无法加载机型数据");
}

function initMenu() {
  document.getElementById("menuToggle")?.addEventListener("click", () => {
    document.getElementById("navLinks")?.classList.toggle("open");
  });
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

function enhanceCinemaPlayer(wrapper, video) {
  if (!wrapper || !video || wrapper.dataset.enhanced === "1") return;
  wrapper.dataset.enhanced = "1";
  wrapper.classList.add("cinema-player");
  video.removeAttribute("controls");
  const PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>`;
  const PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
  const VOL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
  const MUTE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
  const FS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;

  const cBtn = document.createElement("button");
  cBtn.type = "button"; cBtn.className = "cinema-center-play"; cBtn.innerHTML = PLAY;
  const ctrl = document.createElement("div");
  ctrl.className = "cinema-controls";
  ctrl.innerHTML = `
    <div class="cinema-progress-wrap"><div class="cinema-progress-track"><div class="cinema-progress-buffer"></div><div class="cinema-progress-fill"></div></div></div>
    <div class="cinema-bar">
      <div class="cinema-left">
        <button type="button" class="cinema-btn js-play">${PLAY}</button>
        <button type="button" class="cinema-btn js-mute">${VOL}</button>
        <input type="range" class="cinema-vol js-vol" min="0" max="1" step="0.05" value="1">
        <span class="cinema-time js-time">00:00 / 00:00</span>
      </div>
      <div class="cinema-right">
        <button type="button" class="cinema-btn cinema-speed js-speed">1.0x</button>
        <button type="button" class="cinema-btn js-fs">${FS}</button>
      </div>
    </div>`;
  wrapper.append(cBtn, ctrl);

  const playBtn = ctrl.querySelector(".js-play"), muteBtn = ctrl.querySelector(".js-mute"),
    vol = ctrl.querySelector(".js-vol"), timeEl = ctrl.querySelector(".js-time"),
    speedBtn = ctrl.querySelector(".js-speed"), fsBtn = ctrl.querySelector(".js-fs"),
    pWrap = ctrl.querySelector(".cinema-progress-wrap"), pFill = ctrl.querySelector(".cinema-progress-fill"),
    pBuf = ctrl.querySelector(".cinema-progress-buffer");
  const speeds = [1, 1.25, 1.5, 2]; let sIdx = 0, timer = null;

  const resetIdle = () => {
    wrapper.classList.remove("controls-idle"); clearTimeout(timer);
    if (!video.paused) timer = setTimeout(() => wrapper.classList.add("controls-idle"), 2400);
  };
  const syncPlay = () => {
    const playing = !video.paused && !video.ended;
    wrapper.classList.toggle("is-playing", playing);
    playBtn.innerHTML = playing ? PAUSE : PLAY;
    resetIdle();
  };
  const syncTime = () => {
    const c = video.currentTime || 0, d = video.duration || 0;
    timeEl.textContent = `${formatTime(c)} / ${formatTime(d)}`;
    pFill.style.width = d > 0 ? `${(c / d) * 100}%` : "0%";
    if (video.buffered?.length && d > 0) pBuf.style.width = `${Math.min(100, (video.buffered.end(video.buffered.length - 1) / d) * 100)}%`;
  };
  const toggle = () => {
    if (video.paused || video.ended) video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
    else video.pause();
  };
  cBtn.onclick = toggle; playBtn.onclick = toggle; video.onclick = toggle;
  muteBtn.onclick = () => { video.muted = !video.muted; muteBtn.innerHTML = video.muted ? MUTE : VOL; vol.value = video.muted ? 0 : video.volume; };
  vol.oninput = () => { video.volume = Number(vol.value); video.muted = video.volume === 0; muteBtn.innerHTML = video.muted ? MUTE : VOL; };
  speedBtn.onclick = () => { sIdx = (sIdx + 1) % speeds.length; video.playbackRate = speeds[sIdx]; speedBtn.textContent = `${speeds[sIdx]}x`; };
  fsBtn.onclick = () => document.fullscreenElement ? document.exitFullscreen() : wrapper.requestFullscreen?.();
  pWrap.onclick = (e) => {
    const rect = pWrap.getBoundingClientRect();
    if (video.duration) { video.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * video.duration; syncTime(); }
  };
  wrapper.addEventListener("mousemove", resetIdle);
  ["play", "pause", "ended"].forEach((ev) => video.addEventListener(ev, syncPlay));
  ["timeupdate", "loadedmetadata", "progress"].forEach((ev) => video.addEventListener(ev, syncTime));
  syncPlay(); syncTime();
}

function playAuto(video) {
  const go = () => video.play().catch(() => { video.muted = true; video.play().catch(() => {}); });
  video.readyState >= 2 ? go() : (video.addEventListener("canplay", go, { once: true }), go());
}

const TIER_MAP = { mate70: "FLAGSHIP · 全能旗舰", pura70: "ULTRA · 移动影像巅峰", nova13: "YOUTHFUL · 潮流人像", matext: "ULTIMATE DESIGN · 三折叠" };

document.addEventListener("DOMContentLoaded", async () => {
  initMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
    // Interactive DJI Hero Carousel across 4 models
    const dots = document.getElementById("heroCarouselDots");
    const setSlide = (p) => {
      document.getElementById("heroBg").src = ASSET_BASE + p.image;
      document.getElementById("heroTier").textContent = TIER_MAP[p.id] || p.series;
      document.getElementById("heroTitle").textContent = p.name;
      document.getElementById("heroSub").textContent = p.tagline;
      document.getElementById("heroLearn").href = `detail.html?id=${p.id}`;
      document.getElementById("heroBook").href = `booking.html?model=${p.id}`;
      dots.querySelectorAll(".dji-slide-tab").forEach((b) => b.classList.toggle("active", b.dataset.id === p.id));
    };
    dots.innerHTML = data.phones
      .map((p, i) => `<button class="dji-slide-tab ${i === 0 ? "active" : ""}" data-id="${p.id}">${p.name.replace("HUAWEI ", "")}</button>`)
      .join("");
    dots.onclick = (e) => {
      const b = e.target.closest(".dji-slide-tab");
      const target = b && data.phones.find((x) => x.id === b.dataset.id);
      if (target) setSlide(target);
    };
    setSlide(data.phones[0]);

    // DJI 0px square-cornered two-up product showroom tiles
    document.getElementById("djiTiles").innerHTML = data.phones
      .map((p) => `
        <article class="dji-tile">
          <div>
            <div class="dji-tier">${TIER_MAP[p.id]}</div>
            <h2>${p.name}</h2>
            <p>${p.subtitle} · ${p.priceText}</p>
            <div class="dji-tile-links">
              <a href="detail.html?id=${p.id}">了解更多 &rsaquo;</a>
              <a href="booking.html?model=${p.id}">预约品鉴 &rsaquo;</a>
            </div>
          </div>
          <div class="dji-tile-img"><img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy"></div>
        </article>`)
      .join("");

    // DJI 4-Column Giant-Number Comparison Matrix
    const compCols = document.getElementById("djiCompareCols");
    const compTabs = document.getElementById("compTabs");
    const drawCompare = (mode) => {
      compTabs.querySelectorAll(".dji-comp-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      compCols.innerHTML = data.phones.map((p) => {
        const blocks = mode === "power"
          ? [[p.battery.split("·")[0].trim(), "高密度电池容量"], [p.battery.split("·")[1]?.trim() || "100W", "有线超级快充"], [p.satellite.split("+")[0].trim(), "卫星通信能力"]]
          : [[p.screen.split(" ")[0], p.screen], [p.camera.slice(0, 8), p.camera], [p.priceText, "官方参考起售价"]];
        return `
          <div class="dji-comp-col">
            <img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy">
            <div class="dji-comp-name">${p.name.replace("HUAWEI ", "")}</div>
            <div class="dji-comp-price">${p.series}</div>
            ${blocks.map(([big, cap]) => `<div class="dji-spec-block"><div class="dji-spec-big">${big}</div><div class="dji-spec-cap">${cap}</div></div>`).join("")}
            <div style="margin-top:16px;"><a class="dji-primary-btn" href="detail.html?id=${p.id}">查看详情</a></div>
          </div>`;
      }).join("");
    };
    compTabs.onclick = (e) => { const b = e.target.closest(".dji-comp-tab"); if (b) drawCompare(b.dataset.mode); };
    drawCompare("imaging");

    // DJI Media Theater
    const tabs = document.getElementById("videoTabs");
    const player = document.getElementById("mainVideo");
    enhanceCinemaPlayer(document.getElementById("homeVideoPlayer"), player);
    const setVid = (v, auto) => {
      player.pause();
      player.poster = ASSET_BASE + v.poster;
      player.src = ASSET_BASE + v.src;
      player.load();
      document.getElementById("videoTitle").textContent = v.title;
      document.getElementById("videoDesc").textContent = v.description;
      tabs.querySelectorAll(".dji-media-btn").forEach((b) => b.classList.toggle("active", b.dataset.vid === v.id));
      if (auto) playAuto(player);
    };
    tabs.innerHTML = data.videos.map((v, i) => `<button class="dji-media-btn ${i === 0 ? "active" : ""}" data-vid="${v.id}">${v.tabLabel}</button>`).join("");
    tabs.onclick = (e) => {
      const b = e.target.closest(".dji-media-btn");
      const target = b && data.videos.find((v) => v.id === b.dataset.vid);
      if (target) setVid(target, true);
    };
    setVid(data.videos[0], false);
  }

  if (page === "models") {
    let form = "全部", kw = "";
    const grid = document.getElementById("modelsGrid");
    const draw = () => {
      const list = data.phones.filter((p) => (form === "全部" || p.formFactor === form) && (!kw || (p.name + p.subtitle + p.tagline).toLowerCase().includes(kw)));
      grid.innerHTML = list.length ? list.map((p) => `
        <article class="dji-tile">
          <div>
            <div class="dji-tier">${TIER_MAP[p.id]}</div>
            <h2>${p.name}</h2>
            <p>${p.subtitle} · ${p.priceText}</p>
            <div class="dji-tile-links"><a href="detail.html?id=${p.id}">了解更多 &rsaquo;</a><a href="booking.html?model=${p.id}">预约品鉴 &rsaquo;</a></div>
          </div>
          <div class="dji-tile-img"><img src="${ASSET_BASE + p.image}" alt="${p.name}"></div>
        </article>`).join("") : `<p style="padding:36px;text-align:center;color:var(--ink-2);">未找到匹配机型</p>`;
    };
    document.getElementById("formFilters").onclick = (e) => {
      const b = e.target.closest(".dji-comp-tab"); if (!b) return;
      form = b.dataset.val; e.currentTarget.querySelectorAll(".dji-comp-tab").forEach((x) => x.classList.toggle("active", x === b)); draw();
    };
    document.getElementById("searchInput").oninput = (e) => { kw = e.target.value.trim().toLowerCase(); draw(); };
    draw();
  }

  if (page === "detail") {
    const id = new URLSearchParams(location.search).get("id") || "mate70";
    const p = data.phones.find((x) => x.id === id) || data.phones[0];
    document.title = `${p.name} — DJI 展厅风格版`;
    document.getElementById("detailRoot").innerHTML = `
      <div class="container">
        <div class="dji-store-split">
          <div>
            <div style="background:var(--fog);margin-bottom:20px;"><img src="${ASSET_BASE + p.image}" alt="${p.name}" style="width:100%;"></div>
            <div class="video-frame-wrap cinema-player" id="detailPlayer"><video id="detailVideo" playsinline preload="metadata" poster="${ASSET_BASE + p.image}" src="${ASSET_BASE + p.officialVideo}"></video></div>
            <div style="display:flex;gap:10px;margin-top:12px;">
              <button class="dji-primary-btn" id="btnOff">播放官方短片</button>
              <button class="dji-ghost-btn" style="color:var(--ink);border-color:var(--ink);" id="btnAi">播放 AI 概念片</button>
            </div>
          </div>
          <div>
            <div class="dji-tier">${TIER_MAP[p.id]}</div>
            <h1 style="font-size:34px;font-weight:600;letter-spacing:-0.03em;margin-bottom:8px;">${p.name}</h1>
            <div style="font-size:22px;font-weight:600;color:var(--ink);margin-bottom:14px;">${p.priceText}</div>
            <p style="font-size:14px;color:var(--ink-2);margin-bottom:20px;">${p.tagline}</p>
            <div class="dji-option-card active">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong>标准旗舰版</strong><span style="background:var(--badge-orange);color:#fff;font-size:11px;padding:2px 8px;border-radius:4px;">主推配置</span>
              </div>
              <div style="font-size:13px;color:var(--ink-2);">${p.screen} ｜ ${p.camera} ｜ ${p.battery}</div>
            </div>
            <div style="background:var(--panel);border-radius:8px;padding:16px;margin-bottom:20px;font-size:13px;color:var(--ink-2);">
              ${p.highlights.map((h) => `<div style="margin-bottom:6px;">• ${h}</div>`).join("")}
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <a class="dji-btn-buy" href="booking.html?model=${p.id}">立即预约品鉴</a>
              <a class="dji-btn-tint" href="models.html">返回全部机型</a>
            </div>
          </div>
        </div>
      </div>`;
    const v = document.getElementById("detailVideo");
    enhanceCinemaPlayer(document.getElementById("detailPlayer"), v);
    document.getElementById("btnOff").onclick = () => { v.src = ASSET_BASE + p.officialVideo; v.load(); playAuto(v); };
    document.getElementById("btnAi").onclick = () => { v.src = ASSET_BASE + p.aiVideo; v.load(); playAuto(v); };
  }

  if (page === "brand") {
    const tabs = document.getElementById("copyTabs");
    const keys = Object.keys(data.socialCopy);
    const show = (k) => {
      const it = data.socialCopy[k];
      document.getElementById("copyTag").textContent = `${it.platform} · ${it.tag}`;
      document.getElementById("copyTitle").textContent = it.title;
      document.getElementById("copyContent").textContent = it.content;
      tabs.querySelectorAll(".dji-comp-tab").forEach((b) => b.classList.toggle("active", b.dataset.key === k));
    };
    tabs.innerHTML = keys.map((k, i) => `<button class="dji-comp-tab ${i === 0 ? "active" : ""}" data-key="${k}">${data.socialCopy[k].platform}</button>`).join("");
    tabs.onclick = (e) => { const b = e.target.closest(".dji-comp-tab"); if (b) show(b.dataset.key); };
    document.getElementById("copyActionBtn").onclick = async () => {
      try { await navigator.clipboard.writeText(document.getElementById("copyTitle").textContent + "\n\n" + document.getElementById("copyContent").textContent); } catch {}
    };
    show(keys[0]);
  }

  if (page === "booking") {
    const sel = document.getElementById("modelSelect");
    sel.innerHTML = data.phones.map((p) => `<option value="${p.id}">${p.name}（${p.priceText}）</option>`).join("");
    const pre = new URLSearchParams(location.search).get("model");
    if (pre && data.phones.some((p) => p.id === pre)) sel.value = pre;
    const dIn = document.getElementById("visitDate");
    const tmr = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    dIn.min = tmr; dIn.value = tmr;
    const KEY = "huawei_dji_bookings";
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
    const draw = () => {
      const arr = get();
      document.getElementById("recordsList").innerHTML = arr.length
        ? arr.map((r, i) => `<div class="dji-option-card"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName}</strong><span style="color:var(--store-blue);font-size:13px;">${r.code}</span></div><div style="font-size:13px;color:var(--ink-2);margin:6px 0;">${r.city} · ${r.store} ｜ ${r.date}</div><button class="dji-btn-tint" style="height:30px;padding:0 14px;font-size:12px;" data-del="${i}">取消预约</button></div>`).join("")
        : `<p style="color:var(--ink-2);font-size:14px;">暂无预约记录。</p>`;
    };
    document.getElementById("recordsList").onclick = (e) => {
      const b = e.target.closest("[data-del]"); if (!b) return;
      const arr = get(); arr.splice(Number(b.dataset.del), 1); localStorage.setItem(KEY, JSON.stringify(arr)); draw();
    };
    document.getElementById("bookingForm").onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById("userName").value.trim(), phone = document.getElementById("userPhone").value.trim();
      if (!name || !/^1\d{10}$/.test(phone)) { alert("请输入姓名与 11 位手机号"); return; }
      const chosen = data.phones.find((p) => p.id === sel.value) || data.phones[0];
      const code = "HW" + Math.floor(100000 + Math.random() * 900000);
      const arr = get(); arr.unshift({ code, modelName: chosen.name, city: document.getElementById("citySelect").value, store: document.getElementById("storeSelect").value, date: dIn.value, name, phone });
      localStorage.setItem(KEY, JSON.stringify(arr)); draw();
      document.getElementById("modalBody").innerHTML = `<p>单号：<strong>${code}</strong></p><p>机型：${chosen.name}</p>`;
      document.getElementById("bookingModal").classList.add("open");
    };
    document.getElementById("closeModal").onclick = () => document.getElementById("bookingModal").classList.remove("open");
    draw();
  }
});
