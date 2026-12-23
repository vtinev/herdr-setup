# Project Logos

Find your projects by their own logo. The sidebar picks up each project's website icon, and shows its branch, what is left to push or pull, and its worktrees.

![Project Logos](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- Projects grouped by machine, with icon, branch and ahead/behind counts. Worktrees sit below their project.
- When narrow: a rail of project icons with status dots and tooltips.
- Projects with no icon use a letter, emoji or color.
- **Optional top bar:** Herdr's top bar with the ram logo in your theme's colors: an accent tile with the ram in the sidebar color. It has the same search and fold buttons as Herdr's own bar, which can't change color. Place it with `{ "mod": "project-logos", "props": { "part": "brand" } }`.

## How it behaves

- Use F6 in Amber Phosphor to focus Spaces. Browse with arrows, Enter to switch, M for the project menu and Esc to return.

- **Phosphor glow:** when the layout has a `phosphor_glow` switch turned on (Amber Phosphor does), the selected space gets a glowing bar, rail status dots get a halo, and the optional top bar's logo gets a faint halo. Otherwise nothing changes.
- Click to select; drag to reorder; `+` adds a space; right-click opens Herdr's menu.
- Dots show agent status: working, blocked or done. Idle has no highlight.
- Checks for new spaces every 250ms while visible and machine details every 15 seconds.

## Built from

- `mods/project-logos/main.js`, `favicon.js`, `brand.js`, `herdr-ram.svg`, `mod.json`. The ram comes from Herdr's app icon (Apache-2.0). In the layout: `{ "id": "spaces", "type": "block", "content": { "mod": "project-logos" } }`.
- Uses shipped `workspace-chrome`, `menu`, `machine-add` and Herdr space, machine, pane and layout APIs. Writes shared `space.avatars`.
- Runs `git` and `hc`; finds icons with `sh` and `base64`, or PowerShell on Windows.

## Watch out

- Reads icon files inside projects and saves copies in Herdr's `data/space-favicons/`.
- Icons over 512KB are skipped except for local Windows projects. Icons are found once per run, so restart after changing one.
- Remote projects need `sh` and `base64`. Replace the stock `spaces` block; don't edit Herdr's shipped files.

## Done when

1. `herdr-app check mods/project-logos` passes.
2. A project with `public/favicon.svg` shows that icon.
3. Selecting and reordering projects works.
