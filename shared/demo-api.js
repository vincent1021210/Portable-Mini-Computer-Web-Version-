/**
 * Lumina OS — 網頁展示版 Mock API
 * 在沒有 FastAPI 後端時，模擬天氣、檔案、日曆、主機狀態與 WebSocket。
 */
(function () {
  "use strict";
  if (window.__LUMINA_DEMO__) return;
  window.__LUMINA_DEMO__ = true;

  const DEMO_FLAG = "（網頁展示版）";

  /* ---------- 假檔案系統 ---------- */
  const FS_KEY = "lumina-demo-fs-v1";
  const defaultFs = {
    "": [
      { name: "Documents", is_dir: true, size: 0, mtime: Date.now() / 1000 },
      { name: "Downloads", is_dir: true, size: 0, mtime: Date.now() / 1000 },
      { name: "Pictures", is_dir: true, size: 0, mtime: Date.now() / 1000 },
      { name: "README.txt", is_dir: false, size: 180, mtime: Date.now() / 1000 },
    ],
    Documents: [
      { name: "筆記.txt", is_dir: false, size: 64, mtime: Date.now() / 1000 },
    ],
    Downloads: [],
    Pictures: [],
  };
  const fileBodies = {
    "README.txt":
      "歡迎使用 Portable Mini Computer 網頁展示版。\n\n這是 Lumina OS 桌面的瀏覽器預覽，資料存在本機 localStorage。\n完整 USB／樹莓派系統請見主倉庫。\n",
    "Documents/筆記.txt": "在樹莓派上，檔案會真實寫入 USB 的 data/ 目錄。",
  };

  function loadFs() {
    try {
      const raw = localStorage.getItem(FS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return JSON.parse(JSON.stringify(defaultFs));
  }
  function saveFs(fs) {
    localStorage.setItem(FS_KEY, JSON.stringify(fs));
  }
  let fs = loadFs();

  function normPath(p) {
    return String(p || "")
      .replace(/\\/g, "/")
      .replace(/^\/+|\/+$/g, "");
  }

  function listDir(path) {
    const key = normPath(path);
    const entries = (fs[key] || []).map((e) => ({
      name: e.name,
      is_dir: !!e.is_dir,
      size: e.size || 0,
      mtime: e.mtime || Date.now() / 1000,
      rel_path: key ? key + "/" + e.name : e.name,
    }));
    return { path: key, entries };
  }

  /* ---------- 日曆 ---------- */
  const CAL_KEY = "lumina-demo-cal-v1";
  function loadCal() {
    try {
      const raw = localStorage.getItem(CAL_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return [
      {
        id: "demo-1",
        title: "網頁展示體驗",
        date: `${y}-${m}-${d}`,
        time: "18:00",
        note: "這是示範事件，可新增／編輯／刪除（存在瀏覽器）。",
      },
    ];
  }
  function saveCal(list) {
    localStorage.setItem(CAL_KEY, JSON.stringify(list));
  }
  let events = loadCal();
  let nextId = 100;

  /* ---------- JSON Response ---------- */
  function json(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  function text(body, status, type) {
    return new Response(body, {
      status: status || 200,
      headers: { "Content-Type": type || "text/plain; charset=utf-8" },
    });
  }

  async function readJson(req) {
    try {
      return await req.json();
    } catch (_) {
      return {};
    }
  }

  /* ---------- fetch mock ---------- */
  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const req = typeof input === "string" ? new Request(input, init) : input;
    const url = new URL(req.url, location.href);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = (req.method || "GET").toUpperCase();

    // 天氣
    if (path.endsWith("/api/weather") || path.includes("/api/weather")) {
      const county = url.searchParams.get("county") || "臺北市";
      const icons = ["light_mode", "cloud", "rainy", "partly_cloudy_day"];
      const summaries = ["晴", "多雲", "陰", "短暫雨"];
      const i = Math.floor(Math.random() * summaries.length);
      return json({
        county,
        summary: summaries[i],
        temp_c: 24 + Math.floor(Math.random() * 8),
        icon: icons[i],
        demo: true,
      });
    }

    // 主機狀態
    if (path.endsWith("/status") || path.endsWith("/health")) {
      return json({
        status: "ok",
        hostname: "lumina-web-demo",
        cpu_percent: 12 + Math.random() * 20,
        ram_percent: 40 + Math.random() * 15,
        temp_c: 42 + Math.random() * 8,
        disk: { total: 16e9, used: 2e9, free: 14e9, percent: 12 },
      });
    }

    // 檔案列表
    if (path.endsWith("/api/files") && method === "GET") {
      return json(listDir(url.searchParams.get("path") || ""));
    }

    if (path.endsWith("/api/files/preview") && method === "GET") {
      const p = normPath(url.searchParams.get("path"));
      const body = fileBodies[p];
      if (body != null) {
        return json({ type: "text", content: body, path: p });
      }
      return json({ type: "binary", path: p, message: "展示版不提供此預覽" });
    }

    if (path.includes("/api/files/raw") && method === "GET") {
      const p = normPath(url.searchParams.get("path"));
      const body = fileBodies[p] || "（展示版無此檔內容）";
      return text(body);
    }

    if (path.endsWith("/api/files/mkdir") && method === "POST") {
      const body = await readJson(req);
      const parent = normPath(body.path || "");
      const name = String(body.name || "新資料夾").replace(/[\\/]/g, "");
      if (!fs[parent]) fs[parent] = [];
      if (!fs[parent].some((e) => e.name === name)) {
        fs[parent].push({
          name,
          is_dir: true,
          size: 0,
          mtime: Date.now() / 1000,
        });
        const child = parent ? parent + "/" + name : name;
        fs[child] = fs[child] || [];
        saveFs(fs);
      }
      return json({ ok: true });
    }

    if (path.endsWith("/api/files/rename") && method === "POST") {
      const body = await readJson(req);
      const full = normPath(body.path);
      const parts = full.split("/");
      const oldName = parts.pop();
      const parent = parts.join("/");
      const newName = String(body.new_name || oldName).replace(/[\\/]/g, "");
      const list = fs[parent] || [];
      const item = list.find((e) => e.name === oldName);
      if (item) {
        item.name = newName;
        item.mtime = Date.now() / 1000;
        if (item.is_dir) {
          const oldKey = full;
          const newKey = parent ? parent + "/" + newName : newName;
          if (fs[oldKey]) {
            fs[newKey] = fs[oldKey];
            delete fs[oldKey];
          }
        } else if (fileBodies[full] != null) {
          fileBodies[parent ? parent + "/" + newName : newName] = fileBodies[full];
          delete fileBodies[full];
        }
        saveFs(fs);
      }
      return json({ ok: true });
    }

    if (path.endsWith("/api/files/delete") && method === "POST") {
      const body = await readJson(req);
      const full = normPath(body.path);
      const parts = full.split("/");
      const name = parts.pop();
      const parent = parts.join("/");
      fs[parent] = (fs[parent] || []).filter((e) => e.name !== name);
      delete fs[full];
      delete fileBodies[full];
      saveFs(fs);
      return json({ ok: true });
    }

    if (path.endsWith("/api/files/copy") && method === "POST") {
      return json({ ok: true, message: "展示版已模擬複製" });
    }

    if (path.endsWith("/api/files/download") && method === "POST") {
      return json({
        job: {
          id: "demo-dl-1",
          status: "done",
          progress: 100,
          filename: "demo.txt",
          message: "展示版不實際下載網路檔案",
        },
      });
    }

    if (path.includes("/api/files/download/") && method === "GET") {
      return json({
        id: "demo-dl-1",
        status: "done",
        progress: 100,
        filename: "demo.txt",
      });
    }

    if (path.endsWith("/api/files/downloads") && method === "GET") {
      return json({ jobs: [] });
    }

    // 日曆
    if (path.endsWith("/api/calendar/events") && method === "GET") {
      const y = Number(url.searchParams.get("year"));
      const m = Number(url.searchParams.get("month"));
      const filtered = events.filter((e) => {
        if (!e.date) return true;
        const [ey, em] = e.date.split("-").map(Number);
        return (!y || ey === y) && (!m || em === m);
      });
      return json({ events: filtered });
    }

    if (path.endsWith("/api/calendar/events") && method === "POST") {
      const body = await readJson(req);
      const ev = {
        id: "e" + ++nextId,
        title: body.title || "未命名",
        date: body.date,
        time: body.time || "",
        note: body.note || "",
      };
      events.push(ev);
      saveCal(events);
      return json(ev);
    }

    if (path.includes("/api/calendar/events/") && method === "PUT") {
      const id = path.split("/").pop();
      const body = await readJson(req);
      const idx = events.findIndex((e) => e.id === id);
      if (idx >= 0) {
        events[idx] = { ...events[idx], ...body, id };
        saveCal(events);
        return json(events[idx]);
      }
      return json({ detail: "not found" }, 404);
    }

    if (path.includes("/api/calendar/events/") && method === "DELETE") {
      const id = path.split("/").pop();
      events = events.filter((e) => e.id !== id);
      saveCal(events);
      return json({ ok: true });
    }

    return realFetch(input, init);
  };

  /* ---------- WebSocket mock ---------- */
  class DemoWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.CONNECTING = 0;
      this.OPEN = 1;
      this.CLOSING = 2;
      this.CLOSED = 3;
      setTimeout(() => {
        this.readyState = 1;
        if (typeof this.onopen === "function") this.onopen({ type: "open" });
        this._tick();
        this._timer = setInterval(() => this._tick(), 2500);
      }, 120);
    }
    _tick() {
      if (this.readyState !== 1) return;
      const payload = {
        type: "status",
        hostname: "lumina-web-demo",
        cpu_percent: 10 + Math.random() * 25,
        ram_percent: 38 + Math.random() * 20,
        temp_c: 40 + Math.random() * 10,
        uptime_sec: Math.floor(performance.now() / 1000),
      };
      if (typeof this.onmessage === "function") {
        this.onmessage({ data: JSON.stringify(payload) });
      }
    }
    send(raw) {
      let data = {};
      try {
        data = JSON.parse(raw);
      } catch (_) {}
      const reply =
        data.action === "exec"
          ? {
              type: "exec_result",
              ok: true,
              stdout: DEMO_FLAG + " uptime：展示環境執行約 " + Math.floor(performance.now() / 1000) + " 秒",
            }
          : data.action === "power"
            ? {
                type: "power_result",
                message: DEMO_FLAG + " 電源指令僅供展示，不會真的關機",
              }
            : { type: "ack", ok: true };
      setTimeout(() => {
        if (typeof this.onmessage === "function") {
          this.onmessage({ data: JSON.stringify(reply) });
        }
      }, 200);
    }
    close() {
      this.readyState = 3;
      clearInterval(this._timer);
      if (typeof this.onclose === "function") this.onclose({ type: "close" });
    }
    addEventListener() {}
    removeEventListener() {}
  }

  const RealWS = window.WebSocket;
  window.WebSocket = function (url, protocols) {
    const s = String(url || "");
    if (s.includes("/ws")) return new DemoWebSocket(s);
    return protocols !== undefined ? new RealWS(url, protocols) : new RealWS(url);
  };
  window.WebSocket.CONNECTING = 0;
  window.WebSocket.OPEN = 1;
  window.WebSocket.CLOSING = 2;
  window.WebSocket.CLOSED = 3;
  window.WebSocket.prototype = RealWS.prototype;

  console.info("[Lumina] 網頁展示版 Mock API 已啟用");
})();
