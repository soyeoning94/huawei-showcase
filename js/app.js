// 全站共享逻辑：优先 fetch('data/phones.json')，若本地 file:// 双击受 CORS 限制则无缝回退到 window.HUAWEI_PHONES
async function loadSiteData() {
  try {
    const resp = await fetch("data/phones.json", { cache: "no-store" });
    if (resp.ok) {
      return await resp.json();
    }
  } catch (err) {
    // file:// 协议打开时浏览器可能拦截 fetch，走 phones-fallback.js 兜底
  }
  if (window.HUAWEI_PHONES) {
    return window.HUAWEI_PHONES;
  }
  throw new Error("无法加载机型数据 data/phones.json");
}

function initHeaderScroll() {
  const header = document.querySelector(".site-header.header-transparent");
  if (!header) return;
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initMobileMenu() {
  const btn = document.getElementById("menuToggle");
  const nav = document.getElementById("navLinks");
  if (!btn || !nav) return;
  btn.addEventListener("click", () => nav.classList.toggle("open"));
}

function formatMetricValue(raw) {
  const match = /^([0-9.]+)\s*(.+)$/.exec(raw);
  if (!match) return raw;
  return `${match[1]}<span class="metric-unit">${match[2]}</span>`;
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function enhanceCinemaPlayer(wrapper, video) {
  if (!wrapper || !video || wrapper.dataset.enhanced === "1") return;
  wrapper.dataset.enhanced = "1";
  wrapper.classList.add("cinema-player");
  video.removeAttribute("controls");

  const SVG_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>`;
  const SVG_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
  const SVG_VOL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>`;
  const SVG_MUTE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
  const SVG_FS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;

  const centerBtn = document.createElement("button");
  centerBtn.type = "button";
  centerBtn.className = "cinema-center-play";
  centerBtn.setAttribute("aria-label", "播放视频");
  centerBtn.innerHTML = SVG_PLAY;

  const controls = document.createElement("div");
  controls.className = "cinema-controls";
  controls.innerHTML = `
    <div class="cinema-progress-wrap" role="slider" aria-label="播放进度">
      <div class="cinema-progress-track">
        <div class="cinema-progress-buffer"></div>
        <div class="cinema-progress-fill"></div>
      </div>
    </div>
    <div class="cinema-bar">
      <div class="cinema-left">
        <button type="button" class="cinema-btn js-play" aria-label="播放或暂停">${SVG_PLAY}</button>
        <div class="cinema-vol-wrap">
          <button type="button" class="cinema-btn js-mute" aria-label="静音切换">${SVG_VOL}</button>
          <input type="range" class="cinema-vol js-vol" min="0" max="1" step="0.05" value="1" aria-label="音量">
        </div>
        <span class="cinema-time js-time">00:00 / 00:00</span>
      </div>
      <div class="cinema-right">
        <button type="button" class="cinema-btn cinema-speed js-speed" aria-label="倍速切换">1.0x</button>
        <button type="button" class="cinema-btn js-fs" aria-label="全屏播放">${SVG_FS}</button>
      </div>
    </div>
  `;
  wrapper.appendChild(centerBtn);
  wrapper.appendChild(controls);

  const playBtn = controls.querySelector(".js-play");
  const muteBtn = controls.querySelector(".js-mute");
  const volSlider = controls.querySelector(".js-vol");
  const timeEl = controls.querySelector(".js-time");
  const speedBtn = controls.querySelector(".js-speed");
  const fsBtn = controls.querySelector(".js-fs");
  const progWrap = controls.querySelector(".cinema-progress-wrap");
  const progFill = controls.querySelector(".cinema-progress-fill");
  const progBuf = controls.querySelector(".cinema-progress-buffer");

  const speeds = [1, 1.25, 1.5, 2];
  let speedIdx = 0;
  let idleTimer = null;

  const resetIdle = () => {
    wrapper.classList.remove("controls-idle");
    clearTimeout(idleTimer);
    if (!video.paused) {
      idleTimer = setTimeout(() => wrapper.classList.add("controls-idle"), 2400);
    }
  };

  const syncPlayUI = () => {
    const playing = !video.paused && !video.ended;
    wrapper.classList.toggle("is-playing", playing);
    playBtn.innerHTML = playing ? SVG_PAUSE : SVG_PLAY;
    resetIdle();
  };

  const syncTimeUI = () => {
    const cur = video.currentTime || 0;
    const dur = video.duration || 0;
    timeEl.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
    progFill.style.width = dur > 0 ? `${(cur / dur) * 100}%` : "0%";
    if (video.buffered && video.buffered.length > 0 && dur > 0) {
      const end = video.buffered.end(video.buffered.length - 1);
      progBuf.style.width = `${Math.min(100, (end / dur) * 100)}%`;
    }
  };

  const togglePlay = () => {
    if (video.paused || video.ended) {
      video.play().catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    } else {
      video.pause();
    }
  };

  centerBtn.addEventListener("click", togglePlay);
  playBtn.addEventListener("click", togglePlay);
  video.addEventListener("click", togglePlay);

  muteBtn.addEventListener("click", () => {
    video.muted = !video.muted;
    muteBtn.innerHTML = video.muted || video.volume === 0 ? SVG_MUTE : SVG_VOL;
    volSlider.value = video.muted ? 0 : video.volume;
  });

  volSlider.addEventListener("input", () => {
    video.volume = Number(volSlider.value);
    video.muted = video.volume === 0;
    muteBtn.innerHTML = video.muted ? SVG_MUTE : SVG_VOL;
  });

  speedBtn.addEventListener("click", () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    video.playbackRate = speeds[speedIdx];
    speedBtn.textContent = `${speeds[speedIdx].toFixed(speeds[speedIdx] % 1 === 0 ? 1 : 2).replace(/0$/, "")}x`;
  });

  fsBtn.addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (wrapper.requestFullscreen) {
      wrapper.requestFullscreen().catch(() => {});
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  });

  const seekByClientX = (clientX) => {
    const rect = progWrap.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    if (Number.isFinite(video.duration) && video.duration > 0) {
      video.currentTime = ratio * video.duration;
      syncTimeUI();
    }
  };

  let dragging = false;
  progWrap.addEventListener("mousedown", (e) => { dragging = true; seekByClientX(e.clientX); });
  window.addEventListener("mousemove", (e) => { if (dragging) seekByClientX(e.clientX); });
  window.addEventListener("mouseup", () => { dragging = false; });
  progWrap.addEventListener("touchstart", (e) => { if (e.touches[0]) seekByClientX(e.touches[0].clientX); }, { passive: true });

  wrapper.addEventListener("mousemove", resetIdle);
  wrapper.addEventListener("touchstart", resetIdle, { passive: true });

  ["play", "pause", "ended"].forEach((ev) => video.addEventListener(ev, syncPlayUI));
  ["timeupdate", "loadedmetadata", "progress", "durationchange"].forEach((ev) => video.addEventListener(ev, syncTimeUI));
  video.addEventListener("volumechange", () => {
    muteBtn.innerHTML = video.muted || video.volume === 0 ? SVG_MUTE : SVG_VOL;
  });

  syncPlayUI();
  syncTimeUI();
}

