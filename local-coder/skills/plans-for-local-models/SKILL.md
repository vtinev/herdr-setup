---
name: plans-for-local-models
description: Use when writing an implementation plan that a weaker or local model (OpenCode on a local server: LM Studio, Ollama, llama.cpp...) will execute, or when handing a task to the local model with llm-exec. Covers plan format, verification, and reviewing the result.
---

# Plans for local models

Whatever the model, write plans so every requirement is checked by a command, and never trust
its summary. Test notes (2026-12-10, one 24 GB GPU): qwen3.8-27b at 40k ran 4/4 plans clean;
qwen3-coder-30b-a3b at 64k was faster per step but swapped two untested steps once and, in
another run, left failing tests and reported "done" anyway, blaming the environment.

## Plan format
1. **Scope line:** name every file it may touch; "Do not touch anything else. Do not commit."
2. **Exact signatures** in code blocks, and where each goes ("after `parse_iso_ms`").
3. **Behaviour as numbered rules.** If order matters, say FIRST/THEN and why.
4. **Every rule has a test case.** Give a table of inputs and expected outputs, computed from the
   real code (run it), not guessed. Include the edge case that would catch a likely slip.
5. **Verification commands** that run from the repo root exactly as written (`cd sub && cmd`
   on one line; never `cd ..`). Include the fix-up step for formatters ("if fmt --check fails, run fmt").
6. **Foresee the checks:** if lint will complain (dead code, unused import), say what to do,
   or the model invents its own suppression.
7. One small task per plan (aim for under 15 minutes of local-model time). Split bigger work
   into several plans run in fresh sessions.
8. Point at an existing example to copy ("match the style of `seven.test.ts`").
9. **Steps as checkboxes** (`- [ ] 1. ...`), each with its own check. The model ticks a step
   when its check passes, which makes the plan resumable (below). Keep each step small enough
   to finish in one go; a step is the unit that gets redone after a crash.
10. **End with `## Final check`** and one ```sh block that proves the whole plan: the test
   suite plus asserts for the key cases. llm-exec runs it itself after the model stops.

## Running it
`llm-exec <plan.md>` from the repo root (ideally a worktree): checks the model and its context (`local-llm ready`), runs
opencode with the plan, then prints the diff stat. With checkbox steps, a session that ends
with unticked steps (context overflow, an error, the model just stopping) is followed by a
fresh session that continues from the first unticked step: up to 3 more (`LLM_EXEC_ROUNDS`),
stopping early if two sessions in a row tick nothing. Then it runs `## Final check` and
copies the ticks back into your plan file. Exit code 0 only if every step is ticked and the
final check passes. Installed from herdr-setup `local-coder/` (`./install.sh`); switch model with `local-llm setup`.

## After the run: always review
- Check the exit code and `ticked N, left M`; a non-zero exit means unfinished or failing.
- Re-run the plan's verification commands yourself; don't trust the model's summary or its ticks.
- Read the diff against the plan (`ponytail-review` or `/code-review low`), skipping style:
  look for deviated step order, added suppressions, weakened tests, files outside scope.
