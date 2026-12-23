import { Navigation } from "./keyboard.js";
// Session Reader for Memex. Unofficial: Memex is by nicosuave (github.com/nicosuave/memex).
// Native Herdr browser: fast mouse-driven search, project & agent filters,
// formatted conversation reader, and 1-click session resume.
import { View, div, svg, image } from "gpui-kit";
import { ScrollHandle, v_flex, h_flex, InputState, Input, TextView } from "gpui-base";
import { spaces, machines, exec, run, theme, window, settings, shared, checking } from "herdr";

// Some themes already have see-through colors (#rrggbbaa); leave those as they are.
const fade = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);

const MEMEX_BIN = "memex";
const memexBin = () => shared("memex.bin") || MEMEX_BIN;
const wslPrefix = () => {
  const distro = shared("memex.wslDistro");
  return distro ? ["wsl.exe", "-d", String(distro), "--"] : ["wsl.exe", "--"];
};
const SOURCES = [
  { id: "all", label: "All" },
  { id: "claude", label: "Claude", icon: "icons/claude.svg" },
  { id: "codex", label: "Codex", icon: "icons/codex.svg" },
  { id: "antigravity", label: "Antigravity", icon: "icons/antigravity.svg" },
  { id: "kimi", label: "Kimi", icon: "icons/kimi.svg" },
];

const AGENT_ICON = {
  claude: "icons/claude.svg",
  codex: "icons/codex.svg",
  antigravity: "icons/antigravity.svg",
  kimi: "icons/kimi.svg",
  opencode: "icons/opencode.svg",
  copilot: "icons/copilot.svg",
  pi: "icons/pi.svg",
};

function targetMachine() {
  const active = spaces().find(s => s.active);
  if (active?.machine) return active.machine;
  const anyRemote = spaces().find(s => s.machine)?.machine;
  if (anyRemote) return anyRemote;
  return machines().find(m => m.state === "connected")?.name ?? null;
}

async function runMemex(args, on) {
  const bin = memexBin();
  const full = ["--non-interactive", "--no-update-check", ...args];
  const posixSh = ["sh", "-c", 'export PATH="$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; exec "$0" "$@"', bin, ...full];
  if (on) return exec(posixSh[0], posixSh.slice(1), { on });
  if (window()?.platform === "windows" && !settings().wsl) {
    const direct = await exec(bin, full).catch(() => null);
    if (direct?.code === 0) return direct;
    const wsl = wslPrefix();
    return exec(wsl[0], [...wsl.slice(1), ...posixSh]);
  }
  return exec(posixSh[0], posixSh.slice(1));
}

