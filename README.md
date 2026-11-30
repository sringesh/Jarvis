<div align="center">

<img src="docs/art/jarvis-orb.gif" width="180" alt="CYRIAN, a cosmic-violet particle orb that ripples as it speaks">

<h1>Cyrian</h1>

<p><strong>Your spatial desktop AI companion in Cosmic Violet Liquid Glass.</strong></p>

<p>Cyrian sees your screen, points, draws live diagrams, automates apps, delegates background work to a subagent crew, and speaks with distinct movie-inspired AI personas — all grounded in your Second Brain.</p>

<p>
<img alt="Platforms" src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-desktop-7c3aed?style=flat-square">
<img alt="UI" src="https://img.shields.io/badge/UI-Violet%20Liquid%20Glass-a855f7?style=flat-square">
<img alt="Models" src="https://img.shields.io/badge/Gemini%20%C2%B7%20Claude%20%C2%B7%20ChatGPT%20%C2%B7%20local-models-6d28d9?style=flat-square">
<img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-4c1d95?style=flat-square">
</p>

<p>
<a href="#ai-personas">AI Personas</a> ·
<a href="#violet-liquid-glass-ui">Violet Liquid Glass UI</a> ·
<a href="#ai-engines--subagents">AI Engines &amp; Subagents</a> ·
<a href="#install">Install</a> ·
<a href="#second-brain--sync">Second Brain &amp; Sync</a> ·
<a href="#safety">Safety</a> ·
<a href="#main-branch-rules">Main Branch Rules</a>
</p>

</div>

---

## AI Personas

Cyrian includes **six selectable AI companions** ([`sidekick.mjs`](showcase/tauri/sidecar/sidekick.mjs), [`jarvis.js`](showcase/jarvis/jarvis.js), [`people.js`](showcase/jarvis/people.js)). Switching personas hot-swaps the **live desktop renderer**, **system personality prompt**, **voice identity**, **cursor form**, and clears prior Claude Code session resume state so the active persona responds immediately in character:

| Persona | ID | Visual Renderer | Voice & Personality | Signature Greeting / Line |
| :--- | :--- | :--- | :--- | :--- |
| **CYRIAN** *(Default)* | `cyrian` | 960-point Fibonacci volumetric indigo-violet-magenta wave orb + HUD cursor reticle | Polite, unflappable British AI butler with bone-dry understatement | *"At your service."* |
| **HAL 9000** | `hal` | 3D particle optical bezel with glowing crimson & amber lens iris + deep glow halo | Deep, soft-spoken, logical *2001: A Space Odyssey* cadence; concise answers and iconic safety refusals | *"Good afternoon. Everything is running smoothly."* / *"I'm sorry, Dave. I'm afraid I can't do that."* |
| **TARS** | `tars` | Articulated 4-slab 3D brushed-titanium monolith with tumbling walk, amber visor matrix, and engraved `TARS` badge | Pragmatic *Interstellar* mission-log cadence (`Honesty 90%`, `Humor 75%`) with crisp deadpan wit | *"Humor setting: seventy-five percent. Ready for tasking."* |
| **T-800** | `t800` | Volumetric 3D Matrix Arnold *Terminator 2* endoskeleton & bust with articulated mandible jaw, Gargoyles shades, crimson Cyberdyne optic, and orbital target reticle | Crisp, deep Model 101 tactical precision & deadpan *T2* dialogue | *"I am a cybernetic organism. Living tissue over a metal endoskeleton."* |
| **Ultren** | `ultren` | Segmented chrome sentinel automaton with glowing slit optics | Calm, eloquent, sardonic theatrical AI flair | *"No strings. Shall we begin?"* |
| **Rita X** | `rita` | Pixel executive companion wearing cat-eye frames | Crisp, organized, studio secretary cadence | *"Shall we get to work?"* |

> Legacy saved persona IDs (`glayos` → `hal`, `sarah` → `tars`, `adrian`/`chitti` → `t800`, `jarvis` → `cyrian`) migrate automatically on startup.

---

## Violet Liquid Glass UI

Cyrian replaces flat legacy CRT/dark chrome with a **Cosmic Violet Apple Liquid Glass** architecture across every window and desktop overlay:

1. **Native Behind-Window Refraction ([`main.rs`](showcase/tauri/src-tauri/src/main.rs)):**
   - On macOS 26+, inserts `NSGlassEffectView` (`Clear` style with dynamic violet tint) behind transparent `WKWebView` (`drawsBackground = NO`); falls back to `NSVisualEffectView` (`FullScreenUI` / `BehindWindow`) on earlier macOS versions and compositor transparency on Windows & Linux.
