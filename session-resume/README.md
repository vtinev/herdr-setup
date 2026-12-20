# Session Resume

Your coding agents come back after a restart, each in the Herdr pane it was in.

After a reboot, a Herdr crash or a WSL shutdown, Herdr brings every pane back as a shell in its
last folder, but it never reruns what was running there. With Session Resume that shell reopens
the agent's last conversation: Claude Code, Codex or OpenCode. Nothing is sent to the agent:
it waits for you, so a half-finished task never carries on by itself.

```sh
cd session-resume && ./install.sh
agent-resume list        # what would come back after a restart
```

## How it works

- Each agent's start hook (Claude Code and Codex hooks, an OpenCode plugin) runs
  `agent-resume record`: it saves *this terminal → agent, session, folder* in
  `~/.local/state/agent-resume/`, and asks Herdr to keep the terminal (panes started from
  Herdr's agent menu aren't kept otherwise).
- When an agent ends and you get your shell prompt back, its record is removed: you left it.
  A restart never gets back to the prompt, so the record stays.
- When Herdr restores the terminal, the line added to `~/.zshrc` / `~/.bashrc` runs
  `agent-resume init`, which reopens the session (`claude --resume`, `codex resume`,
  `opencode --session`). Only the terminal's own shell does this, never a nested shell or one an
  agent starts.

Codex asks you to trust the two new hooks the next time it starts. Agents already running when you
install come back only after their next start.

To remove it: delete the `# herdr session-resume` line from your shell files, the `agent-resume`
hooks from `~/.claude/settings.json` and `~/.codex/hooks.json`, and
`~/.config/opencode/plugins/session-resume/` (OpenCode 2.x).
