# Plan Quotas

A tab with four cards showing coding-plan limits and local usage for Claude Code, Codex, Antigravity and Kimi.

![Plan Quotas](preview.png)

*The picture is an illustration with sample data, not a screenshot.*

## What you see

- Header with the machine name, last update and **Refresh**.
- Cards in two columns: 14px padding, 10px corners, 10px gaps.
- Claude and Codex: 6px limit bars and reset times. Antigravity: token and session counts. Kimi: session counts.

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

- **Uses your Claude login:** it reads the token in `~/.claude/.credentials.json` and sends it only to `https://api.anthropic.com/api/oauth/usage` over HTTPS.
- It also reads local Codex, Antigravity and Kimi session files.
- Codex numbers come from its latest saved session and may be old. Antigravity and Kimi show local counts, not plan limits.
- Set WSL distro with `plan-quotas.wslDistro`.

## Done when

1. `herdr-app check mods/plan-quotas` passes.
2. The Command Palette opens four cards.
3. Resizing the tab resizes the bars.
