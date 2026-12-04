# System Load

See how hard your computer is working, right in the bottom bar. CPU, GPU and RAM each get a percentage and a small live graph. Click the bar and a panel opens upward with all the details.

![System Load](preview.png)

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- **In the bar:** CPU, GPU and RAM use, each with a graph of the last 20 seconds. It fits in about 300px.
- **In the panel:** a graph of the last 2 minutes for each part, plus:
  - **CPU:** its name, speed, cores, threads, and one small bar per thread.
  - **GPU:** its name, memory used, temperature and power. Temperature and power need an NVIDIA card.
  - **RAM:** used and total, and committed memory (what programs have asked for, including the page file).
- Parts above 70% turn yellow and above 90% turn red. Colors come from your theme.

## How it behaves

- A small helper reads the numbers every 2 seconds. It writes them to `~/.cache/herdr-system-load/now.json`, and every copy of the mod reads that file.
  - **Windows:** `sampler.ps1` in PowerShell. It reads Windows' built-in performance counters, and `nvidia-smi` if you have an NVIDIA card.
  - **Linux:** `sampler.sh`. It reads `/proc` and `nvidia-smi` if present.
  - **macOS:** not supported yet. The bar says so.
- Only one helper runs, even with several Herdr windows. It stops on its own when Herdr closes, and after 9 minutes, when the mod starts a fresh one.
- While Herdr is minimized, the bar stops redrawing.
- **Cost:** the helper used about 1% of one CPU core in testing.

## Built from

- `mods/system-load/`: `main.js`, `mod.json`, `sampler.ps1` and `sampler.sh`.
- Uses `exec`, `readTextFile`, `openOverlay`, `props`, `home`, `appHome`, `settings`, `theme` and `window`.
- **To add it to a layout:** place a block `{ "id": "system-load", "type": "block", "content": { "mod": "system-load" }, "size": { "px": 300 } }` in a row. Amber Phosphor puts it at the right of the bottom bar:

```json
{ "id": "status-row", "type": "row", "size": { "px": 28 }, "children": [
  { "id": "status", "type": "block", "content": { "mod": "status-plus" } },
  { "id": "system-load", "type": "block", "content": { "mod": "system-load" }, "size": { "px": 300 } } ] }
```

- The panel is the same mod opened as a popup with `props: { details: true }`.

## Watch out

- It runs PowerShell (Windows) or `sh`, `awk` and `pgrep` (Linux), and `nvidia-smi` when it is installed. It makes no network requests.
- On Windows with Herdr set to use WSL, it shows WSL's numbers, not the whole PC's.
- GPU use without an NVIDIA card comes from Windows' counters and has no temperature or power.

## Done when

1. `herdr-app check mods/system-load` passes.
2. The bar shows CPU, GPU and RAM percentages within a few seconds, and the graphs move.
3. Clicking the bar opens the panel above it, and Esc or a click outside closes it.
