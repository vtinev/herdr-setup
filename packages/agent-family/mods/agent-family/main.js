import { Navigation } from "./keyboard.js";
// Modified from Herdr's shipped `agents` mod under the Apache License 2.0:
// Enhanced Agents panel with 2-line Project + Agent cards and live Subagent visualization
// (both Herdr sub-terminals and in-process Claude/Antigravity subagents).

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { keys, agents, terminals, panes, focused, spaces, run, theme, shared, setShared, setAgentOrder, openOverlay, closeOverlay, props, window, layout, checking } from "herdr";
import { edge, glowing } from "./glow.js";
import { scanLiveSubagents } from "./subagents.js";

// Some themes already have see-through colors (#rrggbbaa); leave those as they are.
const fade = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);

const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

function openOverview() {
  const tabs = new Set(spaces().find(s => s.active)?.tabs.map(t => t.id) ?? []);
  const existing = panes().find(p => p.mod === "agent-overview" && tabs.has(p.tab));
  if (existing) run("pane.focus", { pane: existing.pane });
  else run("tab.new", { name: "Agent Overview", mod: "agent-overview" });
}

function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();

function leadPanes(all) {
  const leads = new Map();
  for (const p of all) {
    if (!p.terminal) continue;
    const current = leads.get(p.tab);
    if (!current || (!current.program?.agent && (p.program?.agent || (!current.focused && p.focused)))) leads.set(p.tab, p);
  }
  return leads;
}

