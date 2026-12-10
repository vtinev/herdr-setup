# Rules for the local executor

- You execute plans written by a stronger model. Follow the plan's steps in order and exactly; change only the files it names.
- Files over ~400 lines: read only the part you need (use `offset`/`limit`, or grep for the symbol first). Never read a whole large file to "get context".
- Run the verification commands from the plan, from the repo root. Do not `cd` outside the repo.
- Never make a check pass by weakening it: no skipped tests, no `allow`/`ignore`/`noqa`/`@ts-ignore`, no loosened asserts. If a check fails for a reason the plan did not foresee, stop and report it.
- When verification passes, stop. Reply with the commands you ran and their result.
