// Live Plan Quotas & Token Usage collector and card renderer for Herdr.
import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, spaces, machines, exec, window, settings, shared } from "herdr";

// Some themes already have see-through colors (#rrggbbaa); leave those as they are.
const fade = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);

const PROVIDER_URLS = {
  claude: "https://claude.ai/settings/usage",
  codex: "https://chatgpt.com/codex/settings/usage",
  copilot: "https://github.com/settings/copilot",
  cursor: "https://cursor.com/dashboard",
  amp: "https://ampcode.com/settings",
  grok: "https://grok.com",
  qoder: "https://qoder.com/account/usage",
  antigravity: "https://antigravity.google.com",
  kimi: "https://www.kimi.com/code/console",
};

// Every agent Herdr ships: key, name, one-color icon, commands that mean it is installed.
// Agents Herdr adds later still get a card while they run.
const AGENTS = [
  ["claude", "Claude Code", false, ["claude"]],
  ["codex", "Codex", false, ["codex"]],
  ["pi", "Pi", true, ["pi"]],
  ["pig", "PiG", false, ["pig"]],
  ["opencode", "OpenCode", true, ["opencode"]],
  ["cursor", "Cursor", true, ["cursor-agent"]],
  ["copilot", "Copilot", true, ["copilot"]],
  ["amp", "Amp", false, ["amp"]],
  ["grok", "Grok", true, ["grok"]],
  ["dsh-tui", "DeepSeek Harness", true, ["dsh-tui"]],
  ["goose", "goose", true, ["goose"]],
  ["antigravity", "Antigravity", false, ["agy"]],
  ["kimi", "Kimi", false, ["kimi"]],
  ["kiro", "Kiro", false, ["kiro-cli"]],
  ["hermes", "Hermes", true, ["hermes"]],
  ["mastracode", "Mastra Code", true, ["mastracode"]],
  ["qoder", "Qoder", true, ["qodercli"]],
  ["muse", "Muse", true, ["muse"]],
  ["crush", "Crush", false, ["crush"]],
  ["command-code", "Command Code", true, ["command-code", "cmd-code"]],
  ["prime-agent", "Prime", true, ["prime-agent"]],
  ["gemini", "Gemini", true, ["gemini"]],
  ["ollama", "Ollama", true, ["ollama"]],
  ["omp", "oh-my-pi", true, ["omp"]],
].map(([key, name, tint, bins]) => ({ key, name, tint, bins, icon: `icons/${key}.svg` }));