function title(tab, l) {
  const prog = l?.program?.name;
  const live = clean(l?.title);
  const path = /^[~/]|^[A-Za-z]:\\/.test((l?.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== (l?.terminal ?? l?.address) && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== l?.program?.key;
  return (tab.name === prog || !tab.named) && telling ? live : tab.name;
}

const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };
const kidStatus = (k, listed) => {
  if (listed.has(k.address)) return listed.get(k.address);
  const s = k.status;
  return s === "error" ? "blocked" : s === "done" ? "idle" : s;
};
const SORTS = [
  { id: "priority", label: "Priority", icon: "clock" },
  { id: "grouped", label: "Grouped by project", icon: "layers" },
];
const sortOf = () => SORTS.find((s) => s.id === shared("agents.sort")) ?? SORTS[1];
const SECTION = { 4: "Needs you", 3: "Done", 2: "Working", 1: "Idle" };
const SECTION_STATUS = { 4: "blocked", 3: "done", 2: "working" };

function projectLabel(cwd, spaceName) {
  const project = cwd?.match(/(?:^|[\\/])projects[\\/]+([^\\/]+)/i)?.[1];
  return project || spaceName?.trim() || "Workspace";
}

function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class AgentFamily extends View {
  init(_props, cx) {
    this.nav = new Navigation(cx,props()?.sortMenu?"Sort agents":"Agents",
      props()?.sortMenu?"↑ ↓ Select · Enter Apply":"↑ ↓ Select · Enter Open · Space Fold · P Pin · S Sort · D Overview",{
      popup:!!props()?.sortMenu, key:(k,row,ctx)=>{
        if (props()?.sortMenu) return false;
        if (k==="p" && row?.agent) run("terminal.pin",{terminal:row.agent.address,pinned:!row.agent.pinned});
        else if (k==="s") this.openSort();
        else if (k==="d") openOverview();
        else if (k==="left" && row?.parent && (!row.fold || this.folded.has(row.id))) this.nav.select(row.parent);
        else if (row?.fold && ["left","right","space"," "].includes(k)) {
          if (k==="left" ? !this.folded.has(row.id) : k==="right" ? this.folded.has(row.id) : true) this.toggleFold(row.id,ctx);
        } else return false;
        return true;
      }
    });
    if (props()?.sortMenu) return;
    try { this.folded = new Set(JSON.parse(localStorage.getItem("folded") ?? "[]")); } catch { this.folded = new Set(); }
    this.inProcessSubs = [];
    this.scanningSubs = false;
    try { this.changed = JSON.parse(localStorage.getItem("changed") ?? "{}"); } catch { this.changed = {}; }
    if (!this.changed || typeof this.changed !== "object" || Array.isArray(this.changed)) this.changed = {};
    try { this.pendingPins = JSON.parse(localStorage.getItem("pins") ?? "[]"); } catch { this.pendingPins = []; }
    if (!Array.isArray(this.pendingPins)) this.pendingPins = [];
    if (!this.pendingPins.length) localStorage.removeItem("pins");
    this.migratingPins = new Set();
    if (checking()) return;
    this.pollSubagents(cx, true);
    cx.timer.every(3500, (tCx) => this.pollSubagents(tCx, false));
    cx.timer.every(30000, (tCx) => tCx.notify());
  }

  pollSubagents(cx, force) {
    if (this.scanningSubs || window()?.visible === false || window()?.active === false) return;
    const anyWorking = agents().some(a => a.status === "working");
    if (!force && !anyWorking && !this.inProcessSubs.length) return;
    this.scanningSubs = true;
    cx.spawn(async (sCx) => {
      try {
        const next = await scanLiveSubagents();
        const changed = JSON.stringify(next) !== JSON.stringify(this.inProcessSubs);
        this.inProcessSubs = next;
        if (changed) sCx.notify();
      } catch {}
      finally {
        this.scanningSubs = false;
      }
    });
  }

  toggleFold(id, cx) {
    if (!this.folded.delete(id)) this.folded.add(id);
    localStorage.setItem("folded", JSON.stringify([...this.folded].slice(-200)));
    cx.notify();
  }

  // Only for agents without Herdr's own `since` (older Herdr, or an older core on another machine).
  track(list, now) {
    let dirty = false;
    for (const a of list) {
      if (a.since != null) continue;
      const s = a.status === "done" ? "idle" : a.status;
      if (this.changed[a.address]?.s === s) continue;
      this.changed[a.address] = { s, at: now };
      dirty = true;
    }
    if (!dirty) return;
    const listed = new Set(list.map((a) => a.address));
    for (const [k, c] of Object.entries(this.changed)) if (!listed.has(k) && now - c.at > 30 * 86400000) delete this.changed[k];
    localStorage.setItem("changed", JSON.stringify(this.changed));
  }

  migratePins(all) {
    const listed = new Map(all.filter((t) => t.state === "live").map((t) => [t.address, t]));
    const pending = this.pendingPins.filter((address) => {
      const terminal = listed.get(address);
      if (!terminal) return true;
      if (terminal.labels?.["herdr.pinned"]) return false;
      if (!this.migratingPins.has(address)) {
        this.migratingPins.add(address);
        run("terminal.pin", { terminal: address, pinned: true });
      }
      return true;
    });
    if (pending.length === this.pendingPins.length) return;
    this.pendingPins = pending;
    if (pending.length) localStorage.setItem("pins", JSON.stringify(pending));
    else localStorage.removeItem("pins");
  }

  since(a) { return a.since ?? this.changed[a.address]?.at ?? 0; }
  rank(a) { return RANK[a.status] ?? 0; }

  openSort() {
    openOverlay({ mod:"agent-family", kind:"popup", width:200, height:140, props:{sortMenu:true} });
  }

  sortMenu(t) {
    const on = sortOf().id;
    const apply=s=>{ setShared("agents.sort",s.id); closeOverlay(props().overlay); };
    this.nav.begin();
    for (const s of SORTS) this.nav.add(s.id,()=>apply(s),{index:-1});
    this.nav.finish(on);
    return v_flex().id("sort-options").when(true,el=>this.nav.bind(el))
      .w_full().p(5).bg(t.popover).text_size(12.8)
      .child(div().px(8).pt(4).pb(6).text_size(11).text_color(t.dim).child("Sort agents"))
      .children(SORTS.map((s) => h_flex()
        .id(`sort-${s.id}`).h(31).px(8).gap(9).rounded(7).items_center().text_color(t.foreground).hover((el) => el.bg(t.hover))
        .when(true,el=>this.nav.mark(el,s.id)).on_click(() => apply(s))
        .child(svg(`mods/workspace-chrome/${s.icon}.svg`).size(14).flex_none().text_color(t.muted))
        .child(div().flex_1().child(s.label))
        .when(s.id === on, (el) => el.child(svg("mods/workspace-chrome/check.svg").size(14).flex_none().text_color(t.accent)))));
  }

  peek(addr) { run("terminal.peek", { terminal: addr }); }

  tree(all, addr, lead = []) {
    const kids = all.filter((k) => k.parent === addr && k.state === "live");
    return kids.flatMap((k, i) => {
      const last = i === kids.length - 1;
      return [
        { t: k, lines: [...lead, last ? "└" : "├"] },
        ...this.tree(all, k.address, [...lead, last ? "" : "│"]),
      ];
    });
  }

  // Match in-process subagents (Claude Task / Antigravity invoke_subagent) to their parent agent card
  matchInProcessSubs(list, paneById) {
    const norm = (p) => (p || "").replace(/\\/g, "/").replace(/\/+$/, "");
    const isHomeOrRoot = (p) => p.split("/").filter(Boolean).length < 2 || /^([A-Za-z]:)?\/(home|Users)\/[^/]+$/i.test(p);
    const byAgent = new Map();
    const unmatched = [];
    for (const sub of this.inProcessSubs) {
      const candidates = list.filter(a => (a.program?.key || a.program?.name || "").toLowerCase().includes(sub.engine));
      const subCwd = norm(sub.cwd);
      let owner = null;
      if (subCwd) {
        let bestScore = 0;
        for (const a of candidates) {
          const cwd = norm(paneById.get(a.pane)?.cwd);
          if (!cwd) continue;
          let score = 0;
          if (subCwd === cwd) score = 100000;
          else if (subCwd.startsWith(cwd + "/") && !isHomeOrRoot(cwd)) score = 1000 + cwd.length;
          else if (cwd.startsWith(subCwd + "/") && !isHomeOrRoot(subCwd)) score = 1000 + subCwd.length;
          if (score && a.status === "working") score += 0.5;
          if (score > bestScore) { bestScore = score; owner = a; }
        }
      } else {
        owner = candidates.find(a => a.status === "working") || (candidates.length === 1 ? candidates[0] : null);
      }
      if (owner) {
        if (!byAgent.has(owner.address)) byAgent.set(owner.address, []);
        byAgent.get(owner.address).push(sub);
      } else {
        unmatched.push(sub);
      }
    }
    return { byAgent, unmatched };
  }

  // Rich 2-line card for a Herdr sub-terminal
  subRow(t, s, shown, compact) {
    const k = s.t;
    const st = kidStatus(k, this.listed);
    const pic = icon(k.program, 12, t.foreground);
    const on = k.address === shown;
    const taskTitle = k.name || k.template || clean(k.title) || k.program?.name || k.address;
    const liveAction = clean(k.title);
    const detail = liveAction && liveAction !== taskTitle ? `▸ ${liveAction}` : (k.cwd ? k.cwd.split("/").slice(-2).join("/") : "sub-terminal");

    return h_flex()
      .id(`sub-${k.address}`).pl(18).pr(7).py(4).mb(2).rounded(7).flex_none().gap(6).items_center()
      .bg(on ? t.selected : fade(t.background, "aa"))
      .border_1().border_color(on ? fade(t.accent, "55") : fade(t.border, "66"))
      .cursor_pointer().hover((el) => el.bg(t.hover))
      .on_click(() => (this.listed.has(k.address) ? run("pane.focus", { terminal: k.address }) : this.peek(k.address)))
      .child(div().text_size(11).text_color(t.dim).child(s.lines.at(-1) || "├"))
      .when(Boolean(pic), el => el.child(pic))
      .child(
        v_flex().flex_1().min_w(0).gap(0.5)
          .child(div().text_size(11.3).font_medium().truncate().text_color(on ? t.foreground : t.muted).child(taskTitle))
          .child(div().text_size(10).truncate().text_color(st === "working" ? t.accent : t.dim).child(detail))
      )
      .child(this.status(t, { status: st }, compact));
  }

  // Rich 2-line card for an in-process subagent (Claude Code Task / Antigravity subagent)
  inProcessSubRow(t, sub, isLast, parentPane) {
    const working = sub.status === "working";
    return h_flex()
      .id(`ipsub-${sub.id}`).pl(18).pr(7).py(4).mb(2).rounded(7).flex_none().gap(6).items_center()
      .bg(fade(t.background, "aa"))
      .border_1().border_color(working ? fade(t.accent, "44") : fade(t.border, "66"))
      .when(Boolean(parentPane), el => el.cursor_pointer().hover(s => s.bg(t.hover)).on_click(() => run("pane.focus", { pane: parentPane })))
      .child(div().text_size(11).text_color(t.dim).child(isLast ? "└" : "├"))
      .child(
        v_flex().flex_1().min_w(0).gap(1)
          .child(
            h_flex().gap(5).items_center().min_w(0)
              .child(div().flex_1().min_w(0).truncate().text_size(11.3).font_medium().text_color(working ? t.foreground : t.muted).child(sub.title))
              .when(Boolean(sub.model), el =>
                el.child(div().px(4).py(0.5).rounded(3).bg(t.raised).text_size(9.5).text_color(t.dim).child(sub.model))
              )
          )
          .child(
            div().text_size(10).truncate().text_color(working ? t.accent : t.dim).child(`▸ ${sub.action}`)
          )
      )
      .child(this.status(t, { status: sub.status }, true));
  }

  status(t, a, compact = false) {
    const color = t[a.status] ?? t.dim;
    if (a.status === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900);
    if (a.status === "blocked" && compact) return div().size(14).flex_none().rounded(4).bg(fade(t.blocked, "26")).text_size(10).font_bold().text_color(t.blocked).flex().items_center().justify_center().child("!");
    if (a.status === "blocked") return div().flex_none().px(5).h(16).rounded(4).bg(fade(t.blocked, "26")).text_size(10).font_semibold().text_color(t.blocked).flex().items_center().child("Needs you");
    if (a.status === "idle") return div().size(7).mx(2).flex_none().rounded(4).border(1.5).border_color(t.idle ?? t.dim);
    return div().size(7).mx(2).flex_none().rounded(4).bg(a.status === "done" ? color : "#00000000");
  }

  render(cx) {
    const t = theme();
    if (props()?.sortMenu) return this.sortMenu(t);
    const collapsed = narrow();
    const sort = sortOf();
    let list = agents();
    this.listed = new Map(list.map((a) => [a.address, a.status]));
    const all = terminals();
    const allPanes = panes();
    const paneById = new Map(allPanes.map(p => [p.pane, p]));
    this.migratePins(all);
    const shown = focused()?.agent;
    const now = Date.now();
    this.track(list, now);

    const nested = new Set(collapsed ? [] : list.flatMap((a) => this.tree(all, a.address).map((s) => s.t.address)));
    list = list.filter((a) => a.pinned || !nested.has(a.address));
    const tabCounts = new Map();
    for (const a of list) tabCounts.set(a.tab, (tabCounts.get(a.tab) ?? 0) + 1);
    const byPriority = sort.id === "priority";
    const kidRank = (k) => { const s = kidStatus(k, this.listed); return RANK[s === "done" ? "idle" : s] ?? 0; };
    const urgency = new Map(list.map((a) => [a.address, Math.max(this.rank(a), ...this.tree(all, a.address).map((s) => kidRank(s.t)))]));
    const rankOf = (a) => urgency.get(a.address);
    if (byPriority) list = [...list].sort((x, y) => rankOf(y) - rankOf(x) || this.since(y) - this.since(x) || y.seq - x.seq);
    const pinned = list.filter((a) => a.pinned);
    const rest = list.filter((a) => !a.pinned);
    list = [...pinned, ...rest];


    const { byAgent: inProcByAgent, unmatched: orphanSubs } = this.matchInProcessSubs(list, paneById);
    const activeSubCount = list.reduce((n, a) => {
      const termKids = this.tree(all, a.address).filter(s => kidStatus(s.t, this.listed) === "working").length;
      const procKids = (inProcByAgent.get(a.address) ?? []).filter(s => s.status === "working").length;
      return n + termKids + procKids;
    }, orphanSubs.filter(s => s.status === "working").length);
    if (!checking() && this.lastActiveSubCount !== activeSubCount) {
      this.lastActiveSubCount = activeSubCount;
      setShared("agents-plus.activeSubs", activeSubCount);
    }

    const spaceColors = shared("space.colors") ?? {};
    const spaceColorOf = (spaceId) => {
      const c = spaceColors[spaceId] ?? "ansi6";
      return c.startsWith("#") ? c : (MARK[c] ?? t[c] ?? t.accent);
    };

    const leads = leadPanes(allPanes);
    const tabs = new Map(spaces().flatMap(s => s.tabs).map(tab => [tab.id, tab]));
    const labels = new Map(list.map(a => {
      const tab = tabs.get(a.tab);
      const many = tabCounts.get(a.tab) > 1;
      return [a.address, tab ? title(many ? { ...tab, named: false } : tab, many ? a : leads.get(a.tab)) : (a.title || a.program?.name || "")];
    }));
    const label = (a) => labels.get(a.address);

    const shut = (a, subs) => this.folded.has(a.address) && !subs.some(s => kidStatus(s.t, this.listed) === "blocked");
    const fold = (a, subs, totalCount, anySubWorking) => {
      const open = !shut(a, subs);
      return div()
        .id(`fold-${a.address}`).h(16).px(4).gap(3).flex().items_center().rounded(4).text_size(10)
        .bg(anySubWorking ? fade(t.accent, "22") : t.raised)
        .text_color(anySubWorking ? t.accent : t.muted)
        .cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
        .on_click((_e, cx) => { cx.stop_propagation(); this.toggleFold(a.address, cx); })
        .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(9).flex_none())
        .child(`${totalCount} sub${totalCount === 1 ? "" : "s"}`);
    };

    const avatars = shared("space.avatars") ?? {};
    const row = (a, i, subs = [], procSubs = []) => {
      const pic = icon(a.program, collapsed ? 9 : 11, t.foreground);
      const agentName = a.program?.name || "Agent";
      const projectName = projectLabel(paneById.get(a.pane)?.cwd, a.space_name);
      const tabTitle = label(a);
      const chatTitle = tabTitle && tabTitle !== agentName && !/^\d+$/.test(tabTitle)
        ? tabTitle : "Untitled chat";
      const space = a.space_name?.trim();
      const avatar = projectName.toLowerCase() === space?.toLowerCase() ? avatars[a.space] : null;
      const tile = h_flex().relative().size(collapsed ? 20 : 26).rounded(6).items_center().justify_center()
        .bg(avatar?.path ? t.raised : spaceColorOf(a.space))
        .child(avatar?.path
          ? image(avatar.path).w(collapsed ? 16 : 21).h(collapsed ? 16 : 21)
          : div().font_bold().text_size(collapsed ? 11 : 14).text_color("#ffffff")
              .child(avatar?.glyph || [...projectName][0].toUpperCase()))
        .when(Boolean(pic), el => el.child(
          h_flex().absolute().bottom(-3).size(collapsed ? 12 : 15).rounded(5)
            .when(collapsed, badge => badge.left(-3))
            .when(!collapsed, badge => badge.right(-3))
            .bg(t.chrome).items_center().justify_center().child(pic)
        ));
      const context = space && space !== projectName ? `${projectName} · ${space}` : projectName;
      const tip = `${tabTitle || chatTitle} · ${context} · ${agentName} (${a.status})`;
      if (collapsed) {
        const hasBadge = a.status === "working" || a.status === "blocked" || a.status === "done";
        return h_flex()
          .id(`ag-${a.address}`).relative().w(32).h(30).mx(6).rounded(7).flex_none().items_center().justify_center().cursor_pointer()
          .tooltip(`${i + 1}. ${tip}`)
          .when(a.focused, (el) => el.bg(t.selected).border_1().border_color(fade(t.accent, "66")))
          .when(!a.focused, (el) => el.hover((s) => s.bg(t.hover)))
          .on_click(() => run("pane.focus", { pane: a.pane }))
          .child(tile)
          .when(hasBadge && glowing(), el => el.child(svg("mods/agent-family/glow-dot.svg").absolute().size(28).right(-9.5).bottom(-9.5).text_color(t[a.status] ?? t.accent)))
          .when(hasBadge, el => el.child(
            div().absolute().right(1).bottom(1).size(7).rounded(4).border_1().border_color(t.chrome).bg(t[a.status] ?? t.accent)
          ));
      }

      const when = this.since(a);
      const idle = a.status === "idle" && !a.focused;
      const isPinned = a.pinned;
      const dotColor = spaceColorOf(a.space);
      const totalSubs = subs.length + procSubs.length;
      const anySubWorking = subs.some(s => kidStatus(s.t, this.listed) === "working") || procSubs.some(s => s.status === "working");

      const pin = div()
        .id(`pin-${a.address}`).flex_none().p(2).rounded(4).text_color(t.dim).cursor_pointer()
        .hover((s) => s.bg(t.raised).text_color(t.accent))
        .tooltip(isPinned ? "Unpin" : "Pin to top")
        .on_click((_e, cx) => {
          cx.stop_propagation();
          run("terminal.pin", { terminal: a.address, pinned: !isPinned });
          this.hovered = null;
          cx.notify();
        })
        .child(svg(`mods/workspace-chrome/${isPinned ? "pin-off" : "pin"}.svg`).size(12));

      return h_flex()
        .id(`ag-${a.address}`)
        .px(7)
        .py(5)
        .mb(totalSubs && !shut(a, subs) ? 2 : 3)
        .flex_none()
        .rounded(8)
        .border_1()
        .border_color(a.focused ? fade(t.accent, "66") : fade(t.border, "88"))
        .bg(a.focused ? t.selected : fade(t.surface, "80"))
        .when(a.focused && glowing(), (el) => el.relative().child(edge("agent-family", t.accent, "left", 50)))
        .items_center()
        .gap(8)
        .cursor_pointer()
        .hover((s) => s.bg(a.focused ? t.selected : t.hover).border_color(a.focused ? fade(t.accent, "99") : t.input))
        .on_hover((on, cx) => {
          if (on) this.hovered = a.address;
          else if (this.hovered === a.address) this.hovered = null;
          cx.notify();
        })
        .on_click(() => run("pane.focus", { pane: a.pane }))
        .child(
          tile.id(`agent-fold-${a.address}`).flex_none()
            .when(totalSubs > 0, el => el.on_click((_e, cx) => {
              cx.stop_propagation();
              this.toggleFold(a.address, cx);
            }))
        )
        .child(
          v_flex().flex_1().min_w(0).gap(1).id(`agent-info-${a.address}`).tooltip(tip)
            .child(
              h_flex().min_w(0).gap(5).items_center()
                .child(div().size(6).flex_none().rounded(3).bg(dotColor))
                .child(div().flex_1().min_w(0).truncate().text_size(12.2).font_medium().text_color(idle ? t.muted : t.foreground).child(chatTitle))
            )
            .child(
              h_flex().min_w(0).gap(4).items_center()
                .child(div().flex_1().min_w(0).truncate().text_size(10.8).text_color(t.muted).child(projectName))
                .when(totalSubs > 0, el => el.child(fold(a, subs, totalSubs, anySubWorking)))
            )
        )
        .child(
          v_flex().flex_none().items_end().justify_center().gap(2)
            .child(this.hovered === a.address ? pin : this.status(t, a, byPriority && !isPinned))
            .when(Boolean(when), el => el.child(div().text_size(10).text_color(t.dim).child(duration(now - when))))
        );
    };

    this.nav.begin();
    const withKids = (a, i, parent) => {
      const subs = collapsed ? [] : this.tree(all, a.address);
      const procSubs = collapsed ? [] : (inProcByAgent.get(a.address) ?? []);
      this.nav.add(a.address,()=>run("pane.focus",{pane:a.pane}),{agent:a,parent,fold:subs.length+procSubs.length>0});
      const r = this.nav.mark(row(a, i, subs, procSubs),a.address);
      if (shut(a, subs)) return [r];
      return [
        r,
        ...subs.map(s=>{
          const addr=s.t.address;
          this.nav.add(addr,()=>this.listed.has(addr)?run("pane.focus",{terminal:addr}):this.peek(addr),{parent:a.address});
          return this.nav.mark(this.subRow(t,s,shown,byPriority),addr);
        }),
        ...procSubs.map((ps,idx)=>{
          this.nav.add(ps.id,()=>run("pane.focus",{pane:a.pane}),{parent:a.address});
          return this.nav.mark(this.inProcessSubRow(t,ps,idx===procSubs.length-1,a.pane),ps.id);
        }),
      ];
    };

    const groups = [];
    const byId = new Map();
    for (const a of list) {
      const r = rankOf(a) || RANK.idle;
      const isPinnedGroup = byPriority && a.pinned;
      const id = byPriority ? (isPinnedGroup ? "pinned" : `sec-${r}`) : `sp-${a.space}`;
      let group = byId.get(id);
      if (!group) {
        group = {
          id, space: a.space,
          label: byPriority ? (isPinnedGroup ? "Pinned" : SECTION[r]) : a.space_name || "Workspace",
          status: byPriority && !isPinnedGroup ? SECTION_STATUS[r] : null,
          members: [],
        };
        groups.push(group);
        byId.set(id, group);
      }
      group.members.push(a);
    }
    if (!byPriority) {
      const order = new Map(spaces().map((s, i) => [s.id, i]));
      groups.sort((a, b) => (order.get(a.space) ?? Infinity) - (order.get(b.space) ?? Infinity));
    }
    list = groups.flatMap(g => g.members);
    setAgentOrder(list.map(a => a.address));

    const header = (g) => {
      const open = !this.folded.has(g.id);
      const avatar = avatars[g.space];
      const top = g.members.reduce((m, a) => ((RANK[a.status] ?? 0) > (RANK[m] ?? 0) ? a.status : m), null);
      return h_flex()
        .id(g.id).px(4).pt(8).pb(3).flex_none().gap(6).items_center().text_size(10.8).font_semibold().cursor_pointer()
        .hover((s) => s.text_color(t.foreground))
        .on_click((_e, cx) => { this.toggleFold(g.id, cx); })
        .when(!byPriority, el => el.child(
          h_flex().size(18).flex_none().rounded(5).overflow_hidden().items_center().justify_center()
            .bg(avatar?.path ? t.raised : spaceColorOf(g.space))
            .text_size(10.5).font_bold().text_color("#ffffff")
            .child(avatar?.path ? image(avatar.path).w(15).h(15) : avatar?.glyph ?? [...g.label][0]?.toUpperCase())
        ))
        .child(div().truncate().text_color(t[g.status] ?? t.muted).child(g.label))
        .child(div().px(5).py(0.5).rounded(4).bg(t.raised).text_size(10).text_color(t.dim).child(String(g.members.length)))
        .child(div().flex_1())
        .when(!open, (el) => el
          .when(!byPriority && top && top !== "idle", (el) => el.child(this.status(t, { status: top }, true)))
          .child(svg("mods/workspace-chrome/chevron-right.svg").size(11).flex_none().text_color(t.dim)));
    };

    const orphanRows = !collapsed && orphanSubs.length
      ? [
          h_flex().id("ag-orphans").px(4).pt(8).pb(3).flex_none().gap(6).items_center().text_size(10.8).font_semibold()
            .child(div().text_color(t.muted).child("Background subagents"))
            .child(div().px(5).py(0.5).rounded(4).bg(t.raised).text_size(10).text_color(t.dim).child(String(orphanSubs.length))),
          ...orphanSubs.map((ps, idx) => this.inProcessSubRow(t, ps, idx === orphanSubs.length - 1, null)),
        ]
      : [];

    const rows = collapsed
      ? list.flatMap((a,i)=>withKids(a,i))
      : [...groups.flatMap(g=>{
          this.nav.add(g.id,ctx=>this.toggleFold(g.id,ctx),{fold:true});
          return [this.nav.mark(header(g),g.id), ...(this.folded.has(g.id) ? [] : g.members.flatMap((a,i)=>withKids(a,i,g.id)))];
        }), ...orphanRows];
    if (!this.nav.handle.is_focused() && shown) this.nav.id=shown;
    this.nav.finish(shown || list[0]?.address);

    // Match the share of the sidebar to visible rows, including unfolded children.
    const lists = find(layout(), "sidebar-lists");
    const spaceWeight = find(lists, "spaces")?.size?.weight;
    const agentWeight = find(lists, "agents")?.size?.weight;
    if (!checking() && spaceWeight && agentWeight) {
      const spaceHeight = 45 + spaces().length * (collapsed ? 32 : 30);
      const agentHeight = collapsed ? 28 + rows.length * 30
        : 44 + groups.length * 29 + (rows.length - groups.length) * 52;
      const ratio = Math.max(0.5, Math.min(3, Math.round(4 * agentHeight / spaceHeight) / 4));
      const weight = spaceWeight * ratio;
      if (agentWeight !== weight && this.requestedWeight !== weight) {
        this.requestedWeight = weight;
        run("layout.resize", { id: "agents", weight });
      }
    }

    return v_flex().id("agents-keyboard").when(true,el=>this.nav.bind(el))
      .size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(13)
      .when(!collapsed, (el) =>
        el.child(
          h_flex().px(14).h(36).pt(10).pb(4).flex_none().gap(6).items_center()
            .child(div().text_size(11.5).font_semibold().text_color(t.muted).child("Agents"))
            .when(activeSubCount > 0, hdr =>
              hdr.child(
                div().px(6).py(1).rounded(4).bg(fade(t.accent, "22")).text_size(10).font_medium().text_color(t.accent)
                  .child(`${activeSubCount} sub${activeSubCount === 1 ? "" : "s"} active`)
              )
            )
            .child(div().flex_1())
            .child(
              div().id("ag-overview").p(3).rounded(5).text_color(t.muted).cursor_pointer()
                .hover(s => s.bg(t.hover).text_color(t.accent))
                .tooltip(["Open Agent Overview", keys().find(k=>k.action==="tabs-plus.overview")?.keys].filter(Boolean).join(" · ")).on_click(() => openOverview())
                .child(svg("mods/agent-family/overview.svg").size(14))
            )
            .child(
              div().id("ag-sort").p(3).rounded(5).text_color(t.dim).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
                .on_click(() => this.openSort())
                .tooltip(`Sort agents: ${sort.label}`)
                .child(svg(`mods/workspace-chrome/${sort.icon}.svg`).size(13))
            )
        )
      )
      .when(list.length === 0 && !collapsed, (el) =>
        el.child(div().px(12).py(8).text_size(11.5).text_color(t.dim).child("No active agents yet."))
      )
      .child(v_flex().id("ag-list").flex_1().min_h(0).px(collapsed ? 0 : 8).pb(8).overflow_y_scrollbar().mode("always").track_scroll(this.nav.scroll).children(rows))
      .when(collapsed, (el) =>
        el.child(
          h_flex().h(28).items_center().justify_center()
            .child(div().id("collapse").text_size(13).text_color(t.dim).hover((s) => s.text_color(t.foreground)).on_click(toggleSidebar).child("»"))
        )
      );
  }
}
