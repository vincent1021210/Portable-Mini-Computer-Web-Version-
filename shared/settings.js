/** Lumina OS 設定 — 頁面邏輯 */
(() => {
  const params = new URLSearchParams(location.search);
  const embedded = params.get("embedded") === "1" || window.parent !== window;
  if (embedded) document.body.classList.add("embedded");

  const EXTRA_ICONS = {
    headphones:
      '<path d="M12 1a9 9 0 00-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7a9 9 0 00-9-9z"/>',
    mouse:
      '<path d="M13 1.07V9h7c0-4.08-3.05-7.44-7-7.93zM4 15c0 4.42 3.58 8 8 8s8-3.58 8-8v-4H4v4zm7-13.93C7.05 1.56 4 4.92 4 9h7V1.07z"/>',
    lock: '<path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10z"/>',
    play_arrow: '<path d="M8 5v14l11-7z"/>',
    usb: '<path d="M15 7v4h1v2h-3V5h2l-3-4-3 4h2v8H8v-2.07c.7-.37 1.2-1.08 1.2-1.93 0-1.21-.99-2.2-2.2-2.2S4.8 7.79 4.8 9c0 .85.5 1.56 1.2 1.93V13c0 1.11.89 2 2 2h3v3.05c-.71.37-1.2 1.1-1.2 1.95 0 1.22.99 2.2 2.2 2.2s2.2-.98 2.2-2.2c0-.85-.49-1.58-1.2-1.95V15h3c1.11 0 2-.89 2-2v-2h1V7h-4z"/>',
  };
  if (window.LuminaIcons) {
    Object.assign(LuminaIcons.PATHS, EXTRA_ICONS);
    LuminaIcons.injectAll();
  }

  const $ = (id) => document.getElementById(id);
  const toast = (msg) => {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.style.display = "none";
    }, 2400);
  };

  function postParent(payload) {
    try {
      if (window.parent !== window) window.parent.postMessage(payload, "*");
    } catch (_) {
      /* ignore */
    }
  }

  function closeApp() {
    if (embedded) postParent({ type: "lumina-close-settings" });
    else location.href = "/desktop/";
  }
  $("btn-close")?.addEventListener("click", closeApp);
  $("btn-min")?.addEventListener("click", closeApp);
  $("btn-max")?.addEventListener("click", () => {
    document.getElementById("win")?.classList.toggle("maximized");
    toast("視窗大小已切換（示意）");
  });

  /* ---------- Navigation ---------- */
  function showSection(name) {
    const id = name || "home";
    document.querySelectorAll(".set-nav-item").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-section") === id);
    });
    document.querySelectorAll(".set-page").forEach((p) => {
      p.classList.toggle("active", p.getAttribute("data-section") === id);
    });
    $("set-main").scrollTop = 0;
    document.querySelectorAll(".set-detail.open").forEach((d) => d.classList.remove("open"));
    if (id === "time") refreshWeatherMeta();
    if (id === "network") simulateSpeeds();
    try {
      const u = new URL(location.href);
      u.searchParams.set("section", id);
      history.replaceState(null, "", u);
    } catch (_) {
      /* ignore */
    }
  }

  $("nav-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-section]");
    if (btn) showSection(btn.getAttribute("data-section"));
  });

  document.body.addEventListener("click", (e) => {
    const toastBtn = e.target.closest("[data-toast]");
    if (toastBtn) {
      e.preventDefault();
      toast(toastBtn.getAttribute("data-toast"));
    }
    const goto = e.target.closest("[data-goto]");
    if (goto && !goto.closest("[data-open-detail]")) {
      const sec = goto.getAttribute("data-goto");
      if (sec) {
        e.preventDefault();
        showSection(sec);
        const detail = goto.getAttribute("data-detail");
        if (detail) {
          setTimeout(() => openDetail(detail), 50);
        }
      }
    }
    const open = e.target.closest("[data-open-detail]");
    if (open) {
      e.preventDefault();
      openDetail(open.getAttribute("data-open-detail"));
    }
    if (e.target.closest("[data-close-detail]")) {
      document.querySelectorAll(".set-detail.open").forEach((d) => d.classList.remove("open"));
    }
  });

  function openDetail(name) {
    document.querySelectorAll(".set-detail").forEach((d) => {
      d.classList.toggle("open", d.id === "detail-" + name);
    });
    const el = $("detail-" + name);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------- Device name ---------- */
  let deviceName = localStorage.getItem("lumina-device-name") || "LUMINA-HUB";
  function applyDeviceName(n) {
    deviceName = n;
    ["device-name", "sys-pc-name"].forEach((id) => {
      const el = $(id);
      if (el) el.textContent = n;
    });
    const hint = $("home-bt-hint");
    const disc = $("bt-discover");
    if (hint) hint.textContent = `可探索為 '${n}'`;
    if (disc) disc.textContent = `目前可被探索為 '${n}'`;
  }
  applyDeviceName(deviceName);

  function renameDevice() {
    const n = prompt("重新命名此電腦", deviceName);
    if (!n || !n.trim()) return;
    localStorage.setItem("lumina-device-name", n.trim());
    applyDeviceName(n.trim());
    toast("已重新命名");
  }
  $("btn-rename")?.addEventListener("click", renameDevice);
  $("btn-rename-2")?.addEventListener("click", renameDevice);

  /* ---------- QS state sync ---------- */
  function qsGet(key, defOn) {
    const v = localStorage.getItem("lumina-qs-" + key);
    if (v === null) return defOn;
    return v === "1";
  }
  function qsSet(key, on) {
    localStorage.setItem("lumina-qs-" + key, on ? "1" : "0");
    postParent({ type: "lumina-qs-sync", key, value: !!on });
  }
  function setToggle(el, on) {
    if (!el) return;
    el.classList.toggle("on", !!on);
    el.setAttribute("aria-pressed", on ? "true" : "false");
  }

  let wifiOn = qsGet("wifi", true);
  let btOn = qsGet("bt", true);
  let airplane = qsGet("airplane", false);
  let a11y = qsGet("a11y", false);
  let powersave = qsGet("powersave", true);

  function syncNetUi() {
    const effectiveWifi = wifiOn && !airplane;
    setToggle($("wifi-toggle"), effectiveWifi);
    setToggle($("airplane-toggle"), airplane);
    setToggle($("bt-toggle"), btOn && !airplane);
    setToggle($("home-bt-toggle"), btOn && !airplane);
    setToggle($("a11y-toggle"), a11y);
    setToggle($("sys-powersave"), powersave);

    const status = $("net-status-text");
    const ssid = $("net-ssid");
    const secure = $("net-secure");
    const circle = $("net-circle");
    const homeWifi = $("home-wifi-name");
    const homeSub = $("home-wifi-sub");

    if (status) {
      status.textContent = effectiveWifi ? "已連線" : "未連線";
      status.classList.toggle("off", !effectiveWifi);
    }
    if (ssid) ssid.textContent = effectiveWifi ? "vhome" : "—";
    if (secure) secure.textContent = effectiveWifi ? "專屬網路，受到保護" : "沒有作用中的連線";
    if (circle) {
      circle.classList.toggle("off", !effectiveWifi);
      const icon = effectiveWifi ? "wifi" : "wifi_off";
      circle.innerHTML = LuminaIcons.svg(icon, "icon-lg");
    }
    if (homeWifi) homeWifi.textContent = effectiveWifi ? "vhome" : "Wi‑Fi 關閉";
    if (homeSub) homeSub.textContent = effectiveWifi ? "已連線，安全" : "未連線";
    if ($("data-wifi-name")) $("data-wifi-name").textContent = effectiveWifi ? "vhome" : "Wi‑Fi";
  }
  syncNetUi();

  function bindToggle(id, handler) {
    const el = $(id);
    if (!el) return;
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      handler(el);
    });
  }

  bindToggle("wifi-toggle", () => {
    wifiOn = !wifiOn;
    if (wifiOn) airplane = false;
    qsSet("wifi", wifiOn);
    qsSet("airplane", airplane);
    syncNetUi();
    toast(wifiOn ? "Wi‑Fi 已開啟" : "Wi‑Fi 已關閉");
  });
  bindToggle("bt-toggle", () => {
    btOn = !btOn;
    if (btOn) airplane = false;
    qsSet("bt", btOn);
    qsSet("airplane", airplane);
    syncNetUi();
    toast(btOn ? "藍牙已開啟" : "藍牙已關閉");
  });
  bindToggle("home-bt-toggle", () => $("bt-toggle")?.click());
  bindToggle("airplane-toggle", () => {
    airplane = !airplane;
    if (airplane) {
      wifiOn = false;
      btOn = false;
    }
    qsSet("airplane", airplane);
    qsSet("wifi", wifiOn);
    qsSet("bt", btOn);
    syncNetUi();
    toast(airplane ? "飛航模式已開啟" : "飛航模式已關閉");
  });
  bindToggle("a11y-toggle", () => {
    a11y = !a11y;
    qsSet("a11y", a11y);
    syncNetUi();
    toast(a11y ? "協助工具已開啟" : "協助工具已關閉");
  });
  bindToggle("sys-powersave", () => {
    powersave = !powersave;
    qsSet("powersave", powersave);
    setToggle($("sys-powersave"), powersave);
    toast(powersave ? "節能模式已開啟" : "節能模式已關閉");
  });
  bindToggle("hotspot-toggle", (el) => {
    const on = !el.classList.contains("on");
    setToggle(el, on);
    toast(on ? "行動熱點已開啟（示意）" : "行動熱點已關閉");
  });

  $("btn-net-disconnect")?.addEventListener("click", () => {
    wifiOn = false;
    qsSet("wifi", false);
    syncNetUi();
    toast("已中斷 Wi‑Fi");
  });
  $("btn-net-props")?.addEventListener("click", () => toast("網路屬性：IPv4 自動取得（示意）"));
  $("btn-data-detail")?.addEventListener("click", () => toast("過去 30 天：Wi‑Fi 142.8 GB · 乙太網路 0 GB"));
  $("btn-add-device")?.addEventListener("click", () => toast("正在搜尋附近裝置…"));
  $("btn-connect-buds")?.addEventListener("click", (e) => {
    e.stopPropagation();
    e.currentTarget.textContent = "已連線";
    e.currentTarget.disabled = true;
    toast("已連結 OPPO Enco Buds2");
  });
  $("btn-retry-cloud")?.addEventListener("click", () => toast("仍無法載入雲端儲存空間，請稍後再試"));
  $("btn-browse-theme")?.addEventListener("click", () => toast("主題瀏覽即將推出"));
  $("btn-device-usage")?.addEventListener("click", () => toast("裝置使用情況：工作／遊戲／創作（示意）"));

  document.querySelectorAll(".dc-more").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = btn.closest(".device-card");
      const name = card?.querySelector("h3")?.textContent || "裝置";
      toast(name + "：移除／重新命名（示意）");
    });
  });

  /* ---------- Speeds (demo) ---------- */
  function simulateSpeeds() {
    if (!(wifiOn && !airplane)) {
      if ($("net-down")) $("net-down").textContent = "—";
      if ($("net-up")) $("net-up").textContent = "—";
      return;
    }
    const down = (280 + Math.random() * 90).toFixed(1);
    const up = (90 + Math.random() * 50).toFixed(1);
    if ($("net-down")) $("net-down").textContent = down;
    if ($("net-up")) $("net-up").textContent = up;
  }
  setInterval(simulateSpeeds, 5000);

  /* ---------- Brightness / volume ---------- */
  const br = $("sys-brightness");
  const vol = $("sys-volume");
  if (br) {
    br.value = localStorage.getItem("lumina-qs-brightness") || "85";
    $("sys-brightness-val").textContent = br.value + "%";
    br.addEventListener("input", () => {
      localStorage.setItem("lumina-qs-brightness", br.value);
      $("sys-brightness-val").textContent = br.value + "%";
      postParent({ type: "lumina-qs-sync", key: "brightness", value: Number(br.value) });
    });
  }
  if (vol) {
    vol.value = localStorage.getItem("lumina-qs-volume") || "70";
    $("sys-volume-val").textContent = vol.value + "%";
    vol.addEventListener("input", () => {
      localStorage.setItem("lumina-qs-volume", vol.value);
      $("sys-volume-val").textContent = vol.value + "%";
      postParent({ type: "lumina-qs-sync", key: "volume", value: Number(vol.value) });
    });
  }

  /* ---------- Themes ---------- */
  function selectTheme(n) {
    localStorage.setItem("lumina-theme", String(n));
    document.querySelectorAll("[data-theme]").forEach((el) => {
      el.classList.toggle("selected", el.getAttribute("data-theme") === String(n));
    });
    const preview = $("theme-preview");
    const home = $("home-preview");
    if (preview) preview.className = "wallpaper theme-" + n;
    if (home) home.className = "set-device-preview theme-" + n;
    postParent({ type: "lumina-theme", theme: String(n) });
  }
  document.querySelectorAll("[data-theme]").forEach((el) => {
    el.addEventListener("click", () => {
      selectTheme(el.getAttribute("data-theme"));
      toast("已套用主題 " + el.getAttribute("data-theme"));
    });
  });
  selectTheme(localStorage.getItem("lumina-theme") || "1");

  $("color-mode")?.addEventListener("change", (e) => {
    localStorage.setItem("lumina-color-mode", e.target.value);
    toast("色彩模式：" + e.target.options[e.target.selectedIndex].text);
  });
  const savedMode = localStorage.getItem("lumina-color-mode");
  if (savedMode && $("color-mode")) $("color-mode").value = savedMode;

  /* ---------- Clock ---------- */
  const clock24 = localStorage.getItem("lumina-clock-24h") === "1";
  setToggle($("clock-24h"), clock24);
  bindToggle("clock-24h", (el) => {
    const on = !el.classList.contains("on");
    setToggle(el, on);
    localStorage.setItem("lumina-clock-24h", on ? "1" : "0");
    postParent({ type: "lumina-clock-24h", value: on });
    toast(on ? "已切換為 24 小時制" : "已切換為 12 小時制");
    tickClock();
  });

  function tickClock() {
    const now = new Date();
    const use24 = localStorage.getItem("lumina-clock-24h") === "1";
    let timeStr;
    if (use24) {
      timeStr =
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0") +
        " " +
        String(now.getSeconds()).padStart(2, "0");
    } else {
      const h = now.getHours();
      timeStr =
        (h >= 12 ? "下午 " : "上午 ") +
        (h % 12 || 12) +
        ":" +
        String(now.getMinutes()).padStart(2, "0") +
        " " +
        String(now.getSeconds()).padStart(2, "0");
    }
    if ($("tw-time")) $("tw-time").textContent = timeStr;
    const days = ["日", "一", "二", "三", "四", "五", "六"];
    if ($("tw-date")) {
      $("tw-date").textContent =
        `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日星期${days[now.getDay()]}`;
    }
  }
  setInterval(tickClock, 1000);
  tickClock();

  /* ---------- Weather ---------- */
  let weatherCounty = localStorage.getItem("lumina-weather-county") || "臺北市";
  async function refreshWeatherMeta() {
    const sel = $("ws-county");
    const meta = $("ws-meta");
    if (!meta) return;
    try {
      const res = await fetch("/api/weather?county=" + encodeURIComponent(weatherCounty));
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "失敗");
      if (sel && sel.options.length === 0 && data.counties) {
        data.counties.forEach((c) => {
          const opt = document.createElement("option");
          opt.value = c;
          opt.textContent = c;
          if (c === weatherCounty) opt.selected = true;
          sel.appendChild(opt);
        });
      } else if (sel) sel.value = weatherCounty;
      meta.textContent = `${data.county} · ${data.summary} ${Math.round(data.temp_c)}° · 更新 ${data.updated_at || "—"}`;
    } catch (err) {
      meta.textContent = "天氣暫時無法取得：" + (err.message || err);
    }
  }
  $("ws-save")?.addEventListener("click", () => {
    weatherCounty = $("ws-county")?.value || "臺北市";
    localStorage.setItem("lumina-weather-county", weatherCounty);
    postParent({ type: "lumina-weather-county", county: weatherCounty });
    toast("已儲存：" + weatherCounty);
    refreshWeatherMeta();
  });
  $("ws-refresh")?.addEventListener("click", () => {
    weatherCounty = $("ws-county")?.value || weatherCounty;
    refreshWeatherMeta();
    toast("正在更新天氣…");
  });

  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-lang]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      localStorage.setItem("lumina-lang", btn.getAttribute("data-lang"));
      toast("顯示語言：" + btn.textContent);
    });
  });

  /* ---------- Web shortcuts ---------- */
  const DEFAULT_HOME = "https://www.google.com";
  const DEFAULT_LINKS = [
    { name: "Roblox", url: "https://www.roblox.com", desc: "遊戲平台官網（客戶端需在 Windows／手機安裝）", icon: "sports_esports" },
    { name: "Google", url: "https://www.google.com", desc: "搜尋", icon: "public" },
    { name: "YouTube", url: "https://www.youtube.com", desc: "影音", icon: "movie" },
  ];

  function loadLinks() {
    try {
      const raw = localStorage.getItem("lumina-weblinks");
      const arr = raw ? JSON.parse(raw) : null;
      if (Array.isArray(arr) && arr.length) return arr;
    } catch (_) {
      /* 資料毀損時退回預設 */
    }
    return DEFAULT_LINKS.slice();
  }
  function saveLinks(list) {
    localStorage.setItem("lumina-weblinks", JSON.stringify(list));
  }

  function openLink(url, label) {
    if (embedded) {
      postParent({ type: "lumina-open-link", url, label });
      return;
    }
    window.open(url, "_blank", "noopener");
  }

  function renderLinks() {
    const box = $("weblink-list");
    if (!box) return;
    const list = loadLinks();
    if (!list.length) {
      box.innerHTML = '<div class="set-empty-note" style="padding:16px">尚未加入任何網頁捷徑。</div>';
      return;
    }
    box.innerHTML = list
      .map(
        (item, i) => `
        <div class="set-list-row" data-link-index="${i}">
          ${LuminaIcons.svg(item.icon || "public", "icon-sm")}
          <div class="grow">
            <div class="row-title">${escapeHtml(item.name)}</div>
            <div class="row-desc">${escapeHtml(item.desc || item.url)}</div>
          </div>
          <button type="button" class="btn-secondary" data-link-open="${i}" style="padding:4px 12px;font-size:12px">開啟</button>
          <button type="button" class="btn-ghost" data-link-remove="${i}" style="font-size:12px">移除</button>
        </div>`
      )
      .join("");
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }

  function normalizeUrl(u) {
    const t = String(u || "").trim();
    if (!t) return "";
    return /^https?:\/\//i.test(t) ? t : "https://" + t;
  }

  $("weblink-list")?.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-link-open]");
    const rmBtn = e.target.closest("[data-link-remove]");
    const list = loadLinks();
    if (openBtn) {
      const item = list[Number(openBtn.getAttribute("data-link-open"))];
      if (item) openLink(item.url, item.name);
      return;
    }
    if (rmBtn) {
      const idx = Number(rmBtn.getAttribute("data-link-remove"));
      const removed = list.splice(idx, 1)[0];
      saveLinks(list);
      renderLinks();
      toast("已移除 " + (removed ? removed.name : "捷徑"));
    }
  });

  $("btn-add-weblink")?.addEventListener("click", () => {
    const name = prompt("捷徑名稱", "新網站");
    if (!name || !name.trim()) return;
    const url = normalizeUrl(prompt("網址", "https://"));
    if (!url) return;
    const list = loadLinks();
    list.push({ name: name.trim(), url, desc: url, icon: "public" });
    saveLinks(list);
    renderLinks();
    toast("已新增 " + name.trim());
  });

  $("btn-reset-weblinks")?.addEventListener("click", () => {
    saveLinks(DEFAULT_LINKS.slice());
    renderLinks();
    toast("已恢復預設捷徑");
  });

  const homeInput = $("browser-home");
  if (homeInput) {
    homeInput.value = localStorage.getItem("lumina-browser-home") || DEFAULT_HOME;
  }
  $("btn-save-home")?.addEventListener("click", () => {
    const url = normalizeUrl(homeInput?.value) || DEFAULT_HOME;
    localStorage.setItem("lumina-browser-home", url);
    if (homeInput) homeInput.value = url;
    toast("已設定首頁：" + url);
  });
  $("btn-test-home")?.addEventListener("click", () => {
    openLink(normalizeUrl(homeInput?.value) || DEFAULT_HOME, "首頁");
  });

  renderLinks();

  /* ---------- Update ---------- */
  $("btn-check-update")?.addEventListener("click", () => {
    const desc = $("update-desc");
    const home = $("home-update-sub");
    if (desc) desc.textContent = "正在檢查…";
    setTimeout(() => {
      if (desc) desc.textContent = "上次檢查：剛剛";
      if (home) home.textContent = "上次檢查：剛剛";
      if ($("update-title")) $("update-title").textContent = "您已是最新狀態";
      toast("已是最新版本");
    }, 900);
  });

  /* ---------- Search ---------- */
  $("set-search")?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const map = [
      ["wifi", "network"],
      ["wi-fi", "network"],
      ["網路", "network"],
      ["網際", "network"],
      ["藍牙", "bluetooth"],
      ["bluetooth", "bluetooth"],
      ["裝置", "bluetooth"],
      ["天氣", "time"],
      ["時間", "time"],
      ["語言", "time"],
      ["weather", "time"],
      ["個人化", "personalize"],
      ["主題", "personalize"],
      ["背景", "personalize"],
      ["系統", "system"],
      ["顯示", "system"],
      ["音效", "system"],
      ["亮度", "system"],
      ["更新", "update"],
      ["首頁", "home"],
      ["帳戶", "accounts"],
      ["協助", "a11y"],
    ];
    const hit = map.find(([k]) => q.includes(k));
    if (hit) {
      showSection(hit[1]);
      if (q.includes("顯示") || q.includes("亮度")) openDetail("display");
      if (q.includes("音效") || q.includes("音量")) openDetail("sound");
      toast("已前往相關設定");
    } else toast("找不到符合的設定");
  });

  /* ---------- Init section ---------- */
  const section = (params.get("section") || "home").toLowerCase();
  const aliases = {
    wifi: "network",
    net: "network",
    bt: "bluetooth",
    weather: "time",
    datetime: "time",
  };
  showSection(aliases[section] || section);
})();
