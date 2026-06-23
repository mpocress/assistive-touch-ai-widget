# Assistive Touch AI Widget

[![CI](https://github.com/mpocress/assistive-touch-ai-widget/actions/workflows/ci.yml/badge.svg)](https://github.com/mpocress/assistive-touch-ai-widget/actions/workflows/ci.yml)

> Floating AI actions on any webpage — summarise, simplify, ask, and read aloud. Cross-browser. Bring your own OpenRouter API key.

![Widget preview](docs/preview.png)

A small, draggable floating button that lives on every webpage you visit. Click it to open a four-tile panel with the actions you need most:

- **Summarise** — three to five bullet points of any article
- **Simplify** — rewrite dense or jargon-heavy text in plain English
- **Ask** — answer any question about the page content
- **Read aloud** — text-to-speech via your browser's built-in engine (free, no API key)

Inspired by the iOS AssistiveTouch design language. Works on Chrome, Edge, and Firefox from a single codebase.

## Browser support

| Browser | Target | Notes |
| --- | --- | --- |
| Chrome | Yes | Primary target; load unpacked |
| Edge / Brave / Opera | Yes | Chromium-based; share the Chrome build |
| Firefox | Experimental | Uses `browser.*` fallback + `gecko.id`; temporary install only (removed on restart until signed). The background-relayed "Open settings" path is untested on Firefox MV3 — see note below |
| Safari | No | Requires a separate Xcode/WebKit packaging effort |

> Built from a single codebase with `chrome.* ↔ browser.*` fallbacks. There is no Chrome Web Store / Firefox Add-ons listing — install from source (see below).

## Install

Download the latest `.zip` from the [Releases](https://github.com/mpocress/assistive-touch-ai-widget/releases) page and extract it.

### Chrome / Edge / Brave / Opera

1. Open `chrome://extensions` (or `edge://extensions`)
2. Toggle **Developer mode** on (top-right)
3. Click **Load unpacked** and select the extracted folder
4. The widget will appear on the next page you visit

### Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select the `manifest.json` inside the extracted folder

> **Note on Firefox:** Mozilla only allows permanent installation of extensions signed through addons.mozilla.org. Until this extension is signed, Firefox will remove it on browser restart. To keep it permanently, use Firefox Developer Edition or Nightly.

## Set up your API key

The widget calls [OpenRouter](https://openrouter.ai) directly using your own key — nothing is proxied through a server.

1. Sign up at [openrouter.ai](https://openrouter.ai)
2. Create a key at [openrouter.ai/keys](https://openrouter.ai/keys)
3. Add a few dollars of credit. Claude Haiku is inexpensive — a typical action costs a fraction of a cent.
4. Right-click the extension icon → **Options** (or click the widget and choose **Open settings** from the setup prompt)
5. Paste your key and click **Save**

Read aloud doesn't need a key — it uses your browser's `SpeechSynthesis` API.

## Privacy

- Your API key is stored locally with `chrome.storage.local`. It never leaves your browser, except as the `Authorization` header on direct requests to OpenRouter.
- The extension has no telemetry, no analytics, and no remote configuration.
- The content sent to OpenRouter is whatever you selected on the page (or the main page text if no selection). It is governed by [OpenRouter's privacy policy](https://openrouter.ai/privacy).

## Security considerations

This is a side-loaded extension distributed via source, not a hardened secret-management tool. Be aware that:

- **Your API key is not stored in a hardware-secured vault.** `chrome.storage.local` is readable by this extension's own code and is only as protected as your browser profile. Treat the key as you would any credential saved in a browser, and use a key with limited credit.
- **An AI action sends page text to OpenRouter.** When you have no text selected, the extension sends the main content of the current page. Avoid invoking the AI actions (Summarise / Simplify / Ask) on sensitive pages — webmail, banking, healthcare portals, or internal corporate tools. Read aloud is local-only and never leaves your browser.
- **Permissions are deliberately minimal:** only `storage` (for your key), with network access scoped to `https://openrouter.ai` only. The widget is a statically declared content script, so it needs no extra host permissions to appear; it has no telemetry and no remote configuration.
- **Revoke a key any time** from the options page (Remove key) or directly at [openrouter.ai/keys](https://openrouter.ai/keys).

## Build from source

```bash
npm install
npm run build
```

This produces:

- `dist/content.js` — the floating widget bundle (injected via shadow DOM into every page)
- `dist/options.html`, `dist/options.js`, `dist/options.css` — the settings page

To bundle a release zip:

```bash
npm run release
```

This rebuilds and produces `release/assistive-touch-ai-widget-v<version>.zip` ready to attach to a GitHub Release.

## How it works

```
Web page
  └─ Content script (isolated world)
       └─ Shadow DOM ── React widget ──▶ https://openrouter.ai  (BYOK)
                                   └──▶ SpeechSynthesis (Read aloud, local)

Options page ──▶ chrome.storage.local  (API key)

Background service worker ──▶ openOptionsPage()  (relays "open settings" from the widget)
```

- **Manifest V3** content script injects a React component into every page via shadow DOM, so the widget's styles never collide with the host page.
- **Cross-browser** by using only standard APIs and namespace fallbacks (`chrome.*` ↔ `browser.*`). A `gecko.id` is declared for Firefox.
- **AI actions** call `https://openrouter.ai/api/v1/chat/completions` directly with `anthropic/claude-haiku-4-5` as the model.
- **Read aloud** uses the browser's built-in `SpeechSynthesis`, which works offline and costs nothing.

## License

MIT — see [LICENSE](LICENSE).
