// Tells Herdr what OpenCode is doing, so it shows in the Agents list with its status.
// Herdr (herdr-core) reads the program's own OSC 7501 reports: state=idle|working|done|blocked|error.
// Only runs inside a Herdr terminal (HC_TERMINAL_ID set); writes to the controlling terminal.
import { openSync, writeSync } from "node:fs";

let tty = null;
let last = "";
function report(fields) {
  const line = Object.entries(fields).map(([k, v]) => `${k}=${String(v).replace(/[:;=\x00-\x1f\x7f]/g, " ").slice(0, 120)}`).join(":");
  if (line === last) return;
  last = line;
  try {
    tty ??= openSync("/dev/tty", "w");
    writeSync(tty, `\x1b]7501;${line}\x07`);
  } catch {
    // No terminal (opencode run in a pipe, say): nothing to tell.
  }
}

export const HerdrStatus = async () => {
  if (!process.env.HC_TERMINAL_ID || process.platform === "win32") return {};
  report({ state: "idle", app: "opencode" });
  let busy = false;
  return {
    event: async ({ event }) => {
      const p = event.properties ?? {};
      switch (event.type) {
        case "session.status":
          if (p.status?.type === "busy" || p.status?.type === "retry") { busy = true; report({ state: "working", app: "opencode" }); }
          else if (p.status?.type === "idle" && busy) { busy = false; report({ state: "done", app: "opencode" }); }
          break;
        case "session.idle":
          if (busy) { busy = false; report({ state: "done", app: "opencode" }); }
          break;
        case "permission.asked":
        case "permission.updated":
          report({ state: "blocked", kind: "permission", app: "opencode" });
          break;
        case "question.asked":
          report({ state: "blocked", kind: "question", app: "opencode" });
          break;
        case "permission.replied":
        case "question.replied":
        case "question.rejected":
          report({ state: "working", app: "opencode" });
          break;
        case "session.error":
          busy = false;
          report({ state: "error", app: "opencode", msg: p.error?.data?.message ?? p.error?.name ?? "error" });
          break;
      }
    },
  };
};
