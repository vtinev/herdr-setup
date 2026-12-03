# Open Outside

Ctrl-click (Cmd-click on macOS) any file path your agent prints and it opens where you want it: images, PDFs and videos in their normal app, code in VS Code or Zed at the right line. One shortcut opens the whole project in your editor. For Windows, WSL, macOS and Linux.

![Open Outside](preview.png)

*Made from real Herdr, VS Code and Photos windows showing made-up files. [Full screenshot](screenshot.png).*

## What you see

- No panel. Paths in terminals become useful, and a small menu opens with Ctrl+Shift+G or from the Command Palette.
- The menu is 320 by 166: the folder, then **VS Code**, **Zed** and **File Explorer** (Finder or File manager elsewhere). Press 1 to 3, or the arrows and Enter.
- With [Pane Plus](../pane-plus) installed, hovering a pane header shows a button that opens the same menu for that pane.

## How it behaves

| You Ctrl-click | It opens in |
|---|---|
| Image, PDF, video, audio | The normal app for that file |
| Code, text, anything else | Your editor, at the line and column in the path |
| Folder | Your editor |

- **Your editor** is VS Code until you pick Zed in the menu. The last pick stays on top. If it isn't installed, clicks use the other one.
- **The project** is the Git project around the pane's folder, or the folder itself.
- **Short paths** such as `docs/shot.png` are tried in the terminal's folder, then in its Git project. If they aren't there, it looks up to two folders down and in your open spaces, and opens the file only when there is exactly one match.
- **Editors are found** in their usual folders and on the PATH, including Snap and Flatpak on Linux.
- **On Windows with WSL,** files open with VS Code's WSL extension or Zed's WSL support. A `/mnt/c` path opens as a Windows file.
- **WSL images** open as a read-only copy from the Windows temp folder, because Photos asks for permission on every WSL file. Copies older than a day are removed the next time you open a WSL image.
- **Programs never run from a click.** Scripts and programs open in the editor. A link is followed to the real file before its type is checked.
- Problems show as a Herdr notification, such as `Not found`.
- It shows no agent status.

## Built from

- `mods/open-outside`: `mod.json` (`place: none`, `link_handlers: [{ kind: file, pattern: "." }]`), `link.js` (`handleLink`), `main.js` (the menu), `launch.js`, `paths.js`, `open.svg`.
- `keys.json`: `ctrl-shift-g` runs `mod.open:open-outside`. Merge it into yours.
- Herdr `exec`, `hc`, `spaces`, `panes`, `focused`, `shared`, `setShared`, `openOverlay`, `notify`. Herdr 0.1.18 or newer.
- Another mod can open a file with it: `openOverlay({ mod: "open-outside", kind: "popup", width: 300, height: 48, props: { file, on } })`.

## Watch out

- **Runs programs:** `sh`, `git`, `wslpath`, `realpath` and `id` where the file is. On Windows also `powershell.exe` and `wsl.exe`. Then the editor, `explorer.exe`, `open` or `xdg-open`. It also asks `hc machine ls` for the SSH address of another machine. It makes no network requests of its own.
- It handles every file click, so put it after more specific mods in the layout's `link_handlers`.
- VS Code needs its WSL or Remote - SSH extension for files that aren't on this computer.
- On SSH machines everything opens in the editor, images too.
- **Tested in Herdr on Windows 11**, with Windows files and with WSL 2. The macOS and Linux code was tested with stand-in apps, not yet on a real Mac or Linux desktop. SSH is not tested.

## Done when

1. `herdr-app check mods/open-outside` passes.
2. Ctrl-clicking an image path opens it in the normal app, and `src/app.js:12` opens in the editor.
3. Ctrl+Shift+G opens the project in VS Code or Zed.
