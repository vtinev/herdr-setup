# Plan Quotas

Check your coding plan limits before you hit them. Every agent you use in Herdr gets a card with what is left and when it resets, wherever the agent shares it.

![Plan Quotas](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- Header with the machine name, last update and **Refresh**.
- Cards in two columns: 14px padding, 10px corners, 10px gaps.
- One card for each agent Herdr supports that is installed or running. Cards with limits come first, then token counts, then agents with no usage to show.
- **Built-in limits:** Claude Code, Codex, Copilot, Antigravity, Kimi, Amp, Grok. **Token counts:** OpenCode.
- **Everyone else** (Cursor, Gemini and more): install [CodexBar](https://github.com/steipete/CodexBar)'s command line tool and their limits appear by themselves. Without it they get a card that says no usage is available.

## How it behaves

- Bars show what is left: green above 35%, accent at 35% or less, red at 15% or less.
- Refreshes every 60 seconds and skips refreshes while Herdr is hidden.
- **Refresh** updates now. **Plan** opens the provider's page.
- It does not display working, blocked, done or idle agent status.

## Built from

- `mods/plan-quotas/main.js`, `quotas.js`, `mod.json`, `quotas.svg`. Opens as a mod tab and uses shipped `workspace-chrome` and program icons.
- `gpui-kit`, `gpui-base`, and Herdr `spaces`, `machines`, `exec`, `window`, `shared`, `theme`, `checking`.
- Runs `python3` through `exec()` on the active machine. On Windows without a connected machine it tries `wsl.exe`, then `python`.

## Watch out

- **Uses your saved logins, read-only.** Each one goes only to its own maker over HTTPS, and never follows a redirect:
  - Claude: `~/.claude/.credentials.json` to `api.anthropic.com`
  - Codex: `~/.codex/auth.json` to `chatgpt.com`, else the latest saved chat, which may be old
  - Copilot: `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN` or `gh auth token` to `api.github.com`
  - Kimi: `KIMI_CODE_API_KEY` or `~/.kimi-code/credentials` to `api.kimi.com`
  - Grok: `~/.grok/auth.json` to `cli-chat-proxy.grok.com`
- Antigravity runs `agy -p /usage`, at most every 5 minutes (kept in `~/.cache/herdr-plan-quotas`). Amp runs `amp usage`. OpenCode reads its local database.
- Claude, Codex, Copilot, Antigravity and OpenCode were tested with real accounts. Kimi, Amp, Grok and CodexBar were tested only with sample answers.
- Most of these usage pages are not official, so a maker can change one and break its card.
- Set WSL distro with `plan-quotas.wslDistro`.

## Done when

1. `herdr-app check mods/plan-quotas` passes.
2. The Command Palette opens a card for each installed agent.
3. Resizing the tab resizes the bars.
