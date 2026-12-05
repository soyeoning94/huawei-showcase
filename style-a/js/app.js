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
  const b = document.getElementById("menuToggle");
  const n = document.getElementById("navLinks");
  b?.addEventListener("click", () => n?.classList.toggle("open"));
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

function renderEditorialRow(p, idx) {
  return `
    <article class="editorial-row ${idx % 2 === 1 ? "reverse" : ""}">
      <div class="ed-info">
        <span class="ed-idx">NO. 0${idx + 1} · ${p.series}</span>
        <h3>${p.name}</h3>
        <div class="ed-price">${p.priceText}</div>
        <p class="ed-desc">${p.tagline}</p>
        <div class="ed-specs-mini">
          <div><span>屏幕</span><strong>${p.screen}</strong></div>
          <div><span>核心影像</span><strong>${p.camera}</strong></div>
          <div><span>续航快充</span><strong>${p.battery}</strong></div>
          <div><span>卫星通信</span><strong>${p.satellite}</strong></div>
        </div>
        <div class="ed-actions">
          <a class="btn-editorial btn-editorial-fill" href="detail.html?id=${p.id}">阅读完整评测</a>
          <a class="btn-editorial" href="booking.html?model=${p.id}">预约门店品鉴</a>
        </div>
      </div>
      <div class="ed-media"><img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy"></div>
    </article>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  initMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
    document.getElementById("tocList").innerHTML = data.phones
      .map((p, i) => `<a class="toc-item" href="detail.html?id=${p.id}"><span><span class="toc-num">0${i + 1}</span>${p.name}</span><span class="toc-price">${p.priceText}</span></a>`)
      .join("");
    document.getElementById("metricsGrid").innerHTML = data.brand.metrics
      .map((m) => `<div class="mag-metric"><div class="mag-metric-val">${m.value}</div><div class="mag-metric-lbl">${m.label}</div></div>`)
      .join("");
    document.getElementById("editorialGallery").innerHTML = data.phones.map(renderEditorialRow).join("");

    const listEl = document.getElementById("videoPlaylist");
    const player = document.getElementById("mainVideo");
    const wrap = document.getElementById("homeVideoPlayer");
    enhanceCinemaPlayer(wrap, player);
    const setVid = (v, auto) => {
      player.pause();
      player.poster = ASSET_BASE + v.poster;
      player.src = ASSET_BASE + v.src;
      player.load();
      document.getElementById("videoCapTitle").textContent = v.title;
      document.getElementById("videoCapDesc").textContent = v.description;
      listEl.querySelectorAll(".playlist-item").forEach((b) => b.classList.toggle("active", b.dataset.vid === v.id));
      if (auto) playAuto(player);
    };
    listEl.innerHTML = data.videos
      .map((v, i) => `<button class="playlist-item ${i === 0 ? "active" : ""}" data-vid="${v.id}"><span class="playlist-num">REEL 0${i + 1} · ${v.tag}</span><span class="playlist-title">${v.tabLabel}</span><span class="playlist-sub">${v.title}</span></button>`)
      .join("");
    listEl.onclick = (e) => {
      const btn = e.target.closest(".playlist-item");
      const target = btn && data.videos.find((v) => v.id === btn.dataset.vid);
      if (target) setVid(target, true);
    };
    setVid(data.videos[0], false);
  }

  if (page === "models") {
    let form = "全部", tier = "全部", kw = "";
    const grid = document.getElementById("modelsGrid");
    const draw = () => {
      const list = data.phones.filter((p) => (form === "全部" || p.formFactor === form) && (tier === "全部" || p.priceTier === tier) && (!kw || (p.name + p.subtitle + p.tagline).toLowerCase().includes(kw)));
      grid.innerHTML = list.length ? list.map(renderEditorialRow).join("") : `<p style="padding:40px 0;color:var(--ink-muted);">未找到符合条件的机型。</p>`;
    };
    document.getElementById("formFilters").onclick = (e) => {
      const b = e.target.closest(".chip-btn"); if (!b) return;
      form = b.dataset.val; e.currentTarget.querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("active", x === b)); draw();
    };
    document.getElementById("tierFilters").onclick = (e) => {
      const b = e.target.closest(".chip-btn"); if (!b) return;
      tier = b.dataset.val; e.currentTarget.querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("active", x === b)); draw();
    };
    document.getElementById("searchInput").oninput = (e) => { kw = e.target.value.trim().toLowerCase(); draw(); };
    document.getElementById("compareBody").innerHTML = data.phones
      .map((p) => `<tr><td><strong><a href="detail.html?id=${p.id}">${p.name}</a></strong></td><td>${p.priceText}</td><td>${p.formFactor}</td><td>${p.screen}</td><td>${p.camera}</td><td>${p.battery}</td></tr>`)
      .join("");
    draw();
  }

  if (page === "detail") {
    const id = new URLSearchParams(location.search).get("id") || "mate70";
    const p = data.phones.find((x) => x.id === id) || data.phones[0];
    document.title = `${p.name} — 东方高定画报`;
    document.getElementById("detailRoot").innerHTML = `
      <div class="editorial-row" style="border-top:none;padding-top:0;">
        <div class="ed-info">
          <span class="ed-idx">${p.series} · ${p.formFactor}</span>
          <h1 style="font-family:var(--font-serif);font-size:38px;margin-bottom:8px;">${p.name}</h1>
          <div class="ed-price">${p.priceText}</div>
          <p class="ed-desc">${p.tagline}<br><br><strong>适用人群：</strong>${p.targetAudience}</p>
          <div class="ed-actions">
            <a class="btn-editorial btn-editorial-fill" href="booking.html?model=${p.id}">预约 ${p.name} 品鉴</a>
            <a class="btn-editorial" href="models.html">返回机型目录</a>
          </div>
        </div>
        <div class="ed-media"><img src="${ASSET_BASE + p.image}" alt="${p.name}"></div>
      </div>
      <h2 style="font-family:var(--font-serif);font-size:24px;margin-top:36px;">核心工程参数</h2>
      <div class="specs-grid">${Object.entries(p.specs).map(([k, v]) => `<div class="spec-box"><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>
      <h2 style="font-family:var(--font-serif);font-size:24px;margin-bottom:18px;">四大产品亮点</h2>
      <ul class="highlight-list">${p.highlights.map((h, i) => `<li><span style="color:var(--cinnabar);font-weight:600;">0${i + 1}</span><span>${h}</span></li>`).join("")}</ul>
      <div style="background:var(--surface);border:1px solid var(--rule);padding:28px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
          <h2 style="font-family:var(--font-serif);font-size:22px;">${p.name} 影像放映室</h2>
          <div style="display:flex;gap:12px;">
            <button class="btn-editorial btn-editorial-fill" id="btnOff">官方短片</button>
            <button class="btn-editorial" id="btnAi">AI 概念短片</button>
          </div>
        </div>
        <div class="video-frame-wrap cinema-player" id="detailPlayer"><video id="detailVideo" playsinline preload="metadata" poster="${ASSET_BASE + p.image}" src="${ASSET_BASE + p.officialVideo}"></video></div>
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
      tabs.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.key === k));
    };
    tabs.innerHTML = keys.map((k, i) => `<button class="chip-btn ${i === 0 ? "active" : ""}" data-key="${k}">${data.socialCopy[k].platform}</button>`).join("");
    tabs.onclick = (e) => { const b = e.target.closest(".chip-btn"); if (b) show(b.dataset.key); };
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
    const KEY = "huawei_style_a_bookings";
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
    const draw = () => {
      const arr = get();
      document.getElementById("recordsList").innerHTML = arr.length
        ? arr.map((r, i) => `<div class="booking-record"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName} · ${r.city}</strong><span style="color:var(--cinnabar);font-size:12px;">${r.code}</span></div><div style="font-size:13px;color:var(--ink-muted);margin:6px 0;">${r.store} ｜ ${r.date} ｜ ${r.name}</div><button class="chip-btn" data-del="${i}">取消预约</button></div>`).join("")
        : `<p style="color:var(--ink-muted);font-size:14px;">暂无预约记录。</p>`;
    };
    document.getElementById("recordsList").onclick = (e) => {
      const b = e.target.closest("[data-del]"); if (!b) return;
      const arr = get(); arr.splice(Number(b.dataset.del), 1); localStorage.setItem(KEY, JSON.stringify(arr)); draw();
    };
    document.getElementById("bookingForm").onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById("userName").value.trim(), phone = document.getElementById("userPhone").value.trim();
      if (!name || !/^1\d{10}$/.test(phone)) { alert("请输入正确姓名和 11 位手机号"); return; }
      const chosen = data.phones.find((p) => p.id === sel.value) || data.phones[0];
      const code = "HW" + Math.floor(100000 + Math.random() * 900000);
      const arr = get(); arr.unshift({ code, modelName: chosen.name, city: document.getElementById("citySelect").value, store: document.getElementById("storeSelect").value, date: dIn.value, name, phone });
      localStorage.setItem(KEY, JSON.stringify(arr)); draw();
      document.getElementById("modalBody").innerHTML = `<p>单号：<strong>${code}</strong></p><p>机型：${chosen.name}</p><p style="color:var(--ink-muted);font-size:13px;margin-top:8px;">已为您保留门店品鉴席位。</p>`;
      document.getElementById("bookingModal").classList.add("open");
    };
    document.getElementById("closeModal").onclick = () => document.getElementById("bookingModal").classList.remove("open");
    draw();
  }
});
