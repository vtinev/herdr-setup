# Local Coder: OpenCode on LM Studio, from WSL

Run a local model (tested: Qwen3.8 27B on a 24 GB RTX 3090) in OpenCode, as a Herdr agent or
as the executor for plans written by a stronger model ("plan expensive, execute cheap").

| File | Install to | What it does |
|---|---|---|
| `llm-up` | `~/.local/bin/` | Loads a model in LM Studio at the right context, unloading other LLMs first. |
| `local-coder` | `~/.local/bin/` | Runs `llm-up`, then OpenCode. Herdr's "Local Coder" program runs this. |
| `llm-exec` | `~/.local/bin/` | Hands a plan file to the local model and keeps going until it's done (below). |
| `opencode.json` | merge into `~/.config/opencode/opencode.json` | Provider, models, a small prompt, tool output caps. |
| `opencode/local-executor.md` | `~/.config/opencode/` | Five rules for the executor (stay in scope, never weaken checks). |
| `opencode/plugin/herdr-status.js` | `~/.config/opencode/plugin/` | Reports OpenCode's status to Herdr, so it shows in the Agents list. |
| `skills/plans-for-local-models/` | your skills folder | How the planning model should write plans for the local model. |

Symlinks work too (`ln -s "$PWD/llm-exec" ~/.local/bin/`): the scripts find each other through
links.

## Setup

1. In LM Studio, start the server on all interfaces. From WSL in NAT mode, use the Windows
   host's LAN IP, not `localhost`. Set `LM_STUDIO_BASE_URL` (e.g. `http://192.168.1.10:1234/v1`)
   and `LM_STUDIO_API_KEY` (any text).
2. **Set each model's default context in LM Studio** (My Models › the model › Context Length):
   40960 for Qwen3.8 27B, 65536 for Qwen3 Coder 30B. A model loaded on demand otherwise gets
   8192, and OpenCode's first request (about 8k tokens) fails with "exceeds the available
   context size". `llm-up` loads with the right size, but an idle model unloads and the next
   request reloads it with the default.
3. `llm-up` finds `lms.exe` under `/mnt/c/Users/*/.lmstudio/bin/` or on PATH; set `LMS_BIN`
   if it lives elsewhere.

## llm-exec: plans that survive a full context

```sh
cd my-repo && llm-exec path/to/plan.md [model]
```

Write steps as checkboxes, each with its own check, and end with a `## Final check` section
holding one `sh` code block:

~~~md
- [ ] 1. Add `slugify(text)` to textkit.py ... Check: `python3 -m unittest -q test_textkit`
- [ ] 2. ...

## Final check
```sh
python3 -m unittest -q test_textkit
```
~~~

The model ticks each step once its check passes. If a session ends with steps left (the
context overflowed, a request failed, or the model just stopped), `llm-exec` starts a fresh
session that continues from the first unticked step: up to 3 more (`LLM_EXEC_ROUNDS`),
stopping early if two in a row tick nothing. Then it runs the final check itself, copies the
ticks back into your plan, and exits 0 only if every step is ticked and the check passes.
A plan without checkboxes runs once, as before.

Never trust the model's "done": review the diff and re-run the checks. `LLM_EXEC_CTX`
overrides the context size (useful for testing the resume path).
