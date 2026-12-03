# Agents Plus

A sidebar list of coding agents, grouped by project, with the helper agents they are running shown underneath.

![Agents Plus](preview.png)

*The picture is an illustration with sample data, not a screenshot.*

## What you see

- Project headings, then two-line cards with chat title, agent, status and time.
- Indented helper rows with model name and current tool.
- When narrow: a rail of agent icons with status dots and tooltips.

## How it behaves

- Working spins, blocked says **Needs you**, done has a dot, idle is quiet.
- Click a card to open its pane. The sort menu chooses priority or project order.
- Looks for helpers every 3.5 seconds when work is active and the window is focused.

## Built from

- `mods/agents-plus/main.js`, `subagents.js`, `mod.json`. In the layout: `{ "id": "agents", "type": "block", "content": { "mod": "agents-plus" } }`. Sort popup prop: `sortMenu`.
- Uses shipped `workspace-chrome` art and Herdr agent, pane, space, layout and overlay APIs. Reads shared `space.avatars`; writes `agents-plus.activeSubs`.
- Runs `python3` through `exec()` on the active machine. On Windows without a connected machine it tries `wsl.exe`, then `python`.

## Watch out

- Reads recent Claude Code and Antigravity session files to find helper names and tool activity. That text appears on screen.
- Helper results are capped at 16. Other agents' in-process helpers are not scanned.
- Project favicons appear only if `spaces-plus` is also running.
- Replace the stock `agents` block; don't edit Herdr's shipped files. WSL setting: `agents-plus.wslDistro`.

## Done when

1. `herdr-app check mods/agents-plus` passes.
2. Agents appear under their projects and clicking one opens it.
3. A running Claude helper appears below its parent.
