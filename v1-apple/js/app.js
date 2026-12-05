const ASSET_BASE = "../";

async function loadSiteData() {
  try {
    const r = await fetch(ASSET_BASE + "data/phones.json", { cache: "no-store" });
    if (r.ok) return await r.json();
  } catch {}
  if (window.HUAWEI_PHONES) return window.HUAWEI_PHONES;
  throw new Error("无法加载机型数据");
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

document.addEventListener("DOMContentLoaded", async () => {
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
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
      tabs.querySelectorAll(".ap-chip").forEach((b) => b.classList.toggle("active", b.dataset.vid === v.id));
      if (auto) playAuto(player);
    };
    tabs.innerHTML = data.videos.map((v, i) => `<button class="ap-chip ${i === 0 ? "active" : ""}" data-vid="${v.id}">${v.tabLabel}</button>`).join("");
    tabs.onclick = (e) => {
      const b = e.target.closest(".ap-chip");
      const target = b && data.videos.find((v) => v.id === b.dataset.vid);
      if (target) setVid(target, true);
    };
    setVid(data.videos[0], false);
  }

  if (page === "models") {
    let form = "全部", tier = "全部", kw = "";
    const grid = document.getElementById("modelsGrid");
    const draw = () => {
      const list = data.phones.filter((p) => (form === "全部" || p.formFactor === form) && (tier === "全部" || p.priceTier === tier) && (!kw || (p.name + p.subtitle + p.tagline).toLowerCase().includes(kw)));
      grid.innerHTML = list.length ? list.map((p) => `
        <article class="ap-utility-card">
          <img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy">
          <div style="font-size:12px;color:var(--ink-48);margin-bottom:4px;">${p.series} · ${p.formFactor}</div>
          <h3 style="font-size:24px;font-weight:600;margin-bottom:4px;">${p.name}</h3>
          <div style="font-size:16px;color:var(--ink);font-weight:600;margin-bottom:10px;">${p.priceText}</div>
          <p style="font-size:14px;color:var(--ink-80);margin-bottom:18px;flex:1;">${p.tagline}</p>
          <div style="display:flex;gap:14px;align-items:center;">
            <a class="ap-btn-pill" style="font-size:14px;padding:9px 18px;" href="detail.html?id=${p.id}">进一步了解</a>
            <a class="ap-link" style="font-size:14px;" href="booking.html?model=${p.id}">预约品鉴 &rsaquo;</a>
          </div>
        </article>`).join("") : `<div class="ap-utility-card" style="grid-column:1/-1;text-align:center;">未找到符合条件的机型</div>`;
    };
    document.getElementById("formFilters").onclick = (e) => {
      const b = e.target.closest(".ap-light-chip"); if (!b) return;
      form = b.dataset.val; e.currentTarget.querySelectorAll(".ap-light-chip").forEach((x) => x.classList.toggle("active", x === b)); draw();
    };
    document.getElementById("tierFilters").onclick = (e) => {
      const b = e.target.closest(".ap-light-chip"); if (!b) return;
      tier = b.dataset.val; e.currentTarget.querySelectorAll(".ap-light-chip").forEach((x) => x.classList.toggle("active", x === b)); draw();
    };
    document.getElementById("searchInput").oninput = (e) => { kw = e.target.value.trim().toLowerCase(); draw(); };
    document.getElementById("compareBody").innerHTML = data.phones
      .map((p) => `<tr><td><strong><a class="ap-link" style="font-size:14px;" href="detail.html?id=${p.id}">${p.name}</a></strong></td><td>${p.priceText}</td><td>${p.formFactor}</td><td>${p.screen}</td><td>${p.camera}</td><td>${p.battery}</td></tr>`)
      .join("");
    draw();
  }

  if (page === "detail") {
    const id = new URLSearchParams(location.search).get("id") || "mate70";
    const p = data.phones.find((x) => x.id === id) || data.phones[0];
    document.title = `${p.name} — Apple 风格版`;
    document.getElementById("detailRoot").innerHTML = `
      <section class="ap-tile ap-tile-black" style="padding-bottom:64px;">
        <h1>${p.name}</h1>
        <p class="ap-lead">${p.tagline}</p>
        <p class="ap-price-note">${p.priceText} · ${p.series} · ${p.formFactor}</p>
        <div class="ap-cta-row">
          <a class="ap-btn-pill" href="booking.html?model=${p.id}">预约到店品鉴</a>
          <a class="ap-btn-pill ap-btn-outline" href="models.html">对比全部机型</a>
        </div>
        <div class="ap-hero-stage"><img src="${ASSET_BASE + p.image}" alt="${p.name}"></div>
      </section>
      <section class="ap-store-band">
        <div class="ap-container">
          <h2 style="font-size:34px;font-weight:600;margin-bottom:24px;">技术规格</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin-bottom:48px;">
            ${Object.entries(p.specs).map(([k, v]) => `<div class="ap-utility-card" style="padding:20px;"><span style="font-size:12px;color:var(--ink-48);">${k}</span><strong style="font-size:16px;margin-top:6px;">${v}</strong></div>`).join("")}
          </div>
          <h2 style="font-size:34px;font-weight:600;margin-bottom:20px;">核心亮点</h2>
          <div class="ap-store-grid" style="margin-bottom:48px;">
            ${p.highlights.map((h, i) => `<div class="ap-utility-card"><span style="font-size:12px;color:var(--primary);font-weight:600;margin-bottom:8px;">0${i + 1}</span><p style="font-size:16px;">${h}</p></div>`).join("")}
          </div>
        </div>
      </section>
      <section class="ap-cinema-band">
        <div class="ap-cinema-inner">
          <h2 style="font-size:34px;font-weight:600;">${p.name} 影片</h2>
          <div class="ap-cinema-tabs">
            <button class="ap-chip active" id="btnOff">官方产品短片</button>
            <button class="ap-chip" id="btnAi">AI 概念宣传片</button>
          </div>
          <div class="video-frame-wrap cinema-player" id="detailPlayer"><video id="detailVideo" playsinline preload="metadata" poster="${ASSET_BASE + p.image}" src="${ASSET_BASE + p.officialVideo}"></video></div>
        </div>
      </section>`;
    const v = document.getElementById("detailVideo");
    enhanceCinemaPlayer(document.getElementById("detailPlayer"), v);
    const b1 = document.getElementById("btnOff"), b2 = document.getElementById("btnAi");
    b1.onclick = () => { v.src = ASSET_BASE + p.officialVideo; v.load(); playAuto(v); b1.classList.add("active"); b2.classList.remove("active"); };
    b2.onclick = () => { v.src = ASSET_BASE + p.aiVideo; v.load(); playAuto(v); b2.classList.add("active"); b1.classList.remove("active"); };
  }

  if (page === "brand") {
    const tabs = document.getElementById("copyTabs");
    const keys = Object.keys(data.socialCopy);
    const show = (k) => {
      const it = data.socialCopy[k];
      document.getElementById("copyTag").textContent = `${it.platform} · ${it.tag}`;
      document.getElementById("copyTitle").textContent = it.title;
      document.getElementById("copyContent").textContent = it.content;
      tabs.querySelectorAll(".ap-light-chip").forEach((b) => b.classList.toggle("active", b.dataset.key === k));
    };
    tabs.innerHTML = keys.map((k, i) => `<button class="ap-light-chip ${i === 0 ? "active" : ""}" data-key="${k}">${data.socialCopy[k].platform}</button>`).join("");
    tabs.onclick = (e) => { const b = e.target.closest(".ap-light-chip"); if (b) show(b.dataset.key); };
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
    const KEY = "huawei_apple_bookings";
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
    const draw = () => {
      const arr = get();
      document.getElementById("recordsList").innerHTML = arr.length
        ? arr.map((r, i) => `<div style="border-bottom:1px solid var(--hairline);padding:14px 0;"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName}</strong><span style="color:var(--primary);font-size:13px;">${r.code}</span></div><div style="font-size:13px;color:var(--ink-48);margin:6px 0;">${r.city} · ${r.store} ｜ ${r.date}</div><button class="ap-light-chip" style="padding:4px 12px;font-size:12px;" data-del="${i}">取消预约</button></div>`).join("")
        : `<p style="color:var(--ink-48);font-size:14px;">暂无预约记录。</p>`;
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
      document.getElementById("modalBody").innerHTML = `<p>预约单号：<strong>${code}</strong></p><p>品鉴机型：${chosen.name}</p>`;
      document.getElementById("bookingModal").classList.add("open");
    };
    document.getElementById("closeModal").onclick = () => document.getElementById("bookingModal").classList.remove("open");
    draw();
  }
});
