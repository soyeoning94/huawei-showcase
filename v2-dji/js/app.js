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

const TIER_MAP = {
  mate70: "FLAGSHIP · 全能商务旗舰",
  pura70: "ULTRA · 移动影像巅峰",
  nova13: "YOUTHFUL · 潮流人像",
  matext: "ULTIMATE DESIGN · 三折叠",
};

// 精准无截断的 DJI 40px 巨数字对比数据
const COMPARE_METRICS = {
  mate70: {
    imaging: [["6.9", "英寸", "等深四曲 LTPO 临境屏"], ["150万", "通道", "红枫原色多光谱影像"], ["6,499", "元起", "官方参考起售价"]],
    power: [["5500", "mAh", "高密度长续航电池"], ["100", "W", "华为有线 + 80W 无线快充"], ["双星", "通信", "北斗消息 + 卫星寻呼"]],
  },
  pura70: {
    imaging: [["6.8", "英寸", "高刷临境四曲屏"], ["1", "英寸", "超聚光旋动伸缩主摄"], ["9,999", "元起", "官方参考起售价"]],
    power: [["5200", "mAh", "均衡轻薄大电池"], ["100", "W", "有线 + 80W 无线超级快充"], ["双星", "发图", "天通通话 + 北斗图片消息"]],
  },
  nova13: {
    imaging: [["6.76", "英寸", "120Hz 动态臻彩屏"], ["60", "MP", "前置超广角追焦双摄"], ["3,699", "元起", "官方参考起售价"]],
    power: [["5000", "mAh", "轻薄机身长效续航"], ["100", "W", "Turbo 快充 9 分钟充至 50%"], ["北斗", "发图", "全系标配双向卫星图片"]],
  },
  matext: {
    imaging: [["10.2", "英寸", "单/双/三屏超形态折叠"], ["10", "档", "物理可变光圈 XMAGE"], ["19,999", "元起", "官方参考起售价"]],
    power: [["5600", "mAh", "超薄硅负极电池 · 最薄 3.6mm"], ["66", "W", "有线 + 50W 无线双快充"], ["天通", "通话", "灵犀通信 + 卫星通话"]],
  },
};

