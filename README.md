# Herdr Desktop · Windows + Debian WSL

My Herdr Desktop configuration for working with coding agents. The active layout is `main-skillshare`. The snapshot includes the Amber Phosphor and Amber Phosphor Night themes, panel sizes, keyboard shortcuts, program definitions, icons, frame customizations and all 29 installed mods.

The left sidebar groups agents by project, reuses the project icons from Spaces, and displays the chat title above the agent name. Plugins & Tools opens Skillshare, Memex and Insights. The title-bar × minimizes Herdr to the Windows taskbar.

## Restore

1. Install Herdr Desktop on Windows and open it once to generate the app-managed files. The source machine recorded Desktop 0.1.18 and Herdr Core 0.1.22. Add your Debian WSL machine to Herdr and install the agents you use there.
2. Fully exit Herdr using **Close window** in its command palette. Clone this repo and run the following from its root in WSL, substituting your Windows username.

   ```sh
   python3 restore.py '/mnt/c/Users/YOUR_USER/.config/herdr-app'
   ```

3. Start Herdr. The restore script backs up an existing profile beside the destination and merges the saved layout preferences into its shared state. To undo, exit Herdr and restore the printed backup directory.

## Extension dependencies

- **Memex** uses the Debian WSL binary at `~/.local/bin/memex`. Version 0.36.0 was installed on the source machine. Install Memex in WSL and run `memex index` to build your own index. Use `--memex-bin /absolute/path/to/memex` when restoring a different installation. The local Windows fallback launcher targets the distro named Debian.
- **Skillshare** uses the Skillshare CLI in the target environment (source version 0.35.0). Connect your own skills repository.
- **Insights** uses Windows Node.js. Install Node on the Windows PATH, or pass its full Windows path to the restore command, for example `--node 'C:\Program Files\nodejs\node.exe'`.
- **Local Coder** is an optional OpenCode launcher for LM Studio. Install the supplied `wsl/local-coder` in `~/.local/bin`, where it expects OpenCode. Set `LMS_BIN` to the WSL path of Windows lms.exe if it isn't on PATH. The launcher unloads other models when its configured Qwen model needs loading. The accompanying OpenCode configuration reads your endpoint and key from `LM_STUDIO_BASE_URL` and `LM_STUDIO_API_KEY`; merge it into your own OpenCode config.

Projects, machine pairings, login credentials, preview caches and conversation history are machine-local. The Spaces extension discovers project icons again from the connected projects. Herdr and bundled third-party notices are included alongside the original per-extension notices.
