# Amber Phosphor

Warm CRT-inspired Herdr workspace with favicon-badged project spaces, project-grouped agent cards with live in-process subagent tracking, a unified Tools menu in the tab bar, a native session reader/resumer for Memex (unofficial; Memex is by nicosuave), and a live Plan Quotas dashboard.

![Amber Phosphor](preview.png)

## What you see

Left to right across a `titlebar: "none"` frame on `#0f0e0c` canvas:

- **Left sidebar (`268px`, collapsible to a `44px` / `76px` rail on `#141210`):**
  - **Brand bar (`46px`):** Herdr mark, search button (`picker`), and sidebar collapse button (`workspace-chrome`).
  - **Spaces (`spaces-plus`, weight `1`, min `90px`):** Project spaces grouped by machine, using each repository's discovered `favicon.{svg,png,webp,ico}` as its `20px` avatar (falling back to tinted initial tiles), git branch, ahead/behind counts, and nested git worktrees.
  - **Agents (`agents-plus`, weight `1`, min `90px`):** Two-line agent cards grouped by space (`#352e25` when focused, `#e5a445` working accent), displaying live conversation titles above the agent program name, plus indented subagent rows showing active Herdr sub-terminals and in-process Claude Code / Antigravity subagents with model badges (`haiku`, `sonnet`, `opus`, `flash`, `pro`) and live tool summaries.
  - **Footer (`69px`):** Settings (with update-ready dot) and Add Machine (`workspace-chrome` with `{ "footer": true }`).
- **Main workspace column:**
  - **Tab bar (`tabs-plus`, `42px` on `#141210`):** Draggable/scrollable `29px` tab pills following live agent titles, `+` (`new-menu`), **Tools** dropdown button (`#tools-dropdown` opening `tools-menu`), **Files** and **Changes** toggles, and vector window controls on Windows/Linux.
  - **Work body (`padding: 8`, `gap: 8`):** Framed terminal/mod cards (`corners: 10`, `gap: 8`, `#181613` background, `#2e2923` border, `#e5a445` focused border, `30px` `pane-plus` header with WSL/POSIX `~` shortening, git branch badge, and `↓ Live` scrollback jump), paired with a collapsible `368px` right stack (`files` and `changes`, hidden until toggled).
  - **Status bar (`28px`):** `status-plus` showing machine, branch, `working`/`done`/`needs you` counts, active subagent pill, quick **Sessions** / **Quotas** launchers, and the Command Palette shortcut.
- **Two bundled themes:** `amber-phosphor` (`#181613` background, `#e8dfd0` foreground, `#e5a445` accent) and `amber-phosphor-night` (deeper `#100f0d` variant).

## How it behaves

- **Options (Herdr 0.1.19+):** Settings > Look has switches for pane gaps, round pane corners and the status bar.
- **Pane headers** match the color of full-screen programs such as Vim.
- **Agent statuses:** `working` spins an `#e5a445` indicator (`900ms`), `blocked` highlights in `#e78284`, `done` lights a `#a6d189` badge until viewed, and `idle` rests in `#838ba7`.
- **Subagent tracking (`agents-plus`):** Polls every `4s` while the window is visible (skipping during `checking()`), tailing recent `~/.claude/projects/*/*/subagents/agent-*.meta.json` and `~/.gemini/antigravity-cli/brain/*/.system_generated/logs/transcript.jsonl` entries on the active machine to surface live subagent roles, model tiers, and current tool calls.
- **Tools dropdown (`tools-menu`):** Clicking **Tools** opens a `240px` popup listing **Session Reader**, **Plan Quotas**, plus **Skillshare** (automatically shown when a `#skillshare-panel` node exists in the active layout) and **Insights** (shown when `shared("tools-menu.insights")` is `true`). Clicking an item focuses its existing tab in the active space or opens a new mod tab.
- **Session Reader for Memex (`memex`):** Unofficial. Three-column GPUI browser (`205px` agent/project filter rail, `330px` session/BM25 search list with `/` hotkey, full-height `TextView.markdown` selectable transcript reader with expandable long turns) plus 1-click **Resume** and cross-agent session transfer (`claude`, `codex`, `antigravity`, `kimi`).
- **Plan Quotas (`plan-quotas`):** Full-tab dashboard (also reachable via `Ctrl+Shift+U` or Command Palette) with responsive percentage `5-Hour` and `7-Day` utilization bars and reset timers for Claude Code and Codex, plus local 24h/7d token and session counters for Antigravity and Kimi Code.
- **Windows close behavior (`tabs-plus`):** On Windows, clicking the title-bar `×` minimizes Herdr to the taskbar by default (`shared("tabs-plus.closeMinimizes") ?? true`); set `"tabs-plus.closeMinimizes": false` in `shared.json` for standard window close.