function playVideoSafely(video) {
  const attempt = () => {
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    });
  };
  if (video.readyState >= 2) {
    attempt();
  } else {
    video.addEventListener("canplay", attempt, { once: true });
    attempt();
  }
}

function renderPhoneCard(p) {
  return `
    <article class="phone-card" data-form="${p.formFactor}" data-tier="${p.priceTier}">
      <div class="phone-thumb">
        <img src="${p.image}" alt="${p.name} - ${p.subtitle}" loading="lazy">
      </div>
      <div class="phone-top">
        <h3>${p.name}</h3>
        <span class="phone-price">${p.priceText}</span>
      </div>
      <p class="phone-meta-line">${p.series} · ${p.formFactor} · ${p.subtitle}</p>
      <div class="phone-kpi">
        <div><span>屏幕</span><strong>${p.screen}</strong></div>
        <div><span>影像</span><strong>${p.camera}</strong></div>
        <div><span>续航快充</span><strong>${p.battery}</strong></div>
      </div>
      <div class="phone-actions">
        <a class="btn btn-outline-dark" href="detail.html?id=${p.id}">了解详情</a>
        <a class="text-link" href="booking.html?model=${p.id}">预约门店品鉴 →</a>
      </div>
    </article>
  `;
}

async function initHomePage(data) {
  const metricsEl = document.getElementById("metricsGrid");
  if (metricsEl) {
    metricsEl.innerHTML = data.brand.metrics
      .map((m) => `<div class="metric-item"><div class="metric-val">${formatMetricValue(m.value)}</div><div class="metric-lbl">${m.label}</div></div>`)
      .join("");
  }

  const featuredEl = document.getElementById("featuredPhones");
  if (featuredEl) {
    featuredEl.innerHTML = data.phones.map(renderPhoneCard).join("");
  }

  const tabsEl = document.getElementById("videoTabs");
  const playerWrap = document.getElementById("homeVideoPlayer");
  const player = document.getElementById("mainVideo");
  const titleEl = document.getElementById("videoTitle");
  const tagEl = document.getElementById("videoTag");
  const descEl = document.getElementById("videoDesc");
  if (tabsEl && player) {
    enhanceCinemaPlayer(playerWrap, player);
    const setVideo = (vid, shouldAutoplay = false) => {
      player.pause();
      player.poster = vid.poster;
      player.src = vid.src;
      player.load();
      titleEl.textContent = vid.title;
      tagEl.textContent = vid.tag;
      descEl.textContent = vid.description;
      tabsEl.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.vid === vid.id));
      if (shouldAutoplay) playVideoSafely(player);
    };
    tabsEl.innerHTML = data.videos
      .map((v, idx) => `<button class="tab-btn ${idx === 0 ? "active" : ""}" data-vid="${v.id}">${v.tabLabel}</button>`)
      .join("");
    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      const target = data.videos.find((v) => v.id === btn.dataset.vid);
      if (target) setVideo(target, true);
    });
    setVideo(data.videos[0], false);
  }
}