function timeAgo(isoOrMs) {
  if (!isoOrMs) return "";
  const ms = typeof isoOrMs === "number" ? isoOrMs : Date.parse(isoOrMs);
  if (!ms || Number.isNaN(ms)) return "";
  const m = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d}d ago` : new Date(ms).toLocaleDateString();
}

export default class MemexView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.lists = {projects:ScrollHandle.new(), sessions:ScrollHandle.new(), reader:ScrollHandle.new()};
    this.nav = new Navigation(cx,"Session Reader","/ Search · Tab Sections · Arrows Move · Enter Select · C Copy turn",{
      handle:this.handle, page:true, typing:()=>this.typing,
      key:(key,row,ctx,mods)=>{
        if (key==="/") this.searchInput.focus();
        else if (key==="escape" && this.showOpenIn) {
          this.showOpenIn=false;
          this.nav.select("mx-open-in");
        } else if (key==="c" && row?.section==="reader") {
          ctx.write_to_clipboard(this.turns[row.index]?.text || "");
          this.copied=row.index;
        } else if (key==="tab") {
          const sections=[...new Set(this.nav.rows.map(r=>r.section))];
          const at=sections.indexOf(row?.section);
          const next=sections[(at+sections.length+(mods.shift?-1:1))%sections.length];
          this.nav.select(this.nav.rows.find(r=>r.section===next)?.id);
        } else return false;
        return true;
      }
    });
    this.sourceFilter = "all";
    this.projectFilter = null;
    this.query = "";
    this.typing = false;
    this.projects = [];
    this.sessions = [];
    this.searchHits = null; // null when browsing sessions, array when searching
    this.selected = null; // session object
    this.turns = [];
    this.loadingList = false;
    this.loadingSession = false;
    this.indexing = false;
    this.error = null;
    this.copied = null;
    this.showOpenIn = false;
    this.expandedTurns = new Set();

    this.searchInput = InputState.new({ placeholder: "Search prompts, code, decisions… (Enter)" });
    this.searchInput.on("change", (_e, cx) => {
      const val = this.searchInput.value();
      this.query = val;
      if (!val.trim() && this.searchHits !== null) {
        this.searchHits = null;
        this.loadList(cx);
      } else {
        cx.notify();
      }
    });
    this.searchInput.on("submit", (_e, cx) => {
      this.searchInput.blur();
      this.handle.focus();
      this.nav.id=null;
      if (this.query.trim()) this.executeSearch(cx);
      else { this.searchHits = null; this.loadList(cx); }
    });
    this.searchInput.on("focus", (_e, cx) => { this.typing = true; cx.notify(); });
    this.searchInput.on("blur", (_e, cx) => { this.typing = false; cx.notify(); });

    if (checking()) return;
    this.loadProjects(cx);
    this.loadList(cx);
  }

  loadProjects(cx) {
    const on = targetMachine();
    cx.spawn(async cx => {
      try {
        const r = await runMemex(["projects", "--format", "json"], on);
        if (r.code === 0) this.projects = JSON.parse(r.stdout || "[]");
      } catch {}
      cx.notify();
    });
  }

  loadList(cx) {
    const on = targetMachine();
    this.loadingList = true;
    this.error = null;
    const args = ["sessions", "--limit", "50", "--format", "json"];
    if (this.sourceFilter !== "all") args.push("--source", this.sourceFilter);
    if (this.projectFilter) args.push("--project", this.projectFilter);
    cx.spawn(async cx => {
      try {
        const r = await runMemex(args, on);
        if (r.code !== 0) throw new Error((r.stderr || r.stdout || "Failed to list sessions").trim());
        const list = JSON.parse(r.stdout || "[]");
        this.sessions = list;
        if (!this.selected && list.length) this.selectSession(list[0], cx);
      } catch (e) {
        this.error = String(e.message ?? e);
      } finally {
        this.loadingList = false;
        cx.notify();
      }
    });
    cx.notify();
  }

  executeSearch(cx) {
    const q = this.query.trim();
    if (!q) return;
    const on = targetMachine();
    this.loadingList = true;
    this.error = null;
    const args = ["search", q, "--content", "all", "--limit", "40", "--unique-session", "--format", "json"];
    if (this.sourceFilter !== "all") args.push("--source", this.sourceFilter);
    if (this.projectFilter) args.push("--project", this.projectFilter);
    cx.spawn(async cx => {
      try {
        const r = await runMemex(args, on);
        if (r.code !== 0) throw new Error((r.stderr || r.stdout || "Search failed").trim());
        this.searchHits = JSON.parse(r.stdout || "[]");
        if (this.searchHits.length) {
          this.selectSession({
            session_id: this.searchHits[0].session_id,
            source: this.searchHits[0].source,
            project: this.searchHits[0].project,
            last_at: this.searchHits[0].ts,
            label: this.searchHits[0].snippet,
            source_path: this.searchHits[0].source_path,
          }, cx);
        }
      } catch (e) {
        this.error = String(e.message ?? e);
      } finally {
        this.loadingList = false;
        cx.notify();
      }
    });
    cx.notify();
  }

  selectSession(sess, cx) {
    if (!sess?.session_id) return;
    this.selected = sess;
    this.turns = [];
    this.expandedTurns.clear();
    this.loadingSession = true;
    const on = targetMachine();
    const id = sess.session_id;
    cx.spawn(async cx => {
      try {
        // Also fetch full session metadata if coming from search hit (for resume_cmd)
        const [metaRes, recRes] = await Promise.all([
          sess.resume_cmd ? Promise.resolve(null) : runMemex(["sessions", "--session-id", id, "--limit", "1", "--format", "json"], on),
          runMemex(["session", "--limit", "80", "--max-chars", "40000", "--format", "json", "--", id], on),
        ]);
        if (this.selected?.session_id !== id) return;
        if (metaRes?.code === 0) {
          const full = JSON.parse(metaRes.stdout || "[]")[0];
          if (full) this.selected = { ...sess, ...full };
        }
        if (recRes.code === 0) {
          const rows = JSON.parse(recRes.stdout || "[]");
          this.turns = rows
            .map(r => r.record ?? r)
            .filter(r => (r.role === "user" || r.role === "assistant") && String(r.text ?? "").trim());
        }
      } catch {}
      finally {
        if (this.selected?.session_id === id) this.loadingSession = false;
        cx.notify();
      }
    });
    cx.notify();
  }

  reindex(cx) {
    if (this.indexing) return;
    this.indexing = true;
    const on = targetMachine();
    cx.spawn(async cx => {
      try {
        await runMemex(["index"], on);
        this.loadProjects(cx);
        if (this.searchHits !== null && this.query.trim()) this.executeSearch(cx);
        else this.loadList(cx);
      } catch {}
      finally {
        this.indexing = false;
        cx.notify();
      }
    });
    cx.notify();
  }

  openTui() {
    const bin = memexBin();
    const space = spaces().find(s => s.active);
    const useWsl = !space?.machine && window()?.platform === "windows" && !settings().wsl;
    const shCmd = ["sh", "-lc", `export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"; exec '${bin.replace(/'/g, "'\\''")}'`];
    const argv = useWsl ? [...wslPrefix(), ...shCmd] : shCmd;
    run("tab.new", { name: "Memex TUI", argv });
  }

  resumeSelected() {
    const cmd = this.selected?.resume_cmd;
    if (!cmd) return;
    const space = spaces().find(s => s.active);
    const useWsl = !space?.machine && window()?.platform === "windows" && !settings().wsl;
    const argv = useWsl ? [...wslPrefix(), "sh", "-lc", cmd] : ["sh", "-lc", cmd];
    run("tab.new", { name: this.selected.project || "Resumed", argv });
  }

  openInAgent(target) {
    const sel = this.selected;
    if (!sel?.session_id) return;
    const bin = memexBin();
    this.showOpenIn = false;
    if (sel.source === target && sel.resume_cmd) {
      this.resumeSelected();
      return;
    }
    const sid = sel.session_id.replace(/[^A-Za-z0-9_.:-]/g, "");
    const src = (sel.source || "").replace(/[^A-Za-z0-9_-]/g, "");
    const cwd = (sel.resume_cwd || "~").replace(/'/g, "'\\''");
    const pathInit = `export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"; cd '${cwd}' 2>/dev/null || true`;
    let script;
    if (target === "claude" || target === "codex") {
      const srcFlag = src ? `--source '${src}'` : "";
      const launch = target === "claude" ? 'exec claude --resume "$nid"' : 'exec codex resume "$nid"';
      script = `${pathInit}; out=$('${bin}' transfer --non-interactive --no-update-check ${srcFlag} --to ${target} --turns 60 -- '${sid}'); printf '%s\\n' "$out"; nid=$(printf '%s\\n' "$out" | sed -n 's|.*/\\([0-9a-fA-F-]\\{8,\\}\\)\\.jsonl.*|\\1|p' | head -n 1); if [ -n "$nid" ]; then ${launch}; else exec ${target}; fi`;
    } else if (target === "antigravity") {
      const ctxFile = `/tmp/memex-ctx-${sid.slice(0, 12)}.md`;
      script = `${pathInit}; '${bin}' session --non-interactive --no-update-check --limit 50 --max-chars 24000 --format text -- '${sid}' > '${ctxFile}'; exec agy -i 'Read ${ctxFile} for prior session context and summarize where we left off so we can continue.'`;
    } else {
      const ctxFile = `/tmp/memex-ctx-${sid.slice(0, 12)}.md`;
      script = `${pathInit}; '${bin}' session --non-interactive --no-update-check --limit 50 --max-chars 24000 --format text -- '${sid}' > '${ctxFile}'; printf 'Saved session context to %s\\n' '${ctxFile}'; exec kimi`;
    }
    const space = spaces().find(s => s.active);
    const useWsl = !space?.machine && window()?.platform === "windows" && !settings().wsl;
    const argv = useWsl ? [...wslPrefix(), "sh", "-lc", script] : ["sh", "-lc", script];
    run("tab.new", { name: `${sel.project || "Session"} · ${target}`, argv });
  }

  renderAgentBadge(source, t) {
    const ic = AGENT_ICON[source];
    return h_flex().size(20).flex_none().rounded(5).bg(t.raised).items_center().justify_center()
      .when(Boolean(ic), el => el.child(image(ic).w(13).h(13).flex_none()))
      .when(!ic, el => el.child(div().text_size(9.5).font_bold().text_color(t.muted).child((source || "?")[0].toUpperCase())));
  }

  renderLeftRail(t, cx) {
    const totalSessions = this.projects.reduce((n, p) => n + (p.session_count || 0), 0);
    return v_flex().w(205).flex_none().h_full().bg(t.chrome).border_r(1).border_color(t.border).p(10).gap(12)
      .child(
        v_flex().gap(4)
          .child(div().px(6).text_size(10.5).font_semibold().text_color(t.dim).child("AGENTS"))
          .children(SOURCES.map(s => {
            const on = this.sourceFilter === s.id;
            return h_flex().id(`mx-src-${s.id}`).h(27).px(8).gap(8).items_center().rounded(6).cursor_pointer()
              .when(on, el => el.bg(t.selected)).hover(st => st.bg(t.hover))
              .when(true,el=>this.nav.control(el,`mx-src-${s.id}`,(_e, cx) => {
                this.sourceFilter = s.id;
                if (this.searchHits !== null && this.query.trim()) this.executeSearch(cx);
                else this.loadList(cx);
              },{section:"sources",index:-1}))
              .when(Boolean(s.icon), el => el.child(image(s.icon).w(13).h(13).flex_none()))
              .when(!s.icon, el => el.child(div().size(6).rounded(3).bg(on ? t.accent : t.dim)))
              .child(div().flex_1().text_size(12).text_color(on ? t.foreground : t.muted).child(s.label));
          }))
      )
      .child(
        v_flex().flex_1().min_h(0).gap(4)
          .child(div().px(6).text_size(10.5).font_semibold().text_color(t.dim).child("PROJECTS"))
          .child(
            v_flex().id("mx-projects").track_scroll(this.lists.projects).flex_1().min_h(0).overflow_y_scrollbar().gap(2)
              .child(
                h_flex().id("mx-proj-all").h(27).flex_none().px(8).gap(6).items_center().rounded(6).cursor_pointer()
                  .when(this.projectFilter === null, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
                  .when(true,el=>this.nav.control(el,"mx-proj-all",(_e, cx) => {
                    this.projectFilter = null;
                    if (this.searchHits !== null && this.query.trim()) this.executeSearch(cx);
                    else this.loadList(cx);
                  },{section:"projects",index:0,scroll:this.lists.projects}))
                  .child(div().flex_1().truncate().text_size(12).text_color(this.projectFilter === null ? t.accent : t.foreground).child("All projects"))
                  .child(div().text_size(10.5).text_color(t.dim).child(String(totalSessions)))
              )
              .children(this.projects.map((p,projectIndex) => {
                const on = this.projectFilter === p.project;
                return h_flex().id(`mx-proj-${p.project}`).h(27).flex_none().px(8).gap(6).items_center().rounded(6).cursor_pointer()
                  .when(on, el => el.bg(t.selected)).hover(s => s.bg(t.hover))
                  .when(true,el=>this.nav.control(el,`mx-proj-${p.project}`,(_e, cx) => {
                    this.projectFilter = p.project;
                    if (this.searchHits !== null && this.query.trim()) this.executeSearch(cx);
                    else this.loadList(cx);
                  },{section:"projects",index:projectIndex+1,scroll:this.lists.projects}))
                  .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(on ? t.accent : t.muted).child(p.project))
                  .child(div().px(5).py(0.5).rounded(4).bg(t.raised).text_size(10).text_color(t.dim).child(String(p.session_count)));
              }))
          )
      );
  }

  renderMiddleList(t, cx) {
    const items = this.searchHits !== null
      ? this.searchHits.map(h => ({
          session_id: h.session_id,
          source: h.source,
          project: h.project,
          last_at: h.ts,
          label: (h.snippet || "").replace(/\s+/g, " ").trim(),
          source_path: h.source_path,
          isHit: true,
        }))
      : this.sessions;

    return v_flex().w(330).flex_none().h_full().bg(t.surface).border_r(1).border_color(t.border)
      .child(
        h_flex().h(36).flex_none().px(12).items_center().justify_between().border_b(1).border_color(t.border)
          .child(div().text_size(11.5).font_semibold().text_color(t.muted).child(
            this.searchHits !== null ? `Search Results (${items.length})` : `Recent Sessions (${items.length})`
          ))
          .when(this.searchHits !== null, el =>
            el.child(
              div().id("mx-clear-search").px(6).py(1).rounded(4).cursor_pointer().bg(t.raised).text_size(10.5).text_color(t.accent)
                .when(true,el=>this.nav.control(el,"mx-clear-search",(_e, cx) => { this.query = ""; this.searchInput.set_value(""); this.searchHits = null; this.loadList(cx); },{section:"toolbar",index:-1}))
                .child("Clear")
            )
          )
      )
      .child(
        v_flex().id("mx-session-list").track_scroll(this.lists.sessions).flex_1().min_h(0).overflow_y_scrollbar().p(6).gap(4)
          .when(this.loadingList, el => el.child(div().p(10).text_size(12).text_color(t.dim).child("Loading…")))
          .when(!this.loadingList && !items.length, el =>
            el.child(div().p(10).text_size(12).text_color(t.dim).child("No matching sessions found."))
          )
          .children(items.map((s, idx) => {
            const on = this.selected?.session_id === s.session_id;
            const summary = (s.label || "Untitled session").replace(/\s+/g, " ").trim();
            return v_flex().id(`mx-sess-${s.session_id}-${idx}`).flex_none().p(9).gap(5).rounded(8).cursor_pointer()
              .border_1().border_color(on ? fade(t.accent, "88") : t.border)
              .bg(on ? t.selected : t.background)
              .hover(st => st.bg(on ? t.selected : t.hover))
              .when(true,el=>this.nav.control(el,`session-${s.session_id}-${s.isHit?idx:""}`,(_e, cx) => this.selectSession(s, cx),{section:"sessions",index:idx,scroll:this.lists.sessions}))
              .child(
                h_flex().gap(7).items_center()
                  .child(this.renderAgentBadge(s.source, t))
                  .child(div().px(5).py(0.5).rounded(4).bg(t.raised).text_size(10.5).text_color(t.accent).truncate().max_w(130).child(s.project || "workspace"))
                  .child(div().flex_1())
                  .child(div().text_size(10.5).text_color(t.dim).child(timeAgo(s.last_at)))
              )
              .child(
                div().text_size(12).text_color(on ? t.foreground : t.muted).truncate().child(summary.slice(0, 95))
              )
              .when(Boolean(s.message_count), el =>
                el.child(div().text_size(10).text_color(t.dim).child(`${s.message_count} records`))
              );
          }))
      );
  }

  renderReader(t, cx) {
    const sel = this.selected;
    if (!sel) {
      return v_flex().flex_1().h_full().items_center().justify_center().text_color(t.dim).child("Select a session to read its history");
    }
    return v_flex().flex_1().min_w(0).h_full().bg(t.background)
      .child(
        h_flex().h(44).flex_none().px(16).gap(10).items_center().border_b(1).border_color(t.border).bg(t.surface)
          .child(this.renderAgentBadge(sel.source, t))
          .child(
            v_flex().flex_1().min_w(0)
              .child(div().text_size(12.5).font_semibold().text_color(t.foreground).truncate().child(sel.project || sel.source || "Session"))
              .child(div().text_size(10.5).text_color(t.dim).truncate().child(sel.resume_cwd || sel.session_id))
          )
          .when(Boolean(sel.resume_cmd), el =>
            el.child(
              div().id("mx-copy-cmd").px(8).h(26).flex().items_center().rounded(6).cursor_pointer()
                .bg(t.raised).border_1().border_color(t.border).text_size(11).text_color(t.muted)
                .hover(s => s.bg(t.hover).text_color(t.foreground))
                .when(true,el=>this.nav.control(el,"mx-copy-cmd",(_e, cx) => { cx.write_to_clipboard(sel.resume_cmd); this.copied = "cmd"; cx.notify(); },{section:"actions",index:-1}))
                .child(this.copied === "cmd" ? "Copied!" : "Copy cmd")
            ).child(
              div().id("mx-resume").px(10).h(26).flex().items_center().rounded(6).cursor_pointer()
                .bg(t.solid).text_color(t.solid_foreground).text_size(11.5).font_medium()
                .hover(s => s.opacity(0.9))
                .when(true,el=>this.nav.control(el,"mx-resume",() => this.resumeSelected(),{section:"actions",index:-1}))
                .child("▶ Resume")
            )
          )
          .child(
            div().id("mx-open-in").px(9).h(26).flex().items_center().rounded(6).cursor_pointer()
              .bg(this.showOpenIn ? t.selected : t.raised).border_1().border_color(this.showOpenIn ? t.accent : t.border)
              .text_size(11).text_color(this.showOpenIn ? t.accent : t.foreground)
              .hover(s => s.bg(t.hover).border_color(t.accent))
              .when(true,el=>this.nav.control(el,"mx-open-in",(_e, cx) => { this.showOpenIn = !this.showOpenIn; cx.notify(); },{section:"actions",index:-1}))
              .child("⇄ Open in ⌄")
          )
      )
      .when(this.showOpenIn, el =>
        el.child(
          h_flex().h(36).flex_none().px(16).gap(8).items_center().bg(t.chrome).border_b(1).border_color(t.border)
            .child(div().text_size(11).text_color(t.dim).child("Transfer & open session in:"))
            .children(SOURCES.filter(s => s.id !== "all").map(s =>
              h_flex().id(`mx-target-${s.id}`).h(24).px(8).gap(6).items_center().rounded(5).cursor_pointer()
                .bg(t.raised).border_1().border_color(t.border).hover(st => st.bg(t.hover).border_color(t.accent))
                .when(true,el=>this.nav.control(el,`mx-target-${s.id}`,(_e, cx) => { this.openInAgent(s.id); cx.notify(); },{section:"targets",index:-1}))
                .when(Boolean(s.icon), ic => ic.child(image(s.icon).w(12).h(12).flex_none()))
                .child(div().text_size(11.5).text_color(t.foreground).child(s.label))
            ))
        )
      )
      .child(
        v_flex().id("mx-turns").track_scroll(this.lists.reader).flex_1().min_h(0).overflow_y_scrollbar().p(16).gap(10)
          .when(this.loadingSession, el => el.child(div().text_size(12).text_color(t.dim).child("Loading conversation…")))
          .when(!this.loadingSession && !this.turns.length, el =>
            el.child(div().text_size(12).text_color(t.dim).child("No user/assistant text turns in the first page."))
          )
          .children(this.turns.map((turn, i) => {
            const isUser = turn.role === "user";
            const text = String(turn.text ?? "").trim();
            const turnKey = `${sel.session_id}-${i}`;
            const isLong = text.length > 2400;
            const expanded = this.expandedTurns.has(turnKey);
            const shown = isLong && !expanded ? text.slice(0, 2400) + "\n\n*… (truncated)*" : text;
            const id="turn-"+turnKey;
            this.nav.add(id,()=>{
              if (!isLong) return;
              if (!this.expandedTurns.delete(turnKey)) this.expandedTurns.add(turnKey);
            },{section:"reader",index:i,scroll:this.lists.reader});
            return v_flex().id(`mx-turn-${i}`).flex_none().p(12).gap(8).rounded(9)
              .bg(isUser ? t.selected : t.surface)
              .border_1().border_color(isUser ? fade(t.accent, "55") : t.border).when(true,el=>this.nav.mark(el,id))
              .child(
                h_flex().items_center().justify_between().gap(8)
                  .child(div().text_size(10.5).font_semibold().text_color(isUser ? t.accent : t.muted).child(isUser ? "YOU" : (sel.source || "AGENT").toUpperCase()))
                  .child(
                    h_flex().items_center().gap(6)
                      .when(isLong, el =>
                        el.child(
                          div().id(`mx-exp-${i}`).px(6).py(1).rounded(4).cursor_pointer().text_size(10).text_color(t.accent)
                            .hover(s => s.bg(t.raised))
                            .on_click((_e, cx) => {
                              expanded ? this.expandedTurns.delete(turnKey) : this.expandedTurns.add(turnKey);
                              cx.notify();
                            })
                            .child(expanded ? "Show less" : `Expand (${Math.round(text.length / 1000)}k chars)`)
                        )
                      )
                      .child(
                        div().id(`mx-cp-${i}`).px(6).py(1).rounded(4).cursor_pointer().text_size(10).text_color(t.dim)
                          .hover(s => s.bg(t.raised).text_color(t.foreground))
                          .on_click((_e, cx) => { cx.write_to_clipboard(text); this.copied = i; cx.notify(); })
                          .child(this.copied === i ? "Copied" : "Copy")
                      )
                  )
              )
              .child(
                TextView.markdown(`mx-md-${turnKey}-${expanded ? "full" : "cut"}`, shown)
                  .raw_html(false)
                  .selectable(true)
              );
          }))
      );
  }

  render(cx) {
    const t = theme();
    this.nav.begin();
    const root=v_flex().id("memex-root").size_full().min_h(0).bg(t.background).text_color(t.foreground).text_size(13).track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape" && this.typing) { this.typing = false; this.searchInput.blur(); this.handle.focus(); cx.stop_propagation(); cx.notify(); }
        else this.nav.key(e,cx);
      })
      .child(
        h_flex().h(46).flex_none().px(14).gap(10).items_center().bg(t.chrome).border_b(1).border_color(t.border)
          .child(svg("mods/memex/memex.svg").size(16).text_color(t.accent))
          .child(div().font_semibold().text_size(14).child("Session Reader"))
          .child(
            div().id("mx-search-wrap").flex_1().max_w(460).h(30).px(10).flex().items_center().rounded(7).bg(t.background)
              .border_1().border_color(this.typing ? t.accent : t.border).cursor_text()
              .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
              .child(Input.new(this.searchInput).h_full().text_size(12).text_color(t.foreground))
          )
          .child(div().flex_1())
          .when(Boolean(this.error), el => el.child(div().text_size(11).text_color(t.ansi1).truncate().max_w(220).child(this.error)))
          .child(
            div().id("mx-reindex").px(9).h(26).flex().items_center().rounded(6).cursor_pointer()
              .bg(t.raised).border_1().border_color(t.border).text_size(11.5).text_color(t.muted)
              .hover(s => s.bg(t.hover).text_color(t.foreground))
              .when(true,el=>this.nav.control(el,"mx-reindex",(_e, cx) => this.reindex(cx),{section:"toolbar",index:-1}))
              .child(this.indexing ? "Indexing…" : "↻ Index")
          )
          .child(
            div().id("mx-tui").px(9).h(26).flex().items_center().rounded(6).cursor_pointer()
              .bg(t.raised).border_1().border_color(t.border).text_size(11.5).text_color(t.muted)
              .hover(s => s.bg(t.hover).text_color(t.accent))
              .tooltip("Open interactive Memex TUI in terminal")
              .when(true,el=>this.nav.control(el,"mx-tui",() => this.openTui(),{section:"toolbar",index:-1}))
              .child(">_ TUI")
          )
      )
      .child(
        h_flex().flex_1().min_h(0).w_full()
          .child(this.renderLeftRail(t, cx))
          .child(this.renderMiddleList(t, cx))
          .child(this.renderReader(t, cx))
      );
    this.nav.finish(this.nav.rows.find(r=>r.section==="sessions")?.id || "mx-proj-all");
    return root;
  }
}
