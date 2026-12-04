# Pane Plus

A slim bar on every pane that shows which agent it is, its folder, its Git branch and whether it needs you. Scrolled up? One click on Live takes you back to the newest line.

![Pane Plus](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- Designed for a 30px header: 14px program icon, name, path and 18px branch badge.
- With [Open Outside](../open-outside) installed, hovering also shows a button that opens the project in VS Code or Zed.
- **Live** appears after scrolling up. Hovering shows split right, split down, zoom and close.

## How it behaves

- **Phosphor glow:** when the layout has a `phosphor_glow` switch turned on (Amber Phosphor does), the focused pane's header gets a glowing line along its edge. Otherwise nothing changes.
- Working spins, blocked says **Needs you**, done has a dot, idle has no mark.
- The bar matches the color of a full-screen program such as Vim, if the layout allows it.
- Click the bar to focus its pane. **Live** scrolls to the bottom.
- `/home/<user>` and `/Users/<user>` become `~`.

## Built from

- `mods/pane-plus/main.js`, `mod.json` and six SVG icons. Set the pane's `header` to `{ "content": { "mod": "pane-plus" }, "reveal": "always", "height": 30, "position": "top" }`. Add `"program_background": true` (Herdr 0.1.19+) for matching colors; the pane frame must be square or use `corners` instead of `radius`.
- Herdr passes the pane ID in `props`. Uses `panes`, `props`, `run`, `theme`, `home`, `layout`, `appHome`, `openOverlay`, `fs.exists` and shipped `workspace-chrome` art.

## Watch out

- Runs no outside programs and makes no network requests. Close buttons close real panes.
- Use as a pane header, not a normal block. Long names and branches are shortened.

## Done when

1. `herdr-app check mods/pane-plus` passes.
2. Scrolling up shows Live and clicking it returns to the newest line.
3. Hover buttons split, zoom and close the right pane.