async function initModelsPage(data) {
  const grid = document.getElementById("modelsGrid");
  const tbody = document.getElementById("compareBody");
  const searchInput = document.getElementById("searchInput");
  if (!grid) return;

  let formFilter = "全部";
  let tierFilter = "全部";
  let keyword = "";

  const applyFilter = () => {
    const filtered = data.phones.filter((p) => {
      const matchForm = formFilter === "全部" || p.formFactor === formFilter;
      const matchTier = tierFilter === "全部" || p.priceTier === tierFilter;
      const kw = keyword.trim().toLowerCase();
      const matchKw = !kw || [p.name, p.subtitle, p.tagline, p.targetAudience, p.series].join(" ").toLowerCase().includes(kw);
      return matchForm && matchTier && matchKw;
    });
    grid.innerHTML = filtered.length
      ? filtered.map(renderPhoneCard).join("")
      : `<div style="grid-column:1/-1;padding:48px 0;color:var(--text-muted);border-bottom:1px solid var(--border);">未找到符合条件的机型，请放宽筛选条件。</div>`;
  };

  document.getElementById("formFilters")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip-btn");
    if (!btn) return;
    formFilter = btn.dataset.val;
    e.currentTarget.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("active", b === btn));
    applyFilter();
  });
  document.getElementById("tierFilters")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip-btn");
    if (!btn) return;
    tierFilter = btn.dataset.val;
    e.currentTarget.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("active", b === btn));
    applyFilter();
  });
  searchInput?.addEventListener("input", (e) => { keyword = e.target.value; applyFilter(); });

  if (tbody) {
    tbody.innerHTML = data.phones
      .map(
        (p) => `
      <tr>
        <td><strong><a class="text-link" href="detail.html?id=${p.id}">${p.name}</a></strong></td>
        <td>${p.priceText}</td>
        <td>${p.formFactor}</td>
        <td>${p.screen}</td>
        <td>${p.camera}</td>
        <td>${p.battery}</td>
        <td>${p.satellite}</td>
      </tr>`
      )
      .join("");
  }
  applyFilter();
}