## Built from

- **Layout:** `layouts/amber-phosphor.json` (`preview`: `layouts/amber-phosphor.svg`, `theme`: `amber-phosphor`).
- **Shipped mods used:** `workspace-chrome` (brand header and `{ "footer": true }`), `files`, `changes`, `new-menu`, `menu`, `picker`.
- **Custom mods included:**
  - `mods/spaces-plus` (`main.js`, `favicon.js`, `mod.json`) — calls `spaces()`, `machines()`, `panes()`, `exec()`, `watchFolder()`, `appHome()`, `run()`.
  - `mods/agents-plus` (`main.js`, `subagents.js`, `mod.json`) — calls `agents()`, `terminals()`, `panes()`, `spaces()`, `machines()`, `setAgentOrder()`, `setShared()`, `exec()`, `openOverlay()`.
  - `mods/tabs-plus` (`main.js`, `mod.json`, `win-*.svg`) — calls `spaces()`, `panes()`, `layout()`, `openOverlay()`, `run()`.
  - `mods/pane-plus` (`main.js`, `mod.json`, `*.svg`) — calls `panes()`, `props()`, `home()`, `layout()`, `run()`.
  - `mods/status-plus` (`main.js`, `mod.json`) — calls `spaces()`, `panes()`, `agents()`, `keys()`, `shared()`, `nextCommand()`, `run()`.
  - `mods/tools-menu` (`main.js`, `mod.json`, `tools.svg`) — popup overlay opened by `tabs-plus`; calls `spaces()`, `panes()`, `layout()`, `run()`, `closeOverlay()`.
  - `mods/memex` (`main.js`, `mod.json`, `memex.svg`) — invokes the `memex` CLI (`shared("memex.bin") || "memex"`) via `exec()` and renders turns with `TextView.markdown`.
  - `mods/plan-quotas` (`main.js`, `quotas.js`, `mod.json`, `quotas.svg`) — runs an inline `python3` collector via `exec()`, queries `https://api.anthropic.com/api/oauth/usage` when `~/.claude/.credentials.json` is present, and opens provider dashboards via `cx.open_url()`.
- **Keys:** `keys.json` (`ctrl-shift-m` → `status-plus.memex`, `ctrl-shift-u` → `status-plus.quotas`).
- **Themes:** `themes/amber-phosphor.json`, `themes/amber-phosphor-night.json`.

## Watch out

- **External programs & network:** `memex` requires the [`memex` CLI](https://github.com/nicosuave/memex) (`PATH`, `~/.local/bin/memex`, or `~/.cargo/bin/memex`) on the target machine. `plan-quotas` and `agents-plus` run `python3` via `exec()` on the target machine (falling back to `wsl.exe` or `python` on Windows); `plan-quotas` makes an HTTPS request to `api.anthropic.com/api/oauth/usage` using the user's local Claude Code OAuth token if signed in.
- **Never edit shipped `tabs`, `spaces`, or `agents` directly:** Herdr replaces shipped mods on every start; keep all customizations inside `tabs-plus`, `spaces-plus`, and `agents-plus`.
- **Guard `init()` side effects:** Every background timer and `exec()` call checks `if (checking()) return;` so `herdr-app check` runs cleanly with zero side effects.

## Done when

1. `herdr-app check` exits `0` for `spaces-plus`, `agents-plus`, `tabs-plus`, `pane-plus`, `status-plus`, `tools-menu`, `memex`, and `plan-quotas`.
2. Switching to `amber-phosphor` (`herdr-app do layout.switch --name amber-phosphor`) renders the warm `#181613` / `#e5a445` workspace with zero `*.error` files.
3. Project spaces with a repo favicon render that favicon in `spaces-plus`; active Claude/Antigravity subagents appear indented under their space in `agents-plus`.
4. Clicking **Tools** in `tabs-plus` opens `tools-menu` and launches or focuses **Session Reader** and **Plan Quotas** tabs cleanly.
