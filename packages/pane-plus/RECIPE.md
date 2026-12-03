# Pane Plus

A bar above each pane showing its program, short folder path, Git branch and a button for jumping to the newest output.

![Pane Plus](preview.png)

*A real screenshot of the addon, showing sample data.*

## What you see

- Designed for a 30px header: 14px program icon, name, path and 18px branch badge.
- **Live** appears after scrolling up. Hovering shows split right, split down, zoom and close.

## How it behaves

- Working spins, blocked says **Needs you**, done has a dot, idle has no mark.
- The bar matches the color of a full-screen program such as Vim, if the layout allows it.
- Click the bar to focus its pane. **Live** scrolls to the bottom.
- `/home/<user>` and `/Users/<user>` become `~`.

## Built from

- `mods/pane-plus/main.js`, `mod.json` and five SVG icons. Set the pane's `header` to `{ "content": { "mod": "pane-plus" }, "reveal": "always", "height": 30, "position": "top" }`. Add `"program_background": true` (Herdr 0.1.19+) for matching colors; the pane frame must be square or use `corners` instead of `radius`.
- Herdr passes the pane ID in `props`. Uses `panes`, `props`, `run`, `theme`, `home`, `layout` and shipped `workspace-chrome` art.

## Watch out

- Runs no outside programs and makes no network requests. Close buttons close real panes.
- Use as a pane header, not a normal block. Long names and branches are shortened.

## Done when

1. `herdr-app check mods/pane-plus` passes.
2. Scrolling up shows Live and clicking it returns to the newest line.
3. Hover buttons split, zoom and close the right pane.