async function initDetailPage(data) {
  const wrap = document.getElementById("detailRoot");
  if (!wrap) return;
  const params = new URLSearchParams(window.location.search);
  const pid = params.get("id") || "mate70";
  const phone = data.phones.find((p) => p.id === pid) || data.phones[0];
  document.title = `${phone.name} 详情 - 华为手机 HUAWEI`;

  const specsHtml = Object.entries(phone.specs)
    .map(([k, v]) => `<div class="spec-box"><span>${k}</span><strong>${v}</strong></div>`)
    .join("");
  const highlightsHtml = phone.highlights
    .map((h, i) => `<li><span class="highlight-num">0${i + 1}</span><span>${h}</span></li>`)
    .join("");

  wrap.innerHTML = `
    <div class="detail-hero">
      <div class="detail-media"><img src="${phone.image}" alt="${phone.name}"></div>
      <div>
        <span class="editorial-label">${phone.series} · ${phone.formFactor}</span>
        <h1 style="font-size:clamp(30px, 3.6vw, 42px);font-weight:300;letter-spacing:0.01em;margin-bottom:8px;">${phone.name}</h1>
        <p style="font-size:20px;color:var(--accent);font-weight:500;margin-bottom:14px;">${phone.priceText}</p>
        <p style="color:var(--text-muted);margin-bottom:16px;">${phone.tagline}</p>
        <p style="font-size:14px;padding-top:14px;border-top:1px solid var(--border);margin-bottom:28px;"><strong>推荐人群：</strong>${phone.targetAudience}</p>
        <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
          <a class="btn btn-dark" href="booking.html?model=${phone.id}">预约 ${phone.name} 品鉴</a>
          <a class="btn btn-outline-dark" href="models.html">返回全部机型</a>
        </div>
      </div>
    </div>

    <h2 style="font-size:24px;font-weight:400;">核心参数规格</h2>
    <div class="specs-grid">${specsHtml}</div>

    <h2 style="font-size:24px;font-weight:400;margin-bottom:20px;">四大核心产品亮点</h2>
    <ul class="highlight-list">${highlightsHtml}</ul>

    <div class="section-dark" style="padding:48px 36px;border-radius:var(--radius);">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:20px;">
        <div>
          <h2 style="font-size:26px;font-weight:300;">${phone.name} 双版本影像体验</h2>
          <p style="color:var(--text-on-dark-muted);font-size:14px;margin-top:4px;">切换观看官方产品短片或 AI 图生视频广告大片</p>
        </div>
        <div class="underline-tabs" style="margin-bottom:0;border-bottom:none;">
          <button class="tab-btn active" id="btnOfficialVid">官方产品短片</button>
          <button class="tab-btn" id="btnAiVid">AI 图生视频大片</button>
        </div>
      </div>
      <div class="video-frame-wrap cinema-player" id="detailVideoPlayer">
        <video id="detailVideo" playsinline preload="metadata" poster="${phone.image}" src="${phone.officialVideo}"></video>
      </div>
    </div>
  `;

  const dWrap = document.getElementById("detailVideoPlayer");
  const dVid = document.getElementById("detailVideo");
  enhanceCinemaPlayer(dWrap, dVid);
  const btnOff = document.getElementById("btnOfficialVid");
  const btnAi = document.getElementById("btnAiVid");
  btnOff?.addEventListener("click", () => {
    dVid.src = phone.officialVideo;
    dVid.load();
    playVideoSafely(dVid);
    btnOff.classList.add("active");
    btnAi.classList.remove("active");
  });
  btnAi?.addEventListener("click", () => {
    dVid.src = phone.aiVideo;
    dVid.load();
    playVideoSafely(dVid);
    btnAi.classList.add("active");
    btnOff.classList.remove("active");
  });
}

async function initBrandPage(data) {
  const tabsEl = document.getElementById("copyTabs");
  const titleEl = document.getElementById("copyTitle");
  const tagEl = document.getElementById("copyTag");
  const contentEl = document.getElementById("copyContent");
  const copyBtn = document.getElementById("copyActionBtn");
  if (!tabsEl) return;

  const keys = Object.keys(data.socialCopy);
  const renderCopy = (k) => {
    const item = data.socialCopy[k];
    titleEl.textContent = item.title;
    tagEl.textContent = `${item.platform} · ${item.tag}`;
    contentEl.textContent = item.content;
    tabsEl.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.key === k));
  };

  tabsEl.innerHTML = keys
    .map((k, idx) => `<button class="chip-btn ${idx === 0 ? "active" : ""}" data-key="${k}">${data.socialCopy[k].platform}</button>`)
    .join("");
  tabsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip-btn");
    if (btn) renderCopy(btn.dataset.key);
  });
  copyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`${titleEl.textContent}\n\n${contentEl.textContent}`);
      copyBtn.textContent = "已复制文案 ✓";
      setTimeout(() => (copyBtn.textContent = "复制当前文案"), 1800);
    } catch {
      copyBtn.textContent = "请手动全选复制";
    }
  });
  renderCopy(keys[0]);
}

