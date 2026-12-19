---
name: run-apats-web
description: Run, drive and screenshot the APATS iPhone web app (offline PWA) in headless Chromium with iPhone emulation. Use when asked to start, test, log in to, or screenshot the iPhone version, or to check a change before it goes live on GitHub Pages.
---

This repo is the published iPhone PWA (`index.html`, `sw.js`, `manifest.webmanifest`, `lib/pdf*.js`),
served from GitHub Pages. It is generated from the private `apats-pc` repo
(`node scripts/build-web.js` there), but iPhone-first features land here first, so it can be ahead.
Drive it with `.claude/skills/run-apats-web/driver.mjs`: it static-serves the repo on 127.0.0.1 and
opens it in Playwright Chromium as an iPhone 15 Pro.

All paths are relative to the repo root (`apats-web/`). Needs Node 22 and a global `playwright` with
Chromium (both preinstalled in the agent container); Python 3 + Pillow for the target image.

## Run (agent path)

```bash
printf 'launch-web .\nlogin\ngo p\nfill #pa Ali Yılmaz\nfill #pr Çavuş\nfill #pn 777\nclick #pad\ntext #pl\nss web-personel\nquit\n' \
  | timeout 120 node .claude/skills/run-apats-web/driver.mjs
```

Analysis flow with a synthetic target:

```bash
python3 .claude/skills/run-apats-web/make-target.py /tmp/hedef.png
printf 'launch-web .\nlogin\ngo a\nupload #ph /tmp/hedef.png\nsleep 3000\ntext #msg\nclick #rs\nclick-canvas 400 500\nclick-canvas 100 200\nclick-canvas 700 200\nclick-canvas 385 480\nclick-canvas 420 510\nclick-canvas 395 530\nclick #go\nsleep 1500\ntext #res\nss web-result\nquit\n' \
  | timeout 150 node .claude/skills/run-apats-web/driver.mjs
```

Screenshots -> `/tmp/shots/`. `DEVICE='iPhone SE'` etc. switches the Playwright device profile. For
interactive use run the driver inside tmux and poll `capture-pane` for `ok`.

Commands: `launch-web <dir>`, `login [user] [pass]` (default `admin Deneme12345`; creates the first admin),
`go <h|a|p|k|t|s>` (Ana Sayfa/Analiz/Personel/Kayıtlar/Talimname/Ayarlar), `fill <sel> <text>`,
`click <sel>`, `click-text <text>`, `upload <sel> <file>`, `click-canvas <x> <y>`, `text [sel]`,
`eval <js>`, `wait <sel>`, `sleep <ms>`, `ss [name]`, `quit`. (`launch`/`storage`/`windows` drive the
Electron app in `apats-pc`; the driver file is shared.)

## Gotchas

- Every run uses a fresh browser context, so storage starts empty and the service worker is new.
- The login screen (animated card) shows the login form even with no data; the first-admin form is
  behind `#showCreateAdminBtn`, password ≥10 chars, then log in again. `login` handles it.
- Personel ekle needs `#pa`, `#pr` and `#pn` filled, otherwise nothing is added.
- Analysis: 3 blue calibration points then 3 red holes, then `#go`; result text is in `#res`.
  Auto-detection runs on upload and reports in `#msg`. On current `main` it does not recognise the
  synthetic image ("Siyah bölge otomatik bulunamadı"), but the improved detector (PR #9, reverted in
  #10) placed all six points itself, after which `click-canvas` is silently ignored. The command above
  does `click #rs` (Sıfırla) first so manual marking works with either detector.
- A file served over `file://` would break the service worker and `fetch` of `lib/`; always use `launch-web`.

## Test

No test suite; the driver flow above is the check.
