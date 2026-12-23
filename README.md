# Herdr · Amber Phosphor & Agent Workspace Mods

![Amber Phosphor Preview](herdr-app/preview.png)

Open-source **Amber Phosphor** layout, themes, and 11 native GPUI workspace mods for [Herdr Desktop](https://herdr.dev) across **macOS, Linux, and Windows (+ WSL)**.

## What's Included

| Component | Path | Description |
|---|---|---|
| **Amber Phosphor Layout** | [`herdr-app/layouts/amber-phosphor.json`](herdr-app/layouts/amber-phosphor.json) | Custom chromeless workspace pairing `project-logos`, `agent-family`, `tabs-plus`, framed card panes, and collapsible `files`/`changes` panels. Zero third-party mod dependencies. |
| **Amber Phosphor Themes** | [`herdr-app/themes/`](herdr-app/themes) | `amber-phosphor` and `amber-phosphor-night` warm CRT palettes (`#181613` / `#100f0d` backgrounds, `#e5a445` phosphor accent). |
| **`agent-overview`** | [`herdr-app/mods/agent-overview/`](herdr-app/mods/agent-overview) | Open the grid button beside Agents or choose **Tools → Agent Overview** for a cross-project dashboard with status filters, recent updates, activity charts and nested subagents. |
| **`agent-family`** | [`herdr-app/mods/agent-family/`](herdr-app/mods/agent-family) | Auto-sizing sidebar with project names, logos and agent badges + **live in-process subagent visualization** (Claude Code `Task` & Antigravity `invoke_subagent` runs, model badges, live tool calls) + icon-badged `44px` collapsed rail. |
| **`project-logos`** | [`herdr-app/mods/project-logos/`](herdr-app/mods/project-logos) | Auto-discovers each repo's `favicon.{svg,png,webp,ico}` (locally or over WSL/SSH) or `docs/brand/icon.svg` as its Space icon on both expanded rows and the collapsed `44px` rail. |
| **`tabs-plus` + `tools-menu`** | [`herdr-app/mods/tabs-plus/`](herdr-app/mods/tabs-plus), [`herdr-app/mods/tools-menu/`](herdr-app/mods/tools-menu) | Tab bar with an extensible **Tools** popover menu and configurable Windows `×` minimize-to-taskbar behavior. |
| **`pane-plus`** | [`herdr-app/mods/pane-plus/`](herdr-app/mods/pane-plus) | Framed pane header that shortens WSL/remote POSIX home paths (`/home/<user>`, `/Users/<user>`) to `~`, shows a live git branch badge, and adds a 1-click `↓ Live` jump pill when scrolled up. |
| **`open-outside`** | [`herdr-app/mods/open-outside/`](herdr-app/mods/open-outside) | Ctrl-click a path: images, PDFs and media open in their normal app, code in VS Code or Zed at the right line. `Ctrl+Shift+G` opens the project in your editor. |
| **`status-plus`** | [`herdr-app/mods/status-plus/`](herdr-app/mods/status-plus) | Status bar with live `working`/`done`/`needs you` breakdowns, active subagent count, 1-click **Sessions** & **Quotas** pills, and `Ctrl+Shift+M` / `Ctrl+Shift+U` hotkeys. |
| **Session Reader for Memex** (`memex`) | [`herdr-app/mods/memex/`](herdr-app/mods/memex) | Unofficial native GPUI browser for nicosuave's [`memex`](https://github.com/nicosuave/memex): cross-agent BM25 search (`/` to focus), formatted selectable Markdown turns (`TextView.markdown`), expandable long turns, and 1-click session resume/transfer. |
| **`plan-quotas`** | [`herdr-app/mods/plan-quotas/`](herdr-app/mods/plan-quotas) | A card for every agent Herdr supports that you have installed, with limits, reset times and a forecast where the agent shares them. A small sidebar box keeps the tightest limits in view. |
| **`system-load`** | [`herdr-app/mods/system-load/`](herdr-app/mods/system-load) | CPU, GPU and RAM use with small live graphs at the right of the bottom bar. Click it for a panel with 2-minute graphs, per-thread load, GPU memory, temperature and power. Windows and Linux. |
| **Local Coder** | [`local-coder/`](local-coder) | OpenCode on any local model server (LM Studio, Ollama, llama.cpp, vLLM, ...): one install finds your server, suggests a context for your hardware, shows OpenCode in Herdr's Agents list, and `llm-exec` runs plans from a stronger model, resuming in fresh sessions until every step is done. |
| **Session Resume** | [`session-resume/`](session-resume) | Coding agents come back after a restart: each restored pane reopens its Claude Code, Codex or OpenCode session, without sending anything. `cd session-resume && ./install.sh`. |

Full architectural specification and agent build recipe: [`herdr-app/RECIPE.md`](herdr-app/RECIPE.md).

---

## Addon Gallery

Each folder installs on its own. Click a picture for its details and full screenshot.

<table>
<tr>
<td width="50%" valign="top"><a href="packages/agent-family"><img src="packages/agent-family/preview.png" alt="Agent Family"></a><br><strong><a href="packages/agent-family">Agent Family</a></strong><br>Every coding agent in one live list, grouped by project. See who is working, who is done and who needs you, plus the helper terminals each one started. Claude Code and Antigravity also show their built-in subagents. Works with any agent in Herdr.</td>
<td width="50%" valign="top"><a href="packages/project-logos"><img src="packages/project-logos/preview.png" alt="Project Logos"></a><br><strong><a href="packages/project-logos">Project Logos</a></strong><br>Find your projects by their own logo. The sidebar picks up each project's website icon, and shows its branch, what is left to push or pull, and its worktrees.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="packages/pane-plus"><img src="packages/pane-plus/preview.png" alt="Pane Plus"></a><br><strong><a href="packages/pane-plus">Pane Plus</a></strong><br>A slim bar on every pane that shows which agent it is, its folder, its Git branch and whether it needs you. Scrolled up? One click on Live takes you back to the newest line.</td>
<td width="50%" valign="top"><a href="packages/plan-quotas"><img src="packages/plan-quotas/preview.png" alt="Plan Quotas"></a><br><strong><a href="packages/plan-quotas">Plan Quotas</a></strong><br>Check your coding plan limits before you hit them. Every agent you use in Herdr gets a card with what is left, when it resets, and whether it will last at your current pace. A small box in the sidebar keeps the tightest limits in view.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="packages/session-reader"><img src="packages/session-reader/preview.png" alt="Session Reader for Memex"></a><br><strong><a href="packages/session-reader">Session Reader for Memex</a></strong><br>Search, read and resume past chats from your coding agents, or continue one in a different agent. Filters on the left, chats in the middle, the full conversation on the right. <em>Unofficial. Needs <a href="https://github.com/nicosuave/memex">Memex by nicosuave</a>, not affiliated with it.</em></td>
<td width="50%" valign="top"><a href="packages/toolbar"><img src="packages/toolbar/preview.png" alt="Tabs, Tools &amp; Status"></a><br><strong><a href="packages/toolbar">Tabs, Tools &amp; Status</a></strong><br>A tab bar with a Tools menu, and a status bar that counts your agents and shows how many need you. Includes Session Reader (unofficial, needs Memex by nicosuave) and Plan Quotas, which its buttons open.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="packages/open-outside"><img src="packages/open-outside/preview.png" alt="Open Outside"></a><br><strong><a href="packages/open-outside">Open Outside</a></strong><br>Ctrl-click any file path your agent prints and it opens where you want it: images, PDFs and videos in their normal app, code in VS Code or Zed at the right line. One shortcut opens the whole project in your editor. For Windows, WSL, macOS and Linux.</td>
<td width="50%" valign="top"><a href="packages/system-load"><img src="packages/system-load/preview.png" alt="System Load"></a><br><strong><a href="packages/system-load">System Load</a></strong><br>See how hard your computer is working, right in the bottom bar. CPU, GPU and RAM each get a percentage and a small live graph. Click it and a panel opens upward with all the details. For Windows and Linux.</td>
</tr>
</table>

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

## Keyboard navigation

In Amber Phosphor, press **F6** to move from the current pane to Spaces, Agents, Tabs and the open side panel. **Shift+F6** goes back. Hidden panels are skipped. The amber outline moves independently of the active session. Use **Enter** to open a selection, **Esc** to return and **?** for contextual help outside text fields.

| Keys | Action |
|---|---|
| Ctrl+Shift+D | Open or focus Agent Overview in this space |
| Ctrl+Shift+J | Next agent waiting for input |
| Ctrl+Shift+Y | Tools menu |
| Ctrl+Shift+K / Ctrl+Shift+P | Herdr picker / command palette with the standard Windows bindings |
| Arrow keys, Home, End | Move within a list or tab strip |
| Left, Right, Space | Collapse, expand or toggle groups in Spaces and Agents |
| P / S / D in Agents | Pin or unpin, choose sort order, open Agent Overview |
| M in Spaces | Open the selected space's menu |
| Tab in Agent Overview | Switch between the status filters and cards. Use arrows to reach a child and Space to fold its family |
| / in Session Reader | Focus search. Tab between sections outside search. Enter reads a session or activates a selected button. C copies a selected turn |
| Page Up / Page Down | Navigate long lists, quota rows and the selected diff |

The full installer adds missing layout bindings and respects existing global and terminal shortcuts. The shared helper is maintained in `tools/keyboard.js`. Run `python3 tools/sync_packages.py` after changing it.

### Optional keyboard panels

For Herdr 0.1.21, use these commands once in the running profile to create personal copies of Files and Changes. Keep existing clones if you already have them. Run the installer from this repository with Python 3 and GNU patch, passing your Herdr profile path. On Windows run the Python step from WSL.

```sh
herdr-app do mod.clone '{"name":"files","as":"files-keyboard"}'
herdr-app do mod.clone '{"name":"changes","as":"changes-keyboard"}'
python3 tools/keyboard-panels/install.py ~/.config/herdr-app
```

The installer verifies the source files, backs up the clones and switches only Amber Phosphor's panel references. Run the Python step again after restoring a fresh layout. On the Tabs strip select Files or Changes with the arrows and press Enter, then F6 to enter the panel. In Files, Right opens a directory, Left returns to the parent, Enter previews a file and Esc returns to the tree. In Changes, Enter toggles the selected diff. Press M to focus the commit field. **Enter in that field stages all changes and commits them**, following Herdr's built-in behavior. Escape leaves the field.

## Optional Companion Requirements & Integrations

- Agent Overview samples local Claude Code, Codex and Antigravity session files every five seconds while visible. Progress messages and filenames can appear on screen. Local activity requires Python 3.10+ on Linux or WSL. Codex matching requires a unique session name and folder. Unmatched helpers appear separately.
- **Python 3** on the target machine is used by `plan-quotas` and `agent-family` (subagent scanner).
- **[`memex` CLI](https://github.com/nicosuave/memex)** is required for the **Session Reader** tab (`memex index` builds your initial search index).
- **Companion community mods:** `tools-menu` automatically detects and surfaces [Skillshare](https://github.com/runkids/skillshare) when a `#skillshare-panel` node is present in your layout, and [Herdr Insights](https://herdr.dev/mods) when `"tools-menu.insights": true` is set in `shared.json`.
- **Windows close button behavior:** `tabs-plus` minimizes to the taskbar on `×` on Windows by default; set `"tabs-plus.closeMinimizes": false` in `shared.json` to close the window instead.
- **Local Coder:** `cd local-coder && ./install.sh`. Details in [`local-coder/README.md`](local-coder/README.md).

## License

Licensed under the [Apache License 2.0](LICENSE). `project-logos`, `agent-family`, `tabs-plus`, `pane-plus`, and `status-plus` include modified code derived from Herdr Desktop's Apache-2.0 shipped mods.