const COLLECTOR_PY = `
import os, sys, json, glob, time, re, shutil, sqlite3, subprocess, tempfile, urllib.request, urllib.error
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor

home = os.path.expanduser("~")
now = time.time()
table, running = json.loads(sys.argv[1]) if len(sys.argv) > 1 else ([], [])
os.environ["PATH"] = os.pathsep.join([os.environ.get("PATH", "")] + [os.path.join(home, *p.split("/")) for p in (".local/bin", "bin", ".kimi-code/bin", ".opencode/bin", ".bun/bin", ".npm-global/bin", ".cargo/bin", "go/bin", ".amp/bin", ".grok/bin")])
out = {"ts": int(now), "providers": []}

def at(*p):
    return os.path.join(home, *p)

def load(*p):
    with open(at(*p), encoding="utf-8") as fh:
        return json.load(fh)

def parse_iso(s):
    if not s: return None
    if isinstance(s, (int, float)): return s if s > 0 else None
    try:
        s = re.sub("([.][0-9]{6})[0-9]+", lambda m: m.group(1), str(s).replace("Z", "+00:00"))
        t = datetime.fromisoformat(s).timestamp()
        return t if t > 0 else None
    except Exception:
        return None

def win(label, used, resets=None):
    used = min(100.0, max(0.0, float(used)))
    return {"label": label, "used": round(used, 1), "remaining": round(100.0 - used, 1), "resets_at": parse_iso(resets)}

def mins_label(m):
    if not m: return "Limit"
    if m == 10080: return "7-Day Window"
    if 40320 <= m <= 44640: return "Monthly"
    if m % 1440 == 0: return f"{int(m / 1440)}-Day Window"
    return f"{int(m / 60)}-Hour Window" if m % 60 == 0 else f"{int(m)}-Minute Window"

class SameHost(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None  # never carry a token to another address

web = urllib.request.build_opener(SameHost)

def get(url, headers):
    req = urllib.request.Request(url, headers={"User-Agent": "herdr-plan-quotas/1.1", "Accept": "application/json", **headers})
    with web.open(req, timeout=8) as r:
        return json.loads(r.read().decode("utf-8"))

def run(args, timeout, **kw):
    r = subprocess.run(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout, **kw)
    return r.stdout.decode("utf-8", "replace") if r.returncode == 0 else ""

# Each reader returns the parts of a card it knows, or None when it has nothing.
def claude():
    if not os.path.exists(at(".claude", ".credentials.json")): return None
    oauth = load(".claude", ".credentials.json").get("claudeAiOauth") or {}
    if not oauth.get("accessToken"): return None
    data = get("https://api.anthropic.com/api/oauth/usage", {"Authorization": "Bearer " + oauth["accessToken"], "anthropic-beta": "oauth-2025-04-20"})
    sub = oauth.get("subscriptionType") or oauth.get("rateLimitTier")
    ws = []
    for key, label in [("five_hour", "5-Hour Window"), ("seven_day", "7-Day Window"), ("seven_day_sonnet", "7-Day Sonnet"), ("seven_day_opus", "7-Day Opus")]:
        w = data.get(key)
        if isinstance(w, dict) and w.get("utilization") is not None:
            ws.append(win(label, w["utilization"], w.get("resets_at")))
    return {"plan": str(sub).replace("_", " ").title() if sub else None, "windows": ws}

def codex_live():
    tok = load(".codex", "auth.json").get("tokens") or {}
    d = get("https://chatgpt.com/backend-api/wham/usage", {"Authorization": "Bearer " + tok["access_token"], "ChatGPT-Account-Id": tok.get("account_id") or ""})
    rl = d.get("rate_limit") or {}
    ws = [win(mins_label((w.get("limit_window_seconds") or 0) / 60), w["used_percent"], w.get("reset_at")) for w in (rl.get("primary_window"), rl.get("secondary_window")) if w and w.get("used_percent") is not None]
    return {"plan": str(d.get("plan_type") or "").title() or None, "windows": ws} if ws else None

def codex():
    try:
        live = codex_live()
        if live: return live
    except Exception:
        pass
    files = sorted(glob.glob(at(".codex", "sessions", "*", "*", "*", "*.jsonl")), key=os.path.getmtime, reverse=True)
    for f in files[:25]:
        with open(f, encoding="utf-8", errors="ignore") as fh:
            lines = fh.readlines()
        for line in reversed(lines):
            if "rate_limits" not in line: continue
            try:
                rl = (json.loads(line).get("payload") or {}).get("rate_limits") or {}
            except Exception:
                continue
            ws = []
            for w in (rl.get("primary"), rl.get("secondary")):
                if w and w.get("used_percent") is not None:
                    over = w.get("resets_at") and now > w["resets_at"]
                    ws.append(win(mins_label(w.get("window_minutes")), 0 if over else w["used_percent"], w.get("resets_at")))
            if ws:
                age = int((now - os.path.getmtime(f)) / 60)
                return {"plan": str(rl.get("plan_type") or "").title() or None, "windows": ws, "note": f"From the latest Codex chat ({age}m ago)" if age < 120 else f"From the latest Codex chat ({int(age / 60)}h ago)"}
    return None

def antigravity():
    if not shutil.which("agy"): return None
    # agy takes a few seconds, so its answer is kept for five minutes.
    cache = at(".cache", "herdr-plan-quotas", "antigravity.json")
    data = None
    try:
        if now - os.path.getmtime(cache) < 300:
            with open(cache, encoding="utf-8") as fh: data = json.load(fh)
    except Exception:
        pass
    if data is None:
        with tempfile.TemporaryDirectory() as tmp:
            # These stand-ins stop a signed-out agy from opening the browser by itself.
            for name in ("xdg-open", "open"):
                with open(os.path.join(tmp, name), "w") as fh: fh.write("#!/bin/sh" + chr(10) + "exit 1" + chr(10))
                os.chmod(os.path.join(tmp, name), 0o700)
            env = dict(os.environ, PATH=tmp + os.pathsep + os.environ["PATH"], BROWSER=os.path.join(tmp, "xdg-open"), AGY_CLI_DISABLE_AUTO_UPDATE="true")
            data = json.loads(run(["agy", "-p", "/usage", "--output-format", "json"], 20, cwd=tmp, env=env) or "{}")
        if data.get("status") == "SUCCESS":
            os.makedirs(os.path.dirname(cache), exist_ok=True)
            with open(cache, "w", encoding="utf-8") as fh: json.dump({"status": "SUCCESS", "command": data.get("command")}, fh)
    ws = []
    for g in (((data.get("command") or {}).get("data") or {}).get("groups") or []):
        for b in g.get("buckets") or []:
            if b.get("remaining_fraction") is not None:
                kind = {"weekly": "7-Day", "5h": "5-Hour"}.get(b.get("window"), b.get("window") or "")
                name = re.sub("(?i) models$", "", g.get("name") or "")
                ws.append(win(f"{name} {kind}".strip(), 100 - 100 * float(b["remaining_fraction"]), b.get("reset_time")))
    return {"windows": ws} if ws else None

def copilot():
    token = os.environ.get("COPILOT_GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if not token and shutil.which("gh"): token = run(["gh", "auth", "token", "--hostname", "github.com"], 6).strip()
    if not token: return None
    d = get("https://api.github.com/copilot_internal/user", {"Authorization": "token " + token, "X-Github-Api-Version": "2025-04-01"})
    ws = []
    for key, label in [("premium_interactions", "Premium requests"), ("chat", "Chat"), ("completions", "Completions")]:
        q = (d.get("quota_snapshots") or {}).get(key)
        if q and not q.get("unlimited") and q.get("entitlement") and q.get("percent_remaining") is not None:
            ws.append(win(label, 100 - float(q["percent_remaining"]), d.get("quota_reset_date_utc") or d.get("quota_reset_date")))
    return {"plan": str(d.get("copilot_plan") or "").replace("_", " ").title() or None, "windows": ws, "note": None if ws else "This plan has no limits to show"}

def kimi():
    key = os.environ.get("KIMI_CODE_API_KEY")
    if not key:
        for f in glob.glob(at(".kimi-code", "credentials", "*.json")):
            try:
                with open(f, encoding="utf-8") as fh: c = json.load(fh)
            except Exception:
                continue
            if c.get("access_token") and (c.get("expires_at") or 0) > now + 60: key = c["access_token"]
    if not key: return None
    d = get("https://api.kimi.com/coding/v1/usages", {"Authorization": "Bearer " + key})
    ws = []
    for x in d.get("limits") or []:
        w, q = x.get("window") or {}, x.get("detail") or {}
        if float(q.get("limit") or 0) > 0:
            m = float(w.get("duration") or 0) * {"TIME_UNIT_HOUR": 60, "TIME_UNIT_DAY": 1440}.get(w.get("timeUnit"), 1)
            ws.append(win(mins_label(m), 100 * float(q.get("used") or 0) / float(q["limit"]), q.get("resetTime")))
    q = d.get("usage") or {}
    if float(q.get("limit") or 0) > 0: ws.append(win("7-Day Window", 100 * float(q.get("used") or 0) / float(q["limit"]), q.get("resetTime")))
    return {"windows": ws} if ws else None

def amp():
    if not shutil.which("amp"): return None
    text = run(["amp", "usage"], 15)
    ws, plan = [], re.search("Amp ([A-Za-z]+) Tier:", text)
    for pat, label in [("agent usage [$]([0-9.]+) of [$]([0-9.]+) remaining", "Agent, monthly"), ("orb usage ([0-9.]+)h of ([0-9.]+)h", "Orb, monthly"), ("Amp Free:[* ]*[$]([0-9.]+)/[$]([0-9.]+) remaining", "Amp Free")]:
        m = re.search(pat, text)
        if m and float(m.group(2)) > 0: ws.append(win(label, 100 - 100 * float(m.group(1)) / float(m.group(2))))
    m = re.search("Amp Free:[* ]*([0-9.]+)% remaining", text)
    if m: ws.append(win("Amp Free, daily", 100 - float(m.group(1))))
    m = re.search("Individual credits: ([$][0-9.,]+) remaining", text)
    st = [{"label": "Credits left", "value": m.group(1)}] if m else []
    return {"plan": plan.group(1) if plan else None, "windows": ws, "stats": st} if ws or st else None

def grok():
    if not os.path.exists(at(".grok", "auth.json")): return None
    auth = load(".grok", "auth.json")
    for scope in sorted((k for k in auth if k.startswith(("https://auth.x.ai::", "https://accounts.x.ai/"))), reverse=True):
        e = auth[scope]
        token = (e.get("key") or e.get("access_token")) if isinstance(e, dict) else None
        if not token or (parse_iso(e.get("expires_at")) or now + 1) <= now: continue
        c = get("https://cli-chat-proxy.grok.com/v1/billing?format=credits", {"Authorization": "Bearer " + token, "x-xai-token-auth": "xai-grok-cli"}).get("config") or {}
        used = c.get("creditUsagePercent")
        cap = float((c.get("onDemandCap") or {}).get("val") or 0)
        if used is None and cap > 0: used = 100 * float((c.get("onDemandUsed") or {}).get("val") or 0) / cap
        if used is not None: return {"windows": [win("Credits", used, (c.get("currentPeriod") or {}).get("end") or c.get("billingPeriodEnd"))]}
    return None

def opencode():
    db = os.path.join(os.environ.get("XDG_DATA_HOME") or at(".local", "share"), "opencode", "opencode.db")
    if not os.path.exists(db): return None
    day = week = 0
    cost = 0.0
    con = sqlite3.connect("file:" + db.replace("?", "%3f").replace("#", "%23") + "?mode=ro", uri=True, timeout=2)
    try:
        rows = con.execute("select data from message where time_created >= ?", (int((now - 7 * 86400) * 1000),)).fetchall()
    finally:
        con.close()
    for (raw,) in rows:
        try:
            m = json.loads(raw)
        except Exception:
            continue
        t = m.get("tokens") or {}
        n = int(t.get("input") or 0) + int(t.get("output") or 0) + int(t.get("reasoning") or 0)
        week += n
        cost += float(m.get("cost") or 0)
        if ((m.get("time") or {}).get("created") or 0) / 1000 >= now - 86400: day += n
    return {"stats": [{"label": "24h Tokens", "value": f"{day:,}"}, {"label": "7d Tokens", "value": f"{week:,}"}, {"label": "7d Cost", "value": f"{chr(36)}{cost:.2f}"}], "note": "Counted on this machine. OpenCode limits depend on the provider you use in it."}

# CodexBar (github.com/steipete/CodexBar), if you have it, fills in the rest.
def codexbar():
    if not shutil.which("codexbar"): return {}
    found = {}
    r = subprocess.run(["codexbar", "usage", "--format", "json"], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=25)
    data = json.loads(r.stdout.decode("utf-8", "replace") or "[]")
    for e in data if isinstance(data, list) else [data]:
        u = e.get("usage") or {}
        labels = e.get("rateWindowLabels") or {}
        ws = []
        for k in ("primary", "secondary", "tertiary"):
            w = u.get(k)
            if isinstance(w, dict) and w.get("usedPercent") is not None:
                lab = labels.get(k) if isinstance(labels, dict) else None
                ws.append(win(lab if isinstance(lab, str) else mins_label(w.get("windowMinutes")), w["usedPercent"], w.get("resetsAt")))
        left = (e.get("credits") or {}).get("remaining")
        st = [{"label": "Credits left", "value": f"{float(left):,.2f}"}] if left is not None else []
        if e.get("provider") and (ws or st):
            found[e["provider"]] = {"plan": str(u.get("loginMethod") or "").title() or None, "windows": ws, "stats": st if not ws else [], "note": "From CodexBar"}
    return found

READERS = {"claude": claude, "codex": codex, "antigravity": antigravity, "copilot": copilot, "kimi": kimi, "amp": amp, "grok": grok, "opencode": opencode}
HOMES = {"claude": ".claude", "codex": ".codex", "copilot": ".copilot", "kimi": ".kimi-code", "grok": ".grok", "gemini": ".gemini/oauth_creds.json"}

def read(key):
    try:
        return READERS[key](), None
    except urllib.error.HTTPError as e:
        return None, f"Could not read usage (error {e.code}). Open the agent once to sign in again."
    except Exception as e:
        return None, f"Could not read usage ({type(e).__name__})"

def here(key, bins):
    return any(shutil.which(b) for b in bins) or (key in HOMES and os.path.exists(at(*HOMES[key].split("/"))))

known = {p["key"] for p in table}
agents = [p for p in table if here(p["key"], p["bins"]) or any(r["key"] == p["key"] for r in running)]
agents += [dict(r, bins=[]) for r in running if r["key"] not in known]

def bar_safe():
    try:
        return codexbar()
    except Exception:
        return {}

with ThreadPoolExecutor(max_workers=10) as ex:
    bar_job = ex.submit(bar_safe)
    jobs = {p["key"]: ex.submit(read, p["key"]) for p in agents if p["key"] in READERS}
    bar = bar_job.result()
    got = {k: j.result() for k, j in jobs.items()}

ALIAS = {"factory": "droid", "commandcode": "command-code"}
bar = {ALIAS.get(k, k): v for k, v in bar.items()}
for p in agents:
    info, err = got.get(p["key"], (None, None))
    other = bar.pop(p["key"], None)
    if other and not (info or {}).get("windows"): info, err = other, None
    card = {"id": p["key"], "name": p["name"], "icon": p["icon"], "tint": p["tint"], "plan": None, "windows": [], "stats": [], "note": None, "error": err}
    card.update({k: v for k, v in (info or {}).items() if v})
    if not info and not err: card["note"] = "Not signed in, or no usage found yet" if p["key"] in READERS else "No usage available from this agent"
    out["providers"].append(card)
for key, info in bar.items():
    out["providers"].append({"id": key, "name": key.replace("-", " ").title(), "icon": "icons/agent.svg", "tint": True, "plan": None, "windows": [], "stats": [], "note": None, "error": None, **{k: v for k, v in info.items() if v}})

# Cards with limits first, then counts, then the rest.
out["providers"].sort(key=lambda c: 0 if c["windows"] else 1 if c["stats"] else 2)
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

function collectorArgs() {
  const running = {};
  for (const a of agents()) {
    const p = a.program;
    if (p && p.key !== "agent" && p.key !== "program" && !p.shell) running[p.key] = { key: p.key, name: p.name, icon: p.icon ?? "icons/agent.svg", tint: p.icon ? p.tint : true };
  }
  return ["-c", COLLECTOR_PY, JSON.stringify([AGENTS, Object.values(running)])];
}

async function runCollector(on) {
  const tryExec = (cmd, args, opts) => exec(cmd, args, opts).catch(() => null);
  const py = collectorArgs();
  if (on) return tryExec("python3", py, { on });
  if (window()?.platform === "windows" && !settings().wsl) {
    const distro = shared("plan-quotas.wslDistro");
    const wslArgs = distro ? ["-d", distro, "--", "python3", ...py] : ["--", "python3", ...py];
    const wslRes = await tryExec("wsl.exe", wslArgs);
    if (wslRes?.code === 0) return wslRes;
    const pyRes = await tryExec("python", py);
    if (pyRes?.code === 0) return pyRes;
  }
  return tryExec("python3", py);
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
        .child(div().h_full().rounded(3).bg(color).w(`${pctLeft > 0 ? Math.max(2, Math.round(pctLeft)) : 0}%`))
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
              .on_click((_e, cx) => cx.open_url(url))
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
    return div().p(12).rounded(8).bg(fade(t.ansi1, "18")).border_1().border_color(t.ansi1).text_size(11.5).text_color(t.ansi1)
      .child(`Plan quotas error: ${state.error}`);
  }
  const providers = state.data?.providers ?? [];
  if (!providers.length) {
    return div().p(12).rounded(8).bg(t.surface).border_1().border_color(t.border).text_size(12).text_color(t.dim)
      .child(state.loading ? "Checking live plan quotas…" : "No agents found on this machine.");
  }
  const rows = [];
  for (let i = 0; i < providers.length; i += 2) {
    const pair = providers.slice(i, i + 2);
    rows.push(
      h_flex().w_full().gap(10).items_stretch()
        .children(pair.map(p => renderCard(p, t)))
        .when(pair.length === 1, el => el.child(div().flex_1().min_w(0)))
    );
  }
  return v_flex().w_full().gap(10).children(rows);
}
