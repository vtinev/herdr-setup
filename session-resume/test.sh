#!/usr/bin/env bash
# Checks the record/forget rules without Herdr or a live agent: ./test.sh
set -euo pipefail
ar="$(cd "$(dirname "$0")" && pwd)/agent-resume"
export XDG_STATE_HOME; XDG_STATE_HOME=$(mktemp -d); trap 'rm -rf "$XDG_STATE_HOME"' EXIT
export HC_TERMINAL_ID=t-test
f="$XDG_STATE_HOME/agent-resume/t-test"
start() { echo '{"session_id":"s1","cwd":"/tmp"}' | "$ar" record claude; }
end() { echo "{\"session_id\":\"$1\",\"reason\":\"$2\"}" | "$ar" forget claude; }
ok() { echo "ok: $1"; }

start; [ -f "$f" ] && ok "start records the session"
end s1 other; [ -f "$f" ] && ok "a kill (reason other) keeps it"
end s2 prompt_input_exit; [ -f "$f" ] && ok "another session's end keeps it"
end s1 prompt_input_exit; [ ! -f "$f" ] && ok "a quit forgets it"
start; eval "$("$ar" init bash)"; _agent_resume_done; [ ! -f "$f" ] && ok "back at the prompt forgets it"
start; out=$("$ar" init bash); [ -f "$f" ] && ok "a shell that isn't the terminal's own doesn't resume" \
  && case "$out" in *--resume*) echo "FAIL: resumed"; exit 1;; esac
mkdir "$XDG_STATE_HOME/bin"
printf '#!/bin/sh\necho "{\\"pid\\": %s}"\n' $$ > "$XDG_STATE_HOME/bin/hc"; chmod +x "$XDG_STATE_HOME/bin/hc"
# run restore as a direct child of this shell (not in $(...)), so it passes as the terminal's own
start; PATH="$XDG_STATE_HOME/bin:$PATH" "$ar" restore > "$XDG_STATE_HOME/out"; out=$(cat "$XDG_STATE_HOME/out")
case "$out" in *"--resume s1"*) [ -f "$f" ] && ok "resume keeps the record for the next restart";; *) echo "FAIL: no resume: $out"; exit 1;; esac
echo "all passed"