document.addEventListener("DOMContentLoaded", async () => {
  initMenu();
  const data = await loadSiteData();
  const page = document.body.dataset.page;

  if (page === "home") {
    const dots = document.getElementById("heroCarouselDots");
    const heroSlides = [
      { id: "mate70", short: "Mate 70 Pro", img: "assets/images/hero_huawei.png", tier: TIER_MAP.mate70, title: "HUAWEI Mate 70 Pro", sub: "红枫原色影像与原生鸿蒙全面进化，高亮钛玄武架构全能商务旗舰。" },
      { id: "pura70", short: "Pura 70 Ultra", img: "assets/images/phone_pura70.png", tier: TIER_MAP.pura70, title: "HUAWEI Pura 70 Ultra", sub: "一英寸超聚光伸缩主摄，300km/h 风驰闪拍与 35 倍超级微距。" },
      { id: "matext", short: "Mate XT 非凡大师", img: "assets/images/phone_matext.png", tier: TIER_MAP.matext, title: "HUAWEI Mate XT 非凡大师", sub: "全球首款商用三折叠屏，10.2 英寸巨幕展开最薄仅 3.6 毫米。" },
      { id: "nova13", short: "nova 13 Pro", img: "assets/images/phone_nova13.png", tier: TIER_MAP.nova13, title: "HUAWEI nova 13 Pro", sub: "前后多焦段达芬奇人像与 AI 最佳表情，标配双向北斗图片消息。" },
    ];
    const setSlide = (s) => {
      document.getElementById("heroBg").src = ASSET_BASE + s.img;
      document.getElementById("heroTier").textContent = s.tier;
      document.getElementById("heroTitle").textContent = s.title;
      document.getElementById("heroSub").textContent = s.sub;
      document.getElementById("heroLearn").href = `detail.html?id=${s.id}`;
      document.getElementById("heroBook").href = `booking.html?model=${s.id}`;
      dots.querySelectorAll(".dji-slide-tab").forEach((b) => b.classList.toggle("active", b.dataset.id === s.id));
    };
    dots.innerHTML = heroSlides
      .map((s, i) => `<button class="dji-slide-tab ${i === 0 ? "active" : ""}" data-id="${s.id}"><span class="dji-slide-num">0${i + 1}</span>${s.short}</button>`)
      .join("");
    dots.onclick = (e) => {
      const b = e.target.closest(".dji-slide-tab");
      const target = b && heroSlides.find((x) => x.id === b.dataset.id);
      if (target) setSlide(target);
    };
    setSlide(heroSlides[0]);

    // 0px square-cornered showroom tiles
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

    // 4-Column Giant-Number Comparison (zero truncation!)
    const compCols = document.getElementById("djiCompareCols");
    const compTabs = document.getElementById("compTabs");
    const drawCompare = (mode) => {
      compTabs.querySelectorAll(".dji-comp-tab").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      compCols.innerHTML = data.phones.map((p) => {
        const blocks = COMPARE_METRICS[p.id][mode];
        return `
          <div class="dji-comp-col">
            <img src="${ASSET_BASE + p.image}" alt="${p.name}" loading="lazy">
            <div class="dji-comp-name">${p.name.replace("HUAWEI ", "")}</div>
            <div class="dji-comp-series">${p.series} · ${p.formFactor}</div>
            ${blocks.map(([val, unit, cap]) => `
              <div class="dji-spec-block">
                <div class="dji-spec-big">${val}<span class="dji-spec-unit">${unit}</span></div>
                <div class="dji-spec-cap">${cap}</div>
              </div>`).join("")}
            <div class="dji-comp-cta"><a class="dji-primary-btn" href="detail.html?id=${p.id}">查看完整参数</a></div>
          </div>`;
      }).join("");
    };
    compTabs.onclick = (e) => { const b = e.target.closest(".dji-comp-tab"); if (b) drawCompare(b.dataset.mode); };
    drawCompare("imaging");

    // Media Theater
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
        </article>`).join("") : `<p style="padding:36px;text-align:center;color:var(--ink-2);grid-column:1/-1;">未找到匹配机型</p>`;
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
    const proPrice = (p.price + 1000).toLocaleString("zh-CN") + " 元";
    const basePrice = p.price.toLocaleString("zh-CN") + " 元";
    document.title = `${p.name} — 华为手机 DJI 展厅版`;
    document.getElementById("detailRoot").innerHTML = `
      <div class="container">
        <div class="dji-store-split">
          <div>
            <div class="dji-gallery-stage" id="mediaStage">
              <img id="stagePhoto" src="${ASSET_BASE + p.image}" alt="${p.name}">
              <div class="video-frame-wrap cinema-player" id="detailPlayer" style="display:none;">
                <video id="detailVideo" playsinline preload="metadata" poster="${ASSET_BASE + p.image}" src="${ASSET_BASE + p.officialVideo}"></video>
              </div>
            </div>
            <div class="dji-stage-switcher" id="stageSwitcher">
              <button class="dji-stage-pill active" data-stage="photo">高清产品图</button>
              <button class="dji-stage-pill" data-stage="official">官方产品短片</button>
              <button class="dji-stage-pill" data-stage="ai">AI 概念宣传片</button>
            </div>
            <h2 style="font-size:20px;font-weight:600;margin-bottom:14px;">完整工程参数表</h2>
            <div class="dji-specs-matrix">
              ${Object.entries(p.specs).map(([k, v]) => `<div class="dji-spec-row"><span>${k}</span><strong>${v}</strong></div>`).join("")}
            </div>
          </div>

          <div class="dji-buy-col">
            <div class="dji-tier">${TIER_MAP[p.id]}</div>
            <h1 style="font-size:32px;font-weight:600;letter-spacing:-0.03em;margin-bottom:8px;">${p.name}</h1>
            <div id="livePrice" style="font-size:24px;font-weight:600;color:var(--ink);margin-bottom:12px;">¥ ${basePrice}</div>
            <p style="font-size:14px;color:var(--ink-2);margin-bottom:22px;">${p.tagline}</p>

            <div style="font-size:14px;font-weight:600;margin-bottom:10px;">选择存储版本</div>
            <div id="skuOptions">
              <div class="dji-option-card active" data-price="¥ ${basePrice}">
                <span class="dji-corner-badge">主推版本</span>
                <div style="font-size:16px;font-weight:600;margin-bottom:4px;">16GB + 512GB 旗舰标准版</div>
                <div style="font-size:13px;color:var(--ink-2);">参考价 ¥ ${basePrice} ｜ 标配原装快充套装</div>
              </div>
              <div class="dji-option-card" data-price="¥ ${proPrice}">
                <div style="font-size:16px;font-weight:600;margin-bottom:4px;">16GB + 1TB 臻享典藏版</div>
                <div style="font-size:13px;color:var(--ink-2);">参考价 ¥ ${proPrice} ｜ 适合海量 RAW 影像与视频创作</div>
              </div>
            </div>

            <div style="background:var(--panel);border-radius:8px;padding:18px;margin:18px 0 24px;font-size:13px;color:var(--graphite);line-height:1.7;">
              ${p.highlights.map((h) => `<div style="margin-bottom:6px;">• ${h}</div>`).join("")}
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <a class="dji-btn-buy" style="flex:1;" href="booking.html?model=${p.id}">预约到店品鉴</a>
              <a class="dji-btn-tint" href="models.html">全部机型</a>
            </div>
          </div>
        </div>
      </div>
      <div class="dji-purchase-bar">
        <div class="container dji-purchase-inner">
          <div><strong style="font-size:16px;">${p.name}</strong><span style="color:var(--ink-2);font-size:13px;margin-left:12px;">${p.screen} · ${p.battery}</span></div>
          <div style="display:flex;align-items:center;gap:18px;">
            <strong id="barPrice" style="font-size:20px;">¥ ${basePrice}</strong>
            <a class="dji-btn-buy" style="height:40px;padding:0 24px;font-size:14px;" href="booking.html?model=${p.id}">立即预约</a>
          </div>
        </div>
      </div>`;

    const photoEl = document.getElementById("stagePhoto");
    const playerWrap = document.getElementById("detailPlayer");
    const videoEl = document.getElementById("detailVideo");
    enhanceCinemaPlayer(playerWrap, videoEl);

    document.getElementById("stageSwitcher").onclick = (e) => {
      const b = e.target.closest(".dji-stage-pill"); if (!b) return;
      e.currentTarget.querySelectorAll(".dji-stage-pill").forEach((x) => x.classList.toggle("active", x === b));
      const mode = b.dataset.stage;
      if (mode === "photo") {
        videoEl.pause();
        playerWrap.style.display = "none";
        photoEl.style.display = "block";
      } else {
        photoEl.style.display = "none";
        playerWrap.style.display = "block";
        videoEl.src = ASSET_BASE + (mode === "official" ? p.officialVideo : p.aiVideo);
        videoEl.load();
        playAuto(videoEl);
      }
    };

    document.getElementById("skuOptions").onclick = (e) => {
      const card = e.target.closest(".dji-option-card"); if (!card) return;
      e.currentTarget.querySelectorAll(".dji-option-card").forEach((c) => c.classList.toggle("active", c === card));
      document.getElementById("livePrice").textContent = card.dataset.price;
      document.getElementById("barPrice").textContent = card.dataset.price;
    };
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
      try {
        await navigator.clipboard.writeText(document.getElementById("copyTitle").textContent + "\n\n" + document.getElementById("copyContent").textContent);
        const btn = document.getElementById("copyActionBtn");
        btn.textContent = "已复制文案 ✓";
        setTimeout(() => (btn.textContent = "复制当前文案"), 1800);
      } catch {}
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
        ? arr.map((r, i) => `<div class="dji-option-card" style="cursor:default;"><div style="display:flex;justify-content:space-between;"><strong>${r.modelName}</strong><span style="color:var(--store-blue);font-size:13px;font-weight:600;">${r.code}</span></div><div style="font-size:13px;color:var(--ink-2);margin:6px 0 10px;">${r.city} · ${r.store} ｜ ${r.date}<br>预约人：${r.name}（${r.phone}）</div><button class="dji-btn-tint" style="height:32px;padding:0 16px;font-size:12px;" data-del="${i}">取消预约</button></div>`).join("")
        : `<p style="color:var(--ink-2);font-size:14px;">暂无预约记录，提交左侧表单即可生成专属品鉴单号。</p>`;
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
      document.getElementById("modalBody").innerHTML = `<p style="margin-bottom:6px;">品鉴单号：<strong>${code}</strong></p><p style="margin-bottom:6px;">体验机型：${chosen.name}</p><p style="font-size:13px;color:var(--ink-2);">顾问将在 2 小时内联系 ${phone} 确认到店时间。</p>`;
      document.getElementById("bookingModal").classList.add("open");
      e.target.reset(); dIn.value = tmr;
    };
    document.getElementById("closeModal").onclick = () => document.getElementById("bookingModal").classList.remove("open");
    draw();
  }
});
