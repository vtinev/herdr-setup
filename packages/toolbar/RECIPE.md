# Tabs, Tools & Status

A tab bar with a Tools menu, and a status bar that counts your agents and shows how many need you. Includes Session Reader (unofficial, needs Memex by nicosuave) and Plan Quotas, which its buttons open.

![Tabs, Tools & Status](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- **Top, 42px:** tabs, `+`, **Tools**, Files, Changes and window buttons.
- **Tools popup, 240px:** Agent Overview, Session Reader and Plan Quotas, plus Skillshare or Insights when available.
- **Bottom, 28px:** machine, branch, agent counts, Sessions, Quotas and commands.
- The picture also shows `pane-plus`, which is a [separate addon](../pane-plus).

## How it behaves

- In the complete Amber Phosphor setup, F6 cycles regions and Shift+F6 reverses direction. Use Ctrl+Shift+D for Agent Overview, Ctrl+Shift+J for an agent needing input and Ctrl+Shift+Y for Tools.

- **Phosphor glow:** when the layout has a `phosphor_glow` switch turned on (Amber Phosphor does), the active tab gets a glowing underline and status dots get a halo. Otherwise nothing changes.
- The status bar counts working, done and blocked agents separately; idle agents count toward the total.
- Buttons open a tab, or go to the one already open in that space. `Ctrl+Shift+M` opens Session Reader; `Ctrl+Shift+U` opens Quotas.
- Tabs drag, scroll and close; double-click to rename.

## Built from

- `mods/tabs-plus`, `tools-menu`, `status-plus`, `agent-overview`, `memex`, `plan-quotas`, and `keys.json`.
- Layout blocks: `{ "mod": "tabs-plus" }` at 42px and `{ "mod": "status-plus" }` at 28px. `tools-menu` is a popup.
- Uses shipped `new-menu`, `menu`, `files`, `changes`, `pane` and `workspace-chrome`.
- Details: [Session Reader recipe](../session-reader/RECIPE.md), [Plan Quotas recipe](../plan-quotas/RECIPE.md).

## Watch out

- Install the included `mods/agent-overview` once if using both Agent Family and Toolbar. Agent Overview samples local Claude Code, Codex and Antigravity session files every five seconds while visible. Progress messages and filenames can appear on screen. Local activity requires Python 3.10+ on Linux or WSL.

- On Windows, `×` minimizes. Set `tabs-plus.closeMinimizes` to `false` to close instead.
- Files and Changes need a layout with `panel`, `panel-body`, `files` and `changes` nodes.
- The helper count needs `agent-family`. If Session Reader or Plan Quotas is already installed, keep one copy.
- Includes Plan Quotas, which sends your Claude login token to Anthropic, and Session Reader, which reads chat history. Read both recipes.

## Done when

1. `herdr-app check` passes for all six mods.
2. Tools opens its menu and opens each dashboard.
3. Both shortcuts work after merging `keys.json`.
