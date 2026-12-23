# Agent Family

Every coding agent in one live list, grouped by project. See who is working, who is done and who needs you, plus the helper terminals each one started. Claude Code and Antigravity also show their built-in subagents. Works with any agent in Herdr.

![Agent Family](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- Two-line cards show the chat title, project, logo, agent badge, status and time. The split between Spaces and Agents adjusts to visible rows. Open Agent Overview from the grid button.
- Indented helper rows with model name and current tool.
- When narrow: a rail of agent icons with status dots and tooltips.

## How it behaves

- Use F6 in Amber Phosphor to focus Agents. Arrows select, P pins, S sorts and D opens Agent Overview. In the overview Tab switches between filters and cards.

- **Phosphor glow:** when the layout has a `phosphor_glow` switch turned on (Amber Phosphor does), the focused agent gets a glowing bar and status dots on the folded rail get a halo. Otherwise nothing changes.
- Working spins, blocked says **Needs you**, done has a dot, idle is quiet.
- Click a card to open its pane. The sort menu chooses priority or project order.
- Looks for helpers every 3.5 seconds when work is active and the window is focused.

## Built from

- `mods/agent-family/main.js`, `subagents.js`, `mod.json`. In the layout: `{ "id": "agents", "type": "block", "content": { "mod": "agent-family" } }`. Sort popup prop: `sortMenu`.
- Uses shipped `workspace-chrome` art and Herdr agent, pane, space, layout and overlay APIs. Reads shared `space.avatars`; writes `agents-plus.activeSubs`.
- Runs `python3` through `exec()` on the active machine. On Windows without a connected machine it tries `wsl.exe`, then `python`.

## Watch out

- Install the included `mods/agent-overview` once if using both Agent Family and Toolbar. Agent Overview samples local Claude Code, Codex and Antigravity session files every five seconds while visible. Progress messages and filenames can appear on screen. Local activity requires Python 3.10+ on Linux or WSL.

- Reads recent Claude Code and Antigravity session files to find helper names and tool activity. That text appears on screen.
- The sidebar scanner caps helper results at 16. Other agents' in-process helpers are not scanned.
- Project favicons appear only if `project-logos` is also running.
- Replace the stock `agents` block; don't edit Herdr's shipped files. WSL setting: `agents-plus.wslDistro`.

## Done when

1. Run `herdr-app check` on both `mods/agent-family` and `mods/agent-overview`.
2. Agents appear under their projects and clicking one opens it.
3. A running Claude helper appears below its parent.
