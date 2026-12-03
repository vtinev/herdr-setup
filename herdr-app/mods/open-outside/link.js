import { clickedPath } from "./paths.js";
import { failed, openPath } from "./launch.js";

export async function handleLink({ link, source }) {
  if (link.kind !== "file") return "pass";
  try {
    await openPath(clickedPath(link), { cwd: source.cwd, machine: source.machine, line: link.line, column: link.column });
  } catch (e) { failed(e); }
  return "handled";
}
