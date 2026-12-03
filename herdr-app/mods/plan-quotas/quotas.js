// Live Plan Quotas & Token Usage collector and card renderer for Herdr.
import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, machines, exec, window, shared } from "herdr";

const PROVIDER_URLS = {
  claude: "https://claude.ai/settings/usage",
  codex: "https://chatgpt.com/codex/settings/usage",
  antigravity: "https://antigravity.google.com",
  kimi: "https://www.kimi.com/code/console",
};

function openUrl(url) {
  if (!url || !/^https:\/\//i.test(url)) return;
  const plat = window()?.platform;
  if (plat === "windows") {
    exec("powershell", ["-NoProfile", "-Command", `Start-Process '${url.replace(/'/g, "''")}'`]).catch(() => {});
  } else if (plat === "macos") {
    exec("open", [url]).catch(() => {});
  } else {
    exec("xdg-open", [url]).catch(() => {});
  }
}

const COLLECTOR_PY = `
import os, json, glob, time, urllib.request, urllib.error
from datetime import datetime

home = os.path.expanduser("~")
now = time.time()
out = {"ts": int(now), "providers": []}

def parse_iso(s):
    if not s: return None
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception:
        return None

# 1. Claude Code (live OAuth usage endpoint)
claude = {"id": "claude", "name": "Claude Code", "icon": "icons/claude.svg", "tint": False, "plan": None, "windows": [], "stats": [], "note": None, "error": None}
cred_path = os.path.join(home, ".claude", ".credentials.json")
if os.path.exists(cred_path):
    try:
        creds = json.load(open(cred_path, "r", encoding="utf-8"))
        oauth = creds.get("claudeAiOauth") or {}
        token = oauth.get("accessToken")
        sub = oauth.get("subscriptionType") or oauth.get("rateLimitTier")
        if sub: claude["plan"] = str(sub).replace("_", " ").title()
        if token:
            req = urllib.request.Request(
                "https://api.anthropic.com/api/oauth/usage",
                headers={
                    "Authorization": f"Bearer {token}",
                    "anthropic-beta": "oauth-2025-04-20",
                    "User-Agent": "herdr-plan-quotas/1.0",
                },
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for key, label in [
                ("five_hour", "5-Hour Window"),
                ("seven_day", "7-Day Window"),
                ("seven_day_sonnet", "7-Day Sonnet"),
                ("seven_day_opus", "7-Day Opus"),
            ]:
                w = data.get(key)
                if isinstance(w, dict) and w.get("utilization") is not None:
                    used = float(w["utilization"])
                    claude["windows"].append({
                        "label": label,
                        "used": round(used, 1),
                        "remaining": round(max(0.0, 100.0 - used), 1),
                        "resets_at": parse_iso(w.get("resets_at")),
                    })
            if not claude["windows"]:
                claude["note"] = "Connected · no active rate-limit windows returned"
        else:
            claude["error"] = "No OAuth access token in ~/.claude/.credentials.json"
    except urllib.error.HTTPError as e:
        claude["error"] = f"API {e.code} (open Claude Code to refresh OAuth token)"
    except Exception as e:
        claude["error"] = str(e)
else:
    claude["note"] = "Not signed in (~/.claude/.credentials.json not found)"
out["providers"].append(claude)

# 2. Codex (local session rate_limits)
codex = {"id": "codex", "name": "Codex", "icon": "icons/codex.svg", "tint": False, "plan": None, "windows": [], "stats": [], "note": None, "error": None}
try:
    files = sorted(glob.glob(os.path.join(home, ".codex", "sessions", "*", "*", "*", "*.jsonl")), key=os.path.getmtime, reverse=True)
    found = None
    found_mtime = None
    for f in files[:25]:
        try:
            with open(f, "r", encoding="utf-8", errors="ignore") as fh:
                lines = fh.readlines()
            for line in reversed(lines):
                if "rate_limits" not in line:
                    continue
                obj = json.loads(line)
                rl = (obj.get("payload") or {}).get("rate_limits")
                if isinstance(rl, dict) and (rl.get("primary") or rl.get("secondary")):
                    found = rl
                    found_mtime = os.path.getmtime(f)
                    break
            if found:
                break
        except Exception:
            continue
    if found:
        if found.get("plan_type"):
            codex["plan"] = str(found["plan_type"]).title()
        for key, fallback in [("primary", "5-Hour Window"), ("secondary", "7-Day Window")]:
            w = found.get(key)
            if isinstance(w, dict) and w.get("used_percent") is not None:
                mins = w.get("window_minutes") or 0
                lbl = "5-Hour Window" if mins == 300 else ("7-Day Window" if mins == 10080 else (f"{int(mins/60)}h Window" if mins else fallback))
                resets = w.get("resets_at")
                used = float(w["used_percent"])
                if resets and now > resets:
                    used = 0.0
                codex["windows"].append({
                    "label": lbl,
                    "used": round(used, 1),
                    "remaining": round(max(0.0, 100.0 - used), 1),
                    "resets_at": resets,
                })
        if found_mtime:
            age_m = int((now - found_mtime) / 60)
            codex["note"] = f"From latest Codex session ({age_m}m ago)" if age_m < 120 else f"From latest Codex session ({int(age_m/60)}h ago)"
    else:
        codex["note"] = "No Codex rate-limit snapshots found yet"
except Exception as e:
    codex["error"] = str(e)
out["providers"].append(codex)

# 3. Antigravity (local transcripts)
ag = {"id": "antigravity", "name": "Antigravity", "icon": "icons/antigravity.svg", "tint": False, "plan": "Local CLI", "windows": [], "stats": [], "note": None, "error": None}
try:
    trs = glob.glob(os.path.join(home, ".gemini", "antigravity-cli", "brain", "*", ".system_generated", "logs", "transcript.jsonl"))
    day_in = day_out = day_cache = week_in = week_out = 0
    last_model = None
    last_ts = 0
    for f in trs:
        try:
            for line in open(f, "r", encoding="utf-8", errors="ignore"):
                if "input_tokens" not in line and "output_tokens" not in line:
                    continue
                d = json.loads(line)
                ts = parse_iso(d.get("created_at")) or os.path.getmtime(f)
                inp = int(d.get("input_tokens") or 0)
                out_t = int(d.get("output_tokens") or 0)
                cache = int(d.get("cache_read_tokens") or 0)
                if ts >= now - 86400:
                    day_in += inp; day_out += out_t; day_cache += cache
                if ts >= now - 7 * 86400:
                    week_in += inp; week_out += out_t
                if ts > last_ts and d.get("model"):
                    last_ts = ts; last_model = d.get("model")
        except Exception:
            continue
    ag["stats"] = [
        {"label": "24h Tokens", "value": f"{(day_in + day_out):,}"},
        {"label": "24h Cached", "value": f"{day_cache:,}"},
        {"label": "7d Tokens", "value": f"{(week_in + week_out):,}"},
        {"label": "Sessions", "value": str(len(trs))},
    ]
    if last_model:
        ag["plan"] = str(last_model)
    ag["note"] = "Run /usage inside agy for live model quota % · local tokens shown"
except Exception as e:
    ag["error"] = str(e)
out["providers"].append(ag)

# 4. Kimi Code (local session index)
kimi = {"id": "kimi", "name": "Kimi Code", "icon": "icons/kimi.svg", "tint": False, "plan": "Local CLI", "windows": [], "stats": [], "note": None, "error": None}
try:
    idx = os.path.join(home, ".kimi-code", "session_index.jsonl")
    total_s = recent_s = 0
    if os.path.exists(idx):
        for line in open(idx, "r", encoding="utf-8", errors="ignore"):
            line = line.strip()
            if not line: continue
            total_s += 1
            try:
                d = json.loads(line)
                ts = d.get("updated_at") or d.get("created_at") or 0
                if isinstance(ts, str): ts = parse_iso(ts) or 0
                if ts > 1e12: ts = ts / 1000.0
                if ts >= now - 7 * 86400: recent_s += 1
            except Exception:
                pass
    kimi["stats"] = [
        {"label": "7d Sessions", "value": str(recent_s)},
        {"label": "Total Sessions", "value": str(total_s)},
    ]
    kimi["note"] = "Open Kimi Console for live quota % · local sessions shown"
except Exception as e:
    kimi["error"] = str(e)
out["providers"].append(kimi)

print(json.dumps(out))
`;

function formatReset(resetsAt) {
  if (!resetsAt) return "";
  const diff = Math.max(0, Math.round(resetsAt - Date.now() / 1000));
  if (diff <= 0) return "resetting now";
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  if (d > 0) return `resets in ${d}d ${h}h`;
  if (h > 0) return `resets in ${h}h ${m}m`;
  return `resets in ${m}m`;
}

export function targetQuotaMachine() {
  const active = spaces().find(s => s.active);
  if (active?.machine) return active.machine;
  const anyRemote = spaces().find(s => s.machine)?.machine;
  if (anyRemote) return anyRemote;
  return machines().find(m => m.state === "connected")?.name ?? null;
}

async function runCollector(on) {
  const tryExec = (cmd, args, opts) => exec(cmd, args, opts).catch(() => null);
  if (on) return tryExec("python3", ["-c", COLLECTOR_PY], { on });
  if (window()?.platform === "windows") {
    const distro = shared("plan-quotas.wslDistro");
    const wslArgs = distro ? ["-d", distro, "--", "python3", "-c", COLLECTOR_PY] : ["--", "python3", "-c", COLLECTOR_PY];
    const wslRes = await tryExec("wsl.exe", wslArgs);
    if (wslRes?.code === 0) return wslRes;
    const pyRes = await tryExec("python", ["-c", COLLECTOR_PY]);
    if (pyRes?.code === 0) return pyRes;
  }
  return tryExec("python3", ["-c", COLLECTOR_PY]);
}

export async function collectPlanQuotas() {
  const on = targetQuotaMachine();
  const r = await runCollector(on);
  if (!r || r.code !== 0) {
    throw new Error((r?.stderr || r?.stdout || "Python 3 not found on target machine").trim());
  }
  return { machine: on, data: JSON.parse(r.stdout) };
}

function barColor(remaining, t) {
  if (remaining <= 15) return t.ansi1;
  if (remaining <= 35) return t.accent;
  return t.ansi2;
}

function renderWindow(w, t) {
  const pctLeft = Math.max(0, Math.min(100, w.remaining));
  const pctUsed = Math.max(0, Math.min(100, w.used));
  const color = barColor(pctLeft, t);
  const reset = formatReset(w.resets_at);
  return v_flex().gap(4)
    .child(
      h_flex().items_center().justify_between().gap(8)
        .child(div().text_size(11.5).text_color(t.muted).child(w.label))
        .child(
          h_flex().gap(6).items_center()
            .when(Boolean(reset), el => el.child(div().text_size(10.5).text_color(t.dim).child(reset)))
            .child(div().text_size(12).font_semibold().text_color(color).child(`${Math.round(pctLeft)}% left`))
        )
    )
    .child(
      div().w_full().h(6).rounded(3).bg(t.raised).overflow_hidden()
        .child(div().h_full().rounded(3).bg(color).w(Math.max(4, Math.round((pctLeft / 100) * 380))))
    )
    .child(div().text_size(10).text_color(t.dim).child(`${pctUsed}% used`));
}

function renderCard(p, t) {
  const pic = p.tint
    ? svg(p.icon).size(16).flex_none().text_color(t.foreground)
    : image(p.icon).w(16).h(16).flex_none();
  const url = PROVIDER_URLS[p.id];

  return v_flex()
    .flex_1()
    .min_w(0)
    .p(14)
    .gap(10)
    .rounded(10)
    .bg(t.surface)
    .border_1()
    .border_color(t.border)
    .child(
      h_flex().items_center().gap(8)
        .child(h_flex().size(26).flex_none().rounded(6).bg(t.raised).items_center().justify_center().child(pic))
        .child(div().font_semibold().text_size(13).text_color(t.foreground).truncate().child(p.name))
        .child(div().flex_1())
        .when(Boolean(p.plan), el =>
          el.child(div().px(6).py(1).rounded(4).bg(t.raised).border_1().border_color(t.border).text_size(10.5).text_color(t.accent).child(p.plan))
        )
        .when(Boolean(url), el =>
          el.child(
            div().id(`quota-url-${p.id}`).px(7).py(2).rounded(5).cursor_pointer()
              .bg(t.raised).border_1().border_color(t.border).text_size(10.5).text_color(t.muted)
              .hover(s => s.bg(t.hover).text_color(t.foreground).border_color(t.accent))
              .tooltip(`Open ${url}`)
              .on_click(() => openUrl(url))
              .child("↗ Plan")
          )
        )
    )
    .when(p.windows.length > 0, el =>
      el.child(v_flex().gap(9).children(p.windows.map(w => renderWindow(w, t))))
    )
    .when(p.stats.length > 0, el =>
      el.child(
        h_flex().gap(6).flex_wrap()
          .children(p.stats.map(s =>
            v_flex().flex_1().min_w(90).p(8).rounded(6).bg(t.background).border_1().border_color(t.border).gap(2)
              .child(div().text_size(10).text_color(t.dim).child(s.label))
              .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child(s.value))
          ))
      )
    )
    .child(div().flex_1())
    .when(Boolean(p.error), el => el.child(div().text_size(11).text_color(t.ansi1).child(p.error)))
    .when(Boolean(p.note), el => el.child(div().text_size(10.5).text_color(t.dim).child(p.note)));
}

export function renderQuotasGrid(state, t) {
  if (!state) return div();
  if (state.error) {
    return div().p(12).rounded(8).bg(t.ansi1 + "18").border_1().border_color(t.ansi1).text_size(11.5).text_color(t.ansi1)
      .child(`Plan quotas error: ${state.error}`);
  }
  const providers = state.data?.providers ?? [];
  if (!providers.length) {
    return div().p(12).rounded(8).bg(t.surface).border_1().border_color(t.border).text_size(12).text_color(t.dim)
      .child(state.loading ? "Checking live plan quotas…" : "No plan quota data yet.");
  }
  const rows = [];
  for (let i = 0; i < providers.length; i += 2) {
    const pair = providers.slice(i, i + 2);
    rows.push(
      h_flex().w_full().gap(10).items_stretch()
        .children(pair.map(p => renderCard(p, t)))
    );
  }
  return v_flex().w_full().gap(10).children(rows);
}
