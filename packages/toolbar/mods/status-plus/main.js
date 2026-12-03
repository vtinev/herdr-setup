// Modified from Herdr's shipped `workspace-status` mod under the Apache License 2.0:
// shows live working/done/blocked agent breakdowns, active subagent count,
// 1-click Sessions & Plan Quotas pills, and handles `status-plus.memex` / `status-plus.quotas` key commands.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, agents, theme, run, window, keys, shared, nextCommand, checking } from "herdr";

// Some themes already have see-through colors (#rrggbbaa); leave those as they are.
const fade = (color, alpha) => (/^#[0-9a-f]{6}$/i.test(color) ? color + alpha : color);

function openOrFocusModTab(modName, title) {
  const activeSpace = spaces().find(s => s.active);
  const tabIds = new Set((activeSpace?.tabs ?? []).map(t => t.id));
  const existing = panes().find(p => p.mod === modName && tabIds.has(p.tab));
  if (existing) run("pane.focus", { pane: existing.pane });
  else run("tab.new", { name: title, mod: modName });
}

function isModTabOpen(modName) {
  const activeSpace = spaces().find(s => s.active);
  const tabIds = new Set((activeSpace?.tabs ?? []).map(t => t.id));
  return panes().some(p => p.mod === modName && tabIds.has(p.tab));
}

export default class StatusPlus extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async (sCx) => {
      for (;;) {
        const cmd = await nextCommand();
        if (cmd === "memex") openOrFocusModTab("memex", "Session Reader");
        else if (cmd === "quotas") openOrFocusModTab("plan-quotas", "Plan Quotas");
        sCx.notify();
      }
    });
  }

  formatShortcut(actionName) {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === actionName);
    if (!b) return null;
    const parts = b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b.keys.split("-");
    return parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
  }

  render() {
    const t = theme();
    const space = spaces().find(s => s.active);
    const list = agents();
    const working = list.filter(a => a.status === "working").length;
    const done = list.filter(a => a.status === "done").length;
    const needs = list.filter(a => a.status === "blocked").length;
    const activeSubs = Number(shared("agents-plus.activeSubs") || 0);

    const label = (iconName, text) => h_flex().gap(6).items_center().child(svg(`mods/workspace-chrome/${iconName}.svg`).size(12.5)).child(text);
    const memexOpen = isModTabOpen("memex");
    const quotasOpen = isModTabOpen("plan-quotas");
    const paletteKey = this.formatShortcut("app.palette");
    const memexKey = this.formatShortcut("status-plus.memex");
    const quotasKey = this.formatShortcut("status-plus.quotas");

    const quickPill = (id, iconPath, text, active, keyHint, onClick) =>
      h_flex().id(id).h(20).px(7).gap(5).items_center().rounded(5).cursor_pointer()
        .bg(active ? t.selected : t.chrome)
        .text_size(11).text_color(active ? t.foreground : t.dim)
        .hover(s => s.bg(t.hover).text_color(t.foreground))
        .tooltip(keyHint ? `${text} (${keyHint})` : text)
        .on_click(onClick)
        .child(svg(iconPath).size(11.5).text_color(active ? t.accent : t.dim))
        .child(text);

    return h_flex().size_full().px(14).gap(14).items_center().bg(t.chrome).border_t(1).border_color(t.border).text_size(11.5).text_color(t.muted)
      .child(label(space?.machine ? "server" : "monitor", space?.machine ?? "This computer"))
      .when(Boolean(space?.branch), el => el.child(label("branch", space.branch)))
      .child(
        h_flex().gap(8).items_center()
          .child(
            h_flex().gap(5).items_center()
              .child(div().size(6).rounded(3).bg(working > 0 ? t.working : t.dim))
              .child(`${list.length} ${list.length === 1 ? "agent" : "agents"}`)
          )
          .when(working > 0, el => el.child(div().text_color(t.working).child(`· ${working} working`)))
          .when(activeSubs > 0, el => el.child(div().px(5).py(0.5).rounded(4).bg(fade(t.accent, "22")).text_size(10.5).text_color(t.accent).child(`${activeSubs} sub${activeSubs === 1 ? "" : "s"}`)))
          .when(done > 0, el => el.child(div().text_color(t.done).child(`· ${done} done`)))
          .when(needs > 0, el => el.child(div().font_semibold().text_color(t.blocked).child(`· ${needs} ${needs === 1 ? "needs" : "need"} you`)))
      )
      .child(div().flex_1())
      .child(
        h_flex().gap(4).items_center()
          .child(quickPill("st-memex", "mods/memex/memex.svg", "Sessions", memexOpen, memexKey, () => openOrFocusModTab("memex", "Session Reader")))
          .child(quickPill("st-quotas", "mods/plan-quotas/quotas.svg", "Quotas", quotasOpen, quotasKey, () => openOrFocusModTab("plan-quotas", "Plan Quotas")))
      )
      .child(
        div().id("palette").px(6).h(20).flex().items_center().rounded(5).cursor_pointer()
          .text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground))
          .on_click(() => run("app.palette"))
          .child(paletteKey ? `${paletteKey}  commands` : "commands")
      );
  }
}