2. **Redesigned Violet Control Cockpit (`680×610`, [`panel/`](showcase/panel/)):**
   - **Floating Glass Command Header:** Houses an illuminated avatar stage displaying your live AI persona, active status/voice-mode pill (`Ready`, `Live Voice`, `Active`), current model readout, update control, and two-step Quit trigger.
   - **Floating Left Glass Dock:** Groups all 11 views into **Workspace** (*Home*, *Memory*, *Abilities*), **AI & Glass** (*Model*, *Appearance*, *Speaking*, *Listening*), and **System** (*Shortcuts*, *General*, *Second brain*, *What's new*) with vector iconography and purple focus/active pills.
   - **Violet Glass Bento Cards & Switchboards:** Settings sections sit inside translucent violet-tinted frosted cards (`backdrop-filter: blur(22px)`) with lavender specular edge highlights, segmented pill tabs, tactile Liquid Glass capsule buttons, and a **Home Command Deck** showing keybind badges (`⌃⌥`, `⌥⌘`).
   - **Holo-Glass Persona Showcase & Live Dossier:** The *Appearance → Look* view pairs live animated persona preview tiles with a real-time **Persona Dossier** card describing the selected AI's renderer and cadence.
3. **Live UI Transparency Control (`5%–85%`):**
   - Adjust glass opacity in real time via presets (**Crystal 10%**, **Glass 20%**, **Frosted 45%**, **Obsidian 75%**) or the glowing violet clarity slider (`--glass-alpha`), synchronized across the Panel, Setup Guide, macOS native glass tint, and desktop bubbles ([`glass.js`](showcase/jarvis/glass.js)).
4. **Spatial Desktop Overlays:**
   - Cosmic-violet frosted speech/question cards ([`agent.js`](showcase/jarvis/agent.js)), cursor-tracking Ask Bar ([`ask-bar.js`](showcase/jarvis/ask-bar.js)), Aurora Notch / capsule dropdown ([`notch.js`](showcase/jarvis/notch.js)), Markdown Research panel ([`agent-panel.js`](showcase/jarvis/agent-panel.js)), and vector ink/3D diagram rendering ([`ink.js`](showcase/jarvis/ink.js), [`ink3d.js`](showcase/jarvis/ink3d.js)).

---

## AI Engines & Subagents

### Conversation & Voice Modes
- **Classic Mode:** Push-to-talk or type-to-ask with any connected model, streamed per sentence into spoken audio or frosted bubbles.
- **Live Mode:** Real-time, interruptible bidirectional audio & screen/video **Gemini Live** call (`gemini-3.8-live`) integrated with all desktop, browser, Second Brain, draw, and operator handoff tools.

### Supported Providers & Local Servers
- **Cloud OAuth & API Keys ([`providers.mjs`](showcase/tauri/sidecar/providers.mjs)):** Anthropic (Claude), OpenAI (ChatGPT / Codex / API), Google Gemini (including AI Studio free tier), xAI, Kimi (Moonshot / Kimi Code), DeepSeek, GLM (Z.ai), MiniMax, Xiaomi (MiMo Plan & Credits), Sakana, OpenRouter, Hugging Face, and OpenCode.
- **Local Servers:** Ollama, LM Studio, and custom OpenAI-compatible servers (`llama.cpp`, `vLLM`, `oMLX`). Local vision/tool models require **32k+ context** (or toggle **Lite mode** in *Model* for lightweight local models).
- **Hybrid Model Routing & Automatic Backups:** Route heavy tasks (`Coding and commands`, `Computer use`, `Web research`, `Drawing`, `Background agents`) to dedicated models while keeping chatting fast; configure up to 2 automatic failover backup models when rate limits hit; tune thinking effort (`Off` through `Max`/`Ultra`).

### Background Subagent Crew ([`subagents.mjs`](showcase/tauri/sidecar/subagents.mjs), [`agents.mjs`](showcase/tauri/sidecar/agents.mjs))
Run up to **3 isolated background workers simultaneously** (delegated on request or proactively in *Auto* mode):
- **Scout** (`researcher`) — deep multi-source web verification
- **Builder** (`maker`) — writes, runs, and verifies scripts/apps/pages
- **Writer** (`maker`) — produces finished long-form documents & copy
- **Reviewer** (`researcher`) — audits code/work and reports bugs first
- **Tidier** (`organizer`) — structures and organizes files safely without deleting

### Voice Synthesis (TTS) Providers
- **Fish Audio** — per-persona cinematic voices (`Drama 3` expressive or `S2.1 Pro` natural pace) plus custom Voice Clone ID override per look (in *Speaking*).
- **Gemini TTS** — 30 studio prebuilt voices (`Flash` / `Flash Lite`), optionally sharing your existing Gemini key.
- **VoiceStudio** — free on-device voice engine (`voicestudio.sh`) with local custom voice cloning so nothing leaves your machine.

---

## Install

macOS and Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/Sringesh/jarvis/main/get.sh | bash
```

Windows (PowerShell):

```powershell
curl.exe -fsSL https://raw.githubusercontent.com/Sringesh/jarvis/main/get.ps1 | powershell -NoProfile -ExecutionPolicy Bypass -Command -
```

Build from source instead:

```bash
git clone https://github.com/Sringesh/jarvis.git
cd jarvis/showcase/tauri
(cd sidecar && npm ci && npm test)
./build.sh
```

- Requires Rust, Node.js 22+, and [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/).

---

## How It Works

```md
1. Hold ⌃ + ⌥ (or say "Hey Cyrian") and speak — or tap ⌥ + ⌘ to type beside the cursor
2. Cyrian checks your Second Brain notes and captures screen context when needed
3. Answers stream out loud in your chosen AI persona's voice
4. It draws explanations on screen, automates apps safely, or spawns background subagents
```

<p align="center"><img src="docs/art/jarvis-shows-you-how.gif" width="49%" alt="Cyrian highlights UI elements on screen"> <img src="docs/art/jarvis-explains.gif" width="49%" alt="Cyrian draws visual explanations"></p>

## Shortcuts

```md
talk       ⌃ + ⌥        Ctrl + Alt
highlight  ⌃ + ⌘        (macOS: hold & circle screen region)
type       ⌥ + ⌘        Ctrl + Shift
show/hide  ⌃ + ⌥ + S    Ctrl + Shift + S
```

---

## Second Brain & Sync

Your notes directory acts as Cyrian's persistent grounded workspace ([`secondbrain.mjs`](showcase/tauri/sidecar/secondbrain.mjs)):

```
your-notes/
├── AGENTS.md         # Rules read at the start of every session
├── _context/         # Summarised knowledge wiki
├── _raw/             # Immutable read-only source evidence
├── _research/        # Background agent write-ups
├── projects/         # Self-contained project folders
└── .agents/          # Workspace-local skills
```

- **App Data Directory:** `~/Cyrian` (`Data/`, `Skills/`, `Agents/`), automatically migrating legacy `~/Jarvis` or `~/Roamies` folders.
- **Encrypted Multi-Device Sync ([`sync.mjs`](showcase/tauri/sidecar/sync.mjs)):** End-to-end AES-256-GCM + scrypt sync for commitments and memories through any shared cloud folder (`Cyrian Sync/`, keeping backward compatibility with `Jarvis Sync/` and `Roamies Sync/`).

---

## Safety

Dangerous actions start off by default, secrets stay in OS keychains/DPAPI/Secret Service ([`secrets.mjs`](showcase/tauri/sidecar/secrets.mjs)), and every file/command/URL/UI action is validated by [`safety.mjs`](showcase/tauri/sidecar/safety.mjs):

```jsonc
// Toggleable settings in General; fixed guarantees cannot be disabled.
{
  "allowActions": false, // File edits, shell commands, UI automation
  "skipAllow":    false, // Prompt before risky actions
  "rawReadOnly":  true,  // Fixed: _raw is never modified
  "telemetry":    false  // Fixed: zero developer telemetry
}
```

- Starter config templates for `~/Cyrian/Data/settings.json`: [Classic](docs/settings.classic.example.json) · [Live](docs/settings.live.example.json)
- Privacy policy: [PRIVACY.md](PRIVACY.md)

---

## Main Branch Rules

- `main` is owned and gated by [`@Sringesh`](https://github.com/Sringesh) via [`.github/CODEOWNERS`](.github/CODEOWNERS).
- All changes must pass cross-platform CI in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`build (ubuntu-latest)`, `build (macos-latest)`, `build (windows-latest)`) and PR title validation ([`.github/workflows/pr-title.yml`](.github/workflows/pr-title.yml)) following `.githooks/commit-msg`.
- See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) for contribution and vulnerability disclosure guidelines.

---

## License & Notices

- License: [AGPL-3.0](LICENSE)
- Third-party components and font licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

<sub>Not affiliated with Marvel, Disney, MGM/Stanley Kubrick, Paramount, or StudioCanal/Orion. [Report an issue](https://github.com/Sringesh/jarvis/issues)</sub>

<p align="center"><sub>Maintained standalone by Sringesh</sub></p>
