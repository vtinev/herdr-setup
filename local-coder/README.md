# Local Coder: OpenCode on any local model

Run a model on your own machine in OpenCode, as a Herdr agent or as the executor for plans
written by a stronger model ("plan expensive, execute cheap"). Works with any server that
speaks the OpenAI API: **LM Studio, Ollama, llama.cpp (`llama-server`), vLLM, Jan, KoboldCpp,
LocalAI**. Linux, macOS and WSL. Nothing assumes a particular GPU, CPU or amount of memory.

## Install

```sh
git clone https://github.com/vtinev/herdr-setup && cd herdr-setup/local-coder && ./install.sh
```

The installer finds the model servers running on this machine (and, from WSL, on Windows),
asks which model to use, suggests a context size for your hardware, and writes OpenCode's
config. Then run `local-coder`, or hand it a plan with `llm-exec plan.md`. Run `./install.sh`
again any time: after a `git pull`, or to switch server (`local-llm setup` does just that).

## Switching models

```sh
local-llm use                      # list the server's models; * marks the active one
local-llm use qwen/qwen3.8-27b     # switch
```

A switch unloads the model used before, loads the new one at a context that fits, and points
OpenCode at it, so two models never share the GPU (when they do, one spills into system RAM and
replies get many times slower). Other apps follow through hooks in
`~/.config/local-coder/on-switch.d/`: the installer adds one for Open WebUI when an `open-webui`
container runs, which lists only the active model there and makes it the default. Open OpenCode
windows keep the model they started with: close them and start `local-coder` again after a switch.

## Web search

`web-search up` runs [SearXNG](https://docs.searxng.org) in Docker on `127.0.0.1:8888` (the
installer does this when Docker is present; skip with `LOCAL_CODER_NO_WEB=1`). It's a private
metasearch engine: no API key, nothing sent to a paid search service.

- **OpenCode:** a `web_search` tool (titles, URLs, snippets) and the built-in `webfetch` to read
  a page. Both ask before each use. OpenCode's own `websearch` stays off: it sends queries to an
  outside service.
- **Open WebUI:** the hook turns on its web search through SearXNG (`http://local-searxng:8080`
  on the Docker network `llm`), so results go through its RAG retrieval and reranker.
- **llm-exec:** no web at all. A fetched page could carry instructions, the model runs shell
  commands unattended, and a plan already holds what it needs.

Needs Python 3.8+ and [OpenCode](https://opencode.ai). For a server on another machine:
`./install.sh --url http://192.168.1.20:11434`. Without questions: `--yes`, `--model ID`, `--ctx N`.

## Context size: why it matters and how it's handled

OpenCode's own prompt is about 8k tokens, so a model given the common default of 4k or 8k
fails on the first message ("exceeds the available context size"). `local-llm` makes sure the
model really gets the context you chose, every time before OpenCode starts:

| Server | What `local-llm` does |
|---|---|
| LM Studio | Loads the model at your context (with its `lms` CLI, else its REST API) and keeps it loaded. Other models are unloaded only if the load doesn't fit, then smaller contexts are tried. |
| Ollama | Creates a copy of the model with the context built in (`qwen3-coder-30b-ctx40k`), so every load gets it, even after Ollama unloads an idle model. |
| llama.cpp, vLLM | Reads the context the server was started with (`-c`, `--max-model-len`) and refuses if it's under 16k. |
| Others | Uses the context you enter. |

**Hardware:** setup reads your GPUs (NVIDIA, AMD, Apple silicon; any number of them, memory
added up), and RAM. It suggests the largest context that fits next to the model: from LM
Studio's own memory estimate, or for Ollama from the model's size and layer shape. With no GPU
it warns that the model will run on the CPU. If the model is bigger than GPU memory, it says
so. Larger isn't always better: past ~64k most local models slow down and don't use it well.

**WSL:** a server on Windows must listen on the network, not just `localhost` (LM Studio:
Developer › Settings › "Serve on Local Network"; Ollama: set `OLLAMA_HOST=0.0.0.0`). WSL's
address for Windows can change after a reboot; `local-llm ready` finds it again.

## What gets installed

| File | Linked into | What it does |
|---|---|---|
| `local-llm` | `~/.local/bin/` | `setup`, `use`, `ready`, `model`, `status`: finds servers, picks and switches the model, keeps its context right. |
| `local-coder` | `~/.local/bin/` | `local-llm ready`, then OpenCode on that model. Herdr's "Local Coder" program runs this. |
| `llm-exec` | `~/.local/bin/` | Hands a plan file to the local model and keeps going until it's done (below). |
| `web-search` | `~/.local/bin/` | `up`, `down`, `status` for the local SearXNG (above). |
| `opencode/tool/web_search.ts` | `~/.config/opencode/tool/` (copied) | OpenCode's `web_search` tool. |
| `hooks/openwebui` | `~/.config/local-coder/on-switch.d/` (if Open WebUI runs) | Keeps Open WebUI on the active model, turns on its web search. Backs up `webui.db` before a change. |
| `opencode/local-executor.md` | `~/.config/opencode/` | Five rules for the executor: stay in scope, never weaken checks. |
| `opencode/plugin/herdr-status.js` | `~/.config/opencode/plugin/` | Reports OpenCode's status to Herdr, so it shows in the Agents list. |
| `skills/plans-for-local-models/` | your skills folder (or skillshare) | How the planning model should write plans for the local model. |

Setup adds a `local` provider to `~/.config/opencode/opencode.json` and keeps everything else
in it; the first time, it saves a copy as `opencode.json.before-local-coder`. It also turns on
a few settings that help small models a lot, unless you've set your own: tool output capped
at 400 lines, skills limited to four (each listed skill costs prompt), web tools that ask first,
no subagents.
Your choices are in `~/.config/local-coder/config.json`.

## llm-exec: plans that survive a full context

```sh
cd my-repo && llm-exec path/to/plan.md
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
context filled up, a request failed, or the model just stopped), `llm-exec` starts a fresh
session that continues from the first unticked step: up to 3 more (`LLM_EXEC_ROUNDS`),
stopping early if two in a row tick nothing. Then it runs the final check itself, copies the
ticks back into your plan, and exits 0 only if every step is ticked and the check passes.
A plan without checkboxes runs once.

Never trust the model's "done": review the diff and re-run the checks.

## Tested

LM Studio (Windows, from WSL), Ollama 0.40 and llama.cpp's server (both in Docker, CPU only)
on a machine with one 24 GB NVIDIA GPU: setup, context handling, and a real OpenCode request
on each. The resume path was tested by giving the model a 16k context: the first session was
cut off after three of five steps, the second finished the rest. vLLM, AMD and Apple GPUs
follow the same code paths but haven't been run. Web search and switching were tested with
Open WebUI in Docker: a round trip between two models left one model loaded each time, with
OpenCode and Open WebUI on it.
