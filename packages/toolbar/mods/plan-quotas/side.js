// The sidebar box: the agents closest to a limit, one bar each, and the most urgent forecast.
// Placed with { "mod": "plan-quotas", "props": { "role": "side" } }. A click opens the tab.
import { div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { layout, panes, run, spaces } from "herdr";
import { bar, forecast, forecastsOn, levelColor } from "./quotas.js";

const SHOWN = 3;
const RANK = { bad: 0, warn: 1, ok: 2 };

function find(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// A folded sidebar is a rail of icons.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

export function openTab() {
  const tabs = new Set((spaces().find(s => s.active)?.tabs ?? []).map(t => t.id));
  const open = panes().find(p => p.mod === "plan-quotas" && tabs.has(p.tab));
  if (open) run("pane.focus", { pane: open.pane });
  else run("tab.new", { name: "Plan Quotas", mod: "plan-quotas" });
}

// Each agent's tightest limit: one that runs out first, else the one with least left.
function tightest(providers, withForecast) {
  const rows = [];
  for (const p of providers) {
    let best = null;
    for (const w of p.windows ?? []) {
      const fc = withForecast ? forecast(w) : null;
      const rank = fc?.text ? RANK[fc.level] : 2;
      if (!best || rank < best.rank || (rank === best.rank && w.remaining < best.w.remaining)) best = { p, w, fc, rank };
    }
    if (best) rows.push(best);
  }
  return rows.sort((a, b) => a.rank - b.rank || a.w.remaining - b.w.remaining).slice(0, SHOWN);
}

const icon = (p, t, size) => (p.tint ? svg(p.icon).size(size).flex_none().text_color(t.foreground) : image(p.icon).w(size).h(size).flex_none());
const short = (name) => name.replace(/ Code$/, "");

export function renderSide(state, t) {
  const box = v_flex().id("plan-quotas-side").size_full().cursor_pointer().on_click(() => openTab());
  const rows = tightest(state.data?.providers ?? [], forecastsOn());
  if (!rows.length) {
    const words = state.error ? "Plan limits: can't read" : state.loading || !state.data ? "Checking plan limits…" : "No plan limits to show";
    return box.px(14).justify_center().text_size(11).text_color(state.error ? t.ansi1 : t.dim).tooltip(state.error ?? "Open Plan Quotas").child(narrow() ? "" : words);
  }
  if (narrow()) {
    return box.items_center().justify_center().gap(6).tooltip("Open Plan Quotas")
      .children(rows.map(({ p, w, fc }) => v_flex().items_center().gap(1)
        .child(icon(p, t, 14))
        .child(div().text_size(9.5).text_color(fc?.text ? levelColor(fc.level, t) : t.muted).child(`${Math.round(w.remaining)}%`))));
  }
  const urgent = rows.find(r => r.fc?.text && r.fc.level !== "ok");
  const line = !forecastsOn() ? null
    : urgent ? { text: `${short(urgent.p.name)} ${urgent.fc.text.replace(/ at this pace$/, "").replace(/^\w/, c => c.toLowerCase())}`, color: levelColor(urgent.fc.level, t) }
    : rows.some(r => r.fc?.text) ? { text: "All limits will last at this pace", color: t.dim } : null;
  return box.px(14).py(8).gap(5).justify_center().hover(s => s.bg(t.hover)).tooltip("Open Plan Quotas")
    .children(rows.map(({ p, w, fc }) => h_flex().h(18).gap(8).items_center()
      .child(icon(p, t, 14))
      .child(div().w(62).flex_none().truncate().text_size(11.5).text_color(t.foreground).child(short(p.name)))
      .child(div().flex_1().min_w(0).child(bar(w, t, 4, fc?.text ? fc : null)))
      .child(div().w(32).flex_none().text_right().text_size(11).text_color(t.muted).child(`${Math.round(w.remaining)}%`))))
    .when(Boolean(line), el => el.child(div().truncate().text_size(10.5).text_color(line.color).child(line.text)));
}
