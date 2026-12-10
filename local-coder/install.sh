#!/usr/bin/env bash
# Local Coder installer: ./install.sh [--url URL] [--model ID] [--ctx N] [--yes]
# Links the tools into ~/.local/bin, the OpenCode plugin and rules into ~/.config/opencode,
# the plan-writing skill into your agents' skill folders, then runs `local-llm setup`.
# Safe to run again (after a git pull, or to switch server or model). Linux, macOS and WSL.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cfg="${XDG_CONFIG_HOME:-$HOME/.config}"
bin="$HOME/.local/bin"

need() { command -v "$1" >/dev/null 2>&1 || { echo "install: $1 is required. $2" >&2; exit 1; }; }
need python3 "Install Python 3.8 or newer."
command -v opencode >/dev/null 2>&1 || echo "install: OpenCode isn't installed yet: curl -fsSL https://opencode.ai/install | bash" >&2

# A real file or folder already there is moved to the backup folder, never overwritten.
backup="${XDG_STATE_HOME:-$HOME/.local/state}/local-coder/backup"
link() {
  mkdir -p "$(dirname "$2")"
  if [ -e "$2" ] && [ ! -L "$2" ]; then
    mkdir -p "$backup"; mv "$2" "$backup/$(basename "$2").$(date +%Y%m%d%H%M%S)"; echo "  (moved your old $2 to $backup)"
  fi
  ln -sfn "$1" "$2"; echo "  $2"
}
# Links an older version left behind that now point nowhere.
for old in "$bin/llm-up"; do [ -L "$old" ] && [ ! -e "$old" ] && rm "$old" && echo "  removed old $old" || true; done
echo "Linking:"
for f in local-llm local-coder llm-exec; do chmod +x "$here/$f"; link "$here/$f" "$bin/$f"; done
link "$here/opencode/plugin/herdr-status.js" "$cfg/opencode/plugin/herdr-status.js"
link "$here/opencode/local-executor.md" "$cfg/opencode/local-executor.md"
# Skills go in as a real folder with SKILL.md linked: some skill tools (skillshare) skip linked folders.
skill="$here/skills/plans-for-local-models/SKILL.md"
link_skill() { [ -L "$1" ] && rm "$1"; mkdir -p "$1"; link "$skill" "$1/SKILL.md"; }
if [ -d "$cfg/skillshare/skills" ]; then
  link_skill "$cfg/skillshare/skills/plans-for-local-models"
  command -v skillshare >/dev/null 2>&1 && skillshare sync >/dev/null 2>&1 || true
else
  for d in "$HOME/.claude/skills" "$cfg/opencode/skills" "$HOME/.agents/skills"; do
    [ -d "$(dirname "$d")" ] && link_skill "$d/plans-for-local-models"
  done
fi
case ":$PATH:" in *":$bin:"*) ;; *) echo "install: add $bin to your PATH" >&2 ;; esac

echo; "$here/local-llm" setup "$@"
echo; echo "Done. Start it with: local-coder   (or hand it a plan: llm-exec plan.md)"
