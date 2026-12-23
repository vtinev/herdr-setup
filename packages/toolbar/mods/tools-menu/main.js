import { Navigation } from "./keyboard.js";
// Unified Tools/Plugins dropdown popup for Herdr workspace extensions.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, panes, layout, run, theme, props, shared, closeOverlay } from "herdr";

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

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

const PLUGINS = [
  {
    id: "agent-overview",
    label: "Agent Overview",
    subtitle: "All agents & subagents",
    icon: "mods/workspace-chrome/layers.svg",
    isAvailable: () => true,
    isActive: () => isModTabOpen("agent-overview"),
    run: () => openOrFocusModTab("agent-overview", "Agent Overview"),
  },
  {
    id: "skillshare",
    label: "Skillshare",
    subtitle: "Manage skills & agents",
    icon: "mods/workspace-chrome/layers.svg",
    isAvailable: () => Boolean(findNode(layout(), "skillshare-panel")),
    isActive: () => {
      const node = findNode(layout(), "skillshare-panel");
      return Boolean(node && !node.hidden);
    },
    run: () => run("layout.toggle", { id: "skillshare-panel" }),
  },
  {
    id: "memex",
    label: "Session Reader",
    subtitle: "Search & resume history",
    icon: "mods/memex/memex.svg",
    isAvailable: () => true,
    isActive: () => isModTabOpen("memex"),
    run: () => openOrFocusModTab("memex", "Session Reader"),
  },
  {
    id: "plan-quotas",
    label: "Plan Quotas",
    subtitle: "Live quotas & token usage",
    icon: "mods/plan-quotas/quotas.svg",
    isAvailable: () => true,
    isActive: () => isModTabOpen("plan-quotas"),
    run: () => openOrFocusModTab("plan-quotas", "Plan Quotas"),
  },
  {
    id: "insights",
    label: "Insights",
    subtitle: "Activity & analytics dashboard",
    icon: "mods/insights/insights.svg",
    isAvailable: () => Boolean(shared("tools-menu.insights")) || shared("layout") === "main-skillshare" || isModTabOpen("insights"),
    isActive: () => isModTabOpen("insights"),
    run: () => openOrFocusModTab("insights", "Insights"),
  },
];

export default class ToolsMenu extends View {
  init(_props,cx) {
    this.nav=new Navigation(cx,"Tools","↑ ↓ Select · Enter Open",{popup:true});
  }
  render() {
    const t = theme();
    const shown = PLUGINS.filter(item => item.isAvailable());
    const activate=item=>{item.run();closeOverlay(props().overlay);};
    this.nav.begin();
    for (const item of shown) this.nav.add(item.id,()=>activate(item),{index:-1});
    this.nav.finish();
    return v_flex().id("keyboard-tools").when(true,el=>this.nav.bind(el))
      .w_full()
      .p(6)
      .gap(2)
      .bg(t.popover)
      .text_color(t.foreground)
      .text_size(12.8)
      .child(
        div().px(8).pt(3).pb(5).text_size(10.8).font_semibold().text_color(t.dim).child("Plugins & Tools")
      )
      .children(shown.map(item => {
        const active = item.isActive();
        return h_flex()
          .id(`tool-${item.id}`)
          .px(8)
          .py(6)
          .gap(9)
          .rounded(7)
          .items_center()
          .cursor_pointer()
          .when(active, el => el.bg(t.selected))
          .hover(s => s.bg(t.hover))
          .when(true,el=>this.nav.mark(el,item.id))
          .on_click(() => activate(item))
          .child(
            h_flex().size(24).flex_none().rounded(6).bg(t.raised).items_center().justify_center()
              .child(svg(item.icon).size(13).text_color(active ? t.accent : t.muted))
          )
          .child(
            v_flex().flex_1().min_w(0).gap(1)
              .child(div().text_size(12.5).font_medium().text_color(t.foreground).child(item.label))
              .child(div().text_size(10.5).text_color(t.dim).truncate().child(item.subtitle))
          )
          .when(active, el => el.child(div().size(6).flex_none().rounded(3).bg(t.accent)));
      }));
  }
}
