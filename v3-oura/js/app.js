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

function renderJewelCard(p) {
  return `
    <article class="ou-jewel-card">
      <div class="ou-jewel-img"><img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy"></div>
      <div class="ou-eyebrow" style="margin-bottom:6px;">${p.series} · ${p.formFactor}</div>
      <h3>${p.name}</h3>
      <div class="ou-jewel-price">${p.priceText}</div>
      <div class="ou-jewel-meta">${p.screen} · ${p.camera} · ${p.battery}</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:auto;">
        <a class="ou-btn ou-btn-stone" href="detail.html?id=${p.id}">细品参数</a>
        <a class="ou-btn ou-btn-outline" href="booking.html?model=${p.id}">预约品鉴</a>
      </div>
    </article>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  initMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
    document.getElementById("jewelGrid").innerHTML = data.phones.map(renderJewelCard).join("");
    document.getElementById("clippingsGrid").innerHTML = Object.entries(data.socialCopy)
      .map(([k, it]) => `
        <article class="ou-clipping">
          <div>
            <div class="ou-eyebrow" style="margin-bottom:4px;">${it.platform}</div>
            <h3>${it.title}</h3>
            <p>${it.content.slice(0, 110)}...</p>
          </div>
          <div style="margin-top:20px;"><a class="ou-btn ou-btn-outline" style="padding:8px 18px;font-size:13px;" href="brand.html">阅读全文 →</a></div>
        </article>`)
      .join("");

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
      tabs.querySelectorAll(".ou-pill-tab").forEach((b) => b.classList.toggle("active", b.dataset.vid === v.id));
      if (auto) playAuto(player);
    };
    tabs.innerHTML = data.videos.map((v, i) => `<button class="ou-pill-tab ${i === 0 ? "active" : ""}" data-vid="${v.id}">${v.tabLabel}</button>`).join("");
    tabs.onclick = (e) => {
      const b = e.target.closest(".ou-pill-tab");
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
      grid.innerHTML = list.length ? list.map(renderJewelCard).join("") : `<p style="color:var(--stone);">未找到匹配机型</p>`;
    };
    document.getElementById("formFilters").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      form = b.dataset.val; e.currentTarget.querySelectorAll("button").forEach((x) => { x.className = x === b ? "ou-btn ou-btn-stone" : "ou-btn ou-btn-outline"; x.style.padding = "8px 18px"; x.style.fontSize = "13px"; }); draw();
    };
    document.getElementById("searchInput").oninput = (e) => { kw = e.target.value.trim().toLowerCase(); draw(); };
    draw();
  }

  if (page === "detail") {
    const id = new URLSearchParams(location.search).get("id") || "mate70";
    const p = data.phones.find((x) => x.id === id) || data.phones[0];
    document.title = `${p.name} — Oura 静奢风格版`;
    document.getElementById("detailRoot").innerHTML = `
      <section class="ou-silver-world" style="padding:64px 0;">
        <div class="container">
          <div class="ou-ip-card" style="background:var(--cream);grid-template-columns:1.2fr 1fr;">
            <div style="border-radius:28px;overflow:hidden;"><img src="${ASSET_BASE + p.image}" alt="${p.name}"></div>
            <div>
              <div class="ou-eyebrow">${p.series} · ${p.formFactor}</div>
              <h1 style="font-family:var(--font-serif);font-size:42px;font-weight:300;line-height:1.1;margin-bottom:8px;">${p.name}</h1>
              <div style="font-size:20px;font-weight:600;color:var(--stone);margin-bottom:14px;">${p.priceText}</div>
              <p style="color:var(--stone);margin-bottom:24px;">${p.tagline}</p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <a class="ou-btn ou-btn-blue" href="booking.html?model=${p.id}">预约门店品鉴</a>
                <a class="ou-btn ou-btn-outline" href="models.html">返回全系</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="container" style="padding:64px 0;">
        <h2 class="ou-section-h2" style="font-size:36px;margin-bottom:24px;">精密规格档案</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin-bottom:44px;">
          ${Object.entries(p.specs).map(([k, v]) => `<div class="ou-card" style="padding:20px;"><span style="font-size:12px;color:var(--ash);display:block;">${k}</span><strong style="font-size:16px;margin-top:6px;display:block;">${v}</strong></div>`).join("")}
        </div>
        <div class="ou-earth-grid" style="grid-template-columns:repeat(2,1fr);">
          ${p.highlights.map((h, i) => `<div class="ou-card"><span class="ou-eyebrow">0${i + 1}</span><p style="color:var(--stone);">${h}</p></div>`).join("")}
        </div>
      </section>
      <section class="ou-ink-world" style="padding:72px 0;">
        <div class="container">
          <div class="ou-pill-tabs" style="margin-top:0;">
            <button class="ou-pill-tab active" id="btnOff">官方实拍影片</button>
            <button class="ou-pill-tab" id="btnAi">AI 视觉概念片</button>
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
      tabs.querySelectorAll("button").forEach((b) => { b.className = b.dataset.key === k ? "ou-btn ou-btn-stone" : "ou-btn ou-btn-outline"; b.style.padding = "8px 18px"; b.style.fontSize = "13px"; });
    };
    tabs.innerHTML = keys.map((k) => `<button data-key="${k}">${data.socialCopy[k].platform}</button>`).join("");
    tabs.onclick = (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.key); };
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
    const KEY = "huawei_oura_bookings";
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
    const draw = () => {
      const arr = get();
      document.getElementById("recordsList").innerHTML = arr.length
        ? arr.map((r, i) => `<div style="border-bottom:1px solid var(--hairline);padding:14px 0;"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName}</strong><span style="color:var(--action-blue);font-size:13px;">${r.code}</span></div><div style="font-size:13px;color:var(--ash);margin:6px 0;">${r.city} · ${r.store} ｜ ${r.date}</div><button class="ou-btn ou-btn-outline" style="padding:5px 14px;font-size:12px;" data-del="${i}">取消预约</button></div>`).join("")
        : `<p style="color:var(--ash);font-size:14px;">暂无预约记录。</p>`;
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
