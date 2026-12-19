// Records which OpenCode session runs in this Herdr terminal, so agent-resume can
// reopen it after a restart. Only active inside Herdr (HC_TERMINAL_ID set).
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

const BIN = `${homedir()}/.local/bin/agent-resume`; // Herdr starts programs with a short PATH

const call = (cmd, data) =>
  spawnSync(BIN, [cmd, "opencode"], { input: JSON.stringify(data), stdio: ["pipe", "ignore", "ignore"] });

export const SessionResume = async ({ directory }) => {
  if (!process.env.HC_TERMINAL_ID || process.platform === "win32") return {};
  let current = "";
  return {
    event: async ({ event }) => {
      const p = event.properties ?? {};
      const isSession = String(event.type).startsWith("session.");
      // session.* events carry the session as info (or sessionID); message.updated carries a message.
      const id = isSession ? p.info?.id ?? p.sessionID : event.type === "message.updated" ? p.info?.sessionID : null;
      if (!id || id === current || !String(id).startsWith("ses")) return;
      if (isSession && p.info?.parentID) return; // subagent sessions are not what the pane shows
      current = id;
      call("record", { session_id: id, cwd: directory });
    },
  };
};
