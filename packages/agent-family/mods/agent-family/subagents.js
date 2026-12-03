// Live scanner for in-process subagents (Claude Code Task subagents & Antigravity invoke_subagent)
// so Herdr's Agents panel shows what each subagent is actively doing, not just a count.
import { spaces, machines, exec, window, settings, shared } from "herdr";

const SCAN_PY = `
import os, glob, json, time

home = os.path.expanduser("~")
now = time.time()
items = []

def short_model(m):
    if not m: return ""
    m = str(m).lower()
    for k in ("haiku", "sonnet", "opus", "flash", "pro", "neon", "carbon"):
        if k in m: return k
    return m.split("-")[-1][:10]

def summarize_tool(name, inp):
    if not isinstance(inp, dict): return name
    for k in ("command", "CommandLine", "file_path", "Path", "pattern", "Query", "query", "url"):
        v = inp.get(k)
        if isinstance(v, str) and v.strip():
            v = v.strip().splitlines()[0]
            if "/" in v and k in ("file_path", "Path"):
                v = "/".join(v.split("/")[-2:])
            return f"{name}: {v[:48]}"
    return name

# 1. Claude Code subagents (~/.claude/projects/*/*/subagents/agent-*.meta.json)
for meta_path in glob.glob(os.path.join(home, ".claude", "projects", "*", "*", "subagents", "agent-*.meta.json")):
    try:
        jsonl_path = meta_path[:-10] + ".jsonl"
        mtime = os.path.getmtime(jsonl_path) if os.path.exists(jsonl_path) else os.path.getmtime(meta_path)
        if now - mtime > 3600:
            continue
        meta = json.load(open(meta_path, "r", encoding="utf-8"))
        finished = bool(meta.get("finished"))
        # Show unfinished subagents up to 45m, or finished ones for 90s after completion
        if finished and (now - mtime > 90):
            continue
        if (not finished) and (now - mtime > 2700):
            continue

        cwd = ""
        action = ""
        if os.path.exists(jsonl_path):
            with open(jsonl_path, "rb") as fh:
                first_line = fh.readline().decode("utf-8", errors="ignore")
                if first_line.strip():
                    try: cwd = json.loads(first_line).get("cwd") or ""
                    except Exception: pass
                sz = os.path.getsize(jsonl_path)
                fh.seek(max(0, sz - 16384))
                tail = fh.read().decode("utf-8", errors="ignore").splitlines()
            for line in reversed(tail[-20:]):
                if '"tool_use"' not in line:
                    continue
                try:
                    d = json.loads(line)
                    content = (d.get("message") or {}).get("content") or []
                    if isinstance(content, list):
                        for block in reversed(content):
                            if isinstance(block, dict) and block.get("type") == "tool_use":
                                action = summarize_tool(block.get("name", "tool"), block.get("input") or {})
                                break
                    if action:
                        break
                except Exception:
                    continue

        items.append({
            "id": os.path.basename(meta_path).replace(".meta.json", ""),
            "engine": "claude",
            "cwd": cwd,
            "title": meta.get("description") or meta.get("agentType") or "Subagent",
            "role": meta.get("agentType") or "",
            "model": short_model(meta.get("pickedEffortModel") or meta.get("model")),
            "action": action or ("Completed" if finished else "Thinking…"),
            "status": "done" if finished else "working",
            "mtime": int(mtime * 1000),
        })
    except Exception:
        continue

# 2. Antigravity subagents (invoke_subagent calls in active transcripts)
for tr in glob.glob(os.path.join(home, ".gemini", "antigravity-cli", "brain", "*", ".system_generated", "logs", "transcript.jsonl")):
    try:
        mtime = os.path.getmtime(tr)
        if now - mtime > 900:
            continue
        sz = os.path.getsize(tr)
        with open(tr, "rb") as fh:
            fh.seek(max(0, sz - 65536))
            lines = fh.read().decode("utf-8", errors="ignore").splitlines()
        pending = {}
        guessed_cwd = ""
        for line in lines:
            if not guessed_cwd and ('"Path"' in line or '"CommandLine"' in line):
                try:
                    d0 = json.loads(line)
                    for tc0 in d0.get("tool_calls") or []:
                        a0 = tc0.get("args") or {}
                        p0 = a0.get("Path") or ""
                        if isinstance(p0, str) and p0.startswith("/") and "/.gemini/" not in p0 and "/mnt/c/" not in p0:
                            parts = p0.split("/")
                            guessed_cwd = "/".join(parts[:5]) if "Projects" in parts else os.path.dirname(p0)
                            break
                except Exception:
                    pass
            if "invoke_subagent" not in line:
                continue
            try:
                d = json.loads(line)
                for tc in d.get("tool_calls") or []:
                    fn = tc.get("name") or ""
                    if "invoke_subagent" in fn:
                        args = tc.get("args") or {}
                        cid = tc.get("id") or args.get("Role") or "sub"
                        pending[cid] = {
                            "role": args.get("Role") or args.get("TypeName") or "Subagent",
                            "model": short_model(args.get("Model") or ""),
                            "prompt": str(args.get("Prompt") or "").strip().splitlines()[0][:60],
                        }
            except Exception:
                continue
        for cid, info in list(pending.items())[-4:]:
            if now - mtime <= 180:
                items.append({
                    "id": f"ag-{cid}",
                    "engine": "antigravity",
                    "cwd": guessed_cwd,
                    "title": info["role"],
                    "role": "subagent",
                    "model": info["model"],
                    "action": info["prompt"] or "Running in background…",
                    "status": "working" if (now - mtime < 45) else "done",
                    "mtime": int(mtime * 1000),
                })
    except Exception:
        continue

items.sort(key=lambda x: (x["status"] != "working", -x["mtime"]))
print(json.dumps(items[:16]))
`;

function targetMachine() {
  const active = spaces().find(s => s.active);
  if (active?.machine) return active.machine;
  const anyRemote = spaces().find(s => s.machine)?.machine;
  if (anyRemote) return anyRemote;
  return machines().find(m => m.state === "connected")?.name ?? null;
}

export async function scanLiveSubagents() {
  const on = targetMachine();
  const tryExec = (cmd, args, opts) => exec(cmd, args, opts).catch(() => null);
  let r = null;
  if (on) {
    r = await tryExec("python3", ["-c", SCAN_PY], { on });
  } else if (window()?.platform === "windows" && !settings().wsl) {
    const distro = shared("agents-plus.wslDistro");
    const wslArgs = distro ? ["-d", String(distro), "--", "python3", "-c", SCAN_PY] : ["--", "python3", "-c", SCAN_PY];
    r = await tryExec("wsl.exe", wslArgs);
    if (!r || r.code !== 0) r = await tryExec("python", ["-c", SCAN_PY]);
  } else {
    r = await tryExec("python3", ["-c", SCAN_PY]);
  }
  if (!r || r.code !== 0) return [];
  try { return JSON.parse(r.stdout || "[]"); } catch { return []; }
}
