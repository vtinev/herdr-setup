# Session Reader for Memex

Search, read and resume past chats from your coding agents, or continue one in a different agent. Filters on the left, chats in the middle, the full conversation on the right.

![Session Reader for Memex](preview.png)

> Unofficial. Needs [Memex by nicosuave](https://github.com/nicosuave/memex), who made the search tool. Not affiliated with that project.

*Made from real screenshots showing sample data. [Full screenshot](screenshot.png).*

## What you see

- **Header, 46px:** search box (up to 460px wide), **Index** and **TUI** buttons.
- **Left rail, 205px:** agent filters and projects with chat counts.
- **Middle, 330px:** recent chats or search results.
- **Right, remaining width:** formatted messages you can select. Your messages use the theme's selected color.

## How it behaves

- Press / to search, Esc to leave the search field and Tab to change sections. Use the arrows and Enter to select a session or activate a button. Press C on a turn to copy it.

- `/` focuses search. `Escape` leaves it.
- Messages over 2,400 characters start shortened; **Expand** shows everything.
- **Resume** reopens the chat in a new tab. **Open in** moves it to Claude, Codex, Antigravity or Kimi.
- **Copy** copies one message; **Copy cmd** copies the resume command.
- It does not display working, blocked, done or idle status.

## Built from

- `mods/memex/main.js`, `mod.json`, `memex.svg`. Opens as a mod tab.
- `gpui-kit`, `gpui-base` (`Input`, `TextView.markdown`), and Herdr `spaces`, `machines`, `exec`, `run`, `theme`, `window`, `shared`, `checking`.
- Programs: [`memex`](https://github.com/nicosuave/memex), `sh`, `wsl.exe` on Windows, and the agent you choose to open.

## Watch out

- Install `memex` and run `memex index` first. Custom path: shared setting `memex.bin`. Custom WSL distro: `memex.wslDistro`.
- It reads your private chat history. Opening a chat in an agent gives that history to the agent's provider.
- Opening in Antigravity or Kimi leaves a transcript at `/tmp/memex-ctx-<id>.md`. Other users on a shared computer may be able to read it. Delete it afterward.
- Resume runs the command returned by `memex`.

## Done when

1. `herdr-app check mods/memex` passes.
2. The Command Palette lists Session Reader for Memex, and `/` focuses its search box.
3. Choosing a chat shows its messages and Resume opens a tab.