async function initBookingPage(data) {
  const form = document.getElementById("bookingForm");
  const modelSelect = document.getElementById("modelSelect");
  const dateInput = document.getElementById("visitDate");
  const recordsList = document.getElementById("recordsList");
  const modal = document.getElementById("bookingModal");
  const modalBody = document.getElementById("modalBody");
  if (!form || !modelSelect) return;

  modelSelect.innerHTML = data.phones.map((p) => `<option value="${p.id}">${p.name}（${p.priceText}）</option>`).join("");
  const preModel = new URLSearchParams(window.location.search).get("model");
  if (preModel && data.phones.some((p) => p.id === preModel)) {
    modelSelect.value = preModel;
  }

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  dateInput.min = tomorrow;
  dateInput.value = tomorrow;

  const STORAGE_KEY = "huawei_flagship_bookings";
  const getRecords = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
  };
  const renderRecords = () => {
    const list = getRecords();
    if (!list.length) {
      recordsList.innerHTML = `<p style="color:var(--text-muted);font-size:14px;padding:16px 0;border-top:1px solid var(--border);">暂无门店品鉴预约记录，提交左侧表单即可生成专属品鉴单号。</p>`;
      return;
    }
    recordsList.innerHTML = list
      .map(
        (r, i) => `
      <div class="booking-record">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-weight:500;">${r.modelName} · ${r.city}</strong>
          <span class="record-code">${r.code}</span>
        </div>
        <div style="font-size:13px;color:var(--text-muted);margin:8px 0 10px;">
          门店：${r.store} ｜ 日期：${r.date}<br>预约人：${r.name}（${r.phone}）
        </div>
        <button class="text-link" data-del="${i}" style="background:none;border:none;cursor:pointer;font-size:13px;color:var(--text-muted);">取消预约</button>
      </div>`
      )
      .join("");
  };

  recordsList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del]");
    if (!btn) return;
    const list = getRecords();
    list.splice(Number(btn.dataset.del), 1);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    renderRecords();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("userName").value.trim();
    const phoneNum = document.getElementById("userPhone").value.trim();
    const city = document.getElementById("citySelect").value;
    const store = document.getElementById("storeSelect").value;
    const date = dateInput.value;
    const selected = data.phones.find((p) => p.id === modelSelect.value) || data.phones[0];

    if (!name || !/^1\d{10}$/.test(phoneNum)) {
      alert("请填写姓名与正确的 11 位手机号码");
      return;
    }
    const code = "HW" + Math.floor(100000 + Math.random() * 900000);
    const rec = { code, modelId: selected.id, modelName: selected.name, city, store, date, name, phone: phoneNum };
    const list = getRecords();
    list.unshift(rec);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    renderRecords();

    modalBody.innerHTML = `
      <p style="margin-bottom:8px;">品鉴单号：<strong>${code}</strong></p>
      <p style="margin-bottom:8px;">品鉴机型：<strong>${selected.name}</strong></p>
      <p style="margin-bottom:8px;">体验门店：${city} · ${store}</p>
      <p style="color:var(--text-muted);font-size:14px;">体验顾问将在 2 小时内联系 ${phoneNum} 确认到店时间（演示站点本地模拟保存）。</p>
    `;
    modal.classList.add("open");
    form.reset();
    dateInput.value = tomorrow;
  });

  document.getElementById("closeModal")?.addEventListener("click", () => modal.classList.remove("open"));
  renderRecords();
}

document.addEventListener("DOMContentLoaded", async () => {
  initHeaderScroll();
  initMobileMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;
  if (page === "home") await initHomePage(data);
  if (page === "models") await initModelsPage(data);
  if (page === "detail") await initDetailPage(data);
  if (page === "brand") await initBrandPage(data);
  if (page === "booking") await initBookingPage(data);
});
