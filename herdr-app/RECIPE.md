# Amber Phosphor

A warm, amber workspace that shows which agent needs you. Projects carry their own logos, agents list the helpers they started, and past chats and plan limits are one click away. Session Reader is unofficial and needs Memex by nicosuave.

![Amber Phosphor](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

Left to right across a `titlebar: "none"` frame on `#0f0e0c` canvas:

- **Left sidebar (`268px`, collapsible to a `44px` / `76px` rail on `#141210`):**
  - **Brand bar (`46px`):** Herdr's ram on an accent tile, so the logo follows the theme's colors, plus search (`picker`) and the sidebar fold button (`project-logos` with `{ "part": "brand" }`).
  - **Spaces (`project-logos`, weight `1`, min `90px`):** Project spaces grouped by machine, using each repository's discovered `favicon.{svg,png,webp,ico}` as its `20px` avatar (falling back to tinted initial tiles), git branch, ahead/behind counts, and nested git worktrees.
  - **Agents (`agent-family`, weight `1`, min `90px`):** Two-line agent cards grouped by space (`#352e25` when focused, `#e5a445` working accent), displaying live conversation titles above the agent program name, plus indented subagent rows showing active Herdr sub-terminals and in-process Claude Code / Antigravity subagents with model badges (`haiku`, `sonnet`, `opus`, `flash`, `pro`) and live tool summaries.
  - **Footer (`69px`):** Settings (with update-ready dot) and Add Machine (`workspace-chrome` with `{ "footer": true }`).
- **Main workspace column:**
  - **Tab bar (`tabs-plus`, `42px` on `#141210`):** Draggable/scrollable `29px` tab pills following live agent titles, `+` (`new-menu`), **Tools** dropdown button (`#tools-dropdown` opening `tools-menu`), **Files** and **Changes** toggles, and vector window controls on Windows/Linux.
  - **Work body (`padding: 8`, `gap: 8`):** Framed terminal/mod cards (`corners: 10`, `gap: 8`, `#181613` background, `#2e2923` border, `#e5a445` focused border, `30px` `pane-plus` header with WSL/POSIX `~` shortening, git branch badge, and `↓ Live` scrollback jump), paired with a collapsible `368px` right stack (`files` and `changes`, hidden until toggled).
  - **Status bar (`28px`):** `status-plus` showing machine, branch, `working`/`done`/`needs you` counts, active subagent pill, quick **Sessions** / **Quotas** launchers, and the Command Palette shortcut.
- **Two bundled themes:** `amber-phosphor` (`#181613` background, `#e8dfd0` foreground, `#e5a445` accent) and `amber-phosphor-night` (deeper `#100f0d` variant).

## How it behaves

- **Options (Herdr 0.1.19+):** Settings > Look has these controls. They change only the layout's look, never what a mod does:
  - **Pane gaps** (Off, 4, 8, 12): space around and between panes.
  - **Round pane corners.**
  - **Phosphor glow** (on by default): soft halos, drawn with blurred one-color images that take the theme's color. The logo has a faint halo, and thin glowing lines mark the selected space, the focused agent and the active tab. Status dots glow too. The pane border turns amber and the focused pane gets a 2px line. Herdr can't blur a pane border, so the border itself doesn't glow.
  - Each mod checks the switch itself with `layoutOptions().phosphor_glow`. Any layout can turn the glow on by adding a switch with that name; without it the mods look normal.
  - **Pane borders** and **Highlight the focused pane.**
  - **Pane header:** always shown, or only on hover.
  - **Terminal spacing** (Tight, Normal, Roomy): space between the terminal text and the pane's edge.
  - **Status bar.**
  - **System load** (on by default): CPU, GPU and RAM use at the right of the bottom bar.
- **Pane headers** match the color of full-screen programs such as Vim.
- **Agent statuses:** `working` spins an `#e5a445` indicator (`900ms`), `blocked` highlights in `#e78284`, `done` lights a `#a6d189` badge until viewed, and `idle` rests in `#838ba7`.
- **Subagent tracking (`agent-family`):** Polls every `4s` while the window is visible (skipping during `checking()`), tailing recent `~/.claude/projects/*/*/subagents/agent-*.meta.json` and `~/.gemini/antigravity-cli/brain/*/.system_generated/logs/transcript.jsonl` entries on the active machine to surface live subagent roles, model tiers, and current tool calls.
- **Tools dropdown (`tools-menu`):** Clicking **Tools** opens a `240px` popup listing **Session Reader**, **Plan Quotas**, plus **Skillshare** (automatically shown when a `#skillshare-panel` node exists in the active layout) and **Insights** (shown when `shared("tools-menu.insights")` is `true`). Clicking an item focuses its existing tab in the active space or opens a new mod tab.
- **Session Reader for Memex (`memex`):** Unofficial. Three-column GPUI browser (`205px` agent/project filter rail, `330px` session/BM25 search list with `/` hotkey, full-height `TextView.markdown` selectable transcript reader with expandable long turns) plus 1-click **Resume** and cross-agent session transfer (`claude`, `codex`, `antigravity`, `kimi`).
- **Plan Quotas (`plan-quotas`):** Full-tab dashboard (`Ctrl+Shift+U` or Command Palette) with a card for every installed or running agent: limit bars, reset timers and a forecast where the agent shares them, else token counts, else a plain note. Its own **Sidebar** button adds a small box with the agents you used last (up to three) to your layouts' sidebars, or removes it. The layout file doesn't mention it.
- **Windows close behavior (`tabs-plus`):** On Windows, clicking the title-bar `×` minimizes Herdr to the taskbar by default (`shared("tabs-plus.closeMinimizes") ?? true`); set `"tabs-plus.closeMinimizes": false` in `shared.json` for standard window close.

- **Open Outside (`open-outside`):** Ctrl-click a path in a terminal to open it in its normal app or your editor. `Ctrl+Shift+G`, or the button on a hovered pane header, opens the project.

## Built from

- **Layout:** `layouts/amber-phosphor.json` (`preview`: `layouts/amber-phosphor.svg`, `theme`: `amber-phosphor`).
- **Shipped mods used:** `workspace-chrome` (`{ "footer": true }`), `files`, `changes`, `new-menu`, `menu`, `picker`.
- **Custom mods included:**
  - `mods/project-logos` (`main.js`, `favicon.js`, `mod.json`) — calls `spaces()`, `machines()`, `panes()`, `exec()`, `watchFolder()`, `appHome()`, `run()`.
  - `mods/agent-family` (`main.js`, `subagents.js`, `mod.json`) — calls `agents()`, `terminals()`, `panes()`, `spaces()`, `machines()`, `setAgentOrder()`, `setShared()`, `exec()`, `openOverlay()`.
  - `mods/tabs-plus` (`main.js`, `mod.json`, `win-*.svg`) — calls `spaces()`, `panes()`, `layout()`, `openOverlay()`, `run()`.
  - `mods/pane-plus` (`main.js`, `mod.json`, `*.svg`) — calls `panes()`, `props()`, `home()`, `layout()`, `run()`.
  - `mods/open-outside` (`main.js`, `link.js`, `launch.js`, `paths.js`, `mod.json`, `open.svg`) — opens clicked paths and projects in VS Code, Zed or their normal app; `packages/open-outside/RECIPE.md` lists every program it runs.
  - `mods/status-plus` (`main.js`, `mod.json`) — calls `spaces()`, `panes()`, `agents()`, `keys()`, `shared()`, `nextCommand()`, `run()`.
  - `mods/tools-menu` (`main.js`, `mod.json`, `tools.svg`) — popup overlay opened by `tabs-plus`; calls `spaces()`, `panes()`, `layout()`, `run()`, `closeOverlay()`.
  - `mods/memex` (`main.js`, `mod.json`, `memex.svg`) — invokes the `memex` CLI (`shared("memex.bin") || "memex"`) via `exec()` and renders turns with `TextView.markdown`.
  - `mods/plan-quotas` (`main.js`, `quotas.js`, `side.js`, `mod.json`, `quotas.svg`) — runs an inline `python3` collector via `exec()`; `packages/plan-quotas/RECIPE.md` lists each login it reads and where it goes; opens provider pages with `cx.open_url()`.
  - `mods/system-load` (`main.js`, `mod.json`, `sampler.ps1`, `sampler.sh`) — runs a small helper via `exec()` that writes CPU, GPU and RAM use to `~/.cache/herdr-system-load/now.json`; calls `readTextFile()`, `openOverlay()`; `packages/system-load/RECIPE.md` lists what it runs.
- **Keys:** `keys.json` (`ctrl-shift-m` → `status-plus.memex`, `ctrl-shift-u` → `status-plus.quotas`, `ctrl-shift-g` → `mod.open:open-outside`).
- **Themes:** `themes/amber-phosphor.json`, `themes/amber-phosphor-night.json`.

## Watch out

- **External programs & network:** `memex` requires the [`memex` CLI](https://github.com/nicosuave/memex) (`PATH`, `~/.local/bin/memex`, or `~/.cargo/bin/memex`) on the target machine. `plan-quotas` and `agent-family` run `python3` via `exec()` on the target machine (falling back to `wsl.exe` or `python` on Windows); `plan-quotas` sends each saved agent login only to that agent's own maker over HTTPS; `packages/plan-quotas/RECIPE.md` lists them.
- **Never edit shipped `tabs`, `spaces`, or `agents` directly:** Herdr replaces shipped mods on every start; keep all customizations inside `tabs-plus`, `project-logos`, and `agent-family`.
- **Guard `init()` side effects:** Every background timer and `exec()` call checks `if (checking()) return;` so `herdr-app check` runs cleanly with zero side effects.

## Done when

1. `herdr-app check` exits `0` for `project-logos`, `agent-family`, `tabs-plus`, `pane-plus`, `open-outside`, `status-plus`, `tools-menu`, `memex`, `plan-quotas`, and `system-load`.
2. Switching to `amber-phosphor` (`herdr-app do layout.switch --name amber-phosphor`) renders the warm `#181613` / `#e5a445` workspace with zero `*.error` files.
3. Project spaces with a repo favicon render that favicon in `project-logos`; active Claude/Antigravity subagents appear indented under their space in `agent-family`.
4. Clicking **Tools** in `tabs-plus` opens `tools-menu` and launches or focuses **Session Reader** and **Plan Quotas** tabs cleanly.
