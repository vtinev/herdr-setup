#!/usr/bin/env bash
# Session Resume installer: ./install.sh
# After a restart, Herdr brings each terminal back as a shell; this makes that shell reopen the
# Claude Code, Codex or OpenCode session it had. Adds start/end hooks to each agent that is here,
# and one line to ~/.zshrc and ~/.bashrc. Safe to run again. Linux and WSL (Herdr's core).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cfg="${XDG_CONFIG_HOME:-$HOME/.config}"
bin="$HOME/.local/bin"
command -v python3 >/dev/null || { echo "install: python3 is required" >&2; exit 1; }

chmod +x "$here/agent-resume"; mkdir -p "$bin"; ln -sfn "$here/agent-resume" "$bin/agent-resume"; echo "  $bin/agent-resume"

# Start/end hooks, merged into the agent's own hook file without touching other hooks.
add_hooks() { # file agent
  python3 - "$1" "$2" "$bin/agent-resume" <<'PY'
import json, os, sys
f, agent, ar = sys.argv[1:]
d = json.load(open(f)) if os.path.exists(f) and os.path.getsize(f) else {}
hooks = d.setdefault("hooks", {})
for event, cmd in (("SessionStart", "record"), ("SessionEnd", "forget")):
    line = f"{ar} {cmd} {agent}"
    groups = hooks.setdefault(event, [])
    if not any(h.get("command") == line for g in groups for h in g.get("hooks", [])):
        groups.append({"hooks": [{"type": "command", "command": line}]})
os.makedirs(os.path.dirname(f), exist_ok=True)
tmp = f + ".tmp"; json.dump(d, open(tmp, "w"), indent=2); os.replace(tmp, f)
PY
  echo "  $1"
}
command -v claude >/dev/null && add_hooks "$HOME/.claude/settings.json" claude
command -v codex  >/dev/null && add_hooks "$HOME/.codex/hooks.json" codex \
  && echo "  (Codex asks you to trust the new hooks the next time it starts)"
if command -v opencode >/dev/null || [ -d "$cfg/opencode" ]; then
  rm -f "$cfg/opencode/plugin/session-resume.js"  # the OpenCode 1.x location
  mkdir -p "$cfg/opencode/plugins/session-resume"; ln -sfn "$here/opencode-session-resume.js" "$cfg/opencode/plugins/session-resume/tui.js"
  echo "  $cfg/opencode/plugins/session-resume/tui.js (needs OpenCode 2.x)"
fi

# The terminal's own shell reopens its agent; agent-resume ignores nested and agent-started shells.
for sh in zsh bash; do
  rc="$HOME/.${sh}rc"; [ -e "$rc" ] || continue
  line='[ -n "${HC_TERMINAL_ID:-}" ] && [ -x "$HOME/.local/bin/agent-resume" ] && eval "$("$HOME/.local/bin/agent-resume" init '$sh')"  # herdr session-resume'
  grep -v '# herdr session-resume' "$rc" > "$rc.tmp" || true
  printf '%s\n' "$line" >> "$rc.tmp"; cat "$rc.tmp" > "$rc"; rm "$rc.tmp"; echo "  $rc"
done
echo "Done. Agents started from now on come back after a restart. See what would: agent-resume list"
