# Portable Mini Computer — Web Version

樹莓派隨身系統（Lumina OS）的**瀏覽器展示版**。

- 展示網址（啟用 Pages 後）：https://vincent1021210.github.io/Portable-Mini-Computer-Web-Version-/
- 本倉庫：https://github.com/vincent1021210/Portable-Mini-Computer-Web-Version-
- 完整 USB／樹莓派系統：https://github.com/vincent1021210/Portable-mini-computer

## 功能

可在網頁中體驗：

- Lumina 桌面與工作列（天氣、時鐘、快速設定）
- 檔案管理員（示範檔案，存在 localStorage）
- 日曆與提醒
- 設定頁面
- 模擬主機狀態（WebSocket mock）

> 這是展示版，不會真的控制樹莓派電源或下載網路檔案到 USB。

## 本機預覽

```bash
python -m http.server 5500 --directory .
```

開啟 http://127.0.0.1:5500/

## GitHub Pages

Settings → Pages → Source 選 **GitHub Actions**，推送 `main` 後自動發佈。
