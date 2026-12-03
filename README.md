# Herdr · Amber Phosphor & Agent Workspace Mods

![Amber Phosphor Preview](herdr-app/preview.png)

Open-source **Amber Phosphor** layout, themes, and 8 native GPUI workspace mods for [Herdr Desktop](https://herdr.dev) across **macOS, Linux, and Windows (+ WSL)**.

## What's Included

| Component | Path | Description |
|---|---|---|
| **Amber Phosphor Layout** | [`herdr-app/layouts/amber-phosphor.json`](herdr-app/layouts/amber-phosphor.json) | Custom chromeless workspace pairing `spaces-plus`, `agents-plus`, `tabs-plus`, framed card panes, and collapsible `files`/`changes` panels. Zero third-party mod dependencies. |
| **Amber Phosphor Themes** | [`herdr-app/themes/`](herdr-app/themes) | `amber-phosphor` and `amber-phosphor-night` warm CRT palettes (`#181613` / `#100f0d` backgrounds, `#e5a445` phosphor accent). |
| **`agents-plus`** | [`herdr-app/mods/agents-plus/`](herdr-app/mods/agents-plus) | Project-grouped 2-line agent cards + **live in-process subagent visualization** (Claude Code `Task` & Antigravity `invoke_subagent` runs, model badges, live tool calls) + icon-badged `44px` collapsed rail. |
| **`spaces-plus`** | [`herdr-app/mods/spaces-plus/`](herdr-app/mods/spaces-plus) | Auto-discovers each repo's `favicon.{svg,png,webp,ico}` (locally or over WSL/SSH) as its Space icon on both expanded rows and the collapsed `44px` rail. |
| **`tabs-plus` + `tools-menu`** | [`herdr-app/mods/tabs-plus/`](herdr-app/mods/tabs-plus), [`herdr-app/mods/tools-menu/`](herdr-app/mods/tools-menu) | Tab bar with an extensible **Tools** popover menu and configurable Windows `×` minimize-to-taskbar behavior. |
| **`pane-plus`** | [`herdr-app/mods/pane-plus/`](herdr-app/mods/pane-plus) | Framed pane header that shortens WSL/remote POSIX home paths (`/home/<user>`, `/Users/<user>`) to `~`, shows a live git branch badge, and adds a 1-click `↓ Live` jump pill when scrolled up. |
| **`status-plus`** | [`herdr-app/mods/status-plus/`](herdr-app/mods/status-plus) | Status bar with live `working`/`done`/`needs you` breakdowns, active subagent count, 1-click **Sessions** & **Quotas** pills, and `Ctrl+Shift+M` / `Ctrl+Shift+U` hotkeys. |
| **Session Reader for Memex** (`memex`) | [`herdr-app/mods/memex/`](herdr-app/mods/memex) | Unofficial native GPUI browser for nicosuave's [`memex`](https://github.com/nicosuave/memex): cross-agent BM25 search (`/` to focus), formatted selectable Markdown turns (`TextView.markdown`), expandable long turns, and 1-click session resume/transfer. |
| **`plan-quotas`** | [`herdr-app/mods/plan-quotas/`](herdr-app/mods/plan-quotas) | Responsive rate-limit & quota dashboard for Claude Code (5h/7d OAuth utilization windows), Codex (`rate_limits`), Antigravity (24h/7d tokens), and Kimi Code. |
| **Local Coder (WSL / LM Studio)** | [`wsl/`](wsl) | Optional OpenCode wrapper (`local-coder`) that automatically swaps/loads a configured local LM Studio model before launching OpenCode. |

Full architectural specification and agent build recipe: [`herdr-app/RECIPE.md`](herdr-app/RECIPE.md).

---

## Addon Gallery

Each folder installs on its own. Pictures are real screenshots showing sample data.

### [Session Reader for Memex](packages/session-reader)

> Unofficial. Needs [Memex by nicosuave](https://github.com/nicosuave/memex), who made the search tool. Not affiliated with that project.

A tab for finding, reading and reopening past coding-agent chats. Filters on the left, chats in the middle, the full conversation on the right.

![Session Reader for Memex](packages/session-reader/preview.png)

### [Plan Quotas](packages/plan-quotas)

A tab with four cards showing coding-plan limits and local usage for Claude Code, Codex, Antigravity and Kimi.

![Plan Quotas](packages/plan-quotas/preview.png)

### [Agents Plus](packages/agents-plus)

A sidebar list of coding agents, grouped by project, with the helper agents they are running shown underneath.

![Agents Plus](packages/agents-plus/preview.png)

### [Spaces Plus](packages/spaces-plus)

A sidebar list of projects that uses each project's own website icon when it finds one.

![Spaces Plus](packages/spaces-plus/preview.png)

### [Pane Plus](packages/pane-plus)

A bar above each pane showing its program, short folder path, Git branch and a button for jumping to the newest output.

![Pane Plus](packages/pane-plus/preview.png)

### [Tabs, Tools & Status](packages/toolbar)

A tab bar with a Tools menu and a status bar that counts your agents. Includes Session Reader and Plan Quotas, which its buttons open.

![Tabs, Tools & Status](packages/toolbar/preview.png)

## Install

### Option A: Full Layout + Mods (`restore.py`)

1. Install [Herdr Desktop](https://herdr.dev) and open it once so it initializes `~/.config/herdr-app`.
2. Run the non-destructive installer (backs up any overwritten files and merges `programs.json` / `shared.json` without touching your spaces or unrelated mods):

```sh
# macOS / Linux (defaults to ~/.config/herdr-app)
python3 restore.py

# Windows from WSL
python3 restore.py '/mnt/c/Users/YOUR_USER/.config/herdr-app'
```

Useful flags:
- `--keep-settings` — keep your existing `settings.json` (fonts, zoom, sounds) and only install the layout, themes, and mods.
- `--no-switch-layout` — install everything without changing your currently active layout (`Ctrl+Shift+L` or `herdr-app do layout.switch --name amber-phosphor` switches later).
- `--memex-bin /path/to/memex` — custom path to `memex` if it isn't in `PATH`, `~/.local/bin`, or `~/.cargo/bin`.
- `--wsl-distro Ubuntu` — explicit WSL distro name for Windows local fallbacks (defaults to your default WSL distro).

### Option B: Cherry-Pick Individual Mods or Themes

Copy the folders inside `packages/<addon>/mods/` into `~/.config/herdr-app/mods/`, then follow that addon's `RECIPE.md`. Don't overwrite a mod you already have. For themes, copy `herdr-app/themes/*.json` into `~/.config/herdr-app/themes/`. Herdr hot-reloads mods and themes live within a second.

Both **`memex`** and **`plan-quotas`** register Command Palette actions (`Ctrl+Shift+P` → **Session Reader for Memex** / **Plan Quotas**) and global shortcuts (`Ctrl+Shift+M` and `Ctrl+Shift+U` via `status-plus`), focusing an existing tab in the current space instead of opening duplicates.

---

## Optional Companion Requirements & Integrations

- **Python 3** on the target machine is used by `plan-quotas` and `agents-plus` (subagent scanner).
- **[`memex` CLI](https://github.com/nicosuave/memex)** is required for the **Session Reader** tab (`memex index` builds your initial search index).
- **Companion community mods:** `tools-menu` automatically detects and surfaces [Skillshare](https://github.com/runkids/skillshare) when a `#skillshare-panel` node is present in your layout, and [Herdr Insights](https://herdr.dev/mods) when `"tools-menu.insights": true` is set in `shared.json`.
- **Windows close button behavior:** `tabs-plus` minimizes to the taskbar on `×` on Windows by default; set `"tabs-plus.closeMinimizes": false` in `shared.json` to close the window instead.
- **Local Coder (`wsl/local-coder`):** Copy `wsl/local-coder` to `~/.local/bin/local-coder`, merge `wsl/opencode.json` into your OpenCode config (`LM_STUDIO_BASE_URL`, `LM_STUDIO_API_KEY`), and optionally set `LOCAL_CODER_MODEL` / `LMS_BIN`.

## License

Licensed under the [Apache License 2.0](LICENSE). `spaces-plus`, `agents-plus`, `tabs-plus`, `pane-plus`, and `status-plus` include modified code derived from Herdr Desktop's Apache-2.0 shipped mods.
