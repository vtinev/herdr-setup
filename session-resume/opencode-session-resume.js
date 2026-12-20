// Records which OpenCode session this Herdr terminal shows, so agent-resume can reopen it after a
// restart. OpenCode 2.x terminal (TUI) plugin: only the terminal's own process knows HC_TERMINAL_ID.
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

const BIN = `${homedir()}/.local/bin/agent-resume`; // Herdr starts programs with a short PATH

export default {
  id: "session-resume",
  setup(context) {
    if (!process.env.HC_TERMINAL_ID || process.platform === "win32") return;
    let current = "";
    const check = () => {
      const route = context.ui.router.current();
      if (route.type !== "session" || route.sessionID === current) return;
      current = route.sessionID;
      spawnSync(BIN, ["record", "opencode"], {
        input: JSON.stringify({ session_id: current, cwd: process.cwd() }),
        stdio: ["pipe", "ignore", "ignore"],
      });
    };
    check();
    const timer = setInterval(check, 1000); // no route-change event to listen for
    return () => clearInterval(timer);
  },
};
