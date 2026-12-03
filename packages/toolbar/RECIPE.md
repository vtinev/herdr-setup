# Tabs, Tools & Status

A tab bar with a Tools menu and a status bar that counts your agents. Includes Memex and Plan Quotas, which its buttons open.

![Tabs, Tools & Status](preview.png)

*The picture is an illustration with sample data, not a screenshot.*

## What you see

- **Top, 42px:** tabs, `+`, **Tools**, Files, Changes and window buttons.
- **Tools popup, 240px:** Memex and Plan Quotas, plus Skillshare or Insights when available.
- **Bottom, 28px:** machine, branch, agent counts, Memex, Quotas and commands.
- The picture also shows `pane-plus`, which is a [separate addon](../pane-plus).

## How it behaves

- The status bar counts working, done and blocked agents separately; idle agents count toward the total.
- Buttons open a tab, or go to the one already open in that space. `Ctrl+Shift+M` opens Memex; `Ctrl+Shift+U` opens Quotas.
- Tabs drag, scroll and close; double-click to rename.

## Built from

- `mods/tabs-plus`, `tools-menu`, `status-plus`, `memex`, `plan-quotas`, and `keys.json`.
- Layout blocks: `{ "mod": "tabs-plus" }` at 42px and `{ "mod": "status-plus" }` at 28px. `tools-menu` is a popup.
- Uses shipped `new-menu`, `menu`, `files`, `changes`, `pane` and `workspace-chrome`.
- Details: [Memex recipe](../memex/RECIPE.md), [Plan Quotas recipe](../plan-quotas/RECIPE.md).

## Watch out

- On Windows, `×` minimizes. Set `tabs-plus.closeMinimizes` to `false` to close instead.
- Files and Changes need a layout with `panel`, `panel-body`, `files` and `changes` nodes.
- The helper count needs `agents-plus`. If Memex or Plan Quotas is already installed, keep one copy.
- Includes Plan Quotas, which sends your Claude login token to Anthropic, and Memex, which reads chat history. Read both recipes.

## Done when

1. `herdr-app check` passes for all five mods.
2. Tools opens its menu and starts both tabs.
3. Both shortcuts work after merging `keys.json`.
