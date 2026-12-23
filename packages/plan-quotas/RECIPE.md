# Plan Quotas

Check your coding plan limits before you hit them. Every agent you use in Herdr gets a card with what is left, when it resets, and whether it will last at your current pace. A small box in the sidebar keeps the tightest limits in view.

![Plan Quotas](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- Header with the machine name, last update and **Refresh**.
- Cards in two columns: 14px padding, 10px corners, 10px gaps.
- One card for each agent Herdr supports that is installed or running. Cards with limits come first, then token counts, then agents with no usage to show.
- **Built-in limits:** Claude Code, Codex, Copilot, Antigravity, Kimi, Amp, Grok. **Token counts:** OpenCode.
- **Everyone else** (Cursor, Gemini and more): install [CodexBar](https://github.com/steipete/CodexBar)'s command line tool and their limits appear by themselves. Without it they get a card that says no usage is available.
- **Forecast** under each bar: "Heading for 65% by reset", or in red "Runs out in 14h at this pace". A white tick on the bar marks what would be left at an even pace. Limits without a known window length (Copilot, Grok, Amp) get no forecast.
- **Sidebar box, 75px:** up to three agents you used last, one bar each (agents closest to a limit fill any empty rows), and the most urgent forecast underneath. In a folded sidebar it shows icons and percentages. Click it to open the tab.

## How it behaves

- Arrows move between controls and quota rows. Enter activates the selected button. Page Up and Page Down move through the dashboard.

- Bars show what is left: green above 35%, accent at 35% or less, red at 15% or less.
- A forecast assumes you keep the pace you have had since the window started. It waits until a tenth of the window has passed, so it doesn't guess from a few minutes.
- Refreshes every 60 seconds and skips refreshes while Herdr is hidden. The tab and the sidebar box share one reading, so each agent's server is asked at most once a minute.
- **Refresh** updates now. **Plan** opens the provider's page.
- **Forecasts are on by default.** The **Forecast** button in the tab's header turns them off or on, for the tab and the sidebar box (saved as `plan-quotas.forecast` in `shared.json`).
- **The sidebar box is on by default.** The **Sidebar** button in the tab's header adds it to or removes it from the sidebar of every layout you installed, so it doesn't depend on any one layout. Opening the tab also adds it to layouts installed since (saved as `plan-quotas.sidebar` in `shared.json`).
- Herdr's own layouts (Herdr, Terminals, Herdr 98) are skipped, because Herdr replaces them on every start. Duplicate one to get the box there.
- A layout gets the box when it has a column with id `sidebar`: above `sidebar-footer`, or at the end.
- It does not display working, blocked, done or idle agent status.

## Built from

- `mods/plan-quotas/main.js`, `quotas.js`, `side.js`, `mod.json`, `quotas.svg`. Opens as a mod tab and uses shipped `workspace-chrome` and program icons.
- The box is the block `{ "id": "plan-quotas", "type": "block", "content": { "mod": "plan-quotas", "props": { "role": "side" } }, "size": { "px": 58 } }`. The mod writes it into your layout files with `readTextFile` and `writeTextFile`, and takes it out the same way.
- `gpui-kit`, `gpui-base`, and Herdr `spaces`, `machines`, `exec`, `window`, `shared`, `theme`, `checking`.
- Runs `python3` through `exec()` on the active machine. On Windows without a connected machine it tries `wsl.exe`, then `python`.

## Watch out

- **Uses your saved logins, read-only.** Each one goes only to its own maker over HTTPS, and never follows a redirect:
  - Claude: `~/.claude/.credentials.json` to `api.anthropic.com`
  - Codex: `~/.codex/auth.json` to `chatgpt.com`, else the latest saved chat, which may be old
  - Copilot: `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN` or `gh auth token` to `api.github.com`
  - Kimi: `KIMI_CODE_API_KEY` or `~/.kimi-code/credentials` to `api.kimi.com`
  - Grok: `~/.grok/auth.json` to `cli-chat-proxy.grok.com`
- Antigravity runs `agy -p /usage`, at most every 5 minutes. The last reading of all agents is kept for a minute in `~/.cache/herdr-plan-quotas` on that machine. Amp runs `amp usage`. OpenCode reads its local database.
- Claude, Codex, Copilot, Antigravity and OpenCode were tested with real accounts. Kimi, Amp, Grok and CodexBar were tested only with sample answers.
- Most of these usage pages are not official, so a maker can change one and break its card.
- Set WSL distro with `plan-quotas.wslDistro`.

## Done when

1. `herdr-app check mods/plan-quotas` passes.
2. The Command Palette opens a card for each installed agent.
3. Resizing the tab resizes the bars.
4. With **Forecast** on, a card halfway through its window at 25% used says "Heading for 50% by reset".
5. The sidebar box shows the same percentages as the tab. Turning **Sidebar** off removes it from every layout, and turning it on puts it back.
