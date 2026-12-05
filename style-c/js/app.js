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

function renderMatrixCard(p, i) {
  return `
    <article class="matrix-card">
      <div class="matrix-img"><img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy"></div>
      <div class="matrix-head">
        <h3>${p.name}</h3>
        <span class="matrix-price">${p.priceText}</span>
      </div>
      <div class="matrix-meta">UNIT_0${i + 1} // ${p.series} // ${p.formFactor}</div>
      <div class="matrix-specs">
        <div><span>DISPLAY</span><strong>${p.screen}</strong></div>
        <div><span>OPTICS</span><strong>${p.camera}</strong></div>
        <div><span>POWER</span><strong>${p.battery}</strong></div>
      </div>
      <div class="matrix-actions">
        <a class="btn-lab btn-lab-orange" href="detail.html?id=${p.id}">INSPECT SPECS</a>
        <a class="btn-lab" href="booking.html?model=${p.id}">BOOK LAB VISIT</a>
      </div>
    </article>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  initMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
    // Interactive Hero Hardware Switcher!
    const selGrid = document.getElementById("unitSelector");
    const heroImg = document.getElementById("heroUnitImg");
    const heroDetailLink = document.getElementById("heroDetailLink");
    const renderUnit = (p) => {
      heroImg.src = ASSET_BASE + p.image;
      heroImg.alt = p.name;
      heroDetailLink.href = `detail.html?id=${p.id}`;
      document.getElementById("telPrice").textContent = p.priceText;
      document.getElementById("telScreen").textContent = p.screen;
      document.getElementById("telCam").textContent = p.camera;
      document.getElementById("telBat").textContent = p.battery;
      selGrid.querySelectorAll(".unit-btn").forEach((b) => b.classList.toggle("active", b.dataset.id === p.id));
    };
    selGrid.innerHTML = data.phones
      .map((p, i) => `<button class="unit-btn ${i === 0 ? "active" : ""}" data-id="${p.id}"><span class="unit-code">UNIT_0${i + 1}</span><span class="unit-name">${p.name.replace("HUAWEI ", "")}</span></button>`)
      .join("");
    selGrid.onclick = (e) => {
      const b = e.target.closest(".unit-btn");
      const target = b && data.phones.find((x) => x.id === b.dataset.id);
      if (target) renderUnit(target);
    };
    renderUnit(data.phones[0]);

    // Channel Video Console
    const chBar = document.getElementById("videoTabs");
    const player = document.getElementById("mainVideo");
    enhanceCinemaPlayer(document.getElementById("homeVideoPlayer"), player);
    const setVid = (v, auto) => {
      player.pause();
      player.poster = ASSET_BASE + v.poster;
      player.src = ASSET_BASE + v.src;
      player.load();
      document.getElementById("videoTitle").textContent = v.title;
      document.getElementById("videoDesc").textContent = v.description;
      chBar.querySelectorAll(".ch-btn").forEach((b) => b.classList.toggle("active", b.dataset.vid === v.id));
      if (auto) playAuto(player);
    };
    chBar.innerHTML = data.videos
      .map((v, i) => `<button class="ch-btn ${i === 0 ? "active" : ""}" data-vid="${v.id}"><span class="ch-id">CH-0${i + 1} // LIVE</span><span class="ch-name">${v.tabLabel}</span></button>`)
      .join("");
    chBar.onclick = (e) => {
      const b = e.target.closest(".ch-btn");
      const target = b && data.videos.find((v) => v.id === b.dataset.vid);
      if (target) setVid(target, true);
    };
    setVid(data.videos[0], false);

    document.getElementById("matrixGrid").innerHTML = data.phones.map(renderMatrixCard).join("");
  }

  if (page === "models") {
    let form = "全部", tier = "全部", kw = "";
    const grid = document.getElementById("modelsGrid");
    const draw = () => {
      const list = data.phones.filter((p) => (form === "全部" || p.formFactor === form) && (tier === "全部" || p.priceTier === tier) && (!kw || (p.name + p.subtitle + p.tagline).toLowerCase().includes(kw)));
      grid.innerHTML = list.length ? list.map(renderMatrixCard).join("") : `<div class="lab-panel" style="grid-column:1/-1;color:var(--muted);">NO MATCHING HARDWARE UNITS.</div>`;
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
      .map((p) => `<tr><td><strong><a style="color:var(--orange);" href="detail.html?id=${p.id}">${p.name}</a></strong></td><td class="mono">${p.priceText}</td><td>${p.formFactor}</td><td>${p.screen}</td><td>${p.camera}</td><td class="mono">${p.battery}</td></tr>`)
      .join("");
    draw();
  }

  if (page === "detail") {
    const id = new URLSearchParams(location.search).get("id") || "mate70";
    const p = data.phones.find((x) => x.id === id) || data.phones[0];
    document.title = `${p.name} // HUAWEI LAB`;
    document.getElementById("detailRoot").innerHTML = `
      <div class="lab-hero-grid" style="margin-bottom:44px;">
        <div class="lab-console">
          <div>
            <div class="sys-tag">${p.series} // ${p.formFactor}</div>
            <h1>${p.name}</h1>
            <div class="mono" style="font-size:22px;color:var(--orange);margin:10px 0 14px;">${p.priceText}</div>
            <p>${p.tagline}<br><br>TARGET: ${p.targetAudience}</p>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <a class="btn-lab btn-lab-orange" href="booking.html?model=${p.id}">BOOK LAB DEMO</a>
            <a class="btn-lab" href="models.html">ALL UNITS</a>
          </div>
        </div>
        <div class="lab-stage-img"><img src="${ASSET_BASE + p.image}" alt="${p.name}"></div>
      </div>
      <div class="lab-sec-head"><h2>硬件参数表</h2><span class="lab-sec-code">TELEMETRY // SPECS</span></div>
      <div class="specs-lab">${Object.entries(p.specs).map(([k, v]) => `<div class="spec-cell"><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>
      <div class="lab-sec-head"><h2>工程亮点</h2><span class="lab-sec-code">HIGHLIGHTS 01-04</span></div>
      <div class="matrix-grid" style="margin-bottom:48px;">
        ${p.highlights.map((h, i) => `<div class="matrix-card" style="padding:20px;"><span class="mono" style="color:var(--orange);font-size:12px;margin-bottom:8px;">// 0${i + 1}</span><p style="font-size:14px;color:var(--ink);">${h}</p></div>`).join("")}
      </div>
      <div class="ch-bar" style="grid-template-columns:repeat(2,1fr);">
        <button class="ch-btn active" id="btnOff"><span class="ch-id">FEED_01</span><span class="ch-name">官方产品实拍短片</span></button>
        <button class="ch-btn" id="btnAi"><span class="ch-id">FEED_02</span><span class="ch-name">AI 视觉概念短片</span></button>
      </div>
      <div class="video-frame-wrap cinema-player" id="detailPlayer"><video id="detailVideo" playsinline preload="metadata" poster="${ASSET_BASE + p.image}" src="${ASSET_BASE + p.officialVideo}"></video></div>`;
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
      document.getElementById("copyTag").textContent = `${it.platform} // ${it.tag}`;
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
    const KEY = "huawei_style_c_bookings";
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
    const draw = () => {
      const arr = get();
      document.getElementById("recordsList").innerHTML = arr.length
        ? arr.map((r, i) => `<div style="border-top:1px solid var(--line);padding:14px 0;"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName}</strong><span class="mono" style="color:var(--orange);font-size:12px;">${r.code}</span></div><div style="font-size:12px;color:var(--muted);margin:6px 0;">${r.city} · ${r.store} ｜ ${r.date}</div><button class="chip-btn" data-del="${i}">CANCEL</button></div>`).join("")
        : `<p class="mono" style="color:var(--muted);font-size:12px;">NO_RECORDS_FOUND</p>`;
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
      document.getElementById("modalBody").innerHTML = `<p class="mono">ID: <strong style="color:var(--orange);">${code}</strong></p><p style="margin-top:6px;">UNIT: ${chosen.name}</p>`;
      document.getElementById("bookingModal").classList.add("open");
    };
    document.getElementById("closeModal").onclick = () => document.getElementById("bookingModal").classList.remove("open");
    draw();
  }
});
